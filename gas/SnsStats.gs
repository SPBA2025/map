/**
 * 埼玉県野球マップ 承認ページ「SNS・HP」タブ用の集計 — SnsStats.gs
 *
 * 承認ページの GAS（TeamCode.gs・Analytics.gs と同じプロジェクト）に追加するファイル。
 *   ?action=sns&token=合言葉        → { ok, updated, ig, x, hp }（1時間キャッシュ。fresh=1 で取り直し）
 *   POST { action:'xEntry', token, week, followers, impressions, engagements, note, by }
 *                                   → X の週ごとの数字を「X記録」シートに1行足す
 *
 *  ig : 協議会の Instagram（Instagram API with Instagram Login / graph.instagram.com）
 *       スクリプト プロパティ IG_STATS_TOKEN（長期アクセストークン）が必要。
 *       トークンは60日で切れるので、refreshIgStatsToken を週1回動かして延ばす（setupSnsTriggers）。
 *  x  : X は無料の API で反応の数字が取れないため、事務局が週1回、承認ページから数字を入れる。
 *  hp : 協議会ホームページ（Wix）の GA4。スクリプト プロパティ HP_GA4_PROPERTY_ID（数字のプロパティID）が必要。
 *       マップの GA4（GA4_PROPERTY_ID）とは別のプロパティにする。
 *
 * 【セットアップ】
 *   1. このファイルを追加して保存
 *   2. スクリプト プロパティに IG_STATS_TOKEN（と、ホームページの GA4 ができたら HP_GA4_PROPERTY_ID）を入れる
 *   3. testSnsStats を実行 → 実行ログで Instagram・X・ホームページが読めるか確認
 *   4. setupSnsTriggers を実行 → 毎週日曜の朝に Instagram のトークンを延ばす＋毎朝6時台に記録を1行（シート「Instagram記録」）
 *   5. TeamCode.gs の doGet / doPost に sns / xEntry の受け口があることを確かめ、「新バージョン」でデプロイ
 */

var SNS_CACHE_KEY = 'sns_summary_v2';
var SNS_CACHE_SEC = 3600;
var IG_STATS_API  = 'https://graph.instagram.com/v23.0';
var X_SHEET_NAME  = 'X記録';
var X_HEADERS     = ['記録日時', '週の終わり', 'フォロワー', '表示回数', '反応', 'メモ', '記録した人'];
var SNS_DAY_MS    = 86400000;
var IG_SNAP_SHEET = 'Instagram記録';   // 1日1行：フォロワー数と投稿ごとの表示回数（伸びの比較用）
var IG_SNAP_HEAD  = ['日付', 'フォロワー', '投稿数', '投稿ごとの表示(JSON)'];
var IG_POST_LIMIT = 25;

function snsSummary_(opt) {
  opt = opt || {};
  var cache = CacheService.getScriptCache();
  if (!opt.fresh) {
    var hit = cache.get(SNS_CACHE_KEY);
    if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  }
  var out = { ok: true, updated: new Date().toISOString(), ig: igStats_(), x: xStats_(), hp: hpStats_(), flow: flowStats_() };
  try { cache.put(SNS_CACHE_KEY, JSON.stringify(out), SNS_CACHE_SEC); } catch (e) {}
  return out;
}

// ═══ Instagram ═══
function igGet_(path, params) {
  var q = Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
  var res = UrlFetchApp.fetch(IG_STATS_API + '/' + path + '?' + q, { muteHttpExceptions: true });
  var j = {};
  try { j = JSON.parse(res.getContentText()); } catch (e) {}
  if (res.getResponseCode() >= 400 || j.error) {
    var err = new Error((j.error && j.error.message) || ('HTTP ' + res.getResponseCode()));
    err.igCode = j.error && j.error.code;
    throw err;
  }
  return j;
}

function igDay_(d, tz) { return Utilities.formatDate(d, tz, 'yyyy-MM-dd'); }

