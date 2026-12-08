/**
 * チームマップ「チームの新着投稿」（Instagram）
 *
 * 【役割】マップに登録されている各チームの Instagram について、最新の公開投稿を定期的に確認し、
 *  action=igFeed で配信する（js/ig-feed.js が地図右下のカードと「近くのチーム」パネルに表示）。
 *  投稿の画像や本文はこのシートに要約（本文の冒頭・サムネイルURL）だけ置き、マップではタップで Instagram の元の投稿を開く。
 *
 * 【仕組み】Instagram Graph API の Business Discovery を使う。
 *  協議会の Instagram プロアカウントのトークンで、他のプロアカウント（ビジネス/クリエイター）の公開投稿を読める。
 *  チームのアカウントが個人アカウントの場合は読めない（シートの「状態」が「対象外」になる）。
 *
 * 【セットアップ】docs/INSTAGRAM_FEED.md を参照。要点:
 *  1. このファイルを TeamCode.gs と同じ Apps Script プロジェクトに追加する（ファイル → 新規 → スクリプト）
 *  2. プロジェクトの設定 → スクリプト プロパティに次を保存する（値は公開リポジトリやチャットに書かない）
 *       IG_ACCESS_TOKEN  … 協議会の Instagram プロアカウントにつながったアクセストークン
 *       IG_USER_ID       … 協議会の Instagram ビジネスアカウントID（数字）
 *       IG_GRAPH_VERSION … 例 v24.0（Meta の最新版。省略時は下の既定値）
 *  3. エディタで igTest を実行して1件取れることを確認 → setupIgFeedTrigger を1回実行（1時間ごとの自動確認を設定）
 *  4. ウェブアプリを「新しいバージョン」で再デプロイ（URLは変わらない）
 */

// ═══ 設定 ═══
const IG_SHEET            = 'IG新着';
const IG_TEAMS_DATA_URL   = 'https://map.saitamabaseball.com/data/teams-data.js'; // チームの土台データ
const IG_BATCH            = 40;   // 1回（1時間）に確認するアカウント数。API上限（1時間あたり約200回）に余裕を持たせる
const IG_FEED_DAYS        = 30;   // 何日前までの投稿を配信するか
const IG_FEED_MAX         = 200;  // 配信する最大件数
const IG_DEFAULT_VERSION  = 'v24.0';
const IG_HEADERS = ['ユーザー名', 'チーム名', '市区町村', 'カテゴリ', '状態', '最終確認',
                    '投稿ID', '投稿日時', '種類', '本文（冒頭）', '投稿URL', 'サムネイル', 'エラー'];
const IG_STATE = { OK: 'OK', NOT_PRO: '対象外（個人アカウント等）', NO_POST: '投稿なし', ERROR: 'エラー', NEW: '未確認', EXCLUDED: '除外' };
// 「除外」: チームから掲載を断られたときに事務局が手で状態をこう書き換える。以後は確認も配信もしない

function igProps_() {
  const p = PropertiesService.getScriptProperties();
  return {
    token: p.getProperty('IG_ACCESS_TOKEN') || '',
    userId: p.getProperty('IG_USER_ID') || '',
    ver: p.getProperty('IG_GRAPH_VERSION') || IG_DEFAULT_VERSION,
  };
}

