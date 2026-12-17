/**
 * apply-sns-updates.js — チームの公式HP・SNSリンクを teams-data.js に反映する
 *
 * 入力: JSON配列ファイル（1要素＝1チーム）
 *   [{ "name": "川越リトルシニア", "city": "川越市",
 *      "hp": "https://...", "x_url": "-", "ig": "https://www.instagram.com/xxx/", "other_url": "-",
 *      "source": "採用根拠（任意）" }]
 *   - name と city の両方が一致する行だけを更新する（同名チームの取り違え防止）
 *   - "-" / 空欄の項目は無視する
 *
 * 方針（TeamCode.gs と同じく「不適切URLの混入を防ぐ」ため保守的に）:
 *   - 既に値が入っている項目は上書きしない（空欄 "-" のところだけ埋める）
 *     → 既存値を直したいときは --overwrite を付ける（差分を必ず目視確認すること）
 *   - http(s) 以外のURL、閉鎖済みドメイン（geocities 等）は採用しない
 *   - Instagram はプロフィールURLに、X は x.com に正規化し、追跡用クエリを除去する
 *
 * 使い方:
 *   node scripts/apply-sns-updates.js updates.json            # 反映
 *   node scripts/apply-sns-updates.js updates.json --dry-run  # 変更点の表示のみ
 *   反映後は node scripts/validate-data.js を実行し、team.html の teams-data.js?v= を更新する
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data', 'teams-data.js');
const FIELDS = ['hp', 'x_url', 'ig', 'other_url'];
const DEAD_HOSTS = /(^|\.)(geocities\.jp|geocities\.co\.jp)$/i;

const args = process.argv.slice(2);
const input = args.find(a => !a.startsWith('--'));
const DRY = args.includes('--dry-run');
const OVERWRITE = args.includes('--overwrite');
if (!input) { console.error('usage: node scripts/apply-sns-updates.js <updates.json> [--dry-run] [--overwrite]'); process.exit(1); }

const isBlank = v => v === undefined || v === null || String(v).trim() === '' || String(v).trim() === '-';

function normalize(field, raw) {
  let u;
  try { u = new URL(String(raw).trim()); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  if (DEAD_HOSTS.test(u.hostname)) return null;
  const host = u.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'instagram.com') {
    const id = u.pathname.split('/').filter(Boolean)[0];
    if (!id || ['p', 'reel', 'reels', 'stories', 'explore'].includes(id)) return null; // 投稿URLは不可
    return `https://www.instagram.com/${id}/`;
  }
  if (host === 'x.com' || host === 'twitter.com' || host === 'mobile.twitter.com') {
    const id = u.pathname.split('/').filter(Boolean)[0];
    if (!id || ['intent', 'share', 'home', 'search', 'i'].includes(id)) return null;
    return `https://x.com/${id}`;
  }
  // それ以外は追跡用クエリだけ落とす
  for (const k of [...u.searchParams.keys()]) {
    if (/^(utm_|igsh|igshid|fbclid|gclid|si$)/i.test(k)) u.searchParams.delete(k);
  }
  return u.toString();
}

// JS文字列リテラル（シングルクォート）用エスケープ
const q = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

const updates = JSON.parse(fs.readFileSync(input, 'utf-8'));
const lines = fs.readFileSync(DATA, 'utf-8').split('\n');

// 行番号 → チームオブジェクト
const rowRe = /^\s*\{name:/;
const index = [];
lines.forEach((line, i) => {
  if (!rowRe.test(line)) return;
  // eslint-disable-next-line no-new-func
  const obj = new Function('return ' + line.trim().replace(/,\s*$/, ''))();
  index.push({ i, obj });
});

let changed = 0;
const report = [];
const misses = [];
for (const up of updates) {
  const hits = index.filter(r => r.obj.name === up.name && (!up.city || r.obj.city === up.city));
  if (hits.length === 0) { misses.push(`${up.name}（${up.city || '市町村指定なし'}）: teams-data.js に該当なし`); continue; }
  if (hits.length > 1 && !up.city) { misses.push(`${up.name}: 同名が${hits.length}件あるため city を指定してください`); continue; }
  for (const h of hits) {
    let line = lines[h.i];
    for (const f of FIELDS) {
      if (isBlank(up[f])) continue;
      const v = normalize(f, up[f]);
      if (!v) { misses.push(`${up.name}.${f}: 採用不可のURL (${up[f]})`); continue; }
      const cur = h.obj[f];
      if (!isBlank(cur) && !OVERWRITE) {
        if (cur !== v) report.push(`  [skip] ${up.name}.${f}: 既存値あり ${cur} （候補 ${v}）`);
        continue;
      }
      if (cur === v) continue;
      const re = new RegExp(`(\\b${f}:)'(?:[^'\\\\]|\\\\.)*'`);
      if (!re.test(line)) { misses.push(`${up.name}.${f}: 行内に項目が見つからない`); continue; }
      line = line.replace(re, `$1${q(v)}`);
      report.push(`  [set ] ${up.name}.${f}: ${isBlank(cur) ? '-' : cur} → ${v}`);
      changed++;
    }
    lines[h.i] = line;
  }
}

console.log(report.join('\n') || '  （変更なし）');
if (misses.length) console.log('\n未反映:\n  ' + misses.join('\n  '));
console.log(`\n${DRY ? '[dry-run] ' : ''}${changed} 項目を更新${DRY ? '予定' : ''}`);
if (!DRY && changed) fs.writeFileSync(DATA, lines.join('\n'));
if (!DRY && changed) console.log('市町村ページも更新してください: node scripts/build-area-pages.js');