// total_value の指標を期間で合計（取れない指標は飛ばす）
function igTotals_(tok, metrics, since, until) {
  var out = {};
  try {
    var r = igGet_('me/insights', { metric: metrics.join(','), period: 'day', metric_type: 'total_value', since: since, until: until, access_token: tok });
    (r.data || []).forEach(function (it) { var v = (it.total_value || {}).value; if (v != null) out[it.name] = v; });
  } catch (e) {
    // まとめて頼んで断られたら1つずつ
    metrics.forEach(function (m) {
      try {
        var r1 = igGet_('me/insights', { metric: m, period: 'day', metric_type: 'total_value', since: since, until: until, access_token: tok });
        (r1.data || []).forEach(function (it) { var v = (it.total_value || {}).value; if (v != null) out[it.name] = v; });
      } catch (e2) {}
    });
  }
  return out;
}

function igPostInsights_(id, tok) {
  var sets = ['reach,views,saved,shares,total_interactions,follows,profile_visits', 'reach,views,saved,shares,total_interactions', 'reach,saved,shares', 'reach'];
  for (var i = 0; i < sets.length; i++) {
    try {
      var r = igGet_(id + '/insights', { metric: sets[i], access_token: tok });
      var o = {};
      (r.data || []).forEach(function (it) {
        var v = ((it.values || [{}])[0] || {}).value;
        if (v == null && it.total_value) v = it.total_value.value;
        o[it.name] = v;
      });
      return o;
    } catch (e) {}
  }
  return {};
}

function igStats_() {
  var props = PropertiesService.getScriptProperties();
  var tok = props.getProperty('IG_STATS_TOKEN');
  if (!tok) return { ok: false, error: 'no_token' };
  var tz = Session.getScriptTimeZone() || 'Asia/Tokyo';
  try {
    var me = igGet_('me', { fields: 'username,name,profile_picture_url,followers_count,media_count', access_token: tok });
    var now = new Date();
    var today = igDay_(now, tz);
    var d7 = igDay_(new Date(now.getTime() - 7 * SNS_DAY_MS), tz);
    var d14 = igDay_(new Date(now.getTime() - 14 * SNS_DAY_MS), tz);
    var d30 = igDay_(new Date(now.getTime() - 30 * SNS_DAY_MS), tz);
    var M = ['views', 'reach', 'accounts_engaged', 'total_interactions', 'profile_views', 'website_clicks'];
    var t7 = igTotals_(tok, M, d7, today);
    var t7p = igTotals_(tok, M, d14, d7);
    var t30 = igTotals_(tok, M, d30, today);

    // 日ごとの新しいフォロワーと見た人（30日）
    var daily = {};
    try {
      var r = igGet_('me/insights', { metric: 'follower_count,reach', period: 'day', since: d30, until: today, access_token: tok });
      (r.data || []).forEach(function (it) {
        (it.values || []).forEach(function (v) {
          var day = igDay_(new Date(new Date(v.end_time).getTime() - SNS_DAY_MS), tz);
          daily[day] = daily[day] || { d: day };
          daily[day][it.name === 'follower_count' ? 'f' : 'r'] = v.value;
        });
      });
    } catch (e) {}
    var dailyArr = Object.keys(daily).sort().map(function (k) { return daily[k]; });
    var newF7 = 0, newF30 = 0;
    dailyArr.forEach(function (x) { if (x.d >= d30) newF30 += Number(x.f) || 0; if (x.d >= d7) newF7 += Number(x.f) || 0; });

    // 最近の投稿
    var media = igGet_('me/media', { fields: 'id,caption,media_product_type,media_type,permalink,timestamp,like_count,comments_count,media_url,thumbnail_url', limit: IG_POST_LIMIT, access_token: tok }).data || [];
    var posts = media.map(function (m) {
      var ins = igPostInsights_(m.id, tok);
      var cap = String(m.caption || '').replace(/\s+/g, ' ').trim();
      return {
        date: igDay_(new Date(m.timestamp), tz),
        cap: cap.length > 48 ? cap.slice(0, 48) + '…' : cap,
        type: (m.media_product_type === 'REELS') ? 'リール' : (m.media_type === 'CAROUSEL_ALBUM' ? '複数枚' : (m.media_type === 'VIDEO' ? '動画' : '画像')),
        url: m.permalink,
        likes: m.like_count, comments: m.comments_count,
        id: m.id, ts: m.timestamp, at: Utilities.formatDate(new Date(m.timestamp), tz, 'HH:mm'), dow: Number(Utilities.formatDate(new Date(m.timestamp), tz, 'u')) % 7, img: m.thumbnail_url || (m.media_type === 'VIDEO' ? '' : m.media_url) || '',
        reach: ins.reach, views: ins.views, saves: ins.saved, shares: ins.shares,
        follows: ins.follows, pv: ins.profile_visits
      };
    });

    // 1日1回の記録（フォロワーの推移・投稿の伸びの比較用）
    var snap = {};
    try { snap = igSnap_(me, posts, today, d7, tz); } catch (e) { snap = { error: String(e).slice(0, 120) }; }
    var base = snap.baseViews || null;
    posts.forEach(function (p) {
      if (p.views == null) return;
      if (base && base[p.id] != null) p.v7 = Math.max(0, p.views - base[p.id]);
      else if (snap.baseDate && p.date >= snap.baseDate) p.v7 = p.views;   // 比べる日より後の投稿は全部が伸び
      var age = Math.max(1, Math.round((now.getTime() - new Date(p.ts).getTime()) / SNS_DAY_MS));
      p.perDay = Math.round(p.views / age);
    });
    return {
      ok: true, username: me.username, name: me.name || '', pic: me.profile_picture_url || '', allViews: igAllViewsGet_(), followers: me.followers_count, media: me.media_count,
      newF7: newF7, newF30: newF30, t7: t7, t7p: t7p, t30: t30, daily: dailyArr, posts: posts, hist: snap.hist || [], baseDate: snap.baseDate || '',
      tokenAt: props.getProperty('IG_STATS_TOKEN_AT') || ''
    };
  } catch (err) {
    var msg = String(err && err.message || err);
    return { ok: false, error: (err && err.igCode === 190) ? 'token_expired' : 'api', message: msg.slice(0, 200) };
  }
}

