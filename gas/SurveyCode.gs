/**
 * 競技者数の集約API（各団体の提出ページ koushin.html の受け口）
 *
 * 【役割】
 *  - 団体ごとの専用URL（koushin.html?k=トークン）からの問い合わせに団体名を返す（doGet action=org）
 *  - 提出されたチームごとの人数を「提出データ」に追記し、「団体一覧」の提出状況を更新する（doPost action=submitSurvey）
 *  - メニュー「競技者数の集約」から、シート準備・トークン発行・最新の提出の統合を行う
 *
 * 個人情報: 提出ページはチーム名・市区町村・人数・活動場所・HPだけを送る（選手名簿の氏名などは送らない）。
 *           受け取るのはそれに加えて、提出した担当者の名前と連絡先メールのみ。
 *
 * 【セットアップ】（詳しくは docs/SURVEY.md）
 *  1. 新しいGoogleスプレッドシートを作る（例:「2026年度 競技者数 集約」）
 *  2. 拡張機能 → Apps Script に、このファイルを丸ごと貼り付けて保存
 *  3. 下の「設定」を確認（PAGE_URL / BASE_DATE / DEADLINE / TEAMS_WEBHOOK_URL）
 *  4. スプレッドシートを開き直し、メニュー「競技者数の集約 → シートを準備する」
 *  5. 「団体一覧」に団体名と照合キーを入れ、「トークンを発行して専用URLを作る」
 *  6. デプロイ → 新しいデプロイ → 種類「ウェブアプリ」/ 実行ユーザー「自分」/ アクセス「全員」→ デプロイ
 *     → 発行された /exec URL を config.js の SURVEY_GAS_URL に設定
 */

// ═══ 設定 ═══
const SURVEY_YEAR = 2026;
const PAGE_URL = 'https://map.saitamabaseball.com/koushin.html';
const BASE_DATE = '';          // 例: '2026年4月1日'（空なら提出ページは「案内に記載の基準日」と表示）
const DEADLINE = '';           // 例: '2027年1月31日（日）'（空なら表示しない）
const TEAMS_WEBHOOK_URL = '';  // 提出があったらTeamsに通知（空なら通知しない）

const ORG_SHEET = '団体一覧';
const LOG_SHEET = '提出ログ';
const DATA_SHEET = '提出データ';
const DROP_SHEET = '登録なし申告';
const LATEST_SHEET = '最新の提出（統合）';

const ORG_HEADERS = ['団体名', '照合キー（チームマップの所属名の一部・カンマ区切り）', 'トークン', '専用URL', '状態',
  '最終提出日時', '提出回数', 'チーム数', '男子', '女子', '合計', '最新の受付番号', 'メモ', '読み取り方の記憶（自動・編集しない）'];
const FORMAT_COL = 14;          // 団体一覧の「読み取り方の記憶」列
const FORMAT_ROLES = ['skip', 'team', 'city', 'addr', 'male', 'female', 'total', 'mgr', 'gender', 'person', 'place', 'hp'];
const LOG_HEADERS = ['受付番号', '受付日時', '団体名', '担当者名', '連絡先メール', '事務局への連絡', 'チーム数', '男子', '女子', '合計',
  '継続', '新規', '要確認の行', '登録なし申告', '元ファイル', '読み取り形式'];
const DATA_HEADERS = ['受付番号', '受付日時', '団体名', 'チーム名', '市区町村', '男子', '女子', '合計', 'マネージャー',
  '活動場所', 'ホームページ', '区分', '前年度のチーム名', '前年度の人数', '確認事項'];
const DROP_HEADERS = ['受付番号', '受付日時', '団体名', 'チーム名', '市区町村', '前年度の人数'];

const MAX_TEAMS = 3000;

