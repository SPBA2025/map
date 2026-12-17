/**
 * inspect-shape.js — 各団体から届いた Excel・CSV の「形」だけを表示する（中身は表示しない）。
 *
 * 目的: 提出ページ（koushin.html）がその形を読めるか確かめるために、シート名・見出し・行数・列数・文字コードなどを調べる。
 *       氏名・住所・電話などの中身を画面に出さないよう、次のようにする。
 *       - 見出しのセルは、見出しの言葉（チーム・市区町村・男子・氏名…）を含むものだけ表示し、それ以外は「［文字N］」と伏せる
 *       - データの行は表示しない。列ごとに「数字／文字／空」の件数と、種類の数だけを出す
 *       - ファイルは読むだけ。コピー・移動・変更はしない
 *
 * 使い方: node scripts/inspect-shape.js "<フォルダまたはファイル>" [...]
 *   SheetJS は vendor/xlsx.full.min.js を使う（無ければ node scripts/vendor-sheetjs.js で取得）。
 *   パスワード付きの zip・Excel は開かずに、その旨だけ表示する。
 */
'use strict';

const fs = require('fs');
const path = require('path');

const vendor = path.join(__dirname, '..', 'vendor', 'xlsx.full.min.js');
if (!fs.existsSync(vendor)) { console.error('vendor/xlsx.full.min.js がありません。先に node scripts/vendor-sheetjs.js を実行してください。'); process.exit(1); }
const XLSX = require(vendor);

// 見出しとして表示してよい言葉（これを含まないセルは伏せる）
// 名前に使われやすい字（男・女・計・日など）や、ローマ字の一部（no・id）は、見出しの形のときだけ認める。カナも「フリガナ」などのときだけ
const SAFE = new RegExp([
  'チーム', '団体', '学校', '大学', 'クラブ', '球団', '単位団', '市町村', '市区町村', '住所', '所在', '人数', '競技者', '部員', '選手', '団員',
  '氏名', '名前', '性別', '学年', '年生', '背番号', '生年月日', 'フリガナ', 'ふりがな', 'カナ氏名', '氏名カナ', '活動', 'ホームページ',
  'マネージャ', '登録', '地区', '地域', '代表', '備考', '年度', '支部', '連盟', 'コード', '番号', '区分', '種別', '郵便', '電話', 'メール',
  '連絡', '監督', '保護者', '状態', 'ステータス', '状況', '在籍', '退部', '退団', '休部', '抹消', '入部', '回生', '合計', '男子', '女子', '男性', '女性', '男女',
  '^(男|女)(の)?(人数|数)?$', '^(総|小)?計$', '(登録|作成|更新|入会|入部)日', '^[1-6一二三四五六]年', '^(中|小|高)[1-6]$',
  '^No\\.?$', '^NO\\.?$', '^№$', 'ID$', '^HP$', 'URL', 'SNS', '^X$', 'Instagram', '^カナ$'
].join('|'));
const HEAD = /チーム|団体|学校|クラブ|球団|単位団|市町村|市区町村|住所|所在地|男|女|合計|計|人数|部員|選手|団員|氏名|名前|性別|学年|背番号|生年月日|フリガナ|活動場所|HP|ホームページ|マネージャ|登録|地区|代表者|備考/i;
const nk = (s) => String(s == null ? '' : s).normalize('NFKC').trim();
const isNum = (s) => /^\d+(人|名)?$/.test(nk(s).replace(/[,\s]/g, ''));
const mask = (c) => { c = nk(c); if (!c) return '（空）'; return c.length <= 24 && SAFE.test(c) ? c : '［文字' + c.length + '］'; };
// 2段見出しの下の段（これ以外の下の行はデータの1行目なので表示しない）
const SUB = /^(男子?|女子?|男性|女性|計|合計|男女計|小計)$/;
const GRADE = /^(大学|高校|中学)?[1-6](年生?|回生)$|^(小|中|高|大)[1-6]$/;

function detectHeader(rows) {
  let best = -1, rank = 0;
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const cells = [...new Set(rows[i].map(nk))].filter(Boolean);
    const sc = cells.filter((c) => c.length <= 24 && !isNum(c) && HEAD.test(c)).length;
    const r = sc * 100 + cells.length;
    if (sc > 0 && r > rank) { rank = r; best = i; }
  }
  return best;
}