// その日の記録を「Instagram記録」シートに書き（同じ日は上書き）、推移と7日前の表示回数を返す
function igSnap_(me, posts, today, d7, tz) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(IG_SNAP_SHEET);
  if (!sh) {
    sh = ss.insertSheet(IG_SNAP_SHEET);
    sh.getRange(1, 1, 1, IG_SNAP_HEAD.length).setValues([IG_SNAP_HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  var views = {};
  posts.forEach(function (p) { if (p.views != null) views[p.id] = p.views; });
  var n = sh.getLastRow() - 1;
  var rows = n > 0 ? sh.getRange(2, 1, n, IG_SNAP_HEAD.length).getValues() : [];
  var day = function (v) { return (v instanceof Date) ? igDay_(v, tz) : String(v || '').trim(); };
  var idx = -1;
  for (var i = rows.length - 1; i >= 0; i--) { if (day(rows[i][0]) === today) { idx = i; break; } }
  var rec = [today, me.followers_count, me.media_count, JSON.stringify(views)];
  if (idx >= 0) { sh.getRange(idx + 2, 1, 1, rec.length).setValues([rec]); rows[idx] = rec; }
  else { sh.appendRow(rec); rows.push(rec); }
  var hist = rows.map(function (r) { return { d: day(r[0]), f: Number(r[1]) || 0 }; })
    .filter(function (r) { return /^\d{4}-\d{2}-\d{2}$/.test(r.d); }).slice(-120);
  // 比べる日：7日前以前でいちばん新しい日。まだ無ければ、今日より前でいちばん古い日
  var baseRow = null;
  rows.forEach(function (r) { var d = day(r[0]); if (d <= d7) baseRow = r; });
  if (!baseRow) { for (var k = 0; k < rows.length; k++) { if (day(rows[k][0]) < today) { baseRow = rows[k]; break; } } }
  var out = { hist: hist };
  if (baseRow) {
    out.baseDate = day(baseRow[0]);
    try { out.baseViews = JSON.parse(baseRow[3] || '{}'); } catch (e) { out.baseViews = {}; }
  }
  return out;
}

// 全投稿の一覧（毎朝 snsDailySnapshot が書き直す。期間を指定したまとめが読む）
var IG_POSTS_SHEET = 'Instagram投稿一覧';
var IG_POSTS_HEAD = ['投稿ID', '投稿日', '時刻', '型', 'ジャンル', '本文', '表示', 'いいね', 'コメント', 'URL'];

// 期間を指定したまとめ（Analytics.gs の analytics_ が、期間つきで呼ばれたときに付ける）
function snsPeriod_(start, end) {
  var tz = Session.getScriptTimeZone() || 'Asia/Tokyo';
  var day = function (v) { return (v instanceof Date) ? igDay_(v, tz) : String(v || '').trim(); };
  var out = { ig: null, hp: null, flow: null };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  // Instagram：その期間に出した投稿
  try {
    var sh = ss.getSheetByName(IG_POSTS_SHEET);
    if (sh && sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, IG_POSTS_HEAD.length).getValues()
        .map(function (r) { return { date: day(r[1]), at: (r[2] instanceof Date) ? Utilities.formatDate(r[2], tz, 'HH:mm') : String(r[2] || ''), type: r[3], genre: r[4], cap: r[5], views: r[6] === '' ? null : Number(r[6]), likes: Number(r[7]) || 0, comments: Number(r[8]) || 0, url: r[9] }; })
        .filter(function (p) { return p.date >= start && p.date <= end; });
      var ig = { n: rows.length, views: 0, likes: 0, comments: 0, genre: {}, type: {} };
      rows.forEach(function (p) {
        ig.views += p.views || 0; ig.likes += p.likes; ig.comments += p.comments;
        ig.genre[p.genre] = (ig.genre[p.genre] || 0) + 1; ig.type[p.type] = (ig.type[p.type] || 0) + 1;
      });
      ig.top = rows.slice().sort(function (a, b) { return (b.views || 0) - (a.views || 0); }).slice(0, 10);
      out.ig = ig;
    }
    // フォロワー：毎日の記録（12/9〜）のうち、期間の最初と最後
    var hs = ss.getSheetByName(IG_SNAP_SHEET);
    if (hs && hs.getLastRow() > 1 && out.ig) {
      var h = hs.getRange(2, 1, hs.getLastRow() - 1, 2).getValues().map(function (r) { return { d: day(r[0]), f: Number(r[1]) || 0 }; })
        .filter(function (r) { return r.d >= start && r.d <= end; });
      if (h.length >= 2) out.ig.fol = { from: h[0].d, to: h[h.length - 1].d, a: h[0].f, b: h[h.length - 1].f };
    }
  } catch (e) {}
  if (typeof AnalyticsData === 'undefined') return out;
  var props = PropertiesService.getScriptProperties();
  var range = [{ startDate: start, endDate: end }];
  // ホームページ
  try {
    var hpid = props.getProperty('HP_GA4_PROPERTY_ID');
    if (hpid) {
      var hprop = 'properties/' + String(hpid).replace(/^properties\//, '').trim();
      var t = ga_run_(hprop, { dateRanges: range, metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }] })[0] || { m: [0, 0] };
      var pages = ga_run_(hprop, {
        dateRanges: range, dimensions: [{ name: 'pageTitle' }], metrics: [{ name: 'screenPageViews' }],
        orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 5
      }).map(function (r) { return { n: String(r.d[0] || '').replace(/\s*\|\s*埼玉県野球協議会\s*$/, '') || '(不明)', x: r.m[0] }; });
      out.hp = { u: t.m[0], v: t.m[1], pages: pages };
    }
  } catch (e) {}
  // 周知からマップへ
  try {
    var pid = props.getProperty('GA4_PROPERTY_ID');
    if (pid) {
      var prop = 'properties/' + String(pid).replace(/^properties\//, '').trim();
      var fl = { ig: 0, hp: 0, ev: {} };
      ga_run_(prop, { dateRanges: range, dimensions: [{ name: 'sessionSource' }], metrics: [{ name: 'activeUsers' }], limit: 250 })
        .forEach(function (r) {
          var s = String(r.d[0] || '').toLowerCase();
          if (/instagram|(^|\.)ig$/.test(s)) fl.ig += r.m[0];
          else if (/saitamabaseball\.com/.test(s) && !/^map\./.test(s)) fl.hp += r.m[0];
        });
      ga_run_(prop, {
        dateRanges: range, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }],
        dimensionFilter: { filter: { fieldName: 'eventName', inListFilter: { values: ['team_pin_click', 'external_link', 'cta_apply'] } } }
      }).forEach(function (r) { fl.ev[r.d[0]] = (fl.ev[r.d[0]] || 0) + r.m[0]; });
      out.flow = fl;
    }
  } catch (e) {}
  return out;
}

