/**
 * build-area-pages.js — 市町村ごとの「野球チーム一覧」ページを生成する
 *
 * 目的: チームマップは地図の中にしか情報がないため、「川越市 少年野球 チーム」のような
 * 検索に出てこない。市町村ごとに静的なページを作り、検索から来た人をチームマップへ案内する。
 *
 * 生成するもの（すべて自動生成・手で編集しない）:
 *   area/index.html     市町村から探す（一覧）
 *   area/<自治体コード>.html  例: area/11201.html（川越市）。さいたま市は区ごと＋市全体（11100）
 *   area/district.html  市町村ではなく地区単位で登録されているチーム（入間西・比企 など）
 *   sitemap.xml         上記を含めて書き直す
 *
 * 元データ: data/teams-data.js（TEAM_DATA_RAW）、data/saitama-muni.js（自治体コード）
 * 使い方: node scripts/build-area-pages.js
 * （teams-data.js を更新したら再実行してコミット。apply-sns-updates.js の後にも実行する）
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const JPPhrase = require('../js/jp-phrase.js');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://map.saitamabaseball.com';
const OUT = path.join(ROOT, 'area');

function loadDataFile(filename, globalName) {
  const code = fs.readFileSync(path.join(ROOT, filename), 'utf-8');
  const fn = new Function('window', code + `\n; return (typeof ${globalName} !== 'undefined') ? ${globalName} : window.${globalName};`);
  return fn({});
}

const TEAMS = loadDataFile('data/teams-data.js', 'TEAM_DATA_RAW');
const MUNI = loadDataFile('data/saitama-muni.js', 'SAITAMA_MUNI');
const CODE_OF = {};
for (const [code, name] of Object.entries(MUNI)) CODE_OF[name] = code;

// データの更新日（teams-data.js の最終コミット日。取れなければ今日）
let UPDATED = '';
try { UPDATED = execSync('git log -1 --format=%cs -- data/teams-data.js', { cwd: ROOT }).toString().trim(); } catch (e) { /* noop */ }
if (!UPDATED) UPDATED = new Date().toISOString().slice(0, 10);
const jpDate = s => { const [y, m, d] = s.split('-').map(Number); return `${y}年${m}月${d}日`; };

// ── 表示用の定義 ──────────────────────────────
// 並び順は保護者がよく探す順（小学生→中学生→…）
const GROUPS = [
  { key: 'elem', label: '小学生', sub: '少年野球・学童・スポーツ少年団', test: t => t.cat === 'elem' },
  { key: 'jhs-club', label: '中学生（クラブチーム）', sub: 'リトルシニア・ボーイズ・ヤング・ポニー など', test: t => t.cat === 'jhs' && !/中学校体育連盟/.test(t.league) },
  { key: 'jhs', label: '中学校の野球部', sub: '中学校体育連盟', test: t => t.cat === 'jhs' && /中学校体育連盟/.test(t.league) },
  { key: 'hs', label: '高校', sub: '', test: t => t.cat === 'hs' },
  { key: 'univ', label: '大学', sub: '', test: t => t.cat === 'univ' },
  { key: 'club', label: '一般（企業・クラブ）', sub: '', test: t => t.cat === 'club' || t.cat === 'independent' },
];
const LEAGUE_SHORT = [
  [/女子野球連盟/, '女子野球連盟'],
  [/スポーツ少年団野球部会／埼玉県野球連盟（学童）|スポ少＆学童/, 'スポ少・学童'],
  [/スポーツ少年団/, 'スポーツ少年団'],
  [/野球連盟（学童）/, '学童'],
  [/ボーイズリーグ/, 'ボーイズ'],
  [/リトルシニア/, 'リトルシニア'],
  [/ヤング/, 'ヤング'],
  [/ポニー/, 'ポニー'],
  [/中学校体育連盟/, '中体連'],
  [/高等学校野球連盟/, '高野連'],
  [/大学/, '大学'],
  [/野球連盟（一般）/, '県野球連盟'],
  [/野球協会/, '県野球協会'],
];
const leagueShort = l => { for (const [re, s] of LEAGUE_SHORT) if (re.test(l || '')) return s; return l || ''; };