function describeRows(rows, indent) {
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const h = detectHeader(rows);
  console.log(`${indent}行数 ${rows.length}・列数 ${w}・見出しと思われる行 ${h < 0 ? 'なし' : (h + 1) + '行目'}`);
  if (h > 0) console.log(`${indent}見出しより上の行: ${h} 行（各行の埋まったセル数 ${rows.slice(0, h).map((r) => r.filter((c) => nk(c)).length).join(', ')}）`);
  const head = h >= 0 ? rows[h] : [];
  const body = rows.slice(h + 1);
  const twoLevel = h >= 0 && rows[h + 1] && rows[h + 1].filter((c) => SUB.test(nk(c))).length >= 2;   // 本当の2段見出しのときだけ下の段を表示
  console.log(`${indent}データ行（見出しより下）: ${body.length} 行`);
  for (let c = 0; c < w; c++) {
    const vals = body.map((r) => nk(r[c]));
    const ne = vals.filter(Boolean);
    const n = ne.filter(isNum).length;
    const grade = ne.filter((v) => GRADE.test(v)).length;
    const sex = ne.filter((v) => /^(男|女|男子|女子|男性|女性|M|F|1|2)$/i.test(v)).length;
    const distinct = new Set(ne).size;
    const notes = [];
    if (grade >= 2) notes.push('学年らしい値');
    if (sex && sex === ne.length && distinct <= 3) notes.push('性別らしい値');
    if (ne.length >= 4 && distinct / ne.length < 0.6) notes.push('同じ値のくり返しが多い');
    console.log(`${indent}  ${String(c + 1).padStart(2)}列目 見出し「${mask(head[c])}」${twoLevel && SUB.test(nk(rows[h + 1][c])) ? '／下の段「' + nk(rows[h + 1][c]) + '」' : ''}: 数字 ${n}・文字 ${ne.length - n}・空 ${vals.length - ne.length}・種類 ${distinct}${notes.length ? '・' + notes.join('・') : ''}`);
  }
}

function inspectCSV(file) {
  const buf = fs.readFileSync(file);
  let enc, text;
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) { enc = 'UTF-8（BOMあり）'; text = buf.slice(3).toString('utf8'); }
  else {
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); enc = 'UTF-8（BOMなし）'; }
    catch (e) { text = new TextDecoder('shift_jis').decode(buf); enc = 'Shift_JIS'; }
  }
  const first = text.split(/\r?\n/)[0];
  const sep = first.includes('\t') && !first.includes(',') ? 'タブ' : 'カンマ';
  const nl = text.includes('\r\n') ? 'CRLF' : 'LF';
  console.log(`  文字コード ${enc}・区切り ${sep}・改行 ${nl}`);
  const wb = XLSX.read(text, { type: 'string', raw: true, FS: sep === 'タブ' ? '\t' : ',' });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: false, blankrows: false });
  describeRows(rows, '  ');
}

function inspectBook(file) {
  let wb;
  try { wb = XLSX.read(fs.readFileSync(file), { type: 'buffer', cellDates: true }); }
  catch (e) { console.log('  開けません: ' + (/password|encrypt/i.test(e.message) ? 'パスワード付き' : e.message)); return; }
  const meta = (wb.Workbook && wb.Workbook.Sheets) || [];
  console.log(`  シート ${wb.SheetNames.length} 枚: ` + wb.SheetNames.map((n, i) => (n.length <= 20 ? n : mask(n)) + (meta[i] && meta[i].Hidden ? '（非表示）' : '')).join(' | '));
  wb.SheetNames.forEach((n, i) => {
    const ws = wb.Sheets[n];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, blankrows: false });
    console.log(`  ▼ シート${i + 1}「${n.length <= 20 ? n : mask(n)}」${meta[i] && meta[i].Hidden ? '（非表示）' : ''}・結合セル ${(ws['!merges'] || []).length} か所`);
    if (!rows.length) { console.log('    （空）'); return; }
    describeRows(rows, '    ');
  });
}

function inspect(file) {
  const ext = path.extname(file).toLowerCase();
  const st = fs.statSync(file);
  console.log(`\n■ ${path.basename(file)}（${(st.size / 1024).toFixed(1)} KB）`);
  if (ext === '.zip') {
    const b = fs.readFileSync(file);
    const enc = b.length > 8 && b.readUInt32LE(0) === 0x04034b50 && (b.readUInt16LE(6) & 1) === 1;
    console.log('  zip' + (enc ? '（パスワード付き）' : '') + '：提出ページでは読めない。展開してから中のファイルを確かめる');
    return;
  }
  if (ext === '.csv' || ext === '.txt') return inspectCSV(file);
  if (['.xlsx', '.xlsm', '.xls', '.ods'].includes(ext)) return inspectBook(file);
  console.log('  （対象外の種類）');
}

const args = process.argv.slice(2);
if (!args.length) { console.error('使い方: node scripts/inspect-shape.js "<フォルダまたはファイル>"'); process.exit(1); }
args.forEach((a) => {
  const st = fs.statSync(a);
  if (st.isDirectory()) {
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (!e.name.startsWith('~$')) inspect(p);
    });
    walk(a);
  } else inspect(a);
});