// 投稿した時間帯
function igBand_(h) {
  if (h >= 5 && h <= 10) return '朝（5〜10時）';
  if (h >= 11 && h <= 14) return '昼（11〜14時）';
  if (h >= 15 && h <= 18) return '夕方（15〜18時）';
  if (h >= 19 && h <= 23) return '夜（19〜23時）';
  return '深夜（0〜4時）';
}

// 本文のことばから投稿のジャンルを決める（上から順に、最初に当たったもの）
var IG_GENRES = [
  ['検診・医科学', /検診|肘|医科学|ケガ|けが|障害|ストレッチ|トレーナー/],
  ['マップ・公園', /マップ|公園|キャッチボール/],
  ['体験会・募集', /体験|募集|部員|入団|団員|参加者/],
  ['大会・試合', /大会|試合|優勝|決勝|結果|トーナメント|リーグ|対戦/],
  ['イベント・教室', /イベント|教室|クリニック|セミナー|講習|開催|フェス/],
  ['チーム・人の紹介', /紹介|インタビュー|スポーツ少年団|クラブ|選手|監督|コーチ/]
];
function igGenre_(caption) {
  var c = String(caption || '');
  for (var i = 0; i < IG_GENRES.length; i++) { if (IG_GENRES[i][1].test(c)) return IG_GENRES[i][0]; }
  return 'お知らせ・その他';
}

