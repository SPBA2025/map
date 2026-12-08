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
 *   4. setupSnsTriggers を実行 → 毎週日曜の朝に Instagram のトークンを延ばす
 *   5. TeamCode.gs の doGet / doPost に sns / xEntry の受け口があることを確かめ、「新バージョン」でデプロイ
 */

var SNS_CACHE_KEY = 'sns_summary_v1';
var SNS_CACHE_SEC = 3600;
var IG_STATS_API  = 'https://graph.instagram.com/v23.0';
var X_SHEET_NAME  = 'X記録';
var X_HEADERS     = ['記録日時', '週の終わり', 'フォロワー', '表示回数', '反応', 'メモ', '記録した人'];
var SNS_DAY_MS    = 86400000;

function snsSummary_(opt) {
  opt = opt || {};
  var cache = CacheService.getScriptCache();
  if (!opt.fresh) {
    var hit = cache.get(SNS_CACHE_KEY);
    if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  }
  var out = { ok: true, updated: new Date().toISOString(), ig: igStats_(), x: xStats_(), hp: hpStats_() };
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
  var sets = ['reach,views,saved,shares,total_interactions', 'reach,saved,shares', 'reach'];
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
    var me = igGet_('me', { fields: 'username,followers_count,media_count', access_token: tok });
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
    var media = igGet_('me/media', { fields: 'id,caption,media_product_type,media_type,permalink,timestamp,like_count,comments_count', limit: 12, access_token: tok }).data || [];
    var posts = media.map(function (m) {
      var ins = igPostInsights_(m.id, tok);
      var cap = String(m.caption || '').replace(/\s+/g, ' ').trim();
      return {
        date: igDay_(new Date(m.timestamp), tz),
        cap: cap.length > 48 ? cap.slice(0, 48) + '…' : cap,
        type: (m.media_product_type === 'REELS') ? 'リール' : (m.media_type === 'CAROUSEL_ALBUM' ? '複数枚' : (m.media_type === 'VIDEO' ? '動画' : '画像')),
        url: m.permalink,
        likes: m.like_count, comments: m.comments_count,
        reach: ins.reach, views: ins.views, saves: ins.saved, shares: ins.shares
      };
    });
    return {
      ok: true, username: me.username, followers: me.followers_count, media: me.media_count,
      newF7: newF7, newF30: newF30, t7: t7, t7p: t7p, t30: t30, daily: dailyArr, posts: posts,
      tokenAt: props.getProperty('IG_STATS_TOKEN_AT') || ''
    };
  } catch (err) {
    var msg = String(err && err.message || err);
    return { ok: false, error: (err && err.igCode === 190) ? 'token_expired' : 'api', message: msg.slice(0, 200) };
  }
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
    var chAgg = {};
    ga_run_(prop, {
      dateRanges: [{ startDate: '30daysAgo', endDate: 'yesterday' }],
      dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'activeUsers' }]
    }).forEach(function (r) { var n = GA_CHANNEL_LABELS[r.d[0]] || r.d[0]; chAgg[n] = (chAgg[n] || 0) + r.m[0]; });
    return {
      ok: true, totals: { u7: c[0], v7: c[1], u7p: p[0], v7p: p[1], u30: m[0], v30: m[1] },
      daily: daily, pages: pages, channels: ga_top_(chAgg, 6, 'その他')
    };
  } catch (err) {
    var msg = String(err && err.message || err);
    return { ok: false, error: /permission|PERMISSION_DENIED|403/i.test(msg) ? 'permission' : 'api', message: msg.slice(0, 200) };
  }
}

// ═══ エディタから実行する ═══
function testSnsStats() {
  var s = snsSummary_({ fresh: true });
  var ig = s.ig, x = s.x, hp = s.hp;
  console.log([
    'Instagram: ' + (ig.ok ? ('@' + ig.username + ' フォロワー ' + ig.followers + '人 / 7日の表示 ' + ((ig.t7 || {}).views || '-') + ' / 投稿 ' + (ig.posts || []).length + '件') : ('読めません（' + ig.error + (ig.message ? '：' + ig.message : '') + '）')),
    'X: ' + (x.ok ? ('記録 ' + x.weeks.length + '週') : ('読めません（' + x.error + '）')),
    'ホームページ: ' + (hp.ok ? ('7日の訪問者 ' + hp.totals.u7 + '人 / 表示 ' + hp.totals.v7 + '回') : ('読めません（' + hp.error + (hp.message ? '：' + hp.message : '') + '）'))
  ].join('\n'));
}

// 毎週日曜 4時台に Instagram のトークンを延ばす
function setupSnsTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'refreshIgStatsToken') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('refreshIgStatsToken').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(4).create();
  console.log('refreshIgStatsToken を毎週日曜 4時台に設定しました');
}
