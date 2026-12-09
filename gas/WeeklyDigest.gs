/**
 * 埼玉県野球マップ 週1回のまとめを Teams に送る — WeeklyDigest.gs
 *
 * 承認ページの GAS（TeamCode.gs + Analytics.gs と同じプロジェクト）に追加するファイル。
 * 毎週月曜の朝に、承認待ちの件数・7日以上待っているもの・マップの見られ方（直近7日）・
 * 検索で見つからなかったことばを1枚のカードにまとめ、TeamCode.gs の TEAMS_WEBHOOK_URL に送る。
 * 承認ページ（shonin.html）の「今週」タブと同じ数字。
 *
 * 【セットアップ】
 *   1. このファイルを追加して保存
 *   2. previewWeeklyDigest を実行 → 実行ログに送る内容が出る（Teams には送らない）
 *   3. setupWeeklyDigestTrigger を実行 → 毎週月曜 8時台に weeklyDigest が動く
 *   止めるときは removeWeeklyDigestTrigger を実行
 *
 * 公園の承認待ちは、公園の GAS（Code.gs）の adminList を同じ合言葉で読む（合言葉は公園・チーム共通）。
 */

var DIGEST_PARK_GAS_URL = 'https://script.google.com/macros/s/AKfycbyBqycA_v8614sI_4vWtqniSlValz6q-3BtfF-5iXyCKTeB3oScXR4RcRNR7ZYbQjFi/exec';
var DIGEST_PAGE_URL     = 'https://map.saitamabaseball.com/shonin.html';
var DIGEST_WAIT_DAYS    = 7;
var DIGEST_DAY_MS       = 86400000;
var DIGEST_SHOW_X       = false; // X は手入力のため当面まとめに出さない

// 送る内容を作る（送らない）
function buildWeeklyDigest_() {
  var now = Date.now();
  var d = { now: now, errors: [] };

  // 公園の承認待ち（公園 GAS）
  try {
    var res = UrlFetchApp.fetch(DIGEST_PARK_GAS_URL + '?action=adminList&token=' + encodeURIComponent(APPROVE_TOKEN), { muteHttpExceptions: true, followRedirects: true });
    var j = JSON.parse(res.getContentText());
    if (j && j.ok !== false && j.items) {
      d.park = j.items.length;
      d.parkOld = j.items.filter(function (p) {
        var ts = (p.tsList || []).map(Number).filter(function (n) { return n > 0; });
        return ts.length && (now - Math.min.apply(null, ts)) >= DIGEST_WAIT_DAYS * DIGEST_DAY_MS;
      }).length;
    } else d.errors.push('公園の承認待ち');
  } catch (e) { d.errors.push('公園の承認待ち'); }

  // チームの承認待ち（このプロジェクト）
  try {
    var items = adminTeamList_();
    d.team = items.length;
    d.teamAuto = items.filter(function (p) { return isAutoSurvey_(p.submitter); }).length;
    d.teamOld = items.filter(function (p) { var t = Number(p.ts); return t && (now - t) >= DIGEST_WAIT_DAYS * DIGEST_DAY_MS; }).length;
  } catch (e) { d.errors.push('チームの承認待ち'); }

  // チームのこの7日の承認・却下
  try {
    var h = adminTeamHistory_();
    var from = now - 7 * DIGEST_DAY_MS;
    d.teamApproved = (h.approved || []).filter(function (x) { return Number(x.when) >= from; }).length;
    d.teamRejected = (h.rejected || []).filter(function (x) { return Number(x.rejectedAt) >= from; }).length;
  } catch (e) { /* 無くても送る */ }

  // マップの見られ方（GA4・直近7日）
  try {
    var ga = (typeof analytics_ === 'function') ? analytics_({}) : null;
    if (ga && ga.ok !== false && ga.totals) {
      d.u7 = ga.totals.u7; d.u7p = ga.totals.u7p; d.v7 = ga.totals.v7; d.v7p = ga.totals.v7p;
      var g = ga.growth || {};
      d.misses = (g.misses || []).slice(0, 3);
    } else d.errors.push('アクセスの数字');
  } catch (e) { d.errors.push('アクセスの数字'); }

  // SNS・ホームページ（SnsStats.gs があるときだけ）
  try {
    if (typeof snsSummary_ === 'function') {
      var s = snsSummary_({});
      if (s.ig && s.ig.ok) d.ig = { f: s.ig.followers, nf: s.ig.newF7, v: (s.ig.t7 || {}).views, vp: (s.ig.t7p || {}).views };
      if (s.x && s.x.ok && s.x.weeks && s.x.weeks.length) d.xw = s.x.weeks;
      if (s.hp && s.hp.ok) d.hp = s.hp.totals;
    }
  } catch (e) { /* 無くても送る */ }
  return d;
}

function digestDiff_(cur, prev, unit) {
  cur = Number(cur) || 0; prev = Number(prev) || 0;
  if (!prev) return '';
  var dd = cur - prev;
  var pct = Math.round(dd / prev * 100);
  return '（前の7日より ' + (dd > 0 ? '+' : '') + dd + unit + '・' + (pct > 0 ? '+' : '') + pct + '%）';
}