// これまでの全投稿の表示回数の合計（投稿が多いと時間がかかるので、毎朝の記録のときだけ数え直す）
function igAllViewsGet_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('IG_ALL_VIEWS') || 'null'); } catch (e) { return null; }
}
function igAllViewsUpdate_() {
  var props = PropertiesService.getScriptProperties();
  var tok = props.getProperty('IG_STATS_TOKEN');
  if (!tok) return;
  var tz = Session.getScriptTimeZone() || 'Asia/Tokyo';
  var total = 0, n = 0, counted = 0, after = '', first = '', list = [];
  var an = { dow: {}, band: {}, genre: {}, type: {} };
  var add = function (grp, key, v, e) { var o = an[grp][key] || (an[grp][key] = { n: 0, v: 0, e: 0 }); o.n++; o.v += v; o.e += e; };
  for (var page = 0; page < 10; page++) {
    var q = { fields: 'id,timestamp,caption,media_type,media_product_type,like_count,comments_count,permalink', limit: 50, access_token: tok };
    if (after) q.after = after;
    var r = igGet_('me/media', q);
    (r.data || []).forEach(function (m) {
      n++;
      if (!first || m.timestamp < first) first = m.timestamp;
      var t0 = new Date(m.timestamp);
      var row = [m.id, igDay_(t0, tz), Utilities.formatDate(t0, tz, 'HH:mm'),
        (m.media_product_type === 'REELS') ? 'リール' : (m.media_type === 'CAROUSEL_ALBUM' ? '複数枚' : (m.media_type === 'VIDEO' ? '動画' : '画像')),
        igGenre_(m.caption), String(m.caption || '').replace(/\s+/g, ' ').slice(0, 60), '', Number(m.like_count) || 0, Number(m.comments_count) || 0, m.permalink || ''];
      list.push(row);
      try {
        var ins = igGet_(m.id + '/insights', { metric: 'views', access_token: tok });
        var it = (ins.data || [])[0] || {};
        var v = ((it.values || [{}])[0] || {}).value;
        if (v == null && it.total_value) v = it.total_value.value;
        if (v != null) {
          v = Number(v) || 0; total += v; counted++; row[6] = v;
          var e = (Number(m.like_count) || 0) + (Number(m.comments_count) || 0);
          var t = new Date(m.timestamp);
          add('dow', String(Number(Utilities.formatDate(t, tz, 'u')) % 7), v, e);
          add('band', igBand_(Number(Utilities.formatDate(t, tz, 'H'))), v, e);
          add('genre', igGenre_(m.caption), v, e);
          add('type', (m.media_product_type === 'REELS') ? 'リール' : (m.media_type === 'CAROUSEL_ALBUM' ? '複数枚' : (m.media_type === 'VIDEO' ? '動画' : '画像')), v, e);
        }
      } catch (e) {}
    });
    after = r.paging && r.paging.cursors && r.paging.next ? r.paging.cursors.after : '';
    if (!after) break;
  }
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(IG_POSTS_SHEET) || ss.insertSheet(IG_POSTS_SHEET);
    sh.clearContents();
    sh.getRange(1, 1, 1, IG_POSTS_HEAD.length).setValues([IG_POSTS_HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), 3).setNumberFormat('@');
    if (list.length) sh.getRange(2, 1, list.length, IG_POSTS_HEAD.length).setValues(list);
  } catch (e) { console.warn('投稿一覧を書けませんでした: ' + e); }
  props.setProperty('IG_ALL_VIEWS', JSON.stringify({ v: total, n: n, counted: counted, d: igDay_(new Date(), tz), from: first ? igDay_(new Date(first), tz) : '', an: an }));
}