// Instagram のURL → ユーザー名（プロフィールURL以外は空）
function igUsername_(url) {
  const m = String(url || '').match(/instagram\.com\/([A-Za-z0-9._]{1,30})\/?(?:[?#].*)?$/);
  if (!m) return '';
  const u = m[1].toLowerCase();
  return ['p', 'reel', 'reels', 'stories', 'explore', 'accounts'].indexOf(u) >= 0 ? '' : u;
}

function igSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(IG_SHEET);
  if (!sh) {
    sh = ss.insertSheet(IG_SHEET);
    sh.getRange(1, 1, 1, IG_HEADERS.length).setValues([IG_HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

// マップのチーム一覧（土台＋承認済み差分）から Instagram を持つチームを集め、シートに足りない行を追加する
function igSyncAccounts_() {
  const res = UrlFetchApp.fetch(IG_TEAMS_DATA_URL, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('teams-data.js を取得できません: ' + res.getResponseCode());
  const teams = new Function('window', res.getContentText() + '\n;return window.TEAM_DATA_RAW;')({}) || [];
  const byKey = {};
  teams.forEach(t => { byKey[teamKey_(t.name, t.city)] = { name: t.name, city: t.city, cat: t.cat, ig: t.ig }; });
  // 承認済み差分（TeamCode.gs）を重ねる
  try {
    (getTeamOverrides().overrides || []).forEach(o => {
      const k = o.key || teamKey_(o.name, o.city);
      const base = byKey[k] || { name: o.name, city: o.city, cat: o.cat || 'club' };
      if (o.ig) base.ig = o.ig;
      byKey[k] = base;
    });
  } catch (e) { /* 差分シートがなくても続ける */ }

  const sh = igSheet_();
  const data = sh.getDataRange().getValues();
  const have = {};
  for (let i = 1; i < data.length; i++) have[String(data[i][0]).toLowerCase()] = i + 1;
  const add = [];
  Object.keys(byKey).forEach(k => {
    const t = byKey[k];
    const u = igUsername_(t.ig);
    if (!u || have[u]) return;
    have[u] = -1;
    add.push([u, t.name, t.city, t.cat || '', IG_STATE.NEW, '', '', '', '', '', '', '', '']);
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, IG_HEADERS.length).setValues(add);
  return add.length;
}

// 1アカウントの最新投稿を取得
function igFetchLatest_(username, props) {
  const fields = 'business_discovery.username(' + username + '){username,media.limit(1){id,caption,media_type,permalink,timestamp,media_url,thumbnail_url}}';
  const url = 'https://graph.facebook.com/' + props.ver + '/' + encodeURIComponent(props.userId) +
              '?fields=' + encodeURIComponent(fields) + '&access_token=' + encodeURIComponent(props.token);
  const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  let body = {};
  try { body = JSON.parse(res.getContentText()); } catch (e) {}
  if (res.getResponseCode() === 200 && body.business_discovery) {
    const m = (body.business_discovery.media && body.business_discovery.media.data || [])[0];
    if (!m) return { state: IG_STATE.NO_POST };
    return { state: IG_STATE.OK, post: m };
  }
  const err = body.error || {};
  const code = Number(err.code);
  if (code === 190 || code === 102) return { fatal: true, message: 'トークンが無効か期限切れです（' + (err.message || code) + '）' };
  if ([4, 17, 32, 613, 80002].indexOf(code) >= 0) return { fatal: true, message: 'APIの利用回数の上限に達しました（次回に続きから確認します）' };
  // 個人アカウント・存在しないユーザー名などは「対象外」。それ以外のパラメータ誤りは「エラー」のまま残す
  //（項目名の誤りなどで全アカウントが対象外扱いになり、7日間確認されなくなるのを防ぐ）
  const msg = String(err.message || '');
  if (code === 110 || (code === 100 && /cannot be found|not found|invalid user|business|professional/i.test(msg))) {
    return { state: IG_STATE.NOT_PRO, message: msg.slice(0, 200) };
  }
  return { state: IG_STATE.ERROR, message: (err.message || ('HTTP ' + res.getResponseCode())).slice(0, 200) };
}

// 1時間ごとのトリガーから呼ぶ: 確認が古いアカウントから IG_BATCH 件を確認してシートを更新
function igRefresh() {
  const props = igProps_();
  if (!props.token || !props.userId) { Logger.log('IG_ACCESS_TOKEN / IG_USER_ID が未設定です'); return; }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    // 1日1回、チーム一覧から新しいアカウントを取り込む
    const sp = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd');
    if (sp.getProperty('IG_LAST_SYNC') !== today) {
      igSyncAccounts_();
      sp.setProperty('IG_LAST_SYNC', today);
    }
    const sh = igSheet_();
    const data = sh.getDataRange().getValues();
    const rows = [];
    for (let i = 1; i < data.length; i++) {
      if (!data[i][0]) continue;
      if (data[i][4] === IG_STATE.EXCLUDED) continue;
      // 対象外のアカウントは7日に1回だけ確認し直す（プロアカウントに切り替わったら拾うため）
      const last = _tms(data[i][5]);
      if (data[i][4] === IG_STATE.NOT_PRO && !isNaN(last) && Date.now() - last < 7 * 86400000) continue;
      rows.push({ r: i + 1, u: String(data[i][0]), last: isNaN(last) ? 0 : last });
    }
    rows.sort((a, b) => a.last - b.last);
    let fatal = '';
    rows.slice(0, IG_BATCH).forEach(x => {
      if (fatal) return;
      const got = igFetchLatest_(x.u, props);
      if (got.fatal) { fatal = got.message; return; }
      const now = new Date();
      const rowVals = sh.getRange(x.r, 1, 1, IG_HEADERS.length).getValues()[0];
      rowVals[4] = got.state; rowVals[5] = now; rowVals[12] = got.message || '';
      if (got.post) {
        const p = got.post;
        rowVals[6] = p.id || '';
        rowVals[7] = p.timestamp ? new Date(p.timestamp) : '';
        rowVals[8] = p.media_type || '';
        rowVals[9] = String(p.caption || '').replace(/\s+/g, ' ').slice(0, 80);
        rowVals[10] = p.permalink || '';
        rowVals[11] = (p.media_type === 'VIDEO' ? p.thumbnail_url : p.media_url) || '';
      }
      sh.getRange(x.r, 1, 1, IG_HEADERS.length).setValues([rowVals]);
      Utilities.sleep(300);
    });
    sp.setProperty('IG_LAST_RUN', new Date().toISOString());
    sp.setProperty('IG_LAST_ERROR', fatal);
    CacheService.getScriptCache().remove('igFeed');
  } finally {
    lock.releaseLock();
  }
}

// 配信（doGet の action=igFeed から呼ぶ）
function igFeed_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('igFeed');
  if (hit) return JSON.parse(hit);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(IG_SHEET);
  const out = { ok: true, updated: PropertiesService.getScriptProperties().getProperty('IG_LAST_RUN') || null, items: [] };
  if (sh) {
    const data = sh.getDataRange().getValues();
    const since = Date.now() - IG_FEED_DAYS * 86400000;
    for (let i = 1; i < data.length; i++) {
      const r = data[i];
      if (r[4] !== IG_STATE.OK) continue;
      const ts = _tms(r[7]);
      const link = String(r[10] || '');
      if (isNaN(ts) || ts < since || !/^https:\/\/(www\.)?instagram\.com\//.test(link)) continue;
      out.items.push({
        username: String(r[0]), name: String(r[1]), city: String(r[2]), cat: String(r[3]),
        timestamp: new Date(ts).toISOString(), media_type: String(r[8] || ''),
        caption: String(r[9] || ''), permalink: link, thumb: String(r[11] || ''),
      });
    }
    out.items.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
    out.items = out.items.slice(0, IG_FEED_MAX);
  }
  try { cache.put('igFeed', JSON.stringify(out), 600); } catch (e) { /* 大きすぎるときはキャッシュしない */ }
  return out;
}

// 状況の集計（doGet の action=igStatus、承認ページと同じ合言葉が必要）
function igStatus_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(IG_SHEET);
  const sp = PropertiesService.getScriptProperties();
  const count = {};
  if (sh) sh.getDataRange().getValues().slice(1).forEach(r => { if (r[0]) count[r[4] || IG_STATE.NEW] = (count[r[4] || IG_STATE.NEW] || 0) + 1; });
  return { ok: true, counts: count, lastRun: sp.getProperty('IG_LAST_RUN') || null, lastError: sp.getProperty('IG_LAST_ERROR') || '' };
}

// ── エディタから実行する補助関数 ──
function setupIgFeedTrigger() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'igRefresh') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('igRefresh').timeBased().everyHours(1).create();
  Logger.log('igRefresh を1時間ごとに実行するトリガーを設定しました');
}
function igTest() {
  // 接続確認: 協議会自身のアカウント（または任意のプロアカウント）のユーザー名で1件取れるか
  const props = igProps_();
  const u = PropertiesService.getScriptProperties().getProperty('IG_TEST_USERNAME') || 'instagram';
  Logger.log(JSON.stringify(igFetchLatest_(u, props)));
}