function digestFacts_(d) {
  var facts = [];
  if (d.park != null) facts.push({ title: '公園の承認待ち', value: d.park + '件' + (d.parkOld ? '（うち' + d.parkOld + '件が' + DIGEST_WAIT_DAYS + '日以上）' : '') });
  if (d.team != null) facts.push({ title: 'チームの承認待ち', value: d.team + '件' + (d.team ? '（人から' + (d.team - d.teamAuto) + '件・自動調査' + d.teamAuto + '件）' : '') + (d.teamOld ? ' うち' + d.teamOld + '件が' + DIGEST_WAIT_DAYS + '日以上' : '') });
  if (d.teamApproved != null) facts.push({ title: 'この7日（チーム）', value: '承認' + d.teamApproved + '件・却下' + d.teamRejected + '件' });
  if (d.u7 != null) {
    facts.push({ title: 'マップの訪問者（7日）', value: d.u7 + '人' + digestDiff_(d.u7, d.u7p, '人') });
    facts.push({ title: 'ページの表示（7日）', value: d.v7 + '回' + digestDiff_(d.v7, d.v7p, '回') });
  }
  if (d.ig) facts.push({ title: 'Instagram', value: 'フォロワー ' + d.ig.f + '人（7日で+' + (d.ig.nf || 0) + '人）・表示 ' + (d.ig.v == null ? '-' : d.ig.v + '回' + digestDiff_(d.ig.v, d.ig.vp, '回')) });
  if (!DIGEST_SHOW_X) { /* X は自動で取れないので当面出さない */ }
  else if (d.xw) facts.push({ title: 'X', value: 'フォロワー ' + (d.xw[0].f == null ? '-' : d.xw[0].f + '人') + '・表示 ' + (d.xw[0].imp == null ? '-' : d.xw[0].imp + '回') + '（' + d.xw[0].w.slice(5).replace('-', '/') + 'までの週）' });
  else if (typeof snsSummary_ === 'function') facts.push({ title: 'X', value: '今週の数字が未入力です（承認ページの SNS・HP タブから）' });
  if (d.hp) facts.push({ title: 'ホームページ（7日）', value: '訪問者 ' + d.hp.u7 + '人' + digestDiff_(d.hp.u7, d.hp.u7p, '人') + '・表示 ' + d.hp.v7 + '回' });
  if (d.misses && d.misses.length) facts.push({ title: '見つからなかった検索', value: d.misses.map(function (m) { return m.n + '（' + m.x + '回）'; }).join('、') });
  return facts;
}

// Teams に送るカード
function weeklyDigestPayload_(d) {
  var tz = Session.getScriptTimeZone() || 'Asia/Tokyo';
  var range = Utilities.formatDate(new Date(d.now - 7 * DIGEST_DAY_MS), tz, 'M/d') + '〜' + Utilities.formatDate(new Date(d.now), tz, 'M/d');
  var body = [
    { type: 'TextBlock', text: '埼玉県野球マップ 今週のまとめ（' + range + '）', weight: 'Bolder', size: 'Medium', wrap: true },
    { type: 'FactSet', facts: digestFacts_(d) }
  ];
  if (d.errors.length) body.push({ type: 'TextBlock', text: '読めなかった項目：' + d.errors.join('、'), isSubtle: true, wrap: true, size: 'Small' });
  body.push({ type: 'TextBlock', text: '[事務局デスクを開く（今週タブ）](' + DIGEST_PAGE_URL + ')', wrap: true, weight: 'Bolder', color: 'Accent', spacing: 'Medium' });
  return {
    type: 'message',
    attachments: [{
      contentType: 'application/vnd.microsoft.card.adaptive',
      content: { type: 'AdaptiveCard', $schema: 'http://adaptivecards.io/schemas/adaptive-card.json', version: '1.4', body: body }
    }]
  };
}

// 定期実行の本体（月曜の朝）
function weeklyDigest() {
  if (!TEAMS_WEBHOOK_URL) { console.warn('TEAMS_WEBHOOK_URL が空のため送りません'); return; }
  var d = buildWeeklyDigest_();
  var res = UrlFetchApp.fetch(TEAMS_WEBHOOK_URL, { method: 'post', contentType: 'application/json', payload: JSON.stringify(weeklyDigestPayload_(d)), muteHttpExceptions: true });
  console.log('weeklyDigest: HTTP ' + res.getResponseCode());
}

// 送る内容を実行ログに出すだけ（Teams には送らない）
function previewWeeklyDigest() {
  var d = buildWeeklyDigest_();
  var lines = digestFacts_(d).map(function (f) { return '・' + f.title + '：' + f.value; });
  if (d.errors.length) lines.push('（読めなかった項目：' + d.errors.join('、') + '）');
  console.log('今週のまとめ（送る内容の確認・送信はしていません）\n' + lines.join('\n'));
}

// 毎週月曜 8時台に weeklyDigest を動かす（同じトリガーが既にあれば作り直す）
function setupWeeklyDigestTrigger() {
  removeWeeklyDigestTrigger();
  ScriptApp.newTrigger('weeklyDigest').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(8).create();
  console.log('weeklyDigest を毎週月曜 8時台に設定しました');
}

function removeWeeklyDigestTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'weeklyDigest') ScriptApp.deleteTrigger(t); });
}