// 毎朝の記録（だれも開かない日も推移が途切れないように）
function snsDailySnapshot() {
  try { igAllViewsUpdate_(); } catch (e) { console.warn('全投稿の合計を数えられませんでした: ' + e); }
  var s = snsSummary_({ fresh: true });
  var a = (s.ig || {}).allViews;
  console.log('記録しました。フォロワー ' + (s.ig || {}).followers + '人' + (a ? ' / 全' + a.n + '投稿の表示合計 ' + a.v + '回' : ''));
}

// 長期トークンを延ばす（週1回・setupSnsTriggers で設定）
function refreshIgStatsToken() {
  var props = PropertiesService.getScriptProperties();
  var tok = props.getProperty('IG_STATS_TOKEN');
  if (!tok) { console.warn('IG_STATS_TOKEN が未設定です'); return; }
  var res = UrlFetchApp.fetch('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' + encodeURIComponent(tok), { muteHttpExceptions: true });
  var j = {};
  try { j = JSON.parse(res.getContentText()); } catch (e) {}
  if (j.access_token) {
    props.setProperty('IG_STATS_TOKEN', j.access_token);
    props.setProperty('IG_STATS_TOKEN_AT', new Date().toISOString());
    console.log('Instagram のトークンを延ばしました（約' + Math.round((j.expires_in || 0) / 86400) + '日）');
  } else {
    console.warn('Instagram のトークンを延ばせませんでした: HTTP ' + res.getResponseCode());
  }
}