// ── ユーティリティ ──────────────────────────────
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const okUrl = u => typeof u === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(u.trim()) ? u.trim() : '';
const collator = new Intl.Collator('ja');
const q = s => encodeURIComponent(s);
const mapHref = t => `/team.html?team=${q(t.name)}&tcity=${q(t.city)}`;
const kitHref = t => `/team-kit.html?team=${q(t.name)}&tcity=${q(t.city)}`;
const pageOf = city => CODE_OF[city] ? `/area/${CODE_OF[city]}.html` : '/area/district.html';
const isWard = city => /^さいたま市.+区$/.test(city);

const SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="i-ig" viewBox="0 0 24 24"><path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95C23.73 2.7 21.3.27 16.95.07 15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 100 12.32 6.16 6.16 0 000-12.32zM12 16a4 4 0 110-8 4 4 0 010 8zm6.41-11.85a1.44 1.44 0 100 2.88 1.44 1.44 0 000-2.88z"/></symbol><symbol id="i-x" viewBox="0 0 24 24"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z"/></symbol></svg>';
const SVG_IG = '<svg aria-hidden="true"><use href="#i-ig"/></svg>';
const SVG_X = '<svg aria-hidden="true"><use href="#i-x"/></svg>';

// ── 共通の部品 ──────────────────────────────
function head({ title, desc, canonical, jsonld }) {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${canonical}">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#1b2842">
<meta property="og:type" content="website">
<meta property="og:locale" content="ja_JP">
<meta property="og:site_name" content="埼玉県野球協議会">
<meta property="og:url" content="${SITE}${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/og-image-team.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE}/og-image-team.png">
<link rel="icon" type="image/png" href="/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0&display=block">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Murecho:wght@400;500;700;800;900&family=Barlow+Semi+Condensed:wght@600;700&display=swap">
<link rel="stylesheet" href="/css/area.css?v=${UPDATED.replace(/-/g, '')}b">
<script src="/config.js?v=20260618"></script>
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>
<body>
${SPRITE}
<header id="site-header" role="banner">
  <a class="site-header-link" id="site-header-link" href="/" aria-label="埼玉県野球マップのトップへ">
    <span class="site-logo"><img src="/img/logo-192.png" alt="" width="32" height="32"></span>
    <span class="site-title">埼玉県野球マップ</span>
    <span class="site-sub">埼玉県野球協議会</span>
  </a>
</header>
`;
}

const FOOTER = `
<footer id="site-footer" role="contentinfo">
  <div class="ft-inner">
    <a class="ft-brand" id="footer-brand" href="https://www.saitamabaseball.com" aria-label="埼玉県野球協議会のトップへ">
      <span class="ft-brand-logo"><img src="/img/logo-192.png" alt="" width="34" height="34"></span>
      <span class="ft-brand-text">
        <span class="ft-brand-name">一般社団法人 埼玉県野球協議会</span>
        <span class="ft-brand-sub">Saitama Prefecture Baseball Association</span>
      </span>
    </a>
    <div class="ft-col">
      <span class="ft-col-title">マップ</span>
      <div class="ft-links">
        <a href="/team.html">チームマップ</a>
        <a href="/area/">市町村から探す</a>
        <a href="/parks.html">キャッチボールできる公園</a>
        <a href="/team-kit.html">チームの方へ（掲載キット）</a>
      </div>
    </div>
    <div class="ft-col">
      <span class="ft-col-title">サイト</span>
      <div class="ft-links">
        <a id="footer-saitamabaseball" href="https://www.saitamabaseball.com">協議会サイト</a>
        <a id="footer-contact" href="https://www.saitamabaseball.com/contact-8">お問い合わせ</a>
        <a href="/privacy.html">プライバシー</a>
      </div>
    </div>
  </div>
  <div class="ft-bottom">
    <span class="ft-copy">© 2026 一般社団法人 埼玉県野球協議会 (SPBA). All rights reserved.</span>
  </div>
</footer>
<script>
/* 計測: リンクのクリック（同意した人だけ。analytics.js が判定） */
document.addEventListener('click', function (e) {
  var A = window.Analytics; if (!A) return;
  var a = e.target.closest('a'); if (!a) return;
  if (a.dataset.ext) { A.externalLink(a.href, a.dataset.ext); return; }
  if (a.dataset.go) A.listItemClick('area_' + a.dataset.go, { id: '', name: a.dataset.name || '', city: a.dataset.city || '' });
}, true);
</script>
<script src="/analytics.js?v=20260717"></script>
<script src="/cookie-consent.js?v=20260612"></script>
</body>
</html>
`;

function crumbs(items) {
  const html = items.map((it, i) => i < items.length - 1
    ? `<a href="${it.href}">${esc(it.name)}</a><span aria-hidden="true">›</span>`
    : `<span aria-current="page">${esc(it.name)}</span>`).join('');
  return `<nav class="crumbs" aria-label="現在の場所">${html}</nav>`;
}
function crumbsLd(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: SITE + it.href })),
  };
}

function teamCard(t) {
  const tags = [];
  const lg = leagueShort(t.league);
  if (lg) tags.push(`<span class="tag">${esc(lg)}</span>`);
  if (t.ball === '硬式') tags.push('<span class="tag hard">硬式</span>');
  else if (t.ball) tags.push(`<span class="tag">${esc(t.ball)}</span>`);
  if (t.gender === 'female') tags.push('<span class="tag fem">女子チーム</span>');
  else if ((t.female || 0) > 0 && (t.cat === 'elem' || t.cat === 'jhs')) tags.push('<span class="tag fem">女子も在籍</span>');
  const nm = esc(t.name), ct = esc(t.city);
  const acts = [];
  const ig = okUrl(t.ig), hp = okUrl(t.hp), x = okUrl(t.x_url), ot = okUrl(t.other_url);
  if (ig) acts.push(`<a class="ic ig" href="${esc(ig)}" target="_blank" rel="noopener" data-ext="instagram" aria-label="${nm} の Instagram">${SVG_IG}</a>`);
  if (hp) acts.push(`<a class="ic" href="${esc(hp)}" target="_blank" rel="noopener" data-ext="hp" aria-label="${nm} の公式サイト"><span class="msi" aria-hidden="true">language</span></a>`);
  if (x) acts.push(`<a class="ic" href="${esc(x)}" target="_blank" rel="noopener" data-ext="x" aria-label="${nm} の X">${SVG_X}</a>`);
  if (ot) acts.push(`<a class="ic" href="${esc(ot)}" target="_blank" rel="noopener" data-ext="other" aria-label="${nm} のそのほかのページ"><span class="msi" aria-hidden="true">link</span></a>`);
  acts.push(`<a class="ic" href="${esc(mapHref(t))}" data-go="map" data-name="${nm}" data-city="${ct}" aria-label="${nm} を地図で見る"><span class="msi" aria-hidden="true">map</span></a>`);
  const place = t.place && t.place !== '-' ? `<div class="place"><span class="msi" aria-hidden="true">location_on</span><span>${esc(t.place)}</span></div>` : '';
  return `<li class="team"><div><div class="nm">${JPPhrase.wrapHTML(t.name, esc)}</div><div class="tags">${tags.join('')}</div></div><div class="acts">${acts.join('')}</div>${place}</li>`;
}

function teamLd(t) {
  const same = [okUrl(t.ig), okUrl(t.hp), okUrl(t.x_url), okUrl(t.other_url)].filter(Boolean);
  const o = { '@type': 'SportsTeam', name: t.name, sport: '野球', location: { '@type': 'Place', name: `埼玉県${t.city}` } };
  if (same.length) o.sameAs = same;
  return o;
}

function groupTeams(list) {
  return GROUPS.map(g => ({ ...g, teams: list.filter(g.test).sort((a, b) => collator.compare(a.name, b.name)) })).filter(g => g.teams.length);
}
function countText(groups) {
  return groups.map(g => `${g.label}${g.teams.length}`).join('・');
}

// ── 市町村の代表点（近くの市町村を出すため） ─────────────
const byCity = new Map();
for (const t of TEAMS) {
  if (!byCity.has(t.city)) byCity.set(t.city, []);
  byCity.get(t.city).push(t);
}
const realCities = [...byCity.keys()].filter(c => CODE_OF[c]);
const districtCities = [...byCity.keys()].filter(c => !CODE_OF[c]).sort(collator.compare);
const center = {};
for (const c of realCities) {
  const pts = byCity.get(c).filter(t => isFinite(t.lat) && isFinite(t.lng));
  if (pts.length) center[c] = { lat: pts.reduce((s, t) => s + t.lat, 0) / pts.length, lng: pts.reduce((s, t) => s + t.lng, 0) / pts.length };
}
function nearCities(city, n = 6) {
  const c = center[city]; if (!c) return [];
  return realCities.filter(x => x !== city && center[x])
    .map(x => ({ x, d: Math.hypot(center[x].lat - c.lat, (center[x].lng - c.lng) * Math.cos(c.lat * Math.PI / 180)) }))
    .sort((a, b) => a.d - b.d).slice(0, n).map(o => o.x);
}

// ── 市町村ページ ───────────────────────────────
function cityPage(city, list, opts = {}) {
  const code = CODE_OF[city];
  const href = opts.href || `/area/${code}.html`;
  const groups = groupTeams(list);
  const kids = list.filter(t => t.cat === 'elem' || t.cat === 'jhs').length;
  const withSns = list.filter(t => okUrl(t.ig) || okUrl(t.hp) || okUrl(t.x_url) || okUrl(t.other_url)).length;
  const crumbItems = [{ name: 'マップトップ', href: '/' }, { name: '市町村から探す', href: '/area/' }];
  if (isWard(city)) crumbItems.push({ name: 'さいたま市', href: '/area/11100.html' });
  crumbItems.push({ name: opts.title || city, href });
  const name = opts.title || city;
  const title = `${name}の野球チーム一覧（少年野球・中学・高校）｜埼玉県野球マップ`;
  const desc = `${name}の野球チーム${list.length}件（${countText(groups)}）。チーム名・活動場所・Instagram・公式サイトを掲載し、地図でも探せます。埼玉県野球協議会のチームマップ。`;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      crumbsLd(crumbItems),
      { '@type': 'CollectionPage', name: `${name}の野球チーム一覧`, url: SITE + href, description: desc, inLanguage: 'ja', dateModified: UPDATED,
        publisher: { '@type': 'Organization', name: '一般社団法人 埼玉県野球協議会', url: 'https://www.saitamabaseball.com' } },
      { '@type': 'ItemList', name: `${name}の野球チーム`, numberOfItems: list.length,
        itemListElement: groups.flatMap(g => g.teams).map((t, i) => ({ '@type': 'ListItem', position: i + 1, item: teamLd(t) })) },
    ],
  };
  const near = opts.noNear ? [] : nearCities(city);
  const cityParam = opts.mapCity || city;
  let body = `<main>
${crumbs(crumbItems)}
<h1><small>埼玉県 ${esc(name)}</small>${esc(name)}の野球チーム</h1>
<p class="lead">${esc(name)}で活動している野球チームは <b><em class="num">${list.length}</em>チーム</b> です。うち小学生・中学生のチームは <b><em class="num">${kids}</em>チーム</b>。${withSns ? `${withSns}チームは Instagram や公式サイトから直接ようすを見られます。` : ''}</p>
<div class="cta-row">
  <a class="btn" href="/team.html?city=${q(cityParam)}" data-go="citymap" data-city="${esc(name)}"><span class="msi" aria-hidden="true">map</span>${esc(name)}を地図で見る</a>
  <a class="btn sub" href="/parks.html" data-go="parks" data-city="${esc(name)}"><span class="msi" aria-hidden="true">park</span>キャッチボールできる公園</a>
</div>
<nav class="chips" aria-label="カテゴリへ移動">${groups.map(g => `<a class="chip" href="#${g.key}">${esc(g.label)} <span class="n">${g.teams.length}</span></a>`).join('')}</nav>
`;
  for (const g of groups) {
    body += `<h2 id="${g.key}">${esc(g.label)}<span class="n">${g.teams.length}チーム</span></h2>
${g.sub ? `<p class="small muted" style="margin:-6px 0 8px">${esc(g.sub)}</p>` : ''}<ul class="teams">
${g.teams.map(teamCard).join('\n')}
</ul>
`;
    if (g.key === 'elem' || g.key === 'jhs-club') {
      body += `<p class="small muted" style="margin-top:8px">体験・見学は、各チームの Instagram や公式サイトから問い合わせできます。リンクがないチームは、地図のピンから所属の連盟を確認できます。</p>\n`;
    }
  }
  body += `<aside class="promo">
  <span class="msi big" aria-hidden="true">qr_code_2</span>
  <div><b>チームの方へ：掲載バッジとQRコードを無料で使えます</b><p>部員募集のチラシや Instagram のプロフィールに。開くと地図であなたのチームが表示されます。</p></div>
  <a class="btn sub" href="/team-kit.html" data-go="kit" data-city="${esc(name)}">掲載キットを作る</a>
</aside>
<p class="note">チーム名・活動場所・リンクの<b>追加や修正</b>は <a id="info-form" href="https://docs.google.com/forms/d/e/1FAIpQLSd92jK-e9g52C5ux9Q1a_LMUePVJljIua9HBpP1NwePEOr3Iw/viewform" target="_blank" rel="noopener">情報提供フォーム</a> からお知らせください。掲載しているチームは、埼玉県野球協議会に加盟する各連盟の2025年度登録をもとにしています。</p>
`;
  if (opts.extraTop) body = body.replace('<nav class="chips"', opts.extraTop + '<nav class="chips"');
  if (near.length) {
    body += `<h2>近くの市町村</h2>
<ul class="grid-links">${near.map(c => `<li><a href="${pageOf(c)}">${esc(c)}<span class="n">${byCity.get(c).length}</span></a></li>`).join('')}</ul>
`;
  }
  body += `<p class="updated">データ更新日：${jpDate(UPDATED)}（埼玉県野球協議会調べ）</p>
</main>`;
  return head({ title, desc, canonical: href, jsonld }) + body + FOOTER;
}

// ── さいたま市（市全体） ─────────────────────────
function saitamaPage() {
  const wards = realCities.filter(isWard).sort((a, b) => CODE_OF[a].localeCompare(CODE_OF[b]));
  const list = wards.flatMap(w => byCity.get(w));
  const extraTop = `<h2 style="margin-top:24px">区から探す</h2>
<ul class="grid-links">${wards.map(w => `<li><a href="${pageOf(w)}">${esc(w.replace('さいたま市', ''))}<span class="n">${byCity.get(w).length}</span></a></li>`).join('')}</ul>
`;
  return cityPage('さいたま市', list, { href: '/area/11100.html', extraTop, noNear: true, mapCity: 'さいたま市' });
}

// ── 地区単位のチーム ────────────────────────────
function districtPage() {
  const list = districtCities.flatMap(c => byCity.get(c));
  const href = '/area/district.html';
  const crumbItems = [{ name: 'マップトップ', href: '/' }, { name: '市町村から探す', href: '/area/' }, { name: '地区で登録されているチーム', href }];
  const title = '地区で登録されている野球チーム｜埼玉県野球マップ';
  const desc = `市町村ではなく地区（${districtCities.join('・')}）で登録されている埼玉県の野球チーム${list.length}件。`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [crumbsLd(crumbItems), { '@type': 'ItemList', name: '地区で登録されている野球チーム', numberOfItems: list.length, itemListElement: list.map((t, i) => ({ '@type': 'ListItem', position: i + 1, item: teamLd(t) })) }] };
  let body = `<main>
${crumbs(crumbItems)}
<h1><small>埼玉県</small>地区で登録されている野球チーム</h1>
<p class="lead">連盟への登録が市町村ではなく地区単位になっているチームです（<b><em class="num">${list.length}</em>チーム</b>）。</p>
<nav class="chips" aria-label="地区へ移動">${districtCities.map((c, i) => `<a class="chip" href="#d${i}">${esc(c)} <span class="n">${byCity.get(c).length}</span></a>`).join('')}</nav>
`;
  districtCities.forEach((c, i) => {
    const ts = byCity.get(c).slice().sort((a, b) => collator.compare(a.name, b.name));
    body += `<h2 id="d${i}">${esc(c)}<span class="n">${ts.length}チーム</span></h2>\n<ul class="teams">\n${ts.map(teamCard).join('\n')}\n</ul>\n`;
  });
  body += `<p class="updated">データ更新日：${jpDate(UPDATED)}（埼玉県野球協議会調べ）</p>\n</main>`;
  return head({ title, desc, canonical: href, jsonld }) + body + FOOTER;
}

// ── 市町村から探す（一覧） ───────────────────────
function indexPage() {
  const href = '/area/';
  const sorted = realCities.slice().sort((a, b) => CODE_OF[a].localeCompare(CODE_OF[b]));
  const wards = sorted.filter(isWard);
  const cities = sorted.filter(c => !isWard(c) && /市$/.test(c));
  const towns = sorted.filter(c => /[町村]$/.test(c));
  const saitamaN = wards.reduce((s, w) => s + byCity.get(w).length, 0);
  const crumbItems = [{ name: 'マップトップ', href: '/' }, { name: '市町村から探す', href }];
  const title = '市町村から野球チームを探す｜埼玉県野球マップ';
  const desc = `埼玉県の市町村ごとに、野球チーム（少年野球・中学・高校・一般）${TEAMS.length.toLocaleString()}件の一覧を見られます。チーム名・活動場所・Instagram・公式サイトを掲載。`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [crumbsLd(crumbItems), { '@type': 'CollectionPage', name: '市町村から野球チームを探す', url: SITE + href, description: desc, inLanguage: 'ja', dateModified: UPDATED }] };
  const li = (c, label) => `<li data-q="${esc(c)}"><a href="${pageOf(c)}">${esc(label || c)}<span class="n">${byCity.get(c).length}</span></a></li>`;
  const body = `<main>
${crumbs(crumbItems)}
<h1><small>埼玉県野球マップ</small>市町村から野球チームを探す</h1>
<p class="lead">埼玉県内の野球チーム <b><em class="num">${TEAMS.length.toLocaleString()}</em>チーム</b> を、市町村ごとの一覧で見られます。数字はチームの数です。</p>
<div class="search"><input type="search" id="area-q" placeholder="市町村名で絞り込む（例：川越）" aria-label="市町村名で絞り込む" autocomplete="off"></div>
<h2>さいたま市<span class="n">${saitamaN}チーム</span></h2>
<ul class="grid-links"><li data-q="さいたま市"><a href="/area/11100.html">さいたま市全体<span class="n">${saitamaN}</span></a></li>${wards.map(w => li(w, w.replace('さいたま市', ''))).join('')}</ul>
<h2>市</h2>
<ul class="grid-links">${cities.map(c => li(c)).join('')}</ul>
<h2>町・村</h2>
<ul class="grid-links">${towns.map(c => li(c)).join('')}</ul>
${districtCities.length ? `<h2>地区で登録されているチーム</h2>
<ul class="grid-links"><li data-q="${esc(districtCities.join(' '))}"><a href="/area/district.html">${esc(districtCities.join('・'))}<span class="n">${districtCities.reduce((s, c) => s + byCity.get(c).length, 0)}</span></a></li></ul>` : ''}
<p class="empty muted small" id="area-none" hidden>見つかりませんでした。</p>
<div class="cta-row" style="margin-top:28px">
  <a class="btn" href="/team.html" data-go="teammap"><span class="msi" aria-hidden="true">map</span>地図で探す</a>
  <a class="btn sub" href="/team-kit.html" data-go="kit"><span class="msi" aria-hidden="true">qr_code_2</span>チームの方へ（掲載キット）</a>
</div>
<p class="updated">データ更新日：${jpDate(UPDATED)}（埼玉県野球協議会調べ）</p>
</main>
<script>
(function () {
  var inp = document.getElementById('area-q'); if (!inp) return;
  var norm = function (s) { return String(s || '').normalize('NFKC').replace(/\\s+/g, ''); };
  inp.addEventListener('input', function () {
    var v = norm(inp.value), any = false;
    document.querySelectorAll('li[data-q]').forEach(function (li) {
      var hit = !v || norm(li.dataset.q).indexOf(v) >= 0; li.hidden = !hit; if (hit) any = true;
    });
    document.querySelectorAll('main h2').forEach(function (h) {
      var ul = h.nextElementSibling; if (!ul || ul.tagName !== 'UL') return;
      var vis = ul.querySelector('li:not([hidden])'); h.hidden = !vis; ul.hidden = !vis;
    });
    document.getElementById('area-none').hidden = any;
  });
})();
</script>`;
  return head({ title, desc, canonical: href, jsonld }) + body + FOOTER;
}

// ── 書き出し ────────────────────────────────
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html')) fs.unlinkSync(path.join(OUT, f));
const written = [];
const write = (rel, html) => { fs.writeFileSync(path.join(ROOT, rel), html); written.push(rel); };

write('area/index.html', indexPage());
if (realCities.some(isWard)) write('area/11100.html', saitamaPage());
for (const c of realCities) write(`area/${CODE_OF[c]}.html`, cityPage(c, byCity.get(c)));
if (districtCities.length) write('area/district.html', districtPage());

// 掲載キット（/team-kit.html）のチーム検索用の軽い一覧: [チーム名, 市町村, カテゴリ]
const CAT_SHORT = { elem: '小学生', jhs: '中学生', hs: '高校', univ: '大学', club: '一般', independent: '一般' };
const idx = TEAMS.map(t => [t.name, t.city, CAT_SHORT[t.cat] || '', (okUrl(t.ig) || okUrl(t.hp) || okUrl(t.x_url) || okUrl(t.other_url) || okUrl(t.url)) ? 1 : 0]);
fs.writeFileSync(path.join(ROOT, 'data/teams-index.js'),
  '/* 掲載キット用のチーム一覧（scripts/build-area-pages.js が自動生成・手編集しない）: [チーム名, 市町村, カテゴリ, HP・SNSの登録あり=1] */\n' +
  'window.TEAM_INDEX = ' + JSON.stringify(idx) + ';\n');

// sitemap.xml（既存の固定ページ＋市町村ページ）
const fixed = [
  ['/', 'monthly', '1.0'], ['/team.html', 'weekly', '0.9'], ['/parks.html', 'weekly', '0.8'],
  ['/area/', 'monthly', '0.8'], ['/team-kit.html', 'monthly', '0.5'], ['/privacy.html', 'yearly', '0.3'],
];
const areaUrls = written.filter(f => f !== 'area/index.html').map(f => ['/' + f, 'monthly', '0.7']);
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  fixed.concat(areaUrls).map(([loc, cf, pr]) => `  <url>\n    <loc>${SITE}${loc}</loc>\n${loc.startsWith('/area/') ? `    <lastmod>${UPDATED}</lastmod>\n` : ''}    <changefreq>${cf}</changefreq>\n    <priority>${pr}</priority>\n  </url>`).join('\n') +
  '\n</urlset>\n';
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);

console.log(`市町村ページ ${written.length} 件を area/ に書き出し、sitemap.xml を更新しました（データ更新日 ${UPDATED}）`);
