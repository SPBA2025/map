/**
 * make-samples.js — 提出ページ（koushin.html）の読み込み確認用に、2025年度に各団体から届いたファイルの
 * 「形」だけを真似たダミーのサンプルを作る。
 *
 * 中身はすべて架空。チーム名は「ダミー○○」「サンプル大学」など、人数は適当な数、氏名は「選手1」など。
 * 実在の個人情報は一切含まない（実際のファイルからは列の並び・見出し・シート構成・文字コードだけを参考にする）。
 *
 * 使い方: node test-samples/make-samples.js
 *   SheetJS は vendor/xlsx.full.min.js（node scripts/vendor-sheetjs.js で取得）を使う。
 *   無ければ環境変数 XLSX_PATH で xlsx のファイルを指定する（例: XLSX_PATH=/path/to/node_modules/xlsx）。
 * 出力: test-samples/*.xlsx, *.csv, *.txt
 *   パスワード付きzip（10_*.zip）は zip コマンドがあれば作る（パスワードは dummy）。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const XLSX = (() => {
  const vendor = path.join(__dirname, '..', 'vendor', 'xlsx.full.min.js');
  if (fs.existsSync(vendor)) return require(vendor);
  if (process.env.XLSX_PATH) return require(process.env.XLSX_PATH);
  throw new Error('vendor/xlsx.full.min.js がありません。node scripts/vendor-sheetjs.js を実行してください。');
})();

const OUT = __dirname;
const out = (name) => path.join(OUT, name);

// ── Shift_JIS への変換（Node は Shift_JIS の書き出しを持たないので、読み取り側の表を裏返して作る） ──
let SJIS = null;
function toShiftJIS(text) {
  if (!SJIS) {
    SJIS = new Map();
    const dec = new TextDecoder('shift_jis');
    for (let b = 0xa1; b <= 0xdf; b++) SJIS.set(dec.decode(Uint8Array.of(b)), [b]);   // 半角カナ
    const leads = [];
    for (let b = 0x81; b <= 0x9f; b++) leads.push(b);
    for (let b = 0xe0; b <= 0xfc; b++) leads.push(b);
    for (const a of leads) for (let b = 0x40; b <= 0xfc; b++) {
      if (b === 0x7f) continue;
      const ch = dec.decode(Uint8Array.of(a, b));
      if (ch.length === 1 && ch !== '\ufffd' && !SJIS.has(ch)) SJIS.set(ch, [a, b]);
    }
  }
  const bytes = [];
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (c < 0x80) bytes.push(c);
    else if (SJIS.has(ch)) bytes.push(...SJIS.get(ch));
    else throw new Error('Shift_JIS にできない文字: ' + ch);
  }
  return Buffer.from(bytes);
}
const csvLine = (r) => r.map((v) => (/[",\r\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v))).join(',');

function sheet(rows, merges) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  if (merges) ws['!merges'] = merges.map((m) => XLSX.utils.decode_range(m));
  return ws;
}
function book(sheets) {
  const wb = XLSX.utils.book_new();
  sheets.forEach((s) => XLSX.utils.book_append_sheet(wb, s.ws, s.name));
  wb.Workbook = { Sheets: sheets.map((s) => ({ name: s.name, Hidden: s.hidden ? 1 : 0 })) };
  return wb;
}
const save = (wb, name) => { XLSX.writeFile(wb, out(name)); console.log('作成:', name); };

// ═══ 協議会の入力シート（タブが複数ある形） ═══
// 記入方法 / 記入例 / 入力シート / 市町村リスト。入力シートは
// タイトル行・団体名の行・2段見出し（「競技者数」の下に男子・女子・合計、結合セル）・No.の通し番号・下に合計行。
const HEAD1 = ['No.', '所属団体名', 'チーム名', 'チーム区分', '市区町村', '競技者数', '', '', '主な活動場所', 'ホームページ', 'X', 'Instagram'];
const HEAD2 = ['', '', '', '', '', '男子', '女子', '合計', '', '', '', ''];
const HEAD_MERGES = (r) => ['A', 'B', 'C', 'D', 'E', 'I', 'J', 'K', 'L'].map((c) => `${c}${r}:${c}${r + 1}`).concat([`F${r}:H${r}`]);

function inputSheet(orgName, teams, blankRows) {
  const rows = [
    ['【2025年度】埼玉県野球協議会 競技者人口入力シート'],
    ['団体名', orgName, '', 'ご記入者', '（記入者名）'],
    ['※ 2025年12月1日時点の人数をご記入ください。'],
    HEAD1, HEAD2
  ];
  let sm = 0, sf = 0;
  teams.forEach((t, i) => {
    rows.push([i + 1, orgName, t[0], t[1], t[2], t[3], t[4], t[3] + t[4], t[5] || '', t[6] || '', '', '']);
    sm += t[3]; sf += t[4];
  });
  for (let i = teams.length; i < teams.length + blankRows; i++) rows.push([i + 1, '', '', '', '', '', '', 0, '', '', '', '']);   // 通し番号と合計の式だけ入った空き行
  rows.push(['', '', '合計', '', '', sm, sf, sm + sf, '', '', '', '']);
  return sheet(rows, ['A1:L1'].concat(HEAD_MERGES(4)));
}
function exampleSheet(blankRows) {
  const rows = [['【記入例】'], [], [], HEAD1, HEAD2,
    ['（例）', '埼玉県○○連盟', '○○少年野球クラブ', '学童', '川越市', 15, 3, 18, '川越市立○○小学校', 'https://example.com', '', '']];
  for (let i = 0; i < blankRows; i++) rows.push([i + 2, '', '', '', '', '', '', 0, '', '', '', '']);
  return sheet(rows, HEAD_MERGES(4));
}
const guideSheet = () => sheet([['記入方法'], ['1. 「入力シート」にチームごとに1行ずつ記入してください。'], ['2. 市区町村は一覧から選んでください。'], ['3. 人数は選手のみ（マネージャーは含めない）。']]);
const muniSheet = () => sheet([['市町村名']].concat(['さいたま市西区', 'さいたま市北区', '川越市', '熊谷市', '川口市', '行田市', '秩父市', '所沢市', '飯能市', '加須市', '本庄市', '東松山市', '春日部市', '狭山市', '羽生市', '鴻巣市', '深谷市', '上尾市', '草加市', '越谷市', '蕨市', '戸田市', '入間市', '朝霞市', '志木市', '和光市', '新座市', '桶川市', '久喜市', '北本市', '八潮市', '富士見市', '三郷市', '蓮田市', '坂戸市', '幸手市', '鶴ヶ島市', '日高市', '吉川市', 'ふじみ野市', '白岡市'].map((n) => [n])));

// 01 協議会の入力シート（タブはすべて表示）
save(book([
  { name: '記入方法', ws: guideSheet() },
  { name: '記入例', ws: exampleSheet(10) },
  { name: '入力シート', ws: inputSheet('ダミー連盟', [
    ['ダミー北ファイターズ', '学童', '川越市', 14, 2, '川越市内の公園'],
    ['ダミー南スターズ', '学童', 'さいたま市浦和区', 11, 0],
    ['ダミー中央クラブ', '中学', '熊谷', 20, 1],
    ['ダミー東ベアーズ', '一般', '埼玉県春日部市ダミー町1-1', 25, 0, '', 'https://example.com/dummy'],
    ['ダミー西イーグルス', '一般', '所沢市', 18, 3]
  ], 25) },
  { name: '市町村リスト', ws: muniSheet() }
]), '01_協議会入力シート_複数タブ.xlsx');

// 02 協議会の入力シート（ボーイズ版：使わないタブを非表示。非表示の記入例には空き行が多い）
save(book([
  { name: '記入方法', ws: guideSheet(), hidden: true },
  { name: '記入例', ws: exampleSheet(60), hidden: true },
  { name: '入力シート', ws: inputSheet('ダミーボーイズ支部', [
    ['ダミー硬式ボーイズ', '中学', '上尾市', 32, 1],
    ['ダミー第二ボーイズ', '中学', '越谷市', 27, 0],
    ['ダミー第三ボーイズ', '小学', '狭山市', 12, 2]
  ], 5) },
  { name: '市町村リスト', ws: muniSheet(), hidden: true }
]), '02_協議会入力シート_非表示タブ.xlsx');

// 03 協議会の入力シート（1チームだけの団体：大学・独立リーグなど）
save(book([
  { name: '記入方法', ws: guideSheet() },
  { name: '記入例', ws: exampleSheet(10) },
  { name: '入力シート', ws: inputSheet('サンプル大学 硬式野球部', [['サンプル大学硬式野球部', '大学', '熊谷市', 80, 3]], 10) },
  { name: '市町村リスト', ws: muniSheet() }
]), '03_協議会入力シート_1チーム.xlsx');

// ═══ 大学：学年ごとの人数 ═══
// 04 縦（1行＝1学年）・男女別・タイトルあり・マネージャーの行・合計の行
save(book([{ name: 'Sheet1', ws: sheet([
  ['サンプル大学 硬式野球部 部員数（2025年12月1日現在）'],
  [],
  ['学年', '男子', '女子', '計'],
  ['4年', 17, 0, 17],
  ['3年', 33, 1, 34],
  ['2年', 30, 0, 30],
  ['1年', 25, 2, 27],
  ['マネージャー', 0, 4, 4],
  ['合計', 105, 7, 112]
], ['A1:D1']) }]), '04_大学_学年別_縦_男女別.xlsx');

// 05 縦・人数だけ（「17名」のように単位つき）・見出しなし
save(book([{ name: 'Sheet1', ws: sheet([
  ['4年', '17名'],
  ['3年', '34名'],
  ['2年', '30名'],
  ['1年', '27名'],
  ['計', '108名']
]) }]), '05_大学_学年別_縦_見出しなし.xlsx');

// 06 横（学年が列）・1行
save(book([{ name: '部員数', ws: sheet([
  ['大学名', '4年', '3年', '2年', '1年', '合計'],
  ['サンプル大学硬式野球部', 17, 34, 30, 27, 108]
]) }]), '06_大学_学年別_横.xlsx');

// 07 文章（メール本文のように1行で書かれたもの。貼り付けやテキストで届く形）
fs.writeFileSync(out('07_大学_学年別_文章.txt'), '4年17名／3年34名／2年30名／1年27名（うち女子3名）\r\n');
console.log('作成: 07_大学_学年別_文章.txt');

// ═══ リトルシニア北関東支部のシステム出力（Shift_JIS・CRLF） ═══
// 08 登録選手（1行＝1人）
{
  const teams = [['T001', 'ダミー北リトルシニア', 6, 1], ['T002', 'ダミー南リトルシニア', 4, 0], ['T003', 'ダミー東リトルシニア', 5, 2]];
  const rows = [['年度', '支部名', 'チームコード', 'チーム名', '選手ID', '氏名', 'フリガナ', '生年月日', '学年', '性別', '登録日']];
  let n = 1;
  teams.forEach(([code, name, m, f]) => {
    for (let i = 0; i < m + f; i++, n++) {
      rows.push([2025, '北関東支部', code, name, String(100000 + n), '選手' + n, 'センシュ' + n, '2011/04/01', '中' + ((i % 3) + 1), i < m ? '男' : '女', '2025/04/01']);
    }
  });
  fs.writeFileSync(out('08_シニア_登録選手_ShiftJIS.csv'), toShiftJIS(rows.map(csvLine).join('\r\n') + '\r\n'));
  console.log('作成: 08_シニア_登録選手_ShiftJIS.csv');
}
// 09 代表者（1行＝1チームの連絡先。人数の列は無い）
{
  const rows = [['チームコード', 'チーム名', '代表者氏名', '郵便番号', '住所', '電話番号', 'メールアドレス']];
  ['ダミー北リトルシニア', 'ダミー南リトルシニア', 'ダミー東リトルシニア', 'ダミー西リトルシニア'].forEach((t, i) => {
    rows.push(['T00' + (i + 1), t, '代表者' + (i + 1), '000-0000', '（住所' + (i + 1) + '）', '000-0000-0000', 'dummy' + (i + 1) + '@example.com']);
  });
  fs.writeFileSync(out('09_シニア_代表者_ShiftJIS.csv'), toShiftJIS(rows.map(csvLine).join('\r\n') + '\r\n'));
  console.log('作成: 09_シニア_代表者_ShiftJIS.csv');
}

// ═══ 在籍・活動の状況がある形 ═══
// 12 名簿（Shift_JIS）：「状態」の列に 在籍／退部／休部／空欄。退部・休部の人は数えない
{
  const plan = [['ダミー北リトルシニア', ['在籍', '在籍', '在籍', '退部', '在籍', '']], ['ダミー南リトルシニア', ['在籍', '休部', '在籍', '在籍']]];
  const rows = [['チーム名', '選手ID', '氏名', '性別', '学年', '状態']];
  let n = 1;
  plan.forEach(([team, states]) => states.forEach((st, i) => { rows.push([team, String(200000 + n), '選手' + n, i === 1 ? '女' : '男', '中' + ((i % 3) + 1), st]); n++; }));
  fs.writeFileSync(out('12_名簿_状態列あり_ShiftJIS.csv'), toShiftJIS(rows.map(csvLine).join('\r\n') + '\r\n'));
  console.log('作成: 12_名簿_状態列あり_ShiftJIS.csv');
}
// 13 名簿（Excel）：「退部日」の列。基準日（2026年12月1日）以前の日付の人は数えない。後の日付・空欄は数える
save(book([{ name: '選手名簿', ws: sheet([
  ['チーム名', '選手名', '性別', '入部日', '退部日'],
  ['ダミー東ボーイズ', '選手1', '男', '2024/04/01', ''],
  ['ダミー東ボーイズ', '選手2', '男', '2024/04/01', '2025/08/31'],
  ['ダミー東ボーイズ', '選手3', '女', '2025/04/01', ''],
  ['ダミー東ボーイズ', '選手4', '男', '2025/04/01', '2027/01/15'],
  ['ダミー西ボーイズ', '選手5', '男', '2023/04/01', ''],
  ['ダミー西ボーイズ', '選手6', '男', '2023/04/01', '2026/11/30']
]) }]), '13_名簿_退部日あり.xlsx');
// 14 人数表：「活動状況」の列に 活動中／活動していない／構成員未登録
save(book([{ name: 'チーム一覧', ws: sheet([
  ['チーム名', '市区町村', '男子', '女子', '活動状況'],
  ['ダミー活動中クラブ', '川口市', 12, 1, '活動中'],
  ['ダミー休止クラブ', '蕨市', 0, 0, '活動していない'],
  ['ダミー未登録クラブ', '戸田市', 0, 0, '構成員未登録'],
  ['ダミー第二活動中クラブ', '草加市', 9, 0, '活動中']
]) }]), '14_人数表_活動状況あり.xlsx');

// ═══ 埼玉県野球連盟 ═══
// 10 構成員未登録チーム一覧（人数の列が無い・地区名）
save(book([{ name: '未登録チーム', ws: sheet([
  ['構成員未登録チーム一覧'],
  ['地区', 'チーム名', '代表者', '備考'],
  ['川越', 'ダミー未登録クラブA', '（代表者A）', ''],
  ['入間西', 'ダミー未登録クラブB', '（代表者B）', ''],
  ['熊谷', 'ダミー未登録クラブC', '（代表者C）', '']
], ['A1:D1']) }]), '10_連盟_構成員未登録チーム一覧.xlsx');

// 11 パスワード付きzip（協議会報告.zip の形。中身はダミーの入力シート）
try {
  const tmp = out('協議会報告_中身.xlsx');
  XLSX.writeFile(book([{ name: '入力シート', ws: inputSheet('ダミー連盟', [['ダミー北ファイターズ', '一般', '川越市', 14, 2]], 0) }]), tmp);
  const zip = out('11_連盟_協議会報告_パスワード付き.zip');
  if (fs.existsSync(zip)) fs.unlinkSync(zip);
  execFileSync('zip', ['-j', '-q', '-P', 'dummy', zip, tmp]);
  fs.unlinkSync(tmp);
  console.log('作成: 11_連盟_協議会報告_パスワード付き.zip（パスワード dummy）');
} catch (e) {
  console.log('zip コマンドが無いため 11_*.zip は作りませんでした');
}