// ═══ X（事務局が入れる数字） ═══
function xSheet_(create) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(X_SHEET_NAME);
  if (!sh && create) {
    sh = ss.insertSheet(X_SHEET_NAME);
    sh.getRange(1, 1, 1, X_HEADERS.length).setValues([X_HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function xStats_() {
  try {
    var sh = xSheet_(false);
    if (!sh || sh.getLastRow() < 2) return { ok: true, weeks: [] };
    var tz = Session.getScriptTimeZone() || 'Asia/Tokyo';
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, X_HEADERS.length).getValues();
    var byWeek = {};
    rows.forEach(function (r) {
      var w = (r[1] instanceof Date) ? igDay_(r[1], tz) : String(r[1] || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(w)) return;
      var at = (r[0] instanceof Date) ? r[0].getTime() : 0;
      var prev = byWeek[w];
      if (prev && prev.at > at) return;   // 同じ週は後から入れたほうを使う（入れ直し＝訂正）
      byWeek[w] = { w: w, at: at, f: xNum_(r[2]), imp: xNum_(r[3]), eng: xNum_(r[4]), note: String(r[5] || '') };
    });
    var weeks = Object.keys(byWeek).sort().reverse().slice(0, 26).map(function (k) { var o = byWeek[k]; delete o.at; return o; });
    return { ok: true, weeks: weeks };
  } catch (e) {
    return { ok: false, error: 'sheet', message: String(e).slice(0, 200) };
  }
}

function xNum_(v) {
  if (v === '' || v == null) return null;
  var n = Number(String(v).replace(/[,，\s]/g, ''));
  return isNaN(n) ? null : n;
}

function xEntry_(d) {
  if (!d || d.token !== APPROVE_TOKEN) return { ok: false, error: 'token' };
  var w = String(d.week || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(w)) return { ok: false, error: 'week' };
  var f = xNum_(d.followers), imp = xNum_(d.impressions), eng = xNum_(d.engagements);
  if (f == null && imp == null && eng == null) return { ok: false, error: 'empty' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = xSheet_(true);
    sh.appendRow([new Date(), w, f == null ? '' : f, imp == null ? '' : imp, eng == null ? '' : eng,
      String(d.note || '').slice(0, 200), String(d.by || '').slice(0, 40)]);
  } finally { lock.releaseLock(); }
  try { CacheService.getScriptCache().remove(SNS_CACHE_KEY); } catch (e) {}
  return { ok: true };
}

// ═══ ホームページ（Wix）の GA4 ═══
function hpStats_() {
  var pid = PropertiesService.getScriptProperties().getProperty('HP_GA4_PROPERTY_ID');
  if (!pid) return { ok: false, error: 'no_property' };
  if (typeof AnalyticsData === 'undefined') return { ok: false, error: 'no_service' };
  var prop = 'properties/' + String(pid).replace(/^properties\//, '').trim();
  var tz = Session.getScriptTimeZone() || 'Asia/Tokyo';
  try {
    var tot = ga_run_(prop, {
      dateRanges: [
        { startDate: '7daysAgo', endDate: 'yesterday', name: 'cur' },
        { startDate: '14daysAgo', endDate: '8daysAgo', name: 'prev' },
        { startDate: '30daysAgo', endDate: 'yesterday', name: 'm30' }
      ],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }]
    });
    var by = {};
    tot.forEach(function (r) { by[r.d[0]] = r.m; });
    var c = by.cur || [0, 0], p = by.prev || [0, 0], m = by.m30 || [0, 0];
    var daily = ga_fill_(ga_run_(prop, {
      dateRanges: [{ startDate: '30daysAgo', endDate: 'yesterday' }],
      dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
      orderBys: [{ dimension: { dimensionName: 'date' } }], keepEmptyRows: true
    }).map(function (r) { var d = r.d[0]; return { d: d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8), u: r.m[0], v: r.m[1] }; }), tz);
    var pages = ga_run_(prop, {
      dateRanges: [{ startDate: '30daysAgo', endDate: 'yesterday' }],
      dimensions: [{ name: 'pageTitle' }], metrics: [{ name: 'screenPageViews' }],
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 8
    }).map(function (r) { return { n: String(r.d[0] || '').replace(/\s*\|\s*埼玉県野球協議会\s*$/, '') || '(不明)', x: r.m[0] }; });
    // ページごと：直近7日と前の7日
    var pg = {};
    ga_run_(prop, {
      dateRanges: [
        { startDate: '7daysAgo', endDate: 'yesterday', name: 'cur' },
        { startDate: '14daysAgo', endDate: '8daysAgo', name: 'prev' }
      ],
      dimensions: [{ name: 'pagePath' }, { name: 'pageTitle' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }],
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 100
    }).forEach(function (r) {
      var path = r.d[0] || '/', o = pg[path] || (pg[path] = { p: path, n: '', c: 0, pv: 0, u: 0 });
      var t = String(r.d[1] || '').replace(/\s*\|\s*埼玉県野球協議会\s*$/, '');
      if (t && !o.n) o.n = t;
      if (r.d[2] === 'prev') o.pv += r.m[0]; else { o.c += r.m[0]; o.u += r.m[1]; }
    });
    var pages7 = Object.keys(pg).map(function (k) { var o = pg[k]; if (!o.n) o.n = o.p; return o; })
      .filter(function (o) { return o.c || o.pv; })
      .sort(function (a, b) { return (b.c - a.c) || (b.pv - a.pv); }).slice(0, 12);
    var chAgg = {};
    ga_run_(prop, {
      dateRanges: [{ startDate: '30daysAgo', endDate: 'yesterday' }],
      dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'activeUsers' }]
    }).forEach(function (r) { var n = GA_CHANNEL_LABELS[r.d[0]] || r.d[0]; chAgg[n] = (chAgg[n] || 0) + r.m[0]; });
    return {
      ok: true, totals: { u7: c[0], v7: c[1], u7p: p[0], v7p: p[1], u30: m[0], v30: m[1] },
      daily: daily, pages: pages, pages7: pages7, channels: ga_top_(chAgg, 6, 'その他')
    };
  } catch (err) {
    var msg = String(err && err.message || err);
    return { ok: false, error: /permission|PERMISSION_DENIED|403/i.test(msg) ? 'permission' : 'api', message: msg.slice(0, 200) };
  }
}

