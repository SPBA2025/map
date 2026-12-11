/**
 * 承認ページ「SNS・HP」タブ — shonin-sns.js
 *
 * チーム承認 GAS（SnsStats.gs）の ?action=sns&token=合言葉 を読み、
 *  - Instagram（API で自動。フォロワー・直近7日の表示や反応・最近の投稿）
 *  - X（無料の API では数字が取れず手入力になるため、2026-12-09 から表示を止めている。SHOW_X を true にすると戻る）
 *  - ホームページ（Wix に入れた GA4）
 * を表示する。GAS 側は1時間キャッシュ。「更新」のときだけ fresh=1。
 *
 * shonin.js から window.ShoninSns.load({ url, token, fresh, onTokenError, setStatus, isStale }) で呼ぶ。
 * 今週タブからは window.ShoninSns.fetchSummary(url, token) で同じ数字を読む。
 */
(function () {
  'use strict';

  var lastOpt = null;
  var SHOW_X = false; // X は自動で取れないので当面出さない（GAS 側の X記録・xEntry は残してある）

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
    });
  }
  function fmt(n) { return (n == null || n === '') ? '—' : (Number(n) || 0).toLocaleString('ja-JP'); }
  function num(v) { var n = Number(v); return isNaN(n) ? 0 : n; }
  function withQ(base, q) { return base + (base.indexOf('?') >= 0 ? '&' : '?') + q; }
  function md(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? (parseInt(m[2], 10) + '/' + parseInt(m[3], 10)) : '';
  }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  // 直近の日曜（今日が日曜なら今日）
  function lastSunday() { var d = new Date(); d.setDate(d.getDate() - d.getDay()); return ymd(d); }

  function diff(cur, prev, unit, label) {
    if (cur == null || prev == null || !num(prev)) return '<span class="ac-diff">' + (label || '前の7日') + ' —</span>';
    var dd = num(cur) - num(prev), pct = Math.round(dd / num(prev) * 100);
    var cls = dd > 0 ? 'up' : (dd < 0 ? 'down' : '');
    return '<span class="ac-diff ' + cls + '">' + (label || '前の7日') + 'より ' + (dd > 0 ? '+' : '') + fmt(dd) + unit + '（' + (pct > 0 ? '+' : '') + pct + '%）</span>';
  }

  function fetchSummary(url, token, fresh) {
    if (!url) return Promise.resolve(null);
    return fetch(withQ(url, 'action=sns&token=' + encodeURIComponent(token) + (fresh ? '&fresh=1' : '')))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok === false && j.error === 'token') return 'token';
        return (j && j.ok !== false && (j.ig || j.x || j.hp)) ? j : (j && j.ok === false ? j : null);
      })
      .catch(function () { return null; });
  }

  function load(opt) {
    lastOpt = opt;
    var my = opt;
    var list = document.getElementById('list');
    if (!opt.url) { opt.setStatus('チーム承認APIが未設定です。', false); list.innerHTML = ''; return; }
    opt.setStatus(opt.fresh ? 'Instagram・ホームページから取り直しています…（30秒ほど）' : '読み込み中…', true);
    fetchSummary(opt.url, opt.token, opt.fresh).then(function (d) {
      if ((opt.isStale && opt.isStale()) || my !== lastOpt) return;
      if (d === 'token') { opt.onTokenError(); return; }
      if (!d || d.ok === false) {
        var old = d && d.error && d.error !== 'no_file' ? '' : 'チーム承認 GAS に SnsStats.gs が入っていないか、新しいバージョンでデプロイされていません。';
        opt.setStatus(old || ('読み込めませんでした（' + esc((d && d.error) || '通信') + '）。右上の「更新」で読み直してください。'), false);
        list.innerHTML = '';
        return;
      }
      var t = d.updated ? new Date(d.updated) : null;
      opt.setStatus('SNS・ホームページ' + (t && !isNaN(t.getTime()) ? '（集計 ' + (t.getMonth() + 1) + '/' + t.getDate() + ' ' + t.getHours() + ':' + ('0' + t.getMinutes()).slice(-2) + '）' : ''), false);
      var ic = document.querySelector('#status-bar .msi'); if (ic) ic.textContent = 'campaign';
      var D = window.ShoninDesk || { sub: function () { return ''; }, grp: function (n, k, f, h) { return h; } };
      list.innerHTML = '<div class="sn">' + renderSay(d.ig || {}) +
        D.sub('sns', [['ig', 'Instagram'], ['hp', 'ホームページ'], ['flow', 'マップへの流れ'], ['link', 'リンクを作る']]) +
        D.grp('sns', 'ig', 'ig', renderIg(d.ig || {}) + (SHOW_X ? renderX(d.x || {}) : '')) +
        D.grp('sns', 'hp', 'ig', renderHp(d.hp || {})) +
        D.grp('sns', 'flow', 'ig', renderFlow(d.flow, d.ig || {}, d.hp || {})) +
        D.grp('sns', 'link', 'ig', renderLinkMaker()) + '</div>';
      fillLinkNames(); makeLink();
      bindX(opt);
    });
  }

  function sec(icon, title, sub, body) {
    return '<section class="ac-sec wk-sec"><h3 class="ac-h"><span class="msi">' + icon + '</span>' + esc(title) +
      (sub ? '<span class="ac-sub">' + sub + '</span>' : '') + '</h3>' + body + '</section>';
  }
  function tile(label, val, unit, sub, main) {
    return '<div class="ac-t' + (main ? ' ac-t-main' : '') + '"><span class="ac-tl">' + label + '</span><b class="num">' + fmt(val) + '<small>' + unit + '</small></b>' + (sub || '') + '</div>';
  }

  // 周知 → マップ → 行動
  // いちばん上の1行：何が反応がいいか（本数3本以上のものだけで比べる）
  function renderSay(ig) {
    var an = ig.allViews && ig.allViews.an;
    if (!an) return ig.ok ? '<p class="dk-say">フォロワーは ' + fmt(ig.followers) + '人です。<small>何が反応がいいかの分析は、毎朝6時台の集計のあとに出ます。</small></p>' : '';
    var best = function (o, lab) {
      var ks = Object.keys(o || {}).filter(function (k) { return o[k].n >= 3; });
      if (ks.length < 2) return '';
      ks.sort(function (a, b) { return o[b].v / o[b].n - o[a].v / o[a].n; });
      return lab ? lab(ks[0]) : ks[0];
    };
    var g = best(an.genre), b = best(an.band), t = best(an.type);
    var bits = [];
    if (g) bits.push('「' + esc(g) + '」');
    if (b) bits.push('「' + esc(b.replace(/（.*$/, '')) + '」に出したもの');
    if (t) bits.push('「' + esc(t) + '」');
    if (!bits.length) return '';
    return '<p class="dk-say">よく見られているのは、' + bits.join('、') + 'です。<small>これまでの全' + fmt(ig.allViews.counted || ig.allViews.n) + '投稿を、ジャンル・時間帯・型ごとに1投稿あたりの表示で比べた結果です（下の「何が反応がいいか」）。</small></p>';
  }

  // 貼るリンクを作る：行き先（チーム・公園）を開いた状態にし、どこから来たかの目印を付ける
  var LK_SRC = {
    ig_post: ['Instagram の投稿・ストーリーズ', 'instagram', 'social'],
    ig_prof: ['Instagram のプロフィール', 'instagram', 'profile'],
    hp: ['協議会のホームページ', 'saitamabaseball.com', 'referral'],
    qr: ['チラシ・ポスターの QR', 'flyer', 'qr'],
    line: ['LINE・メール', 'line', 'message'],
    x: ['X（旧Twitter）', 'x', 'social']
  };
  function renderLinkMaker() {
    var opts = Object.keys(LK_SRC).map(function (k) { return '<option value="' + k + '">' + LK_SRC[k][0] + '</option>'; }).join('');
    return sec('add_link', '貼るリンクを作る', 'マップの奥まで1回で届くリンク',
      '<div class="lk"><label>行き先<select id="lk-kind"><option value="team">チーム（そのチームが開いた状態）</option><option value="park">公園（その公園が開いた状態）</option><option value="teammap">チームマップの最初の画面</option><option value="parkmap">公園マップの最初の画面</option></select></label>' +
      '<label id="lk-name-wrap">名前（数文字入れると候補が出ます）<input id="lk-name" list="lk-names" autocomplete="off" placeholder="チーム名・公園名"><datalist id="lk-names"></datalist></label>' +
      '<label>どこに貼るか<select id="lk-src">' + opts + '</select></label></div>' +
      '<textarea id="lk-out" class="wk-report" rows="3" readonly></textarea>' +
      '<p><button type="button" class="wk-copy" id="lk-copy"><span class="msi">content_copy</span>コピーする</button><span class="sn-msg" id="lk-msg"></span></p>' +
      '<p class="ac-hint">投稿ごとに行き先を1つに絞ると、開いた時点でチームや公園の画面まで進みます。リンクには「どこに貼ったか」の目印が付くので、「マップへの流れ」でどの周知が効いたかを数えられます。Instagram の投稿本文はリンクを押せないので、ストーリーズのリンクスタンプかプロフィールに貼ってください。</p>');
  }
  function fillLinkNames() {
    var k = document.getElementById('lk-kind'), dl = document.getElementById('lk-names'), w = document.getElementById('lk-name-wrap');
    if (!k || !dl) return;
    var need = k.value === 'team' || k.value === 'park';
    w.style.display = need ? '' : 'none';
    var list = [];
    if (k.value === 'team') list = (window.TEAM_INDEX || []).map(function (t) { return t[0] + '｜' + t[1]; });
    if (k.value === 'park') { try { list = parkData.map(function (p) { return p.name + '｜' + (p.city || ''); }); } catch (e) { list = []; } }
    dl.innerHTML = list.map(function (v) { return '<option value="' + esc(v) + '">'; }).join('');
  }
  function makeLink() {
    var k = document.getElementById('lk-kind'), out = document.getElementById('lk-out');
    if (!k || !out) return;
    var raw = (document.getElementById('lk-name').value || '').trim(), parts = raw.split('｜'), name = parts[0], city = parts[1] || '';
    var src = LK_SRC[document.getElementById('lk-src').value], base = 'https://map.saitamabaseball.com/', q = [];
    var msg = document.getElementById('lk-msg'); if (msg) msg.textContent = '';
    if (k.value === 'team' || k.value === 'park') {
      if (!name) { out.value = '名前を入れるとリンクが出ます。'; return; }
      if (k.value === 'team') { base += 'team.html'; q.push('team=' + encodeURIComponent(name)); if (city) q.push('tcity=' + encodeURIComponent(city)); }
      else { base += 'parks.html'; q.push('park=' + encodeURIComponent(name)); }
    } else base += k.value === 'teammap' ? 'team.html' : 'parks.html';
    var d = new Date(), ymd = '' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
    q.push('utm_source=' + encodeURIComponent(src[1]), 'utm_medium=' + src[2], 'utm_campaign=' + ymd);
    out.value = base + '?' + q.join('&');
  }
  document.addEventListener('change', function (e) {
    if (!e.target || !e.target.id) return;
    if (e.target.id === 'lk-kind') { document.getElementById('lk-name').value = ''; fillLinkNames(); makeLink(); }
    if (e.target.id === 'lk-src' || e.target.id === 'lk-name') makeLink();
  });
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'lk-name') makeLink(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#lk-copy'); if (!b) return;
    var ta = document.getElementById('lk-out'), msg = document.getElementById('lk-msg');
    if (!ta || ta.value.indexOf('https://') !== 0) return;
    var done = function () { if (msg) msg.textContent = 'コピーしました'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); document.execCommand('copy'); done(); });
    else { ta.select(); document.execCommand('copy'); done(); }
  });

  function renderFlow(fl, ig, hp) {
    if (!fl || !fl.ok) return '';
    var s = fl.src || {}, e = fl.ev || {};
    var g = function (a) { return a || [0, 0]; };
    var dlt = function (a, unit) {
      a = g(a); var d = num(a[0]) - num(a[1]);
      if (!num(a[1]) && !num(a[0])) return '<i>前の7日 —</i>';
      return '<i class="' + (d > 0 ? 'up' : (d < 0 ? 'down' : '')) + '">前の7日より ' + (d > 0 ? '+' : '') + fmt(d) + unit + '</i>';
    };
    var box = function (cls, label, val, unit, sub) {
      return '<div class="fl-box ' + cls + '"><span>' + label + '</span><b class="num">' + fmt(val) + '<small>' + unit + '</small></b>' + (sub || '') + '</div>';
    };
    var pipe = function (n, big) {
      var w = Math.max(2, Math.min(14, Math.round(Math.sqrt(num(n)) * 2)));
      return '<div class="fl-pipe"><b class="num">' + fmt(n) + '人</b><span style="height:' + w + 'px"></span><em>マップへ</em></div>';
    };
    var igV = num((ig.t7 || {}).views), igP = num((ig.t7p || {}).views);
    var hpU = hp.ok ? num(hp.totals.u7) : 0, hpP = hp.ok ? num(hp.totals.u7p) : 0;
    var all = g(s.all), other = Math.max(0, num(all[0]) - num(g(s.ig)[0]) - num(g(s.hp)[0]));
    var rate = function (a, b) { return b ? (Math.round(a / b * 1000) / 10) + '%' : '—'; };
    var body = '<div class="fl">' +
      '<div class="fl-col fl-src">' +
        '<div class="fl-row">' + box('src', 'Instagram で見られた', igV, '回', dlt([igV, igP], '回')) + pipe(g(s.ig)[0]) + '</div>' +
        '<div class="fl-row">' + box('src', 'ホームページに来た', hpU, '人', dlt([hpU, hpP], '人')) + pipe(g(s.hp)[0]) + '</div>' +
        '<div class="fl-row">' + box('src dim', '検索・直接・その他', other, '人', '<i>Google 検索、URL を直接、QR など</i>') + pipe(other) + '</div>' +
      '</div>' +
      '<div class="fl-col fl-map">' + box('map', 'マップに来た人', all[0], '人', dlt(s.all, '人')) + '</div>' +
      '<div class="fl-col fl-act">' +
        box('act', 'チームを開いた', g(e.team_pin_click)[0], '回', dlt(e.team_pin_click, '回')) +
        box('act', 'チームの HP・SNS へ', g(e.external_link)[0], '回', dlt(e.external_link, '回')) +
        box('act goal', '体験申込を押した', g(e.cta_apply)[0], '回', dlt(e.cta_apply, '回')) +
      '</div></div>' +
      '<p class="ac-hint">左が周知、まん中がマップ、右がマップの中での行動です。線の太さは人数に合わせています。Instagram の表示 ' + fmt(igV) + '回のうちマップへ来たのは ' + fmt(g(s.ig)[0]) + '人（' + rate(num(g(s.ig)[0]), igV) + '）。Instagram のアプリ内から来た人は「検索・直接・その他」に入ることがあります。</p>';
    return sec('conversion_path', '周知からマップ・入部の入口まで', '直近7日', body);
  }

  // 何が反応がいいか（これまでの全投稿を、曜日・時間帯・ジャンル・型で比べる）
  function igAnalysis(all) {
    var an = all && all.an;
    if (!an) return '';
    var DOW = '日月火水木金土';
    var groups = [
      ['genre', 'ジャンル（本文のことばで自動で分けたもの）', function (k) { return k; }],
      ['band', '投稿した時間帯', function (k) { return k; }],
      ['dow', '投稿した曜日', function (k) { return DOW.charAt(Number(k)) + '曜'; }],
      ['type', '投稿の型', function (k) { return k; }]
    ];
    var finds = [], html = '';
    groups.forEach(function (gr) {
      var o = an[gr[0]] || {};
      var rows = Object.keys(o).map(function (k) { var x = o[k]; return { n: gr[2](k), c: x.n, v: x.v / x.n, e: x.e / x.n }; });
      if (rows.length < 2) return;
      rows.sort(function (a, b) { return b.v - a.v; });
      var mx = rows[0].v || 1;
      var solid = rows.filter(function (r) { return r.c >= 3; });
      if (solid.length >= 2) finds.push('<li><b>' + esc(gr[1].replace(/（.*$/, '')) + '</b>：いちばん見られているのは「' + esc(solid[0].n) + '」（1投稿あたり ' + fmt(Math.round(solid[0].v)) + '回・' + solid[0].c + '本）。いちばん少ない「' + esc(solid[solid.length - 1].n) + '」の ' + (Math.round(solid[0].v / Math.max(solid[solid.length - 1].v, 1) * 10) / 10) + '倍</li>');
      html += '<p class="wk-lead">' + esc(gr[1]) + '</p><div class="sn-scroll"><table class="wk-table sn-pages sn-an"><thead><tr><th></th><th>本数</th><th>1投稿あたりの表示</th><th>1投稿あたりのいいね・コメント</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr' + (r.c < 3 ? ' class="sn-few"' : '') + '><td><b>' + esc(r.n) + '</b></td><td>' + r.c + '</td><td class="sn-grow"><b>' + fmt(Math.round(r.v)) + '</b><i style="width:' + Math.round(r.v / mx * 100) + '%"></i></td><td>' + fmt(Math.round(r.e * 10) / 10) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    });
    if (!html) return '';
    return '<h4 class="sn-h4">何が反応がいいか（これまでの全' + fmt(all.counted || all.n) + '投稿）</h4>' +
      (finds.length ? '<ul class="sn-finds">' + finds.join('') + '</ul>' : '') + html +
      '<p class="ac-hint">本数が2本以下の行は薄く出しています（たまたまの差かもしれないため、比べる文には入れていません）。毎朝数え直します。</p>';
  }

  // 投稿の型ごとの成績
  function igTypes(posts) {
    var by = {};
    posts.forEach(function (p) {
      if (p.views == null) return;
      var o = by[p.type] || (by[p.type] = { n: 0, v: 0, r: 0, s: 0, f: 0 });
      o.n++; o.v += num(p.views); o.r += num(p.reach); o.s += num(p.saves) + num(p.shares); o.f += num(p.follows);
    });
    var keys = Object.keys(by).sort(function (a, b) { return by[b].v / by[b].n - by[a].v / by[a].n; });
    if (keys.length < 2) return '';
    return '<p class="wk-lead">投稿の型ごとの成績（最近' + posts.length + '件・1投稿あたり）</p><div class="sn-scroll"><table class="wk-table sn-pages"><thead><tr><th>型</th><th>本数</th><th>表示</th><th>見た人</th><th>保存・シェア</th><th>フォロー</th></tr></thead><tbody>' +
      keys.map(function (k) { var o = by[k]; var a = function (x) { return fmt(Math.round(x / o.n * 10) / 10); };
        return '<tr><td><b>' + esc(k) + '</b></td><td>' + o.n + '</td><td>' + a(o.v) + '</td><td>' + a(o.r) + '</td><td>' + a(o.s) + '</td><td>' + a(o.f) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  }

  // 日ごとの棒グラフ（30日）
  function dayBars(rows, key, unit, label) {
    var n = rows.length; if (!n) return '';
    var W = 600, H = 110, bw = W / n;
    var max = Math.max.apply(null, rows.map(function (r) { return num(r[key]); }).concat([1]));
    var bars = rows.map(function (r, i) {
      var v = num(r[key]), h = Math.round(v / max * (H - 6));
      var dow = new Date(r.d + 'T00:00:00').getDay();
      return '<rect class="ac-bar' + ((dow === 0 || dow === 6) ? ' we' : '') + '" x="' + (i * bw + 1).toFixed(1) + '" y="' + (H - h) + '" width="' + Math.max(bw - 2, 1).toFixed(1) + '" height="' + Math.max(h, v ? 1 : 0) + '"><title>' + md(r.d) + ' ' + fmt(v) + unit + '</title></rect>';
    }).join('');
    return '<p class="ac-cap">' + label + '（いちばん多い日 ' + fmt(max) + unit + '）</p>' +
      '<svg class="ac-chart sn-chart" viewBox="0 0 ' + W + ' ' + (H + 2) + '" preserveAspectRatio="none" role="img" aria-label="' + label + '">' +
      '<line class="ac-axis" x1="0" y1="' + H + '" x2="' + W + '" y2="' + H + '"/>' + bars + '</svg>' +
      '<p class="ac-dates"><span>' + md(rows[0].d) + '</span><span>' + md(rows[n - 1].d) + '</span></p>';
  }

  // フォロワーの推移と、増えた日に出していた投稿
  function igFollowers(ig) {
    var daily = (ig.daily || []).filter(function (r) { return r.f != null; });
    var posts = ig.posts || [];
    var out = '<p class="wk-lead">フォロワーの増え方</p>';
    var hist = ig.hist || [];
    if (hist.length >= 2) {
      var first = hist[0], last = hist[hist.length - 1];
      var dd = num(last.f) - num(first.f);
      out += '<p class="ac-hint sn-tight">' + md(first.d) + ' の <b>' + fmt(first.f) + '人</b> → ' + md(last.d) + ' の <b>' + fmt(last.f) + '人</b>（' + (dd >= 0 ? '+' : '') + fmt(dd) + '人）</p>';
      if (hist.length >= 5) {
        var W = 600, H = 90, lo = Math.min.apply(null, hist.map(function (r) { return r.f; })), hi = Math.max.apply(null, hist.map(function (r) { return r.f; }));
        var span = Math.max(hi - lo, 1);
        var pts = hist.map(function (r, i) { return (i / (hist.length - 1) * W).toFixed(1) + ',' + (H - 4 - (r.f - lo) / span * (H - 10)).toFixed(1); }).join(' ');
        out += '<svg class="ac-chart sn-chart sn-line" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="フォロワー数の推移"><polyline points="' + pts + '"/>' +
          hist.map(function (r, i) { var w = W / hist.length; return '<rect class="sn-hit" x="' + (i / (hist.length - 1) * W - w / 2).toFixed(1) + '" y="0" width="' + w.toFixed(1) + '" height="' + H + '"><title>' + md(r.d) + ' ' + fmt(r.f) + '人</title></rect>'; }).join('') + '</svg>' +
          '<p class="ac-dates"><span>' + md(first.d) + '</span><span>' + md(last.d) + '</span></p>';
      }
    }
    if (!daily.length) return out + '<p class="ac-empty">日ごとの数字はまだありません。</p>';
    out += dayBars(daily, 'f', '人', '新しくフォローした人（日ごと・30日）');
    // 増えた日トップ3と、その日・前の日の投稿
    var byDay = {};
    posts.forEach(function (p) { (byDay[p.date] = byDay[p.date] || []).push(p); });
    var prevDay = function (d) { var t = new Date(d + 'T00:00:00'); t.setDate(t.getDate() - 1); return ymd(t); };
    var top = daily.slice().sort(function (a, b) { return num(b.f) - num(a.f); }).filter(function (r) { return num(r.f) > 0; }).slice(0, 3);
    if (top.length) {
      out += '<ul class="sn-spikes">' + top.map(function (r) {
        var ps = (byDay[r.d] || []).concat(byDay[prevDay(r.d)] || []);
        var what = ps.length
          ? ps.map(function (p) { return '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.cap || '(本文なし)') + '</a>'; }).join('、')
          : '<span class="wk-na">この日・前の日の投稿はなし</span>';
        return '<li><b>' + md(r.d) + '</b><span class="sn-up">+' + fmt(r.f) + '人</span><span class="sn-what">' + what + '</span></li>';
      }).join('') + '</ul>';
    }
    if (hist.length < 2) out += '<p class="ac-hint">フォロワーの合計の推移は、今日から毎朝1回ずつ記録してためていきます。</p>';
    return out;
  }

  // 投稿ごと：伸びている順
  function igPosts(ig) {
    var posts = (ig.posts || []).slice();
    if (!posts.length) return '';
    var hasV7 = posts.some(function (p) { return p.v7 != null; });
    var key = hasV7 ? 'v7' : 'perDay';
    posts.sort(function (a, b) { return num(b[key]) - num(a[key]); });
    var mx = Math.max.apply(null, posts.map(function (p) { return num(p[key]); }).concat([1]));
    var hasFollows = posts.some(function (p) { return p.follows != null; });
    var lead = hasV7
      ? '投稿ごとの伸び（' + md(ig.baseDate) + ' からの表示の増え方が多い順）'
      : '投稿ごとの見られ方（1日あたりの表示が多い順）';
    var note = hasV7 ? '' : '<p class="ac-hint">「この7日でどれだけ伸びたか」は、毎朝の記録が2日分たまると出ます。それまでは、投稿してからの1日あたりの表示で並べています。</p>';
    return '<p class="wk-lead">' + lead + '</p><div class="sn-scroll"><table class="wk-table sn-posts"><thead><tr><th>投稿日</th><th>投稿</th><th>' + (hasV7 ? '伸び' : '1日あたり') + '</th><th>表示</th><th>見た人</th><th>いいね</th><th>コメント</th><th>保存</th><th>シェア</th>' + (hasFollows ? '<th>フォロー</th>' : '') + '</tr></thead><tbody>' +
      posts.map(function (p) {
        var v = p[key];
        return '<tr><td class="sn-date">' + md(p.date) + (p.dow != null ? '（' + '日月火水木金土'.charAt(p.dow) + '）' : '') + (p.at ? '<small>' + esc(p.at) + '</small>' : '') + '</td><td><a class="sn-post" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') + '<span>' + esc(p.cap || '(本文なし)') + '<small>' + esc(p.type) + '</small></span></a></td>' +
          '<td class="sn-grow"><b>' + (v == null ? '—' : (hasV7 ? '+' : '') + fmt(v)) + '</b><i style="width:' + Math.round(num(v) / mx * 100) + '%"></i></td>' +
          '<td>' + fmt(p.views) + '</td><td>' + fmt(p.reach) + '</td><td>' + fmt(p.likes) + '</td><td>' + fmt(p.comments) + '</td><td>' + fmt(p.saves) + '</td><td>' + fmt(p.shares) + '</td>' + (hasFollows ? '<td>' + fmt(p.follows) + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' + note;
  }

  // ── Instagram ──
  function renderIg(ig) {
    if (!ig.ok) {
      var why = {
        no_token: 'まだつながっていません。GAS のスクリプト プロパティに IG_STATS_TOKEN（Instagram の長期トークン）を入れると表示されます。',
        token_expired: 'Instagram のトークンが切れています。新しいトークンを IG_STATS_TOKEN に入れ直してください。'
      }[ig.error] || ('Instagram から読めませんでした（' + esc(ig.message || ig.error || '不明') + '）。');
      return sec('photo_camera', 'Instagram', '', '<p class="ac-note"><span class="msi">info</span><span>' + why + '</span></p>');
    }
    var t7 = ig.t7 || {}, t7p = ig.t7p || {}, t30 = ig.t30 || {};
    var body = '<div class="ac-totals">' +
      tile('フォロワー', ig.followers, '人', '<span class="ac-diff' + (num(ig.newF7) > 0 ? ' up' : '') + '">この7日で +' + fmt(ig.newF7) + '人・30日で +' + fmt(ig.newF30) + '人</span>', true) +
      tile('表示（7日）', t7.views, '回', diff(t7.views, t7p.views, '回')) +
      tile('反応（7日）', t7.total_interactions, '件', diff(t7.total_interactions, t7p.total_interactions, '件')) +
      '</div>';
    body += '<dl class="ac-kv">' +
      '<div><dt>見た人（7日）</dt><dd>' + fmt(t7.reach) + '人</dd></div>' +
      '<div><dt>プロフィールを見た人（7日）</dt><dd>' + fmt(t7.profile_views) + '</dd></div>' +
      '<div><dt>表示（30日）</dt><dd>' + fmt(t30.views) + '回</dd></div>' +
      '<div><dt>反応（30日）</dt><dd>' + fmt(t30.total_interactions) + '件</dd></div>' +
      '</dl>';
    body += igFollowers(ig);
    body += igPosts(ig);
    if (!(ig.allViews && ig.allViews.an)) body += igTypes(ig.posts || []);   // 全投稿の分析があるときは、そちらの「投稿の型」に任せる（同じ表が2つ並ばないように）
    body += igAnalysis(ig.allViews);
    var head = '<div class="sn-acct">' + (ig.pic ? '<img src="' + esc(ig.pic) + '" alt="" referrerpolicy="no-referrer">' : '') +
      '<div><b>' + esc(ig.name || ig.username || '') + '</b><a href="https://www.instagram.com/' + esc(ig.username || '') + '/" target="_blank" rel="noopener">@' + esc(ig.username || '') + '</a></div>' +
      '<dl><div><dt>投稿</dt><dd>' + fmt(ig.media) + '</dd></div>' +
      (ig.allViews ? '<div><dt>これまでの表示（全' + fmt(ig.allViews.n) + '投稿）</dt><dd>' + fmt(ig.allViews.v) + '回</dd></div>' : '') + '</dl></div>';
    return sec('photo_camera', 'Instagram', '', head + body);
  }

  // ── X ──
  function renderX(x) {
    var weeks = (x.ok && x.weeks) ? x.weeks : [];
    var body = '';
    if (!x.ok) body += '<p class="ac-empty">X の記録を読めませんでした（' + esc(x.error || '不明') + '）。</p>';
    if (weeks.length) {
      var a = weeks[0], b = weeks[1] || {};
      body += '<div class="ac-totals">' +
        tile('フォロワー', a.f, '人', diff(a.f, b.f, '人', '前の週'), true) +
        tile('表示回数（週）', a.imp, '回', diff(a.imp, b.imp, '回', '前の週')) +
        tile('反応（週）', a.eng, '件', diff(a.eng, b.eng, '件', '前の週')) +
        '</div><p class="ac-hint ac-hint-top">' + md(a.w) + ' までの1週間（事務局が入れた数字）' + (a.note ? '・メモ：' + esc(a.note) : '') + '</p>';
      if (weeks.length > 1) {
        body += '<details class="ac-table"><summary>これまでの記録（' + weeks.length + '週）</summary><table><thead><tr><th>週の終わり</th><th>フォロワー</th><th>表示</th><th>反応</th></tr></thead><tbody>' +
          weeks.map(function (w) { return '<tr><td>' + md(w.w) + '</td><td>' + fmt(w.f) + '</td><td>' + fmt(w.imp) + '</td><td>' + fmt(w.eng) + '</td></tr>'; }).join('') +
          '</tbody></table></details>';
      }
    } else if (x.ok) {
      body += '<p class="ac-empty">まだ記録がありません。下の欄から、先週の数字を入れてください。</p>';
    }
    body += '<form class="sn-form" id="sn-xform" autocomplete="off">' +
      '<p class="wk-lead">今週の数字を入れる</p>' +
      '<p class="ac-hint sn-how">X のアプリで「プロフィール → アナリティクス」（パソコンは analytics.x.com）を開き、直近7日の数字を写してください。同じ週をもう一度入れると、あとの数字に置きかわります。</p>' +
      '<div class="sn-fields">' +
        '<label>週の終わり<input type="date" name="week" value="' + lastSunday() + '" required></label>' +
        '<label>フォロワー<input type="number" name="followers" min="0" inputmode="numeric"></label>' +
        '<label>表示回数<input type="number" name="impressions" min="0" inputmode="numeric"></label>' +
        '<label>反応<input type="number" name="engagements" min="0" inputmode="numeric"></label>' +
        '<label class="sn-wide">メモ（任意）<input type="text" name="note" maxlength="200" placeholder="よく伸びた投稿など"></label>' +
      '</div>' +
      '<button type="submit" class="ac-go">記録する</button><span class="sn-msg" id="sn-xmsg" role="status"></span>' +
      '</form>';
    return sec('alternate_email', 'X', '週1回・手入力', body);
  }

  function bindX(opt) {
    var f = document.getElementById('sn-xform');
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { return (f.elements[n].value || '').trim(); };
      var msg = document.getElementById('sn-xmsg');
      if (!v('followers') && !v('impressions') && !v('engagements')) { msg.textContent = '数字を1つ以上入れてください'; return; }
      var btn = f.querySelector('button'); btn.disabled = true;
      msg.textContent = '記録しています…';
      fetch(opt.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'xEntry', token: opt.token, week: v('week'), followers: v('followers'), impressions: v('impressions'), engagements: v('engagements'), note: v('note') })
      }).catch(function () { /* 応答は読めない前提。読み直して確かめる */ });
      setTimeout(function () {
        if (lastOpt !== opt) return;
        var o = {}; for (var k in opt) o[k] = opt[k];
        o.fresh = false;
        load(o);
      }, 2500);
    });
  }

  // ── ホームページ ──
  function renderHp(hp) {
    if (!hp.ok) {
      var why = hp.error === 'no_property'
        ? 'ホームページ（Wix）にはまだ GA4 が入っていません。GA4 で協議会ホームページ用のプロパティを作って Wix の「マーケティング連携 → Google アナリティクス」に測定ID（G-…）を入れ、GAS のスクリプト プロパティ HP_GA4_PROPERTY_ID に数字のプロパティIDを入れると表示されます。入れた日からの数字になります。'
        : (hp.error === 'permission' ? 'ホームページの GA4 を読む権限がありません。GA4 の「プロパティのアクセス管理」で info@saitamabaseball.com を閲覧者以上にしてください。'
          : 'ホームページの数字を読めませんでした（' + esc(hp.message || hp.error || '不明') + '）。');
      return sec('language', 'ホームページ', 'saitamabaseball.com', '<p class="ac-note"><span class="msi">info</span><span>' + why + '</span></p>');
    }
    var t = hp.totals || {};
    var body = '<div class="ac-totals">' +
      tile('訪問者（7日）', t.u7, '人', diff(t.u7, t.u7p, '人'), true) +
      tile('ページの表示（7日）', t.v7, '回', diff(t.v7, t.v7p, '回')) +
      tile('訪問者（30日）', t.u30, '人', '') +
      '</div>';
    var bars = function (arr, unit) {
      var mx = Math.max.apply(null, arr.map(function (r) { return num(r.x); }).concat([1]));
      return '<ul class="ac-bars">' + arr.map(function (r) {
        return '<li><span class="ac-bn">' + esc(r.n) + '</span><span class="ac-bt"><i style="width:' + Math.round(num(r.x) / mx * 100) + '%"></i></span><span class="ac-bv">' + fmt(r.x) + '<small>' + unit + '</small></span></li>';
      }).join('') + '</ul>';
    };
    var p7 = hp.pages7 || [];
    if (p7.length) {
      body += '<p class="wk-lead">どのページが見られているか（直近7日・前の7日との比較）</p><div class="sn-scroll"><table class="wk-table sn-pages"><thead><tr><th>ページ</th><th>表示</th><th>前の7日</th><th>増減</th><th>見た人</th></tr></thead><tbody>' +
        p7.map(function (r) {
          var dd = num(r.c) - num(r.pv);
          return '<tr><td><a href="https://www.saitamabaseball.com' + esc(r.p) + '" target="_blank" rel="noopener">' + esc(r.n) + '</a><small>' + esc(r.p) + '</small></td><td><b>' + fmt(r.c) + '</b></td><td>' + fmt(r.pv) + '</td>' +
            '<td><span class="ac-diff ' + (dd > 0 ? 'up' : (dd < 0 ? 'down' : '')) + '">' + (dd > 0 ? '+' : '') + fmt(dd) + '</span></td><td>' + fmt(r.u) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      body += '<p class="ac-hint">ページごとの数字は、計測を入れた翌日から出ます（12/9 に計測を開始）。</p>';
    }
    if ((hp.daily || []).length && num(t.v30)) body += dayBars(hp.daily, 'v', '回', 'ページの表示（日ごと・30日）');
    if ((hp.pages || []).length) body += '<p class="wk-lead">よく見られたページ（30日）</p>' + bars(hp.pages, '回');
    if ((hp.channels || []).length) body += '<p class="wk-lead">どこから来たか（30日）</p>' + bars(hp.channels, '人');
    return sec('language', 'ホームページ', 'saitamabaseball.com', body);
  }

  // グラフの棒・線にカーソルや指を重ねると数字を出す（アクセスタブのグラフにも効く）
  (function () {
    var tip = null, cur = null;
    function hide() { if (tip) tip.hidden = true; if (cur) cur.classList.remove('is-hover'); cur = null; }
    function show(e) {
      var t = e.target;
      if (!t || !t.closest || t.tagName.toLowerCase() !== 'rect' || !t.closest('.ac-chart')) { hide(); return; }
      var ti = t.querySelector('title'); if (!ti) { hide(); return; }
      if (!tip) { tip = document.createElement('div'); tip.className = 'sn-tip'; document.body.appendChild(tip); }
      if (cur !== t) { if (cur) cur.classList.remove('is-hover'); cur = t; t.classList.add('is-hover'); tip.textContent = ti.textContent; }
      tip.hidden = false;
      var p = e.touches ? e.touches[0] : e;
      var x = Math.min(Math.max(p.clientX, 70), window.innerWidth - 70);
      tip.style.left = x + 'px'; tip.style.top = (p.clientY - 14) + 'px';
    }
    document.addEventListener('mousemove', show);
    document.addEventListener('touchstart', show, { passive: true });
    document.addEventListener('touchmove', show, { passive: true });
    document.addEventListener('scroll', hide, true);
  })();

  window.ShoninSns = { load: load, fetchSummary: fetchSummary };
})();
