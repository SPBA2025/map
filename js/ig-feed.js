/**
 * ig-feed.js — チームの新着投稿（Instagram）
 *
 * GAS（TeamCode.gs + InstaFeed.gs）の action=igFeed が返す「各チームの最新投稿」を、
 *  - 地図右下のカード「チームの新着投稿」
 *  - 近くのチームパネル（#nearby-panel）の先頭「この近くの新着投稿」
 * に表示する。投稿の画像や本文はこちらに保存せず、タップで Instagram の元の投稿を開く。
 *
 * 使い方（team-map.js の initMap 内から）:
 *   window.IgFeed.start({
 *     url: cfg.TEAM_GAS_URL,           // 空なら何もしない
 *     teams: () => teamData,           // 現在のチーム配列（承認済み差分を重ねた後のもの）
 *     coords: t => _teamBestCoords(t), // [lat, lng] または null
 *     km: haversineKm,
 *     esc: _escHtml,
 *   });
 *   近くのチーム検索のたびに: window.IgFeed.nearby(bodyEl, lat, lng)
 *   近くのパネルを閉じたとき: window.IgFeed.panelClosed()
 */
(function () {
  'use strict';

  var NEAR_KM = 10;        // 「この近く」とみなす距離
  var WIDE_KM = 25;        // 近くに少ないときに広げる距離
  var CARD_ITEMS = 4;      // カードに最初に出す件数
  var CARD_MAX = 20;       // 「もっと見る」で出す最大件数
  var NEARBY_ITEMS = 3;    // 近くのパネルに出す件数
  var CLOSED_KEY = 'igFeedClosedAt';
  var CLOSED_HOURS = 12;   // ×で閉じたら、この時間は自動で開かない

  var opt = null, items = [], focus = null, expanded = false, panelOpen = false, started = false;
  var card, listEl, scopeEl, moreBtn, openBtn;

  function esc(v) { return opt && opt.esc ? opt.esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function norm(s) { s = String(s == null ? '' : s); try { s = s.normalize('NFKC'); } catch (e) {} return s.replace(/[\s　]+/g, '').toLowerCase(); }
  function keyOf(name, city) { return norm(name) + '|' + norm(city); }
  function safeUrl(u) { u = String(u || ''); return /^https:\/\/(www\.)?instagram\.com\//.test(u) ? u : ''; }
  function safeImg(u) { u = String(u || ''); return /^https:\/\//.test(u) ? u : ''; }

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }

  function relTime(ts) {
    var t = Date.parse(ts); if (isNaN(t)) return '';
    var m = Math.floor((Date.now() - t) / 60000);
    if (m < 1) return 'たった今';
    if (m < 60) return m + '分前';
    var h = Math.floor(m / 60); if (h < 24) return h + '時間前';
    var d = Math.floor(h / 24); if (d === 1) return '昨日'; if (d < 7) return d + '日前';
    var dt = new Date(t); return (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
  }

  // 投稿にチームの座標をひも付ける（承認済み差分で増えたチームにも対応するため、毎回引く）
  function withCoords() {
    var idx = {};
    (opt.teams() || []).forEach(function (t) { idx[keyOf(t.name, t.city)] = t; });
    return items.map(function (it) {
      var t = idx[keyOf(it.name, it.city)];
      var c = t && opt.coords ? opt.coords(t) : null;
      return { it: it, lat: c ? c[0] : null, lng: c ? c[1] : null, team: t || null };
    });
  }

  function byNewest(a, b) { return (Date.parse(b.it.timestamp) || 0) - (Date.parse(a.it.timestamp) || 0); }

  // focus があれば近い投稿を優先（10km → 25km）、足りなければ県内の新着
  function pick(f) {
    var all = withCoords();
    if (!f) return { list: all.sort(byNewest), scope: '県内のチーム', near: false };
    all.forEach(function (x) { x.km = (x.lat != null) ? opt.km(f.lat, f.lng, x.lat, x.lng) : Infinity; });
    var near = all.filter(function (x) { return x.km <= NEAR_KM; }).sort(byNewest);
    if (near.length >= 3) return { list: near, scope: (f.label || '指定地点') + 'から' + NEAR_KM + 'km以内', near: true };
    var wide = all.filter(function (x) { return x.km <= WIDE_KM; }).sort(byNewest);
    if (wide.length) return { list: wide, scope: (f.label || '指定地点') + 'から' + WIDE_KM + 'km以内', near: true };
    return { list: all.sort(byNewest), scope: '近くに投稿がないため、県内のチーム', near: false };
  }

  function itemHtml(x, showKm) {
    var it = x.it, href = safeUrl(it.permalink); if (!href) return '';
    var img = safeImg(it.thumb);
    var cap = String(it.caption || '').replace(/\s+/g, ' ').trim();
    var km = (showKm && isFinite(x.km)) ? (x.km < 1 ? Math.round(x.km * 1000) + 'm' : x.km.toFixed(1) + 'km') : '';
    var kind = it.media_type === 'VIDEO' ? 'リール・動画' : it.media_type === 'CAROUSEL_ALBUM' ? '写真（複数）' : '写真';
    return '<a class="igf-item" href="' + esc(href) + '" target="_blank" rel="noopener" data-ig-feed="1">' +
      '<span class="igf-thumb" aria-hidden="true">' +
        (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        '<span class="msi">' + (it.media_type === 'VIDEO' ? 'smart_display' : 'photo_camera') + '</span>' +
      '</span>' +
      '<span class="igf-body">' +
        '<span class="igf-line"><b>' + esc(it.name) + '</b> が' + kind + 'を投稿しました</span>' +
        '<span class="igf-meta">' + esc(relTime(it.timestamp)) + (km ? '・' + esc(km) : '') + (it.city ? '・' + esc(it.city) : '') + '</span>' +
        (cap ? '<span class="igf-cap">' + esc(cap) + '</span>' : '') +
      '</span></a>';
  }

  function renderCard() {
    if (!card) return;
    var p = pick(focus);
    scopeEl.textContent = p.scope;
    var n = expanded ? CARD_MAX : CARD_ITEMS;
    var html = p.list.slice(0, n).map(function (x) { return itemHtml(x, p.near); }).join('');
    listEl.innerHTML = html || '<p class="igf-empty">まだ新着の投稿はありません。</p>';
    moreBtn.hidden = p.list.length <= CARD_ITEMS;
    moreBtn.textContent = expanded ? '閉じる' : 'もっと見る（' + Math.min(p.list.length, CARD_MAX) + '件）';
  }

  function show(auto) {
    if (!card || !items.length) return;
    if (auto) {
      var c = Date.parse(lsGet(CLOSED_KEY) || '');
      if (!isNaN(c) && Date.now() - c < CLOSED_HOURS * 3600000) { openBtn.hidden = false; return; }
    }
    renderCard();
    card.hidden = panelOpen;
    openBtn.hidden = !card.hidden;
  }
  function hide(byUser) {
    if (!card) return;
    card.hidden = true;
    openBtn.hidden = !items.length;
    if (byUser) lsSet(CLOSED_KEY, new Date().toISOString());
  }

  // 近くのチームパネルの先頭に「この近くの新着投稿」を差し込む
  function nearby(bodyEl, lat, lng) {
    focus = { lat: lat, lng: lng, label: '指定地点' };
    panelOpen = true;
    if (card && !card.hidden) card.hidden = true;
    if (!bodyEl || !items.length) { renderCard(); return; }
    var p = pick(focus);
    var old = bodyEl.querySelector('.igf-nearby'); if (old) old.remove();
    if (!p.near || !p.list.length) { renderCard(); return; }
    var box = document.createElement('div');
    box.className = 'igf-nearby';
    box.innerHTML = '<div class="igf-nearby-ttl"><span class="msi">photo_camera</span>この近くの新着投稿<span class="igf-nearby-scope">' + esc(p.scope) + '</span></div>' +
      p.list.slice(0, NEARBY_ITEMS).map(function (x) { return itemHtml(x, true); }).join('');
    var head = bodyEl.firstElementChild; // 「指定地点から近い順に表示」の注記の直後に入れる
    if (head && head.nextSibling) bodyEl.insertBefore(box, head.nextSibling); else bodyEl.appendChild(box);
    renderCard();
  }
  function panelClosed() {
    panelOpen = false;
    if (card && openBtn && !lsGet(CLOSED_KEY)) show(false); else if (openBtn) openBtn.hidden = !items.length;
  }

  function start(o) {
    if (started) return; started = true;
    opt = o || {};
    if (!opt.url || !opt.teams || !opt.km) return;
    card = document.getElementById('ig-feed');
    listEl = document.getElementById('igf-list');
    scopeEl = document.getElementById('igf-scope');
    moreBtn = document.getElementById('igf-more');
    openBtn = document.getElementById('btn-ig-feed');
    if (!card || !listEl || !scopeEl || !moreBtn || !openBtn) return;
    card.querySelector('.igf-close').addEventListener('click', function () { hide(true); if (openBtn) openBtn.focus(); });
    moreBtn.addEventListener('click', function () { expanded = !expanded; renderCard(); });
    openBtn.addEventListener('click', function () { if (card.hidden) { lsSet(CLOSED_KEY, ''); panelOpen = false; show(false); } else hide(true); });
    document.addEventListener('click', function (e) { // カードと近くのパネルの両方の投稿タップを計測
      var a = e.target.closest && e.target.closest('a[data-ig-feed]');
      if (a && window.Analytics && window.Analytics.externalLink) { try { window.Analytics.externalLink(a.href, 'ig_feed'); } catch (err) {} }
    });

    var sep = opt.url.indexOf('?') >= 0 ? '&' : '?';
    fetch(opt.url + sep + 'action=igFeed')
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || res.ok === false || !Array.isArray(res.items)) return;
        items = res.items.filter(function (it) { return it && it.name && safeUrl(it.permalink); });
        if (!items.length) return;
        show(true);
      })
      .catch(function () { /* 取得できなくてもマップの他の機能には影響させない */ });
  }

  window.IgFeed = { start: start, nearby: nearby, panelClosed: panelClosed, _pick: function (f) { return pick(f); } };
})();