// ═══ Webアプリ ═══
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'org') {
      const o = findOrg_(p.k);
      if (!o) return json_({ ok: false, error: 'URLが正しくありません' });
      return json_({
        ok: true, year: SURVEY_YEAR, baseDate: BASE_DATE, deadline: DEADLINE,
        org: { name: o.name, keys: o.keys, lastSubmitted: o.last, teamCount: o.teamCount, formats: o.formats }
      });
    }
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.action === 'submitSurvey') return json_(submitSurvey_(d));
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ═══ 提出の受付 ═══
function submitSurvey_(d) {
  const o = findOrg_(d.k);
  if (!o) return { ok: false, error: 'URLが正しくありません' };
  const teams = Array.isArray(d.teams) ? d.teams : [];
  if (!teams.length) return { ok: false, error: 'チームが1件もありません' };
  if (teams.length > MAX_TEAMS) return { ok: false, error: 'チーム数が多すぎます' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = new Date();
    const at = Utilities.formatDate(now, 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss');
    const id = Utilities.formatDate(now, 'Asia/Tokyo', 'MMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);

    let sm = 0, sf = 0, st = 0, cont = 0, chk = 0;
    const rows = teams.map(function (t) {
      const male = int_(t.male), female = int_(t.female), mgr = int_(t.mgr);
      const total = (male === '' && female === '') ? int_(t.total) : (Number(male) || 0) + (Number(female) || 0);
      sm += Number(male) || 0; sf += Number(female) || 0; st += Number(total) || 0;
      if (t.status === '継続') cont++;
      if (str_(t.checks)) chk++;
      return [id, at, o.name, str_(t.name), str_(t.city), male, female, total, mgr,
        str_(t.place), str_(t.hp), t.status === '継続' ? '継続' : '新規', str_(t.prevName), int_(t.prevTotal), str_(t.checks, 500)];
    });
    appendRows_(sheet_(ss, DATA_SHEET, DATA_HEADERS), rows);

    const dropped = (Array.isArray(d.dropped) ? d.dropped : []).slice(0, MAX_TEAMS)
      .map(function (p) { return [id, at, o.name, str_(p.name), str_(p.city), int_(p.prevTotal)]; });
    if (dropped.length) appendRows_(sheet_(ss, DROP_SHEET, DROP_HEADERS), dropped);

    const rep = d.rep || {}, src = d.source || {};
    appendRows_(sheet_(ss, LOG_SHEET, LOG_HEADERS), [[id, at, o.name, str_(rep.name), str_(rep.email), str_(d.note, 2000),
      teams.length, sm, sf, st, cont, teams.length - cont, chk, dropped.length, str_(src.file), src.mode === 'roster' ? '選手名簿' : '人数表']]);

    // 団体一覧の提出状況
    const os = ss.getSheetByName(ORG_SHEET);
    const count = (Number(os.getRange(o.row, 7).getValue()) || 0) + 1;
    os.getRange(o.row, 5, 1, 8).setValues([[count > 1 ? '提出済み（' + count + '回）' : '提出済み', at, count, teams.length, sm, sf, st, id]]);
    saveFormat_(os, o, d.format);

    notify_(o.name, rep.name, teams.length, st, chk, id);
    return { ok: true, id: id, receivedAt: at };
  } finally {
    lock.releaseLock();
  }
}

// スプレッドシートの数式として解釈されないようにする
function str_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max || 200);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function int_(v) {
  if (v === null || v === undefined || v === '') return '';
  const n = Math.floor(Number(v));
  return isFinite(n) && n >= 0 && n < 100000 ? n : '';
}

// 団体の表の読み取り方（見出しの文字→列の意味）を最新5件まで覚える。次回、同じ見出しの表に自動で当てはめる
function saveFormat_(os, o, f) {
  if (!f || typeof f !== 'object' || !f.map || typeof f.map !== 'object') return;
  const map = {};
  Object.keys(f.map).slice(0, 80).forEach(function (h) {
    const k = String(h).slice(0, 60), r = String(f.map[h]);
    if (k && FORMAT_ROLES.indexOf(r) >= 0) map[k] = r;
  });
  if (!Object.keys(map).length) return;
  const clean = { sig: String(f.sig || '').slice(0, 2000), mode: f.mode === 'roster' ? 'roster' : 'table', map: map, at: Date.now() };
  const list = [clean].concat((o.formats || []).filter(function (x) { return x && x.sig !== clean.sig; })).slice(0, 5);
  let json = JSON.stringify(list);
  while (json.length > 40000 && list.length > 1) { list.pop(); json = JSON.stringify(list); }
  os.getRange(o.row, FORMAT_COL).setValue(json);
}

function appendRows_(sh, rows) {
  if (!rows.length) return;
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}

function sheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#eef2f8');
    sh.setFrozenRows(1);
  }
  return sh;
}

function findOrg_(token) {
  token = String(token || '').trim();
  if (!token) return null;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ORG_SHEET);
  if (!sh || sh.getLastRow() < 2) return null;
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, ORG_HEADERS.length).getValues();
  for (let i = 0; i < v.length; i++) {
    if (String(v[i][2]).trim() === token && String(v[i][0]).trim()) {
      const last = v[i][5] instanceof Date ? Utilities.formatDate(v[i][5], 'Asia/Tokyo', 'yyyy/MM/dd HH:mm') : String(v[i][5] || '');
      let formats = [];
      try { formats = JSON.parse(String(v[i][FORMAT_COL - 1] || '[]')); } catch (e) { formats = []; }
      return {
        row: i + 2, name: String(v[i][0]).trim(),
        keys: String(v[i][1] || '').split(/[,、，]/).map(function (s) { return s.trim(); }).filter(String),
        last: last, teamCount: v[i][7] || 0, formats: Array.isArray(formats) ? formats : []
      };
    }
  }
  return null;
}

function notify_(org, rep, n, total, chk, id) {
  if (!TEAMS_WEBHOOK_URL) return;
  try {
    UrlFetchApp.fetch(TEAMS_WEBHOOK_URL, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ text: '【競技者数の提出】' + org + '（' + (rep || '担当者名なし') + '）: ' + n + 'チーム・' + total + '人' + (chk ? '／要確認 ' + chk + '行' : '') + '　受付番号 ' + id })
    });
  } catch (e) { /* 通知の失敗で受付を止めない */ }
}

