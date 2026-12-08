/**
 * vendor-sheetjs.js — 提出ページ（koushin.html）が使う Excel 読み込み部品 SheetJS を、
 * 公式の配布元（cdn.sheetjs.com）から vendor/ に取得する。
 *
 * 目的: 外部CDNの障害・変更で提出ページが止まらないよう、部品をリポジトリに置く。
 *       koushin.html は vendor/xlsx.full.min.js を優先し、無ければ公式CDNを読む。
 *
 * 使い方: node scripts/vendor-sheetjs.js            … 既定の版（下の VERSION）を取得
 *         node scripts/vendor-sheetjs.js 0.20.3     … 版を指定
 * 取得後: vendor/ の3ファイルをコミットする。版を上げたら koushin.html のCDNのURLも合わせる。
 *
 * 注意: npm の "xlsx" は 0.18.5 で更新が止まっており既知の脆弱性がある。npm上の非公式な再配布も使わない。
 *       必ず公式の cdn.sheetjs.com から取得する。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const VERSION = process.argv[2] || '0.20.3';
const BASE = `https://cdn.sheetjs.com/xlsx-${VERSION}/package`;
const OUT = path.join(__dirname, '..', 'vendor');

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} の取得に失敗しました（HTTP ${res.status}）`);
  return Buffer.from(await res.arrayBuffer());
}

(async () => {
  if (typeof fetch !== 'function') throw new Error('Node.js 18 以上で実行してください');
  const js = await get(`${BASE}/dist/xlsx.full.min.js`);
  const license = await get(`${BASE}/LICENSE`);
  // 中身が本当にその版か確かめる（XLSX.version に版の文字列が入っている）
  if (!js.toString('utf8').includes(`"${VERSION}"`)) throw new Error(`取得したファイルに版 ${VERSION} が見つかりません`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'xlsx.full.min.js'), js);
  fs.writeFileSync(path.join(OUT, 'xlsx.LICENSE'), license);
  const sha = crypto.createHash('sha256').update(js).digest('hex');
  fs.writeFileSync(path.join(OUT, 'xlsx.VERSION'),
    `SheetJS Community Edition ${VERSION}\n取得元: ${BASE}/dist/xlsx.full.min.js\n取得日: ${new Date().toISOString().slice(0, 10)}\nSHA-256: ${sha}\n`);
  console.log(`vendor/xlsx.full.min.js（${VERSION}・${(js.length / 1024).toFixed(0)} KB）を保存しました`);
  console.log(`SHA-256: ${sha}`);
  console.log('vendor/ の3ファイルをコミットしてください。');
})().catch(e => { console.error(e.message); process.exit(1); });