// ═══ 周知 → マップ → 行動（マップの GA4。直近7日と前の7日） ═══
function flowStats_() {
  var pid = PropertiesService.getScriptProperties().getProperty('GA4_PROPERTY_ID');
  if (!pid || typeof AnalyticsData === 'undefined') return { ok: false, error: 'no_property' };
  var prop = 'properties/' + String(pid).replace(/^properties\//, '').trim();
  var ranges = [
    { startDate: '7daysAgo', endDate: 'yesterday', name: 'cur' },
    { startDate: '14daysAgo', endDate: '8daysAgo', name: 'prev' }
  ];
  try {
    var src = { ig: [0, 0], hp: [0, 0], all: [0, 0] };
    ga_run_(prop, { dateRanges: ranges, dimensions: [{ name: 'sessionSource' }], metrics: [{ name: 'activeUsers' }], limit: 250 })
      .forEach(function (r) {
        var s = String(r.d[0] || '').toLowerCase(), i = r.d[1] === 'prev' ? 1 : 0;
        src.all[i] += r.m[0];
        if (/instagram|(^|\.)ig$/.test(s)) src.ig[i] += r.m[0];
        else if (/saitamabaseball\.com/.test(s) && !/^map\./.test(s)) src.hp[i] += r.m[0];
      });
    var ev = {};
    ga_run_(prop, {
      dateRanges: ranges, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }],
      dimensionFilter: { filter: { fieldName: 'eventName', inListFilter: { values: ['team_pin_click', 'external_link', 'cta_apply'] } } }
    }).forEach(function (r) { var o = ev[r.d[0]] || (ev[r.d[0]] = [0, 0]); o[r.d[1] === 'prev' ? 1 : 0] += r.m[0]; });
    return { ok: true, src: src, ev: ev };
  } catch (err) {
    return { ok: false, error: 'api', message: String(err && err.message || err).slice(0, 200) };
  }
}

// ═══ エディタから実行する ═══
function testSnsStats() {
  var s = snsSummary_({ fresh: true });
  var ig = s.ig, x = s.x, hp = s.hp;
  console.log([
    'Instagram: ' + (ig.ok ? ('@' + ig.username + ' フォロワー ' + ig.followers + '人 / 7日の表示 ' + ((ig.t7 || {}).views || '-') + ' / 投稿 ' + (ig.posts || []).length + '件') : ('読めません（' + ig.error + (ig.message ? '：' + ig.message : '') + '）')),
    'X: ' + (x.ok ? ('記録 ' + x.weeks.length + '週') : ('読めません（' + x.error + '）')),
    '流れ: ' + (s.flow && s.flow.ok ? ('Instagram→マップ ' + s.flow.src.ig[0] + '人 / HP→マップ ' + s.flow.src.hp[0] + '人 / マップ全体 ' + s.flow.src.all[0] + '人 / チームを開いた ' + ((s.flow.ev.team_pin_click || [0])[0]) + '回') : ('読めません（' + ((s.flow || {}).error) + ((s.flow || {}).message ? '：' + s.flow.message : '') + '）')),
    'ホームページ: ' + (hp.ok ? ('7日の訪問者 ' + hp.totals.u7 + '人 / 表示 ' + hp.totals.v7 + '回') : ('読めません（' + hp.error + (hp.message ? '：' + hp.message : '') + '）'))
  ].join('\n'));
}

// 毎週日曜 4時台に Instagram のトークンを延ばす
function setupSnsTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'refreshIgStatsToken') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('refreshIgStatsToken').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(4).create();
  console.log('refreshIgStatsToken を毎週日曜 4時台に設定しました');
  setupSnsSnapshotTrigger();
}

// 毎朝 6時台に Instagram の記録を1行残す（フォロワーの推移・投稿の伸び）
function setupSnsSnapshotTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'snsDailySnapshot') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('snsDailySnapshot').timeBased().everyDays(1).atHour(6).create();
  console.log('snsDailySnapshot を毎朝 6時台に設定しました');
}