// ═══ メニュー ═══
function onOpen() {
  SpreadsheetApp.getUi().createMenu('競技者数の集約')
    .addItem('シートを準備する', 'setupSheets')
    .addItem('トークンを発行して専用URLを作る', 'issueTokens')
    .addSeparator()
    .addItem('最新の提出を統合シートにまとめる', 'buildLatest')
    .addToUi();
}

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const os = sheet_(ss, ORG_SHEET, ORG_HEADERS);
  if (os.getLastRow() < 2) {
    // 2025年度の所属名（チームマップ）に合わせた初期値。団体名・照合キーは実際に合わせて直す
    const init = [
      ['埼玉県野球連盟（一般）', '埼玉県野球連盟（一般）'],
      ['埼玉県野球連盟（学童）', '学童'],
      ['埼玉県スポーツ少年団野球部会', 'スポーツ少年団, スポ少'],
      ['埼玉県中学校体育連盟野球専門部', '中学校体育連盟'],
      ['埼玉県高等学校野球連盟', '高等学校野球連盟'],
      ['全日本女子野球連盟 埼玉県支部', '女子野球連盟'],
      ['埼玉県野球協会', '埼玉県野球協会'],
      ['ボーイズリーグ 埼玉県支部', 'ボーイズリーグ'],
      ['リトルシニア関東連盟 北関東支部', 'リトルシニア'],
      ['全日本少年硬式野球連盟（ヤング）', 'ヤング'],
      ['日本ポニーベースボール協会 関東連盟', 'ポニー'],
      ['埼玉県内の大学（野球協議会加盟）', '大学']
    ].map(function (r) { return [r[0], r[1], '', '', '未提出', '', 0, '', '', '', '', '', '', '']; });
    os.getRange(2, 1, init.length, ORG_HEADERS.length).setValues(init);
  }
  os.setColumnWidth(1, 240); os.setColumnWidth(2, 260); os.setColumnWidth(4, 360);
  sheet_(ss, LOG_SHEET, LOG_HEADERS);
  sheet_(ss, DATA_SHEET, DATA_HEADERS);
  sheet_(ss, DROP_SHEET, DROP_HEADERS);
  SpreadsheetApp.getUi().alert('シートを準備しました。「団体一覧」の団体名と照合キーを確認してから、「トークンを発行して専用URLを作る」を実行してください。');
}

function issueTokens() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ORG_SHEET);
  if (!sh || sh.getLastRow() < 2) { SpreadsheetApp.getUi().alert('先に「シートを準備する」を実行してください。'); return; }
  const n = sh.getLastRow() - 1;
  const v = sh.getRange(2, 1, n, 4).getValues();
  let made = 0;
  v.forEach(function (r) {
    if (!String(r[0]).trim()) return;
    if (!String(r[2]).trim()) { r[2] = Utilities.getUuid().replace(/-/g, '').slice(0, 20); made++; }
    r[3] = PAGE_URL + '?k=' + r[2];
  });
  sh.getRange(2, 1, n, 4).setValues(v);
  SpreadsheetApp.getUi().alert(made + '団体にトークンを発行しました。「専用URL」列のURLを、それぞれの団体の代表者だけにお送りください（URLを知っている人は誰でも提出できます）。');
}

// 団体ごとに最新の提出だけを残した統合表を作る（チームマップのデータ更新に使う）
function buildLatest() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ds = ss.getSheetByName(DATA_SHEET), os = ss.getSheetByName(ORG_SHEET);
  if (!ds || ds.getLastRow() < 2) { SpreadsheetApp.getUi().alert('まだ提出がありません。'); return; }
  const latest = {};
  os.getRange(2, 1, os.getLastRow() - 1, ORG_HEADERS.length).getValues().forEach(function (r) {
    if (r[0] && r[11]) latest[String(r[0]).trim()] = String(r[11]);
  });
  const rows = ds.getRange(2, 1, ds.getLastRow() - 1, DATA_HEADERS.length).getValues()
    .filter(function (r) { return latest[String(r[2]).trim()] === String(r[0]); });
  let ls = ss.getSheetByName(LATEST_SHEET);
  if (ls) ls.clear(); else ls = ss.insertSheet(LATEST_SHEET);
  ls.getRange(1, 1, 1, DATA_HEADERS.length).setValues([DATA_HEADERS]).setFontWeight('bold').setBackground('#eef2f8');
  ls.setFrozenRows(1);
  if (rows.length) ls.getRange(2, 1, rows.length, DATA_HEADERS.length).setValues(rows);
  const orgs = Object.keys(latest).length;
  SpreadsheetApp.getUi().alert(orgs + '団体・' + rows.length + 'チームを「' + LATEST_SHEET + '」にまとめました。');
}
