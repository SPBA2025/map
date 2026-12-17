/**
 * build-badge.js — ホームページ用「掲載チーム」バッジの画像を作る
 *
 * og-src/badge.html を Playwright で2倍の解像度で撮影し、次の2つを書き出す。
 *   img/badge-listed.png  … 640×176（表示は 240×66 などに縮めて使う）
 *   img/badge-listed.svg  … 上の PNG を包んだ SVG（以前の埋め込みコード用。320×88）
 * 文字を画像にするのは、ほかのサイトに <img> で貼ると Webフォント（Murecho）が読めないため。
 *
 * 使い方: node scripts/build-badge.js   （Playwright と Chromium が必要。リポジトリの依存には入れていない）
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 120 }, deviceScaleFactor: 2 });
  await page.goto('file://' + path.join(ROOT, 'og-src/badge.html'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(() => document.fonts.check('900 27px Murecho', '掲載チーム') && document.fonts.check('700 13px Murecho', '埼玉県野球マップ'));
  if (!ok) throw new Error('Murecho が読み込めませんでした（fonts.googleapis.com に接続できるか確認）');
  const png = await page.locator('#badge').screenshot({ omitBackground: true });
  await browser.close();

  fs.writeFileSync(path.join(ROOT, 'img/badge-listed.png'), png);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="88" viewBox="0 0 320 88" role="img" aria-label="埼玉県野球協議会 埼玉県野球マップ 掲載チーム">' +
    '<image width="320" height="88" href="data:image/png;base64,' + png.toString('base64') + '"/></svg>\n';
  fs.writeFileSync(path.join(ROOT, 'img/badge-listed.svg'), svg);
  console.log(`img/badge-listed.png (${png.length} bytes) と img/badge-listed.svg を書き出しました`);
})().catch(e => { console.error(e.message); process.exit(1); });
