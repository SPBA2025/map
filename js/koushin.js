/**
 * koushin.js — 競技者数の提出ページ（各団体の代表者用）
 *
 * 流れ: 団体の確認（専用URLのトークン）→ 手元のExcel/CSV/貼り付けを読み込む
 *       → 見出し行・列の意味・表の形式（人数表 or 選手名簿）を自動判別
 *       → チームごとに集計し、前年度（teams-data.js）と照合・入力チェック
 *       → 赤い行（エラー）が無くなったら提出（GAS: gas/SurveyCode.gs）
 *
 * 個人情報の扱い: ファイルはブラウザの中だけで読む。選手名簿の氏名などは人数を数えるのに使うだけで、
 *                 送信するのはチーム名・市区町村・人数・活動場所・HP のみ。
 */
(function () {
  'use strict';

  var CFG = window.APP_CONFIG || {};
  var GAS = CFG.SURVEY_GAS_URL || '';
  var YEAR = CFG.SURVEY_YEAR || 2026;
  var PREV_YEAR = YEAR - 1;

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var nk = function (s) { return String(s == null ? '' : s).normalize('NFKC').replace(/ /g, ' ').trim(); };
  var show = function (el, on) { el.classList.toggle('hidden', !on); };
  var note = function (lv, icon, html) { return '<div class="note ' + lv + '"><span class="msi">' + icon + '</span>' + html + '</div>'; };

  // お試しモードの団体（照合キー＝teams-data.js の所属名に含まれる文字列。
  // 「所属名の一部#チーム名の一部」と書くと、その所属のうちチーム名も合うものだけ＝大学など1チームずつ回答する団体）
  var DEMO_ORGS = [
    { name: '埼玉県野球連盟（一般）', keys: ['埼玉県野球連盟（一般）'] },
    { name: '埼玉県野球連盟（学童）', keys: ['学童'] },
    { name: '埼玉県スポーツ少年団野球部会', keys: ['スポーツ少年団', 'スポ少'] },
    { name: '埼玉県中学校体育連盟野球専門部', keys: ['中学校体育連盟'] },
    { name: '埼玉県高等学校野球連盟', keys: ['高等学校野球連盟'] },
    { name: '全日本女子野球連盟 埼玉県支部', keys: ['女子野球連盟'] },
    { name: '埼玉県野球協会', keys: ['埼玉県野球協会'] },
    { name: 'ボーイズリーグ 埼玉県支部', keys: ['ボーイズリーグ'] },
    { name: 'リトルシニア関東連盟 北関東支部', keys: ['リトルシニア'] },
    { name: '全日本少年硬式野球連盟（ヤング）', keys: ['ヤング'] },
    { name: '日本ポニーベースボール協会 関東連盟', keys: ['ポニー'] },
    { name: '東洋大学 硬式野球部', keys: ['大学#東洋大学'] },
    { name: '立正大学 硬式野球部', keys: ['大学#立正大学'] },
    { name: '平成国際大学 硬式野球部', keys: ['大学#平成国際大学'] },
    { name: '立教大学 硬式野球部', keys: ['大学#立教大学'] },
    { name: '城西大学 硬式野球部', keys: ['大学#城西大学'] },
    { name: '共栄大学 硬式野球部', keys: ['大学#共栄大学'] },
    { name: '埼玉武蔵ヒートベアーズ', keys: ['埼玉武蔵ヒートベアーズ'] },
    { name: '埼玉県障がい者野球連盟', keys: ['障がい者野球'] }
  ];
  // 照合キー1つが前年度のチームに当てはまるか
  function keyMatch(key, t) {
    key = String(key || '').trim();
    if (!key) return false;
    var i = key.indexOf('#');
    if (i < 0) return String(t.league || '').indexOf(key) >= 0;
    var lg = key.slice(0, i).trim(), nm = key.slice(i + 1).trim();
    return (!lg || String(t.league || '').indexOf(lg) >= 0) && (!nm || String(t.name || '').indexOf(nm) >= 0);
  }

  // チームの登録状況
  var STATUS = { active: '登録あり', unreg: '構成員未登録', closed: '解散・休止' };
  var counted = function (t) { return t.status !== 'closed'; };   // 合計に入れるか

  // ═══ 市区町村 ═══
  var MUNI = Object.keys(window.SAITAMA_MUNI || {}).filter(function (c) { return c !== '11100'; })
    .map(function (c) { return window.SAITAMA_MUNI[c]; });
  var MUNI_SET = new Set(MUNI);
  var MUNI_BY_LEN = MUNI.slice().sort(function (a, b) { return b.length - a.length; });
  var WARDS = MUNI.filter(function (n) { return n.indexOf('さいたま市') === 0; });
  // 合併前の旧市町村名 → 現在の市町村
  var OLD_NAMES = {
    '岩槻市': 'さいたま市岩槻区', '与野市': 'さいたま市中央区', '鳩ヶ谷市': '川口市', '上福岡市': 'ふじみ野市', '大井町': 'ふじみ野市',
    '白岡町': '白岡市', '騎西町': '加須市', '北川辺町': '加須市', '大利根町': '加須市', '菖蒲町': '久喜市', '栗橋町': '久喜市',
    '鷲宮町': '久喜市', '川里町': '鴻巣市', '吹上町': '鴻巣市', '妻沼町': '熊谷市', '大里町': '熊谷市', '江南町': '熊谷市',
    '岡部町': '深谷市', '川本町': '深谷市', '花園町': '深谷市', '児玉町': '本庄市', '吉田町': '秩父市', '荒川村': '秩父市',
    '大滝村': '秩父市', '両神村': '小鹿野町', '名栗村': '飯能市', '都幾川村': 'ときがわ町', '玉川村': 'ときがわ町',
    '庄和町': '春日部市', '南河原村': '行田市'
  };
  var UNSPLIT = ['浦和市', '大宮市'];   // 区が決められない旧市
  var DISTRICT_RE = /^(南埼|南埼玉|北埼|北埼玉|入間西|入間東|入間|比企|北葛|北葛飾|北足立|児玉|大里|秩父郡|東部|西部|南部|北部|県南|県北|県央|埼玉県)(地区|支部|郡)?$/;

  function resolveCity(raw) {
    var s = nk(raw).replace(/\s/g, '').replace(/ケ(島|谷)/g, 'ヶ$1').replace(/^埼玉県(?=.)/, '');
    if (!s) return { city: '', err: '市区町村が空欄です' };
    if (MUNI_SET.has(s)) return { city: s };
    var m = MUNI_BY_LEN.find(function (n) { return s.indexOf(n) >= 0; });
    if (m) return { city: m, note: '住所から市区町村を判定' };
    if (s.indexOf('さいたま市') === 0) {
      var w = WARDS.find(function (n) { return s.indexOf(n.replace(/区$/, '')) === 0; });
      if (w) return { city: w };
      return { city: '', err: 'さいたま市は区まで選んでください' };
    }
    for (var old in OLD_NAMES) {
      if (s.indexOf(old) >= 0) return { city: OLD_NAMES[old], note: '旧地名「' + old + '」→' + OLD_NAMES[old] };
    }
    if (UNSPLIT.some(function (o) { return s.indexOf(o) >= 0; })) return { city: '', err: '旧市名です。さいたま市の区を選んでください' };
    var bare = MUNI.find(function (n) { return n.replace(/(市|町|村)$/, '') === s || n === 'さいたま市' + s; });
    if (bare) return { city: bare };
    if (DISTRICT_RE.test(s)) return { city: '', err: '「' + nk(raw) + '」は地区名です。市区町村を選んでください' };
    return { city: '', err: '「' + nk(raw) + '」を市区町村として読み取れません' };
  }

  // ═══ チーム名の正規化（scripts/merge-dup-teams.js と同じ） ═══
  var SMALL_KANA = { 'ァ': 'ア', 'ィ': 'イ', 'ゥ': 'ウ', 'ェ': 'エ', 'ォ': 'オ', 'ャ': 'ヤ', 'ュ': 'ユ', 'ョ': 'ヨ', 'ッ': 'ツ' };
  function normName(name) {
    return String(name).normalize('NFKC')
      .replace(/[ァィゥェォャュョッ]/g, function (c) { return SMALL_KANA[c]; })
      .replace(/(野球スポーツ少年団|スポーツ少年団|少年野球クラブ|少年野球部|少年野球団|少年団|野球部|野球クラブ|ベースボールクラブ|[\s　])/g, '')
      .toUpperCase();
  }
  function sameTeam(a, b) {
    if (a === b) return true;
    var s = a.length <= b.length ? a : b, l = a.length <= b.length ? b : a;
    return s.length >= 3 && l.indexOf(s) >= 0;
  }

  // ═══ 列の意味 ═══
  var ROLES = [
    { k: 'skip', l: '使わない' },
    { k: 'team', l: 'チーム名' },
    { k: 'city', l: '市区町村' },
    { k: 'addr', l: '住所（市町村を取り出す）', mode: 'table' },
    { k: 'male', l: '男子の人数', mode: 'table' },
    { k: 'female', l: '女子の人数', mode: 'table' },
    { k: 'total', l: '合計人数', mode: 'table' },
    { k: 'mgr', l: 'マネージャー数', mode: 'table' },
    { k: 'grade', l: '学年別の人数（足し合わせる）', mode: 'table' },
    { k: 'gradelbl', l: '学年（1チーム分の表）', mode: 'table' },
    { k: 'gender', l: '性別', mode: 'roster' },
    { k: 'person', l: '個人の情報（送信しない）', mode: 'roster' },
    { k: 'state', l: '在籍・活動の状況（退部などを除く）' },
    { k: 'place', l: '活動場所' },
    { k: 'hp', l: 'ホームページ' }
  ];
  var ROLE_LABEL = {}; ROLES.forEach(function (r) { ROLE_LABEL[r.k] = r.l; });
  var HEAD_KW = /チーム|団体|学校|クラブ|球団|単位団|市町村|市区町村|住所|所在地|男|女|合計|計|人数|部員|選手|団員|氏名|名前|性別|学年|背番号|生年月日|フリガナ|活動場所|HP|ホームページ|マネージャ|登録|地区|代表者|備考/i;
  var TOTAL_ROW_RE = /^(合計|総計|計|小計|総数|以下余白|男女計)$|^合計|^総計|^\(例\)|^（例）/;
  // 学年（「4年」「3年生」「1回生」「中2」など）。大学などは学年ごとの人数で回答することがある
  var GRADE_RE = /^(大学|大|高校|高|中学|中|小学|小)?([1-6]|[一二三四五六])(年生?|回生)$|^(小|中|高|大)[1-6]$/;
  var isGrade = function (s) { return GRADE_RE.test(nk(s).replace(/\s/g, '').replace(/の?(人数|部員数?|選手数?|名|人)$/, '')); };
  // 記入例の行・注記の行（「（例）」「記入例」、チーム名が「○○」入りや全体がかっこ書き）
  var EXAMPLE_RE = /^[（(]?(記入)?例[）)]?$|^記入例/;
  var isExampleRow = function (row, team) {
    return row.some(function (c) { return EXAMPLE_RE.test(c); }) || /[○〇◯]{2}/.test(team) || /^[（(【［[].*[）)】］\]]$/.test(team);
  };
  // 説明・記入例・選択肢用など、データを入れないシートの名前
  var AUX_SHEET_RE = /記入例|入力例|^例|見本|説明|記入方法|使い方|注意|リスト|マスタ|選択肢|設定/;

  function parseNum(s) {
    var t = nk(s).replace(/[,，\s]/g, '').replace(/(人|名)$/, '');
    if (t === '' || t === '-' || t === 'ー' || t === '―') return null;
    if (/^\d+$/.test(t)) return Number(t);
    return NaN;
  }
  function isNumericVals(vals) {
    var ne = vals.filter(function (v) { return nk(v) !== ''; });
    if (!ne.length) return false;
    var n = ne.filter(function (v) { var x = parseNum(v); return x !== null && !isNaN(x); }).length;
    return n / ne.length >= 0.7;
  }

  function guessRole(header, vals, mode) {
    var h = nk(header).replace(/\s/g, '');
    if (!h) return 'skip';
    var numeric = isNumericVals(vals);
    if (/マネ[ー\-]?ジャ/.test(h)) return numeric ? 'mgr' : (mode === 'roster' ? 'person' : 'skip');
    if (/性別|^男女$/.test(h) && !numeric) return 'gender';
    if (/氏名|名前|選手名|フリガナ|ふりがな|カナ|かな|生年月日|誕生|背番号|学年|年齢|保護者|電話|携帯|TEL|メール|mail|代表者|監督|責任者|連絡先|ポジション|投打/i.test(h)) return 'person';
    // 選手ID・登録番号・チームコードなどは数字でも人数ではない
    if (/ID$|ＩＤ$|番号|コード|^No\.?$|^NO\.?$|^№$/i.test(h)) return 'skip';
    // 在籍・活動の状況（状態・ステータス・在籍区分・退部日など）
    if (STATE_HEAD_RE.test(h) && !/場所|人数|数$/.test(h)) return 'state';
    if (/チーム|団体名|学校名|大学名|クラブ名|球団名|単位団名|団名|校名|^名称$|^学校$|^団体$/.test(h) &&
      !/コード|番号|ID|No|数$|区分|種別|種類|性別|カテゴリ|形態|所在|住所|市区町村|市町村|活動/i.test(h)) return 'team';
    if (/市区町村|市町村|自治体|^市$|所在市/.test(h)) return 'city';
    if (/住所|所在地/.test(h)) return mode === 'roster' ? 'person' : 'addr';
    if (/活動場所|グラウンド|練習場|活動拠点/.test(h)) return 'place';
    if (/HP|ホームページ|URL|ウェブ|サイト/i.test(h)) return 'hp';
    if (numeric) {
      if (/合計|総数|総計|計$|男女計/.test(h)) return 'total';
      if (/女/.test(h)) return 'female';
      if (/男/.test(h)) return 'male';
      if (isGrade(h)) return 'grade';
      if (/部員|選手|人数|登録者|団員|会員|競技者|登録数/.test(h)) return 'total';
    }
    return 'skip';
  }

  function parseSex(s) {
    var t = nk(s).toLowerCase();
    if (/^(男|男子|男性|m|male|1|♂)$/.test(t)) return 'm';
    if (/^(女|女子|女性|f|female|2|♀)$/.test(t)) return 'f';
    return '?';
  }

  // ═══ 在籍・活動の状況 ═══
  // 名簿：退部・休部・抹消などの人は数えない。人数表：活動していないチームは「解散・休止」、未登録は「構成員未登録」にする
  var STATE_HEAD_RE = /状態|ステータス|status|状況|在籍|在団|登録区分|有効|休部|休団|退部|退団|退会|脱退|抹消|除籍|移籍|卒業|引退/i;
  var LEFT_DATE_HEAD_RE = /(退部|退団|退会|脱退|抹消|除籍|移籍|卒業|引退|休部|休団)(日|年月日|年月|日付)/;
  var STATE_UNREG_RE = /未登録|登録なし|構成員なし/;
  var STATE_OUT_RE = /退部|退団|退会|脱退|抹消|削除|移籍|卒業|引退|除籍|無効|非活動|不活動|活動していない|活動なし|活動停止|停止|休部|休団|休会|休止|解散|^(×|✕|✖|無|なし|いいえ|否|false|no|n|0)$/i;
  var STATE_IN_RE = /在籍|在団|活動中|^活動$|活動している|活動あり|有効|登録済|登録あり|^登録$|継続|^(○|〇|◯|有|あり|はい|true|yes|y|1)$/i;
  // 値の読み取り：'in'（数える）・'out'（数えない）・'unreg'（未登録）・'?'（読めない＝数えて要確認）
  function stateOf(v, header) {
    var t = nk(v).replace(/\s/g, '');
    if (LEFT_DATE_HEAD_RE.test(hkey(header))) {
      // 退部日などの列：空欄なら在籍。基準日より後の日付なら、基準日の時点ではまだ在籍
      if (!t) return 'in';
      var d = parseDate(t), b = baseDate();
      return d && b && d > b ? 'in' : 'out';
    }
    if (!t) return 'in';
    if (STATE_UNREG_RE.test(t)) return 'unreg';
    if (STATE_OUT_RE.test(t)) return 'out';
    if (STATE_IN_RE.test(t)) return 'in';
    return '?';
  }
  function parseDate(t) {
    var m = t.match(/^(\d{4})[\/\-.年](\d{1,2})[\/\-.月](\d{1,2})/) || t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (!m) return null;
    var y, mo, d;
    if (m[1].length === 4) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else { y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; mo = +m[1]; d = +m[2]; }   // Excelの既定の表示（月/日/年）
    return new Date(y, mo - 1, d);
  }
  function baseDate() {
    var s = nk((org && org.baseDate) || CFG.SURVEY_BASE_DATE || '');
    return parseDate(s.replace(/日.*$/, ''));
  }
  // 値ごとに数えるかどうか（②で変えられる）。未指定なら stateOf の結果に従う
  var stateKeep = {};
  function stateCounts(v, header) {
    var k = nk(v).replace(/\s/g, '');
    if (Object.prototype.hasOwnProperty.call(stateKeep, k)) return stateKeep[k];
    var st = stateOf(v, header);
    return st === 'in' || st === '?';
  }

  // ═══ 状態 ═══
  var org = null;          // { name, keys, token, demo }
  var book = null;         // { names:[], sheets:{name: rows[][]}, fileName }
  var grid = [];           // 選んだシートの行
  var headers = [], dataStart = 0, headerIdx = 0;
  var mode = 'table';
  var roles = [];
  var teams = [];          // 提出するチーム（画面で編集される）
  var dropped = [];        // 前年度にあって今回無いチーム
  var prevTeams = [], otherIdx = new Map();
  var lastLoadInfo = {};
  var uidSeq = 1;
  var fromPrev = false;    // ファイルを使わず前年度の一覧から入力している
  var unregHint = false;   // ファイル名・シート名・タイトルに「未登録」がある（構成員未登録チームの一覧）
  var showMap = true;      // ②（読み取り方の確認）を見せるか。自動の読み取りに迷いが無ければ飛ばして③へ
  var mapMoreOpen = false; // ②の「使わない列」を開いているか

  // ═══ 団体の確認 ═══
  function init() {
    $('hd-year').textContent = '（' + YEAR + '年度）';
    $('dl-template').addEventListener('click', function (e) { e.preventDefault(); downloadTemplate(); });
    $('btn-prev').addEventListener('click', startFromPrev);
    var params = new URLSearchParams(location.search);
    var k = params.get('k');
    if (k && GAS) {
      fetch(GAS + (GAS.indexOf('?') >= 0 ? '&' : '?') + 'action=org&k=' + encodeURIComponent(k))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d || !d.ok) return fatal('このURLは使えません。事務局からお送りした専用URLをもう一度ご確認ください。' + (d && d.error ? '（' + esc(d.error) + '）' : ''));
          setOrg({ name: d.org.name, keys: d.org.keys || [], token: k, demo: false, last: d.org.lastSubmitted, lastCount: d.org.teamCount, baseDate: d.baseDate, deadline: d.deadline, formats: d.org.formats || [], requireConsent: d.requireConsent !== false });
        })
        .catch(function () { fatal('事務局のサーバーにつながりませんでした。時間をおいてもう一度開いてください。'); });
      return;
    }
    if (k || params.has('demo') || !GAS) return startDemo(params.get('demo'));
    fatal('このページは、事務局からお送りした団体ごとの専用URLから開いてください。');
  }

  function fatal(html) {
    show($('org-loading'), false);
    $('org-err').innerHTML = html;
    show($('org-err'), true);
  }

  // ═══ ブラウザ内の保存（読み取り方の記憶・途中保存） ═══
  // 保存するのは列の見出しと読み取り方、集計後のチーム名・人数だけ。選手名簿の中身（氏名など）は保存しない。
  var LS = (function () { try { localStorage.setItem('__k', '1'); localStorage.removeItem('__k'); return localStorage; } catch (e) { return null; } })();
  function lsGet(k) { try { return LS ? JSON.parse(LS.getItem(k) || 'null') : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { if (LS) LS.setItem(k, JSON.stringify(v)); } catch (e) { /* 容量不足などは無視 */ } }
  function lsDel(k) { try { if (LS) LS.removeItem(k); } catch (e) { /* 無視 */ } }
  function orgKey() { return org.token ? 'tok:' + org.token : 'demo:' + org.name; }
  function repKey() { return 'koushin.rep.' + orgKey(); }
  function rememberRep() { lsSet(repKey(), { name: nk($('rep-name').value), mail: nk($('rep-mail').value) }); }

  // ── 読み取り方の記憶（団体ごと。見出しの文字→列の意味） ──
  var memo = null;      // 今の表に当てはめた記憶
  var hkey = function (h) { return nk(h).replace(/\s/g, ''); };
  function currentFormat() {
    var map = {};
    headers.forEach(function (h, i) { map[hkey(h)] = roles[i]; });
    return { sig: headers.map(hkey).join('|'), mode: mode, map: map, at: Date.now() };
  }
  function knownFormats() {
    return (lsGet('koushin.formats.' + orgKey()) || []).concat(org.formats || []);
  }
  function findFormat() {
    var hs = headers.map(hkey), sig = hs.join('|');
    var fs = knownFormats().filter(function (f) { return f && f.map; });
    return fs.find(function (f) { return f.sig === sig; }) || fs.find(function (f) {
      var teamH = Object.keys(f.map).find(function (h) { return f.map[h] === 'team'; });
      if (!teamH || hs.indexOf(teamH) < 0) return false;
      return hs.filter(function (h) { return f.map[h] !== undefined; }).length / hs.length >= 0.6;
    }) || null;
  }
  function applyFormat(f) {
    mode = f.mode === 'roster' ? 'roster' : 'table';
    var vals = colVals(), seen = false;
    roles = headers.map(function (h, i) {
      var r = f.map[hkey(h)];
      return ROLE_LABEL[r] ? r : guessRole(h, vals[i], mode);
    }).map(function (r) { if (r === 'team') { if (seen) return 'skip'; seen = true; } return r; });
  }
  function rememberFormat() {
    if (resumed || !headers.length) return;
    var f = currentFormat(), k = 'koushin.formats.' + orgKey();
    var arr = (lsGet(k) || []).filter(function (x) { return x.sig !== f.sig; });
    arr.unshift(f);
    lsSet(k, arr.slice(0, 5));
  }

  // ── 途中保存（団体ごと・年度ごと） ──
  var DRAFT_VER = 2;
  var resumed = false;  // 途中保存から再開した（元の表は手元に無い）
  var saveTimer = null;
  var TEAM_KEYS = ['uid', 'name', 'cityRaw', 'city', 'cityNote', 'cityErr', 'male', 'female', 'totalDecl', 'mgr', 'place', 'hp', 'rows', 'unknown', 'bad', 'manual', 'status', 'excluded', 'stateUnknown', 'fromDrop'];
  function draftKey() { return 'koushin.draft.' + YEAR + '.' + orgKey(); }
  function saveDraft() {
    if (!org || !teams.length || step < 2 || step > 5) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      lsSet(draftKey(), {
        v: DRAFT_VER, at: Date.now(), step: step, fileName: book ? book.fileName : '', mode: mode, info: lastLoadInfo, fromPrev: fromPrev,
        teams: teams.map(function (t) { var o = {}; TEAM_KEYS.forEach(function (k) { o[k] = t[k]; }); o.prevI = t.prev ? t.prev._i : null; return o; }),
        dropped: dropped.map(function (p) { return p._i; }),
        chkWarn: $('chk-warn').checked, consent: $('chk-consent').checked,
        rep: { name: $('rep-name').value, mail: $('rep-mail').value, note: $('rep-note').value }
      });
    }, 300);
  }
  function fmtTime(ms) {
    var d = new Date(ms), z = function (n) { return (n < 10 ? '0' : '') + n; };
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes());
  }
  function showDraftOffer() {
    var d = lsGet(draftKey());
    var box = $('draft-box');
    if (!d || d.v !== DRAFT_VER || !d.teams || !d.teams.length) { box.innerHTML = ''; return; }
    box.innerHTML = note('info', 'restore', '<b>途中まで入力した内容があります</b>（' + fmtTime(d.at) + ' 保存・' + d.teams.length + 'チーム）' +
      '<div class="row"><button class="btn" data-draft="resume"><span class="msi">play_arrow</span>続きから再開</button>' +
      '<button class="btn" data-draft="discard"><span class="msi">delete</span>破棄して最初から</button></div>');
  }
  function resumeDraft() {
    var d = lsGet(draftKey());
    if (!d) return;
    var byI = new Map(prevTeams.map(function (p) { return [p._i, p]; }));
    teams = d.teams.map(function (o) {
      var t = {}; TEAM_KEYS.forEach(function (k) { t[k] = o[k]; });
      t.bad = t.bad || [];
      t.status = STATUS[t.status] ? t.status : 'active';
      t.prev = o.prevI !== null && o.prevI !== undefined ? (byI.get(o.prevI) || null) : null;
      t.manual = true;   // 照合をやり直さない
      uidSeq = Math.max(uidSeq, (t.uid || 0) + 1);
      return t;
    });
    dropped = (d.dropped || []).map(function (i) { return byI.get(i); }).filter(Boolean);
    mode = d.mode || 'table';
    lastLoadInfo = d.info || {};
    book = { names: [], sheets: {}, fileName: d.fileName || '' };
    grid = []; headers = []; roles = []; memo = null;
    resumed = true;
    fromPrev = !!d.fromPrev;
    $('chk-warn').checked = !!d.chkWarn; $('chk-consent').checked = !!d.consent;
    if (d.rep) { $('rep-name').value = d.rep.name || ''; $('rep-mail').value = d.rep.mail || ''; $('rep-note').value = d.rep.note || ''; }
    $('draft-box').innerHTML = '';
    $('load-msg').innerHTML = note('ok', 'check_circle', '途中保存した内容から再開しました。');
    renderTeams();
    goStep(Math.min(Math.max(d.step || 3, 3), 5));
  }

  // ── 前年度の一覧から始める（手元に表が無い団体向け。人数は空欄にして、前年度の人数を薄く表示） ──
  function startFromPrev() {
    if (!org || !prevTeams.length) return;
    if (teams.length && !confirm('読み込んだ内容を、前年度の一覧に置き換えますか？')) return;
    teams = prevTeams.map(function (p) {
      var r = resolveCity(p.city);
      return { uid: uidSeq++, name: p.name, cityRaw: p.city, city: r.city, cityNote: '', cityErr: r.err || '', male: null, female: null, totalDecl: null, mgr: null,
        place: '', hp: '', rows: 1, unknown: 0, bad: [], prev: p, manual: true, status: 'active' };
    });
    dropped = [];
    book = { names: [], sheets: {}, fileName: '（前年度の一覧から入力）' };
    grid = []; headers = []; roles = []; memo = null; mode = 'table';
    resumed = false; fromPrev = true;
    lastLoadInfo = { rows: teams.length };
    $('load-msg').innerHTML = '';
    renderTeams();
    goStep(3);
  }

  // ═══ ステップ（1画面ずつ進む） ═══
  var STEPS = [null, '読み込み', '読み取り確認', 'チーム確認', '前年度との差', '提出'];
  var OK_MSG = { 1: '', 2: '合っていれば「次へ」', 3: 'すべてOKです', 4: 'すべて選びました', 5: '入力できたら「提出する」' };
  var step = 0;
  var stats = { nErr: 0, nWarn: 0 };
  var isCount = function (r) { return r === 'male' || r === 'female' || r === 'total' || r === 'grade'; };
  // チーム名の列が無い表を、この団体の1チーム分として足し合わせるか（大学の学年別の表など）
  function singleTeam() {
    return mode === 'table' && roles.indexOf('team') < 0 && roles.some(isCount) &&
      (roles.indexOf('gradelbl') >= 0 || prevTeams.length === 1);
  }
  function singleName() { return prevTeams.length === 1 ? prevTeams[0].name : (org ? org.name : ''); }
  // 人数の列が無い「構成員未登録チーム一覧」として読むか
  function unregList() { return unregHint && mode === 'table' && roles.indexOf('team') >= 0 && !roles.some(isCount); }
  // ②を開けるか（ファイルや貼り付けた表を読んでいる）
  function canMap() { return !fromPrev && !resumed && headers.length > 0; }
  function skipped(n) {
    if (n === 4) return dropped.length === 0 && !teams.some(function (t) { return t.fromDrop; });
    if (n === 2) return fromPrev || resumed || !showMap;
    return false;
  }
  // 自動の読み取りに迷いがあるか（あれば②を見せる）
  function mapDoubt(nDataSheets) {
    if (needFor(2)) return true;
    if (nDataSheets > 1) return true;   // データの入ったシートが複数ある
    if (mode === 'roster' && (roles.indexOf('gender') < 0 || (teams.length >= 3 && teams.every(function (t) { return t.rows === 1; })))) return true;
    var sI = roles.indexOf('state');
    if (sI >= 0 && !LEFT_DATE_HEAD_RE.test(hkey(headers[sI]))) {
      var st = (lastLoadInfo || {}).states || {}, vs = Object.keys(st);
      if (vs.length > 20 || vs.some(function (v) { return v.length > 16 || stateOf(v, headers[sI]) === '?'; })) return true;
    }
    return false;
  }
  function openMap() { if (!canMap()) return; showMap = true; goStep(2); }

  function goStep(n) {
    if (skipped(n)) n = step > n ? n - 1 : n + 1;
    if (skipped(n)) n = step > n ? n - 1 : n + 1;
    step = n;
    document.querySelectorAll('section.step').forEach(function (sec) { show(sec, +sec.dataset.step === n); });
    show($('stepper'), n >= 1 && n <= 5);
    show($('nav'), n >= 1 && n <= 5);
    if (n === 2) {
      document.querySelector('section[data-step="2"]').classList.toggle('resumed', resumed);
      if (resumed) {
        $('map-lead').innerHTML = '途中保存した内容から再開しています。読み取り方を変えるときは、①でファイルを入れ直してください。';
        $('map-msg').innerHTML = '';
      }
    }
    if (n === 3) renderReadLine();
    if (n === 4) renderDropped();
    if (n === 5) renderRecap();
    renderStepper();
    updateNav();
    saveDraft();
    window.scrollTo(0, 0);
  }

  function renderStepper() {
    $('stepper').innerHTML = [1, 2, 3, 4, 5].map(function (i) {
      var auto = i === 2 && skipped(2) && canMap();   // 自動で読み取れたので飛ばした（押せば開ける）
      var cls = i === step ? 'cur' : (i < step ? 'done' : '');
      if (i < step && skipped(i) && !auto) cls += ' skip';
      return '<button class="st ' + cls + '" data-go="' + i + '"' + (i < step ? '' : ' tabindex="-1"') + (auto && i < step ? ' title="自動で読み取りました。押すと確認・修正できます"' : '') + '><span class="n">' +
        (i < step && (!skipped(i) || auto) ? '✓' : i) + '</span><span class="lb">' + STEPS[i] + '</span></button>';
    }).join('<span class="sep">›</span>');
  }

  // 次へ進めない理由（進めるなら空文字）
  function needFor(n) {
    if (n === 1) return book ? '' : 'ファイルを入れてください';
    if (n === 2) {
      if (resumed) return teams.length ? '' : 'チームがありません';
      if (roles.indexOf('team') < 0 && !singleTeam()) return 'チーム名の列を選んでください';
      if (mode === 'table' && !roles.some(isCount) && !unregList()) return '人数の列を選んでください';
      if (!teams.length) return 'チームを読み取れませんでした';
      return '';
    }
    if (n === 3) {
      if (!teams.length) return 'チームがありません';
      if (stats.nErr) return '赤い行があと ' + stats.nErr + ' 件あります';
      if (stats.nWarn && !$('chk-warn').checked) return '下の「確認しました」にチェックしてください';
      if (!teams.some(counted)) return '登録のあるチームがありません';
      return '';
    }
    if (n === 4) {
      if (dropped.length) return 'あと ' + dropped.length + ' チーム、今年度の状況を選んでください';
      if (stats.nErr) return '③のチーム一覧に直す行が ' + stats.nErr + ' 件あります（「戻る」で直してください）';
      return '';
    }
    if (n === 5) {
      if (!nk($('rep-name').value)) return 'ご担当者名を入れてください';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nk($('rep-mail').value))) return '連絡先メールを入れてください';
      if (needConsent() && !$('chk-consent').checked) return '二次利用への同意にチェックしてください';
      return '';
    }
    return '';
  }

  function needConsent() { return !org || org.requireConsent !== false; }

  function updateNav() {
    if (!step || step > 5) return;
    var need = needFor(step);
    $('btn-back').disabled = step === 1;
    var nb = $('btn-next');
    nb.disabled = !!need;
    nb.classList.toggle('submit', step === 5);
    nb.innerHTML = step === 5 ? '<span class="msi">send</span>提出する' : '次へ<span class="msi">chevron_right</span>';
    var m = $('nav-msg');
    m.className = need ? 'need' : 'ok';
    m.textContent = need || OK_MSG[step];
  }

  function renderRecap() {
    var sm = 0, sf = 0, st = 0, nc = 0, nu = 0;
    var live = teams.filter(counted), nClosed = teams.length - live.length;
    live.forEach(function (t) { sm += t.male || 0; sf += t.female || 0; st += totalOf(t) || 0; if (t.prev) nc++; if (t.status === 'unreg') nu++; });
    var cell = function (label, val, sub) { return '<div>' + label + '<b>' + val + '</b>' + (sub ? sub : '') + '</div>'; };
    $('recap').innerHTML = cell('団体', '<span style="font-size:14px">' + esc(org.name) + '</span>') +
      cell('チーム数', live.length, nu ? '構成員未登録 ' + nu : '') +
      cell('選手数', st + '人', '男子 ' + sm + '・女子 ' + sf) +
      cell('前年度から継続', nc, '新規 ' + (live.length - nc)) +
      (dropped.length + nClosed ? cell('今年度は登録なし', dropped.length + nClosed, nClosed ? '解散・休止 ' + nClosed : '') : '');
  }

  function startDemo(pref) {
    show($('org-loading'), false);
    show($('demo-box'), true);
    $('drop').classList.add('disabled');
    goStep(1);
    var sel = $('demo-org');
    sel.innerHTML = '<option value="">団体を選んでください</option>' +
      DEMO_ORGS.map(function (o, i) { return '<option value="' + i + '">' + esc(o.name) + '</option>'; }).join('');
    sel.addEventListener('change', function () {
      if (sel.value === '') return;
      var o = DEMO_ORGS[+sel.value];
      setOrg({ name: o.name, keys: o.keys, token: '', demo: true });
    });
    if (pref) {
      var i = DEMO_ORGS.findIndex(function (o) { return o.name.indexOf(pref) >= 0; });
      if (i >= 0) { sel.value = String(i); sel.dispatchEvent(new Event('change')); }
    }
  }

  function setOrg(o) {
    if (org && fromPrev) { teams = []; dropped = []; book = null; fromPrev = false; }   // お試しで団体を変えたら前年度の一覧は作り直す
    org = o;
    show($('org-loading'), false);
    $('hd-org').textContent = o.name + (o.demo ? '（お試し）' : '');
    $('drop').classList.remove('disabled');
    var data = window.TEAM_DATA_RAW || [];
    prevTeams = [];
    otherIdx = new Map();
    data.forEach(function (t, i) {
      var mine = o.keys.some(function (key) { return keyMatch(key, t); });
      var rec = { name: t.name, city: t.city, total: +t.total || 0, male: +t.male || 0, female: +t.female || 0, league: t.league, _n: normName(t.name), _i: i };
      if (mine) prevTeams.push(rec);
      else {
        if (!otherIdx.has(rec._n)) otherIdx.set(rec._n, []);
        otherIdx.get(rec._n).push(rec);
      }
    });
    var msg = o.last ? note('info', 'history', '前回の提出：' + esc(o.last) + (o.lastCount ? '（' + o.lastCount + 'チーム）' : '') + '。出し直すと最新の内容に置き換わります。') : '';
    if (o.deadline) msg += note('warn', 'event', '提出期限：<b>' + esc(o.deadline) + '</b>');
    $('org-msg').innerHTML = msg;
    var base = o.baseDate || CFG.SURVEY_BASE_DATE;
    $('base-date').innerHTML = base
      ? '人数は <b>' + esc(base) + '時点</b> の選手数です（マネージャーは含めません）。'
      : '人数は、案内に記載の基準日時点の選手数です（マネージャーは含めません）。';
    $('btn-prev').disabled = !prevTeams.length;
    $('prev-n').textContent = prevTeams.length ? '（' + prevTeams.length + 'チーム）' : '（前年度のデータなし）';
    $('consent-req').textContent = needConsent() ? '必須' : '任意';
    if (!step) goStep(1);
    showDraftOffer();
    // 前回のご担当者名・メール（このブラウザに記憶）
    var rp = lsGet(repKey());
    if (rp) {
      if (!$('rep-name').value) $('rep-name').value = rp.name || '';
      if (!$('rep-mail').value) $('rep-mail').value = rp.mail || '';
    }
    if (teams.length && !resumed) buildTeams();
  }

  // ═══ 読み込み ═══
  function bindLoad() {
    var drop = $('drop'), file = $('file');
    drop.addEventListener('click', function () { file.click(); });
    drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) readFile(f); });
    file.addEventListener('change', function () { if (file.files[0]) readFile(file.files[0]); file.value = ''; });
    $('btn-paste').addEventListener('click', function () {
      var t = $('paste').value;
      if (!t.trim()) { $('load-msg').innerHTML = note('err', 'error', '貼り付け欄が空です。'); return; }
      var rows = (t.indexOf('\t') < 0 && t.indexOf(',') >= 0 && window.XLSX) ? sheetRows(XLSX.read(t, { type: 'string' }).Sheets.Sheet1) : parseTSV(t);
      setBook({ names: ['貼り付けた表'], sheets: { '貼り付けた表': gradeText(rows) }, fileName: '（貼り付け）' });
    });
  }

  function readFile(f) {
    var ext = (f.name.split('.').pop() || '').toLowerCase();
    if (ext === 'zip' || ext === 'lzh' || ext === '7z') {
      $('load-msg').innerHTML = note('err', 'error', '圧縮ファイル（.' + esc(ext) + '）はそのまま読み込めません。展開（解凍）して、中のExcel・CSVを入れてください。パスワード付きの場合は、展開するときにパスワードを入れてください。');
      return;
    }
    $('load-msg').innerHTML = note('info', 'progress_activity', '「' + esc(f.name) + '」を読み込んでいます…');
    f.arrayBuffer().then(function (buf) {
      if (ext === 'csv' || ext === 'txt') {
        var text;
        try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
        catch (e) { text = new TextDecoder('shift_jis').decode(buf); }   // Excelの「CSV（コンマ区切り）」はShift_JIS
        text = text.replace(/^﻿/, '');
        var tsv = text.indexOf('\t') >= 0 && text.split('\n')[0].indexOf(',') < 0;
        var rows = (tsv || !window.XLSX) ? parseTSV(text, tsv ? '\t' : ',') : sheetRows(XLSX.read(text, { type: 'string', raw: true }).Sheets.Sheet1);
        return setBook({ names: [f.name], sheets: (function () { var o = {}; o[f.name] = gradeText(rows); return o; })(), fileName: f.name });
      }
      if (!window.XLSX) throw new Error('Excelを読み込む部品を取得できませんでした。表をコピーして貼り付ける方法をお使いください。');
      var wb;
      try { wb = XLSX.read(buf, { type: 'array', cellDates: true }); }
      catch (e) {
        if (/password|encrypt|ECMA-376|RC4/i.test(String(e && e.message))) throw new Error('パスワードが掛かっているため読み込めません。Excelで開いてパスワードを外して保存し直すか、表をコピーして貼り付けてください。');
        throw new Error('このファイルは読み込めませんでした（' + (e && e.message ? e.message : e) + '）。Excelで開いて「.xlsx」で保存し直すか、表をコピーして貼り付けてください。');
      }
      var sheets = {}, names = [], hidden = {};
      ((wb.Workbook || {}).Sheets || []).forEach(function (s, i) { if (s && s.Hidden) hidden[wb.SheetNames[i]] = true; });
      wb.SheetNames.forEach(function (n) {
        var rows = sheetRows(wb.Sheets[n]);
        if (rows.length) { sheets[n] = rows; names.push(n); }
      });
      if (!names.length) throw new Error('ファイルの中に表が見つかりませんでした。');
      setBook({ names: names, sheets: sheets, hidden: hidden, fileName: f.name });
    }).catch(function (e) {
      $('load-msg').innerHTML = note('err', 'error', esc(e.message || e));
    });
  }

  // 結合セルは左上の値を範囲全体に広げてから行の配列にする
  function sheetRows(ws) {
    if (!ws) return [];
    (ws['!merges'] || []).forEach(function (m) {
      var src = ws[XLSX.utils.encode_cell(m.s)];
      if (!src) return;
      for (var r = m.s.r; r <= m.e.r; r++) for (var c = m.s.c; c <= m.e.c; c++) {
        if (r === m.s.r && c === m.s.c) continue;
        ws[XLSX.utils.encode_cell({ r: r, c: c })] = { t: src.t, v: src.v, w: src.w };
      }
    });
    var rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, blankrows: false });
    return rows.map(function (r) { return r.map(function (c) { return nk(c); }); });
  }

  function parseTSV(text, sep) {
    sep = sep || '\t';
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
        continue;
      }
      if (c === '"' && cell === '') { q = true; continue; }
      if (c === sep) { row.push(cell); cell = ''; continue; }
      if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
        continue;
      }
      cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.map(function (r) { return r.map(nk); }).filter(function (r) { return r.some(function (c) { return c !== ''; }); });
  }

  // 「4年17名／3年34名…」のように文章で書かれた学年別の人数を、学年と人数の表にする
  function gradeText(rows) {
    var cells = [];
    rows.forEach(function (r) { r.forEach(function (c) { if (c !== '') cells.push(c); }); });
    if (!cells.length || cells.length > 12) return rows;
    var text = cells.join(' '), out = [['学年', '人数']], m;
    var re = /(?:^|[^\d])((?:大学|高校|中学)?[1-6](?:年生?|回生))\s*[:：]?\s*(\d+)\s*(?:名|人)/g;
    while ((m = re.exec(text))) out.push([m[1], m[2]]);
    return out.length >= 3 ? out : rows;
  }

  // 一番それらしいシート：見出しがあり、チーム名などの文字が入った行が多い。非表示・記入例・説明のシートは後回し
  function sheetScore(b, n) {
    var rows = b.sheets[n], d = detectHeader(rows);
    var filled = rows.slice(d.idx + (d.headerless ? 0 : 1)).filter(function (r) {
      return r.some(function (c) { return c && isNaN(parseNum(c)) && !TOTAL_ROW_RE.test(c) && !EXAMPLE_RE.test(c); }) && !isExampleRow(r, '');
    }).length;
    var s = (d.score >= 2 ? 1000 : 0) + filled;
    if (!filled) s -= 3000;
    if (b.hidden && b.hidden[n]) s -= 2000;
    if (AUX_SHEET_RE.test(n)) s -= 500;
    return s;
  }

  function setBook(b) {
    book = b;
    resumed = false; fromPrev = false;
    var best = b.names[0], bestScore = -Infinity, nData = 0;
    b.names.forEach(function (n) {
      var score = sheetScore(b, n);
      if (score >= 1000) nData++;
      if (score > bestScore) { bestScore = score; best = n; }
    });
    var sel = $('sheet-sel');
    sel.innerHTML = b.names.map(function (n) {
      return '<option value="' + esc(n) + '"' + (n === best ? ' selected' : '') + '>' + esc(n) + (b.hidden && b.hidden[n] ? '（非表示のシート）' : '') + '</option>';
    }).join('');
    sel.onchange = function () { useSheet(sel.value); };
    show($('sheet-row'), b.names.length > 1);
    $('load-msg').innerHTML = note('ok', 'check_circle', '「' + esc(b.fileName) + '」を読み込みました。');
    useSheet(best);
    showMap = mapDoubt(nData);
    goStep(2);
  }

  // ═══ 見出し行・列・形式の判別 ═══
  function detectHeader(rows) {
    var best = -1, bestScore = 0, bestRank = 0;
    for (var i = 0; i < Math.min(rows.length, 20); i++) {
      var cells = Array.from(new Set(rows[i])).filter(function (c) { return c !== ''; });
      // 合計の行（「計」「合計」で始まる）は見出しではない
      if (cells.length && TOTAL_ROW_RE.test(cells[0].replace(/\s/g, ''))) continue;
      // 見出しらしいセル＝数字ではなく、短く、見出しの言葉を含む
      // 結合セルを広げた同じ文字（タイトル行など）は1つとして数える
      var sc = cells.filter(function (c) { return c.length <= 24 && isNaN(parseNum(c)) && HEAD_KW.test(c); }).length;
      // 同じ数なら、埋まっているセルが多い行（1セルだけのタイトル行より見出し行）
      var rank = sc * 100 + Math.min(cells.length, 99);
      if (sc > 0 && rank > bestRank) { bestRank = rank; bestScore = sc; best = i; }
    }
    if (best < 0) {
      best = rows.findIndex(function (r) { return r.filter(function (c) { return c && isNaN(parseNum(c)); }).length >= 2; });
      if (best < 0) {
        // 見出しが無く、1行目からデータ（「4年 | 17名」など）
        best = 0;
        var hl = rows.length > 0 && rows[0].some(function (c) { var x = parseNum(c); return x !== null && !isNaN(x); });
        return { idx: 0, score: 0, headerless: hl };
      }
    }
    return { idx: best, score: bestScore };
  }

  // 列の値が「4年」「3年」…（と合計・マネージャー）なら学年の列
  function isGradeLabels(vals) {
    var ne = vals.filter(function (v) { return v !== ''; });
    var g = ne.filter(isGrade).length;
    var other = ne.filter(function (v) { return TOTAL_ROW_RE.test(v.replace(/\s/g, '')) || /マネ|^MG$|スタッフ/i.test(v); }).length;
    return g >= 2 && (g + other) / ne.length >= 0.6;
  }

  // チーム名の候補が複数あるとき（「所属団体名」と「チーム名」など）、値がばらけていて見出しに「チーム」がある列を選ぶ
  function pickTeam(rs, vals) {
    var cand = [];
    rs.forEach(function (r, i) { if (r === 'team') cand.push(i); });
    if (cand.length < 2) return rs;
    var score = function (i) {
      var v = vals[i].filter(function (x) { return x !== ''; });
      var ratio = v.length ? new Set(v).size / v.length : 0;
      return ratio + (/チーム/.test(headers[i]) ? 0.5 : 0) - (/所属|連盟|支部|協会/.test(headers[i]) ? 0.3 : 0);
    };
    var best = cand.reduce(function (a, b) { return score(b) > score(a) ? b : a; });
    return rs.map(function (r, i) { return r === 'team' && i !== best ? 'skip' : r; });
  }

  function useSheet(name, noMemo) {
    stateKeep = {};
    var rows = book.sheets[name] || [];
    var w = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    grid = rows.map(function (r) { var a = r.slice(); while (a.length < w) a.push(''); return a; });
    var d = detectHeader(grid);
    headerIdx = d.idx;
    var top = grid[headerIdx] ? grid[headerIdx].slice() : [];
    var sub = grid[headerIdx + 1] || [];
    var SUB_RE = /^(男子?|女子?|男性|女性|計|合計|男女計|小計)$/;
    var subCount = sub.filter(function (c) { return SUB_RE.test(c); }).length;
    unregHint = /未登録/.test(book.fileName + ' ' + name + ' ' + grid.slice(0, headerIdx).map(function (r) { return r.join(' '); }).join(' '));
    if (d.headerless) {
      // 見出しが無い表（1行目からデータ）
      headers = top.map(function () { return ''; });
      dataStart = headerIdx;
    } else if (subCount >= 2) {
      // 2段の見出し（例：「部員数」の下に「男」「女」「計」）
      var last = '';
      headers = top.map(function (t, i) {
        if (t) last = t; else t = last;
        return sub[i] && sub[i] !== t ? t + sub[i] : t;
      });
      dataStart = headerIdx + 2;
    } else {
      headers = top;
      dataStart = headerIdx + 1;
    }
    headers = headers.map(function (h, i) { return h || ('（' + (i + 1) + '列目）'); });
    var vals = colVals();
    var r0 = pickTeam(headers.map(function (h, i) { return guessRole(h, vals[i], 'table'); }), vals);
    var hasCount = r0.some(isCount);
    var hasPerson = r0.some(function (r) { return r === 'person' || r === 'gender'; });
    var ti = r0.indexOf('team'), repeat = false;
    if (ti >= 0) {
      var v = vals[ti].filter(function (x) { return x !== ''; });
      repeat = v.length >= 4 && new Set(v).size / v.length < 0.6;
    }
    // 学年の列（4年・3年…）がある表は、1チーム分の学年別の表（名簿ではない）
    var gradeRows = ti < 0 && vals.some(isGradeLabels);
    mode = (!hasCount && (hasPerson || repeat) && !gradeRows && !(unregHint && !repeat)) ? 'roster' : 'table';
    guessAllRoles();
    memo = noMemo ? null : findFormat();
    if (memo) applyFormat(memo);
    aggregateAndBuild();
    renderMap();
  }

  function colVals() {
    var body = grid.slice(dataStart, dataStart + 400);
    return headers.map(function (_, i) { return body.map(function (r) { return r[i] || ''; }); });
  }

  function guessAllRoles() {
    var vals = colVals();
    roles = headers.map(function (h, i) { return guessRole(h, vals[i], mode); });
    // チーム名は1列だけ
    roles = pickTeam(roles, vals);
    // 市区町村の列があれば住所は使わない
    if (roles.indexOf('city') >= 0) roles = roles.map(function (r) { return r === 'addr' ? 'skip' : r; });
    // 市区町村も住所も無ければ「地区」の列（「川越」「熊谷」など）を市区町村として読む。地区名（入間西など）はエラーで選び直してもらう
    else if (roles.indexOf('addr') < 0) {
      var di = headers.findIndex(function (h, i) { return roles[i] === 'skip' && /^(地区|地区名|地域)$/.test(hkey(h)); });
      if (di >= 0) roles[di] = 'city';
    }
    if (mode !== 'table') return;
    // 合計・男女の列があれば、学年別の列は使わない（二重に数えない）
    if (roles.some(function (r) { return r === 'total' || r === 'male' || r === 'female'; })) roles = roles.map(function (r) { return r === 'grade' ? 'skip' : r; });
    // チーム名の列が無く、値が「4年」「3年」…の列があれば、1チーム分の学年別の表（1行＝1学年）
    if (roles.indexOf('team') < 0) {
      var gi = vals.findIndex(function (v, i) { return roles[i] !== 'grade' && isGradeLabels(v); });
      if (gi >= 0) {
        roles[gi] = 'gradelbl';
        if (!roles.some(isCount)) {
          var ni = vals.findIndex(function (v, i) { return i !== gi && roles[i] === 'skip' && isNumericVals(v); });
          if (ni >= 0) roles[ni] = 'total';
        }
      }
    }
  }

  function renderMap() {
    $('map-lead').innerHTML = '「' + esc(book.fileName) + '」の ' + (headerIdx + 1) + ' 行目を見出しとして読みました（データ ' + Math.max(0, grid.length - dataStart) + ' 行' +
      (headerIdx > 0 ? '・上の ' + headerIdx + ' 行はタイトルとして飛ばしました' : '') + '）。';
    document.querySelectorAll('.mode button').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === mode); });
    var body = grid.slice(dataStart, dataStart + 60);
    var item = function (i) {
      var r = roles[i], used = r !== 'skip' && r !== 'person', ex = [];
      for (var j = 0; j < body.length && ex.length < 3; j++) { var v = body[j][i]; if (v && ex.indexOf(v) < 0) ex.push(v); }
      var exTxt = !ex.length ? '<span class="muted">（空欄）</span>'
        : r === 'person' ? '●●● <span class="muted">（伏せています・送信しません）</span>'
        : ex.map(esc).join('<span class="muted">　</span>');
      var opts = ROLES.filter(function (x) { return !x.mode || x.mode === mode || x.k === r; })
        .map(function (x) { return '<option value="' + x.k + '"' + (x.k === r ? ' selected' : '') + '>' + x.l + '</option>'; }).join('');
      return '<div class="mcol ' + (used ? 'used' : 'off') + '"><div class="mh"><span class="cl">' + (i + 1) + '列目</span>' + esc(headers[i]) + '</div>' +
        '<select data-col="' + i + '" aria-label="' + esc(headers[i]) + 'の意味">' + opts + '</select>' +
        '<div class="mv"><span class="lb muted">例</span>' + exTxt + '</div></div>';
    };
    var on = [], off = [];
    headers.forEach(function (_, i) { (roles[i] !== 'skip' && roles[i] !== 'person' ? on : off).push(item(i)); });
    $('map-list').innerHTML = (on.length ? on.join('') : '<div class="mcol"><span class="muted">使う列がまだありません。下の「使わない列」から選んでください。</span></div>') +
      (off.length ? '<details id="map-more"' + (mapMoreOpen || !on.length ? ' open' : '') + '><summary>使わない列・個人の情報の列（' + off.length + '列）' + (mode === 'roster' ? '' : 'を見る') + '</summary>' + off.join('') + '</details>' : '');
    var more = $('map-more');
    if (more) more.addEventListener('toggle', function () { mapMoreOpen = more.open; });
    var msgs = [];
    if (memo) msgs.push(note('ok', 'history', '前回と同じ読み取り方を使いました。<a href="#" id="memo-reset">自動判定に戻す</a>'));
    if (singleTeam()) msgs.push(note('info', 'functions', 'チーム名の列が無いため、表の行をすべて足して <b>' + esc(singleName()) + '</b> 1チーム分として数えます' +
      (roles.indexOf('gradelbl') >= 0 ? '（合計の行は除き、マネージャーの行はマネージャー数にします）' : '') + '。'));
    else if (roles.indexOf('team') < 0) msgs.push(note('err', 'error', 'チーム名の列が見つかりません。チーム名が入っている列で「チーム名」を選んでください。'));
    if (mode === 'roster') {
      msgs.push(note('info', 'groups', 'チームごとに人数を数えます。氏名などは ●●● で伏せ、送信しません。'));
      if (roles.indexOf('gender') < 0) msgs.push(note('warn', 'warning', '性別の列が無いため、全員を男子として数えます。'));
      if (teams.length >= 3 && teams.every(function (t) { return t.rows === 1; })) {
        msgs.push(note('warn', 'warning', 'どのチームも1行（1人）しかありません。選手の名簿ではなく、チームの一覧（代表者の名簿など）ではありませんか？ 選手の名簿を入れるか、人数の列がある表なら「1行に1チーム」にしてください。'));
      }
    } else if (unregList()) {
      msgs.push(note('info', 'person_off', '人数の列が無い「構成員未登録」のチーム一覧として読みます。すべてのチームを「構成員未登録」にします（③で変えられます）。'));
    } else if (!roles.some(isCount)) {
      msgs.push(note('err', 'error', '人数の列が見つかりません。人数の列を選ぶか、名簿なら「1行に1人」にしてください。'));
    }
    if (roles.indexOf('grade') >= 0) msgs.push(note('info', 'functions', '学年ごとの人数の列を足して合計にします。'));
    var multi = ['male', 'female'].filter(function (k) { return roles.filter(function (r) { return r === k; }).length > 1; });
    if (multi.length) msgs.push(note('info', 'functions', '「' + multi.map(function (k) { return ROLE_LABEL[k]; }).join('」「') + '」の列が複数あるので足し合わせます。'));
    if (roles.indexOf('city') < 0 && roles.indexOf('addr') < 0) msgs.push(note('warn', 'warning', '市区町村の列が無いため、前年度のデータから補います。'));
    var stateMsg = stateNote();
    if (stateMsg) msgs.push(stateMsg);
    $('map-msg').innerHTML = msgs.join('');
    $('map-msg').querySelectorAll('input[data-state]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        stateKeep[cb.dataset.state] = cb.checked;
        aggregateAndBuild();
        renderMap();
      });
    });
    var mr = $('memo-reset');
    if (mr) mr.addEventListener('click', function (e) { e.preventDefault(); useSheet($('sheet-sel').value, true); });
    updateNav();
  }

  // ③の上の「どう読んだか」の1行（②を飛ばしたときも、ここから②を開ける）
  function renderReadLine() {
    var el = $('read-line');
    if (fromPrev) { el.innerHTML = '<span class="msi">history</span><span class="tx">前年度の一覧から入力しています。人数を入れてください（薄い数字は前年度の人数です）。</span>'; return; }
    if (resumed) { el.innerHTML = '<span class="msi">restore</span><span class="tx">途中保存した内容から再開しています' + (book && book.fileName ? '（' + esc(book.fileName) + '）' : '') + '。</span>'; return; }
    if (!book || !headers.length) { el.innerHTML = ''; return; }
    var info = lastLoadInfo || {}, sheet = $('sheet-sel').value;
    var kind = mode === 'roster' ? '選手の名簿（1行に1人）' : singleTeam() ? '1チーム分の表' : unregList() ? '構成員未登録のチーム一覧' : '人数表（1行に1チーム）';
    el.innerHTML = '<span class="msi">description</span><span class="tx">「' + esc(book.fileName) + '」' + (book.names.length > 1 ? 'のシート「' + esc(sheet) + '」' : '') +
      'を <b>' + kind + '</b> として読みました（' + (info.rows || 0) + '行 → ' + teams.length + 'チーム' + (memo ? '・前回と同じ読み取り方' : '') + '）</span>' +
      '<button class="btn sm" id="btn-remap"><span class="msi">tune</span>読み取り方を確認・直す</button>';
  }

  // 在籍・活動の状況の列の案内（値ごとに数える／数えないを選べる）
  function stateNote() {
    var sI = roles.indexOf('state');
    if (sI < 0) return '';
    var h = headers[sI], info = lastLoadInfo || {}, states = info.states || {};
    var who = mode === 'roster' ? '人' : 'チーム';
    if (LEFT_DATE_HEAD_RE.test(hkey(h))) {
      var b = nk((org && org.baseDate) || CFG.SURVEY_BASE_DATE || '基準日');
      return note('info', 'person_remove', '「' + esc(h) + '」に ' + esc(b) + ' 以前の日付がある' + who + 'は数えません' +
        (mode === 'roster' ? '（' + (info.excluded || 0) + '人）' : '（「解散・休止」にします）') + '。');
    }
    var vals = Object.keys(states).sort(function (a, b) { return states[b] - states[a]; });
    if (vals.length > 20 || vals.some(function (v) { return v.length > 16; })) {
      return note('warn', 'warning', '「' + esc(h) + '」の値の種類が多いため、在籍・活動の状況としては使いません。違う列なら「使わない」にしてください。');
    }
    var chips = vals.map(function (v) {
      var on = stateCounts(v, h), st = stateOf(v, h);
      return '<label style="display:inline-flex;align-items:center;gap:4px;margin:4px 10px 0 0;white-space:nowrap' + (on ? '' : ';text-decoration:line-through;opacity:.7') + '">' +
        '<input type="checkbox" data-state="' + esc(v) + '"' + (on ? ' checked' : '') + '>' + (v ? esc(v) : '（空欄）') +
        '<span class="muted">' + states[v] + (st === '?' && !Object.prototype.hasOwnProperty.call(stateKeep, v) ? '・要確認' : '') + '</span></label>';
    }).join('');
    var lead = mode === 'roster'
      ? '「' + esc(h) + '」で、チェックを外した値の人は数えません（退部・休部などは最初から外しています）。'
      : '「' + esc(h) + '」で、チェックを外した値のチームは「解散・休止」（未登録は「構成員未登録」）にします。';
    return note('info', 'person_remove', lead + '<div>' + chips + '</div>');
  }

  // ═══ 集計 ═══
  function aggregateAndBuild() {
    var res = aggregate();
    lastLoadInfo = res.info;
    teams = res.groups;
    buildTeams();
  }

  function aggregate() {
    var idx = function (k) { var a = []; roles.forEach(function (r, i) { if (r === k) a.push(i); }); return a; };
    var tI = roles.indexOf('team'), cI = roles.indexOf('city'), aI = roles.indexOf('addr'), gI = roles.indexOf('gender');
    var pI = roles.indexOf('place'), hI = roles.indexOf('hp');
    var mIs = idx('male'), fIs = idx('female'), tIs = idx('total'), gmIs = idx('mgr'), grIs = idx('grade'), glI = roles.indexOf('gradelbl');
    var sI = roles.indexOf('state'), sH = sI >= 0 ? headers[sI] : '';
    var info = { blank: 0, totalRows: 0, rows: 0, example: 0, excluded: 0, states: {} };
    var single = singleTeam(), unreg = unregList();
    if (tI < 0 && !single) return { groups: [], info: info };
    var map = new Map(), order = [];
    var lastTeam = '', lastCity = '';
    var preMgr = 0;   // 1チーム分の表のマネージャーの行
    var numOf = function (row, is) {   // 数えられる値の合計（無ければ null）
      var s = null;
      is.forEach(function (i) { var v = parseNum(row[i]); if (v !== null && !isNaN(v)) s = (s || 0) + v; });
      return s;
    };
    grid.slice(dataStart).forEach(function (row) {
      var others = row.filter(function (c, i) { return i !== tI && i !== cI && c !== ''; });
      var team = tI >= 0 ? (row[tI] || '') : '';
      var cityRaw = cI >= 0 ? row[cI] : (aI >= 0 ? row[aI] : '');
      if (single) {
        // 1チーム分の表：行の見出し（学年の列、無ければ最初の文字のセル）で合計・マネージャーの行を見分ける
        var label = nk(glI >= 0 ? row[glI] : (row.find(function (c) { return c && isNaN(parseNum(c)); }) || '')).replace(/\s/g, '');
        if (label === headers[glI]) return;
        if (TOTAL_ROW_RE.test(label)) { info.totalRows++; return; }
        var counts = mIs.concat(fIs, tIs, grIs);
        if (numOf(row, counts) === null && !row.some(function (c, i) { return counts.indexOf(i) >= 0 && c !== ''; })) return;
        team = singleName();
        if (/マネ|^MG$/i.test(label)) {
          var gm = mIs.length || fIs.length ? numOf(row, mIs.concat(fIs)) : numOf(row, tIs.concat(grIs));
          preMgr += gm || 0;
          return;
        }
      }
      if (mode === 'roster') {
        if (!team && others.length) { team = lastTeam; if (!cityRaw) cityRaw = lastCity; }
        else if (team) { if (team !== lastTeam && !cityRaw) lastCity = ''; lastTeam = team; if (cityRaw) lastCity = cityRaw; else cityRaw = lastCity; }
      }
      if (!team) { if (others.length) info.blank++; return; }
      if (!single) {
        if (TOTAL_ROW_RE.test(nk(team).replace(/\s/g, ''))) { info.totalRows++; return; }
        if (team === headers[tI]) return;   // 途中に繰り返された見出し行
        if (isExampleRow(row, team)) { info.example++; return; }   // 記入例・注記の行
      }
      if (mode === 'roster' && !others.length) return;
      info.rows++;
      var key = single ? 'single' : normName(team) + '|' + nk(cityRaw);
      var g = map.get(key);
      if (!g) {
        g = { uid: uidSeq++, name: team, cityRaw: cityRaw, male: null, female: null, totalDecl: null, mgr: null, place: '', hp: '', rows: 0, unknown: 0, bad: [], status: unreg ? 'unreg' : 'active' };
        map.set(key, g); order.push(g);
      }
      if (single && !g.cityRaw && cityRaw) g.cityRaw = cityRaw;
      g.rows++;
      if (sI >= 0) {
        // 在籍・活動の状況：名簿は数えない人を除き、人数表は活動していないチームの「状況」を変える
        var sv = nk(row[sI]).replace(/\s/g, ''), st = stateOf(sv, sH), keep = stateCounts(sv, sH);
        info.states[sv] = (info.states[sv] || 0) + 1;
        var decided = Object.prototype.hasOwnProperty.call(stateKeep, sv);
        if (mode === 'roster') {
          if (!keep) {
            g.excluded = (g.excluded || 0) + 1; info.excluded++;
            if (g.male === null) { g.male = 0; g.female = 0; }
            return;
          }
          if (st === '?' && !decided) g.stateUnknown = (g.stateUnknown || 0) + 1;
        } else if (!keep) {
          g.status = st === 'unreg' ? 'unreg' : 'closed';
        } else if (st === '?' && !decided) g.stateUnknown = (g.stateUnknown || 0) + 1;
      }
      var add = function (field, is) {
        is.forEach(function (i) {
          var v = parseNum(row[i]);
          if (v === null) return;
          if (isNaN(v)) { g.bad.push(headers[i] + '「' + row[i] + '」'); return; }
          g[field] = (g[field] || 0) + v;
        });
      };
      if (mode === 'table') {
        add('male', mIs); add('female', fIs); add('totalDecl', tIs); add('mgr', gmIs); add('gradeSum', grIs);
      } else {
        var sx = gI >= 0 ? parseSex(row[gI]) : 'm';
        if (g.male === null) { g.male = 0; g.female = 0; }
        if (sx === 'f') g.female++;
        else { g.male++; if (sx === '?') g.unknown++; }
      }
      if (pI >= 0 && !g.place && row[pI]) g.place = row[pI];
      if (hI >= 0 && !g.hp && row[hI]) g.hp = row[hI];
    });
    order.forEach(function (g) {
      // 学年別の人数は、合計の列が無ければ合計として使う
      if (g.totalDecl === null && g.gradeSum !== undefined && g.gradeSum !== null) g.totalDecl = g.gradeSum;
      delete g.gradeSum;
      if (single && preMgr) g.mgr = (g.mgr || 0) + preMgr;
    });
    return { groups: order, info: info };
  }

  // ═══ 前年度との照合 ═══
  function buildTeams() {
    if (!org) return;
    var used = new Set();
    teams.forEach(function (t) {
      var r = resolveCity(t.cityRaw);
      t.city = r.city; t.cityNote = r.note || ''; t.cityErr = r.err || '';
      if (!t.manual) t.prev = null;
    });
    var pick = function (t, cands) {
      if (!cands.length) return null;
      var same = cands.filter(function (p) { return t.city && p.city === t.city; });
      if (same.length === 1) return same[0];
      return cands.length === 1 ? cands[0] : null;
    };
    // ① 正規化した名前が一致 ② 一方が他方を含む（同じ市区町村）
    teams.forEach(function (t) {
      if (t.prev) { used.add(t.prev._i); return; }
      var n = normName(t.name);
      var p = pick(t, prevTeams.filter(function (q) { return !used.has(q._i) && q._n === n; }));
      if (p) { t.prev = p; used.add(p._i); }
    });
    teams.forEach(function (t) {
      if (t.prev) return;
      var n = normName(t.name);
      var c = prevTeams.filter(function (q) { return !used.has(q._i) && sameTeam(q._n, n) && (!t.city || q.city === t.city); });
      if (c.length === 1) { t.prev = c[0]; used.add(c[0]._i); }
    });
    // ③ かっこ書き（「（東都大学野球連盟）」など）と硬式・軟式を除いた名前で照合
    var loose = function (n) { return normName(String(n).normalize('NFKC').replace(/[(【\[][^)】\]]*[)】\]]/g, '')).replace(/準?硬式|軟式/g, ''); };
    teams.forEach(function (t) {
      if (t.prev) return;
      var n = loose(t.name);
      if (n.length < 2) return;
      var c = prevTeams.filter(function (q) { return !used.has(q._i) && sameTeam(loose(q.name), n) && (!t.city || q.city === t.city); });
      if (c.length === 1) { t.prev = c[0]; used.add(c[0]._i); }
    });
    // ④ 前年度に1チームだけの団体（大学・独立リーグなど）で、照合できていないのが1つずつなら同じチーム
    if (prevTeams.length === 1 && !used.has(prevTeams[0]._i)) {
      var rest = teams.filter(function (t) { return !t.prev && counted(t); });
      if (rest.length === 1) { rest[0].prev = prevTeams[0]; used.add(prevTeams[0]._i); }
    }
    teams.forEach(function (t) {
      if (!t.city && t.prev && MUNI_SET.has(t.prev.city)) {
        t.city = t.prev.city;
        t.cityNote = t.cityRaw ? '前年度の市区町村を使用' : '市区町村は前年度から補完';
        t.cityErr = '';
      }
    });
    dropped = prevTeams.filter(function (p) { return !used.has(p._i); })
      .sort(function (a, b) { return a.city < b.city ? -1 : a.city > b.city ? 1 : 0; });
    renderTeams();
  }

  // ═══ チェック ═══
  function totalOf(t) {
    if (t.male !== null || t.female !== null) return (t.male || 0) + (t.female || 0);
    return t.totalDecl;
  }

  function validate(t, dupCount) {
    var is = [];
    var add = function (lv, msg) { is.push({ lv: lv, msg: msg }); };
    if (!nk(t.name)) add('err', 'チーム名が空欄です');
    if (t.status === 'closed') {
      add('info', '解散・休止（合計に入れません）');
      if (dupCount > 1) add('err', '同じチームの行が重複しています');
      return is;
    }
    if (!t.city) add('err', t.cityErr || '市区町村を選んでください');
    else if (t.cityNote) add('info', t.cityNote);
    t.bad.forEach(function (b) { add('err', '人数として読めない値：' + b); });
    var tot = totalOf(t);
    if (t.status === 'unreg') {
      add('info', '構成員未登録（チームは存続）');
      if (tot) add('warn', '人数が入っています。登録ありではないか確認');
    } else if (tot === null || tot === 0) add('err', fromPrev && tot === null ? '人数を入れてください（未登録なら「状況」で選択）' : '人数が入っていません（未登録なら「状況」で選択）');
    else {
      if (t.male === null && t.female === null) add('warn', '男女別が不明（合計のみ）');
      if (t.totalDecl !== null && (t.male !== null || t.female !== null) && t.totalDecl !== tot) add('warn', '表の合計' + t.totalDecl + '人と男女の和' + tot + '人が不一致');
      if (t.prev && t.prev.total > 0) {
        var diff = tot - t.prev.total;
        if (Math.abs(diff) >= 10 && Math.abs(diff) / t.prev.total >= 0.5) add('warn', '前年度 ' + t.prev.total + '人 → ' + tot + '人（大きく変化）');
      }
      if (tot > 200) add('warn', '人数が多すぎないか確認');
    }
    if (t.unknown) add('warn', '性別不明の' + t.unknown + '人を男子として数えました');
    if (t.excluded) add('info', '退部・休部などで数えなかった ' + t.excluded + '人');
    if (t.stateUnknown) add('warn', '在籍・活動の状況が読めない' + (mode === 'roster' ? ' ' + t.stateUnknown + '人を数えました' : '値です。登録状況を確認'));
    if (dupCount > 1) add('err', '同じチームの行が重複しています');
    if (t.rows > 1 && mode === 'table') add('info', t.rows + '行を合算');
    var others = (otherIdx.get(normName(t.name)) || []).filter(function (o) { return !t.city || o.city === t.city; });
    if (others.length) {
      var lg = Array.from(new Set(others.map(function (o) { return shortLeague(o.league); })));
      add('info', '他団体（' + lg.join('・') + '）にも同名チームあり');
    }
    return is;
  }
  function shortLeague(l) {
    return String(l || '').replace(/^(一般財団法人|一般社団法人|公益財団法人)/, '').replace(/埼玉県/g, '').split('／')[0].slice(0, 14);
  }
  function levelOf(is) {
    return is.some(function (i) { return i.lv === 'err'; }) ? 'err' : is.some(function (i) { return i.lv === 'warn'; }) ? 'warn' : '';
  }
  function dupMap() {
    var m = new Map();
    teams.forEach(function (t) { var k = normName(t.name) + '|' + t.city; m.set(k, (m.get(k) || 0) + 1); });
    return m;
  }

  // ═══ チーム一覧の表示 ═══
  var hasMgr = function () { return teams.some(function (t) { return t.mgr !== null; }); };

  function cityOptions(sel) {
    return '<option value="">— 選んでください —</option>' + MUNI.map(function (n) {
      return '<option' + (n === sel ? ' selected' : '') + '>' + esc(n) + '</option>';
    }).join('');
  }

  function renderTeams() {
    var mgr = hasMgr();
    var head = '<thead><tr><th>#</th><th>チーム名</th><th>市区町村</th><th>状況</th><th>男子</th><th>女子</th><th>合計</th>' +
      (mgr ? '<th>ﾏﾈｰｼﾞｬｰ</th>' : '') + '<th>確認事項</th><th>前年度</th><th></th></tr></thead>';
    var body = teams.map(function (t, i) { return rowHTML(t, i, mgr); }).join('');
    $('teams-tbl').innerHTML = head + '<tbody>' + (body || '<tr><td colspan="11" class="muted">チームがありません</td></tr>') + '</tbody>';
    renderDropped();
    refreshAll();
  }

  function rowHTML(t, i, mgr) {
    var numIn = function (f) {
      var ph = fromPrev && t.prev && (f === 'male' || f === 'female') ? ' placeholder="' + t.prev[f] + '" title="前年度 ' + t.prev[f] + '人"' : '';
      return '<input type="number" min="0" step="1" inputmode="numeric" data-f="' + f + '" value="' + (t[f] === null ? '' : t[f]) + '"' + ph + '>';
    };
    var stSel = '<select data-f="status" class="st-sel">' + Object.keys(STATUS).map(function (k) {
      return '<option value="' + k + '"' + ((t.status || 'active') === k ? ' selected' : '') + '>' + STATUS[k] + '</option>';
    }).join('') + '</select>';
    var raw = (t.cityRaw && nk(t.cityRaw) !== t.city) ? '<div class="raw">元の表記：' + esc(t.cityRaw) + '</div>' : '';
    var prev = t.prev
      ? '<span class="tag cont">継続</span> ' + (normName(t.prev.name) !== normName(t.name) ? '<span class="raw">' + esc(t.prev.name) + '</span> ' : '') + t.prev.total + '人'
      : '<span class="tag new">新規</span>';
    return '<tr data-uid="' + t.uid + '"><td class="muted c-no">' + (i + 1) + '</td>' +
      '<td class="c-name" data-label="チーム名"><input type="text" data-f="name" value="' + esc(t.name) + '" aria-label="チーム名"></td>' +
      '<td class="c-city" data-label="市区町村"><select data-f="city" aria-label="市区町村">' + cityOptions(t.city) + '</select>' + raw + '</td>' +
      '<td class="c-st" data-label="状況">' + stSel + '</td>' +
      '<td data-label="男子">' + numIn('male') + '</td><td data-label="女子">' + numIn('female') + '</td>' +
      '<td class="tot" data-label="合計"></td>' + (mgr ? '<td data-label="マネージャー">' + numIn('mgr') + '</td>' : '') +
      '<td class="iss"></td><td class="c-prev" data-label="前年度">' + prev + '</td>' +
      '<td class="c-del"><button class="del" title="この行を削除" aria-label="この行を削除" data-del="1"><span class="msi">delete</span></button></td></tr>';
  }

  function dropRes(t) { return t.status === 'closed' ? '解散・休止' : t.status === 'unreg' ? '構成員未登録' : '今年も活動（③で人数を入力）'; }
  function renderDropped() {
    var decided = teams.filter(function (t) { return t.fromDrop; });
    $('drop-title').textContent = dropped.length
      ? '前年度にあったチームが ' + dropped.length + ' 件、今回の表にありません'
      : '前年度のチーム ' + decided.length + ' 件の状況を選びました';
    var todo = dropped.map(function (p, i) {
      return '<li><div class="who"><span class="nm">' + esc(p.name) + '</span><span class="muted">' + esc(p.city) + '・前年度 ' + p.total + '人</span></div>' +
        '<div class="ch"><button class="btn sm" data-drop="active" data-i="' + i + '"><span class="msi">add</span>今年も活動</button>' +
        '<button class="btn sm" data-drop="unreg" data-i="' + i + '">構成員未登録</button>' +
        '<button class="btn sm" data-drop="closed" data-i="' + i + '">解散・休止</button></div></li>';
    }).join('');
    $('drop-todo').innerHTML = dropped.length
      ? (dropped.length > 1 ? '<div class="row" style="margin:0 0 10px"><button class="btn" data-drop-all><span class="msi">done_all</span>残りの ' + dropped.length + ' 件をまとめて「解散・休止」にする</button></div>' : '') +
        '<div class="box" style="padding:2px 12px"><ul class="drop-list">' + todo + '</ul></div>'
      : (decided.length ? note('ok', 'check_circle', 'すべてのチームの状況を選びました。「次へ」で進んでください。') : '');
    $('drop-done').innerHTML = decided.length
      ? '<div class="drop-h">選んだチーム（' + decided.length + '件）</div><div class="box" style="padding:2px 12px"><ul class="drop-list">' + decided.map(function (t) {
        return '<li class="decided"><div class="who"><span class="nm">' + esc(t.prev ? t.prev.name : t.name) + '</span><span class="muted">' + esc(t.prev ? t.prev.city : t.city) + '</span></div>' +
          '<span class="res">' + dropRes(t) + '</span><button class="btn sm" data-undrop="' + t.uid + '"><span class="msi">undo</span>取り消す</button></li>';
      }).join('') + '</ul></div>'
      : '';
  }
  // 前年度のチームを、選んだ状況で今年度の一覧に入れる
  function takeDropped(i, status) {
    var p = dropped.splice(i, 1)[0];
    if (!p) return null;
    var r = resolveCity(p.city);
    var t = { uid: uidSeq++, name: p.name, cityRaw: p.city, city: r.city, cityNote: '', cityErr: r.err || '', male: null, female: null, totalDecl: null, mgr: null,
      place: '', hp: '', rows: 1, unknown: 0, bad: [], prev: p, manual: true, status: status, fromDrop: true };
    teams.push(t);
    return t;
  }

  function refreshAll() {
    var dm = dupMap();
    var onlyIss = $('only-issues').checked;
    var nErr = 0, nWarn = 0, sm = 0, sf = 0, st = 0, nCont = 0, nClosed = 0;
    teams.forEach(function (t) {
      var is = validate(t, dm.get(normName(t.name) + '|' + t.city));
      var lv = levelOf(is);
      if (lv === 'err') nErr++; else if (lv === 'warn') nWarn++;
      if (counted(t)) {
        sm += t.male || 0; sf += t.female || 0; st += totalOf(t) || 0;
        if (t.prev) nCont++;
      } else nClosed++;
      var tr = document.querySelector('#teams-tbl tr[data-uid="' + t.uid + '"]');
      if (!tr) return;
      tr.className = (lv ? 'lv-' + lv : '') + (t.status === 'closed' ? ' closed' : '');
      tr.classList.toggle('hidden', onlyIss && !lv);
      var tot = totalOf(t);
      tr.querySelector('.tot').innerHTML = tot === null ? '<span class="muted">—</span>' : '<b>' + tot + '</b>' + (t.male === null && t.female === null ? '<div class="raw">合計のみ</div>' : '');
      tr.querySelector('[data-f="city"]').classList.toggle('bad', !t.city);
      tr.querySelector('[data-f="name"]').classList.toggle('bad', !nk(t.name));
      tr.querySelector('.iss').innerHTML = is.map(function (x) { return '<div class="' + x.lv + '">' + esc(x.msg) + '</div>'; }).join('');
    });
    var info = lastLoadInfo || {}, nLive = teams.length - nClosed;
    var kp = function (lb, val, unit, sub, cls) {
      return '<div class="kp ' + (cls || '') + '"><span class="lb">' + lb + '</span><b>' + val + (unit ? '<small>' + unit + '</small>' : '') + '</b><span class="sub">' + sub + '</span></div>';
    };
    var banner = function (lv, icon, head, body, jump) {
      return '<div class="banner ' + lv + '" role="status"><span class="msi">' + icon + '</span><div class="tx"><b>' + head + '</b>' + body + '</div>' +
        (jump ? '<button class="btn" data-jump="' + lv + '"><span class="msi">arrow_downward</span>最初の1件へ</button>' : '') + '</div>';
    };
    var excl = [];
    if (info.totalRows) excl.push('合計の行 ' + info.totalRows);
    if (info.blank) excl.push('チーム名が空の行 ' + info.blank);
    if (info.example) excl.push('記入例・注記の行 ' + info.example);
    if (info.excluded) excl.push('退部・休部など ' + info.excluded + '人');
    $('sum').innerHTML = '<div class="kpi">' +
      kp('チーム', nLive, '', '継続 ' + nCont + '・新規 ' + (nLive - nCont)) +
      kp('選手', st, '人', '男子 ' + sm + '・女子 ' + sf) +
      (nClosed ? kp('解散・休止', nClosed, '', '合計に入れません', 'mute') : '') + '</div>' +
      (!teams.length ? ''
        : nErr ? banner('err', 'error', '直す行が ' + nErr + ' 件あります', '赤い行の「確認事項」を見て、表の中で直してください。', true)
        : nWarn ? banner('warn', 'info', '確認だけでよい行が ' + nWarn + ' 件あります', 'オレンジの行を確かめて、表の下の「確認しました」にチェックを入れてください。', true)
        : banner('ok', 'check_circle', '直すところはありません', 'チーム名と人数を確かめて「次へ」を押してください。', false)) +
      (excl.length ? '<div class="excl">数えなかった行：' + excl.join('・') + '</div>' : '');
    stats = { nErr: nErr, nWarn: nWarn };
    show($('chk-warn-wrap'), nWarn > 0);
    updateNav();
    saveDraft();
  }

  function bindTeams() {
    var tbl = $('teams-tbl');
    var find = function (el) { var tr = el.closest('tr[data-uid]'); return tr ? teams.find(function (t) { return t.uid === +tr.dataset.uid; }) : null; };
    tbl.addEventListener('input', function (e) {
      var f = e.target.dataset.f, t = find(e.target);
      if (!f || !t) return;
      if (f === 'name') t.name = e.target.value;
      else if (f === 'city') { t.city = e.target.value; t.cityErr = ''; t.cityNote = ''; }
      else if (f === 'status') t.status = e.target.value;
      else {
        var v = e.target.value === '' ? null : Math.max(0, Math.floor(+e.target.value));
        t[f] = v;
        if (f === 'male' || f === 'female') t.bad = [];
      }
      refreshAll();
    });
    tbl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-del]');
      if (!b) return;
      var t = find(b);
      if (!t || !confirm('「' + (t.name || '（名前なし）') + '」の行を削除しますか？')) return;
      teams = teams.filter(function (x) { return x !== t; });
      if (t.prev) dropped.push(t.prev);
      renderTeams();
    });
    document.querySelector('section[data-step="4"]').addEventListener('click', function (e) {
      var b = e.target.closest('[data-drop],[data-drop-all],[data-undrop]');
      if (!b) return;
      if (b.hasAttribute('data-drop-all')) {
        if (!confirm('残りの ' + dropped.length + ' チームを、まとめて「解散・休止」にしますか？')) return;
        while (dropped.length) takeDropped(0, 'closed');
        renderTeams();
        return;
      }
      if (b.dataset.undrop) {
        var u = teams.find(function (t) { return t.uid === +b.dataset.undrop; });
        if (!u) return;
        teams = teams.filter(function (t) { return t !== u; });
        if (u.prev) dropped.push(u.prev);
        renderTeams();
        return;
      }
      var t = takeDropped(+b.dataset.i, b.dataset.drop);
      renderTeams();
      // 今年も活動するチームは③で人数を入れてもらう
      if (t && t.status === 'active') { goStep(3); focusLast(); }
    });
    $('btn-add').addEventListener('click', function () {
      teams.push({ uid: uidSeq++, name: '', cityRaw: '', city: '', cityNote: '', cityErr: '', male: null, female: null, totalDecl: null, mgr: null, place: '', hp: '', rows: 1, unknown: 0, bad: [], prev: null, manual: true, status: 'active' });
      renderTeams();
      focusLast();
    });
    $('only-issues').addEventListener('change', refreshAll);
    ['chk-warn', 'chk-consent'].forEach(function (id) { $(id).addEventListener('change', updateNav); });
    ['rep-name', 'rep-mail'].forEach(function (id) { $(id).addEventListener('input', updateNav); });
    ['rep-name', 'rep-mail', 'rep-note'].forEach(function (id) { $(id).addEventListener('input', saveDraft); });
    ['chk-warn', 'chk-consent'].forEach(function (id) { $(id).addEventListener('change', saveDraft); });
    $('draft-box').addEventListener('click', function (e) {
      var b = e.target.closest('[data-draft]');
      if (!b) return;
      if (b.dataset.draft === 'resume') resumeDraft();
      else if (confirm('途中まで入力した内容を破棄しますか？')) { lsDel(draftKey()); $('draft-box').innerHTML = ''; }
    });
    $('btn-csv').addEventListener('click', downloadCSV);
    $('btn-print').addEventListener('click', function () { window.print(); });
    window.addEventListener('beforeprint', function () { if (step === 6) $('done-detail').open = true; });
    document.addEventListener('click', function (e) {
      if (e.target.closest('#btn-remap')) { e.preventDefault(); openMap(); }
      var j = e.target.closest('[data-jump]');
      if (j) { e.preventDefault(); jumpTo(j.dataset.jump); }
      if (e.target.closest('[data-csv]')) { e.preventDefault(); downloadCSV(); }
      if (e.target.closest('[data-retry]')) { e.preventDefault(); if (!needFor(5)) submit(); }
    });
    $('btn-again').addEventListener('click', function () { goStep(3); });
    $('btn-back').addEventListener('click', function () { if (step > 1) goStep(step - 1); });
    $('btn-next').addEventListener('click', function () { if (needFor(step)) return; if (step === 5) submit(); else goStep(step + 1); });
    $('stepper').addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (!b || +b.dataset.go >= step) return;
      if (+b.dataset.go === 2 && skipped(2) && canMap()) openMap();
      else goStep(+b.dataset.go);
    });
    $('map-list').addEventListener('change', function (e) {
      var s = e.target.closest('select[data-col]');
      if (!s) return;
      roles[+s.dataset.col] = s.value;
      memo = null;
      if (s.value === 'team') roles = roles.map(function (r, i) { return (r === 'team' && i !== +s.dataset.col) ? 'skip' : r; });
      aggregateAndBuild();
      renderMap();
    });
    document.querySelectorAll('.mode button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (mode === b.dataset.mode || resumed) return;
        memo = null;
        mode = b.dataset.mode;
        guessAllRoles();
        aggregateAndBuild();
        renderMap();
      });
    });
  }
  // ③ 赤・オレンジの最初の行へ
  function jumpTo(lv) {
    var tr = document.querySelector('#teams-tbl tr.lv-' + lv + ':not(.hidden)');
    if (!tr) return;
    tr.scrollIntoView({ block: 'center', behavior: 'smooth' });
    tr.classList.remove('flash'); void tr.offsetWidth; tr.classList.add('flash');
    var f = tr.querySelector('.bad') || tr.querySelector('input,select');
    if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 350);
  }
  function focusLast() {
    var rows = document.querySelectorAll('#teams-tbl tbody tr[data-uid]');
    var last = rows[rows.length - 1];
    if (last) { last.scrollIntoView({ block: 'center' }); var inp = last.querySelector('input[data-f="name"]'); if (inp && !inp.value) inp.focus(); else last.querySelector('input[data-f="male"]').focus(); }
  }

  // ═══ 提出 ═══
  function payload() {
    var dm = dupMap();
    return {
      action: 'submitSurvey',
      k: org.token,
      year: YEAR,
      org: org.name,
      rep: { name: nk($('rep-name').value), email: nk($('rep-mail').value) },
      note: $('rep-note').value.trim(),
      consent: $('chk-consent').checked,
      source: { file: book ? book.fileName : '', mode: fromPrev ? 'prev' : mode, rows: (lastLoadInfo || {}).rows || 0, resumed: resumed },
      format: (!resumed && !fromPrev && headers.length) ? currentFormat() : null,
      teams: teams.map(function (t) {
        var is = validate(t, dm.get(normName(t.name) + '|' + t.city));
        return {
          name: nk(t.name), city: t.city, male: t.male, female: t.female, total: totalOf(t), mgr: t.mgr,
          place: t.place, hp: t.hp,
          prevName: t.prev ? t.prev.name : '', prevTotal: t.prev ? t.prev.total : null,
          kind: t.prev ? '継続' : '新規',
          status: STATUS[t.status] || STATUS.active,
          checks: is.filter(function (x) { return x.lv !== 'info'; }).map(function (x) { return x.msg; }).join(' / ')
        };
      }),
      dropped: dropped.map(function (p) { return { name: p.name, city: p.city, prevTotal: p.total }; })
    };
  }

  function submit() {
    var btn = $('btn-next');
    var data = payload();
    var live = data.teams.filter(function (t) { return t.status !== STATUS.closed; });
    var total = live.reduce(function (s, t) { return s + (t.total || 0); }, 0);
    $('result').innerHTML = '';
    if (org.demo || !GAS) {
      rememberFormat(); rememberRep(); renderDone(data, '');
      clearTimeout(saveTimer); lsDel(draftKey());
      $('done-title').textContent = 'お試しのため、送信はしていません';
      $('done-msg').innerHTML = live.length + 'チーム・' + total + '人。実際にはこの内容が事務局に届きます（個人情報は含まれません）。' +
        '<details id="done-demo" style="text-align:left;margin-top:12px"><summary class="muted">送信されるデータ（お試し用の表示）</summary><pre style="white-space:pre-wrap;font-size:11px;max-height:240px;overflow:auto;background:#f6f6f6;padding:8px;border-radius:8px">' + esc(JSON.stringify(data, null, 2)) + '</pre></details>';
      goStep(6);
      return;
    }
    btn.disabled = true;
    btn.innerHTML = '<span class="msi">progress_activity</span>送信中…';
    fetch(GAS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error('サーバーの応答 ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) throw new Error(d && d.error ? d.error : '受け付けられませんでした');
        rememberFormat(); rememberRep(); renderDone(data, d.id);
        clearTimeout(saveTimer); lsDel(draftKey());
        $('done-title').textContent = '提出を受け付けました';
        $('done-msg').innerHTML = live.length + 'チーム・' + total + '人<br>受付番号：<b>' + esc(d.id) + '</b>（' + esc(d.receivedAt || '') + '）<br>ご協力ありがとうございました。';
        goStep(6);
      })
      .catch(function (e) {
        showFallback(e.message || String(e), live.length, total);
        updateNav();
      });
  }

  // 完了画面の控え（印刷用の見出しと、提出したチームの一覧）
  function renderDone(data, id) {
    $('done-head').textContent = org.name + '　' + YEAR + '年度 競技者数の提出の控え' + (id ? '（受付番号 ' + id + '）' : '') + '　' + new Date().toLocaleString('ja-JP');
    $('done-tbl').innerHTML = '<thead><tr><th>チーム名</th><th>市区町村</th><th>状況</th><th>男子</th><th>女子</th><th>合計</th></tr></thead><tbody>' +
      data.teams.map(function (t) {
        var n = function (v) { return v === null || v === undefined ? '' : v; };
        return '<tr><td>' + esc(t.name) + '</td><td>' + esc(t.city) + '</td><td>' + esc(t.status) + '</td><td>' + n(t.male) + '</td><td>' + n(t.female) + '</td><td>' + n(t.total) + '</td></tr>';
      }).join('') + '</tbody>';
    var nClosed = data.teams.filter(function (t) { return t.status === STATUS.closed; }).length;
    $('done-detail').querySelector('summary').textContent = '提出した内容を見る（' + (data.teams.length - nClosed) + 'チーム' + (nClosed ? '＋解散・休止 ' + nClosed : '') + '）';
    $('done-detail').open = false;
  }

  // 送信できなかったとき：もう一度送る／CSVを保存してメールで送る
  function showFallback(reason, n, total) {
    var to = CFG.SURVEY_FALLBACK_MAIL || '';
    var mail = '';
    if (to) {
      var subj = '【' + YEAR + '年度 競技者数】' + org.name + '（ページから送信できなかったため）';
      var body = org.name + 'の競技者数です。提出ページから送信できなかったため、CSVを添付してお送りします。\n\n' +
        'チーム数：' + n + '\n選手数：' + total + '人\n送信できなかった理由：' + reason + '\n\n※保存したCSVファイルを添付してください。';
      mail = '<a class="btn" id="fb-mail" href="mailto:' + encodeURIComponent(to).replace(/%40/g, '@') + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body) + '"><span class="msi">mail</span>メールを作成</a>';
    }
    $('result').innerHTML = note('err', 'error', '<b>送信できませんでした</b>（' + esc(reason) + '）<br>' +
      (to ? 'もう一度送るか、CSVを保存してメールに添付してください。' : 'もう一度送るか、CSVを保存して ' + esc(CFG.CONTACT_EMAIL || '事務局') + ' へお送りください。') +
      '<div class="row"><button class="btn" data-retry><span class="msi">refresh</span>もう一度送る</button>' +
      '<button class="btn" data-csv><span class="msi">download</span>CSVを保存</button>' + mail + '</div>');
  }

  // ═══ CSV ═══
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function dl(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function downloadCSV() {
    var p = payload();
    var lines = [['チーム名', '市区町村', '男子', '女子', '合計', 'マネージャー', '活動場所', 'ホームページ', '前年度のチーム名', '前年度の人数', '区分', '確認事項', '登録状況']]
      .concat(p.teams.map(function (t) { return [t.name, t.city, t.male, t.female, t.total, t.mgr, t.place, t.hp, t.prevName, t.prevTotal, t.kind, t.checks, t.status]; }));
    dl(YEAR + '年度_競技者数_' + org.name.replace(/[\\/:*?"<>|\s]/g, '') + '.csv', lines.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n'));
  }
  function downloadTemplate() {
    dl(YEAR + '年度_競技者数_記入用.csv', [
      'チーム名,市区町村,男子の人数,女子の人数,マネージャー数,活動場所,ホームページ',
      '（例）○○少年野球クラブ,川越市,15,3,1,川越市立○○小学校,https://example.com'
    ].join('\r\n') + '\r\n');
  }

  bindLoad();
  bindTeams();
  init();
})();
