/**
 * 承認ページ「アクセス」タブ — shonin-access.js
 *
 * チーム承認 GAS（TeamCode.gs + Analytics.gs）の ?action=analytics&token=合言葉 を読み、
 * GA4 の数字（直近7日・30日、日ごとの推移、チームマップの流れ、流入元、市町村ページ、
 * 掲載キット、検索で見つからなかったことば など）を表示する。
 * GAS 側は1時間キャッシュ。「更新」ボタンのときだけ fresh=1 で取り直す。
 *
 * shonin.js から window.ShoninAccess.load({ url, token, fresh, onTokenError, setStatus }) で呼ばれる。
 */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
    });
  }
  function fmt(n) { return (Number(n) || 0).toLocaleString('ja-JP'); }

  var ERR_MSG = {
    no_property: 'GAS のスクリプト プロパティ GA4_PROPERTY_ID が未設定です。',
    no_service: 'GAS にサービス「Google Analytics Data API」が追加されていません。',
    no_file: 'GAS に Analytics.gs がありません。',
    permission: 'GA4 を読む権限がありません。GAS の持ち主が GA4 プロパティの閲覧者になっているか確認してください。',
    api: 'GA4 から数字を取れませんでした。少し時間をおいて「更新」を押してください。'
  };

  var state = { data: null, metric: 'u' };

  function load(opt) {
    var list = document.getElementById('list');
    var base = opt.url;
    if (!base) {
      opt.setStatus('チーム承認APIが未設定のため、アクセスの数字を読めません。', false);
      list.innerHTML = '';
      return;
    }
    opt.setStatus(opt.fresh ? 'GA4 から取り直しています…（30秒ほど）' : '読み込み中…', true);
    var sep = base.indexOf('?') >= 0 ? '&' : '?';
    var url = base + sep + 'action=analytics&token=' + encodeURIComponent(opt.token) + (opt.fresh ? '&fresh=1' : '');
    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (opt.isStale && opt.isStale()) return;
        if (!res || res.ok === false) {
          if (res && res.error === 'token') { opt.onTokenError(); return; }
          var code = (res && res.error) || '';
          // 旧GAS（analytics 未対応）は action を無視して別の JSON を返す
          if (res && !code && !res.totals) code = 'no_file';
          opt.setStatus(ERR_MSG[code] || ('取得に失敗しました（' + esc(code || '不明') + '）'), false);
          list.innerHTML = '';
          return;
        }
        if (!res.totals) {
          opt.setStatus('チーム承認 GAS が古い版です。Analytics.gs を追加して「新バージョン」でデプロイしてください。', false);
          list.innerHTML = '';
          return;
        }
        state.data = res;
        opt.setStatus(statusText(res), false);
        list.innerHTML = render(res);
        bind();
      })
      .catch(function (err) {
        if (opt.isStale && opt.isStale()) return;
        opt.setStatus('通信に失敗しました。更新ボタンで再試行してください。', false);
        console.warn('analytics error', err);
      });
  }

  function statusText(d) {
    var r = d.range || {};
    var upd = '';
    if (d.updated) {
      var t = new Date(d.updated);
      if (!isNaN(t.getTime())) upd = '（集計 ' + (t.getMonth() + 1) + '/' + t.getDate() + ' ' + t.getHours() + ':' + ('0' + t.getMinutes()).slice(-2) + '）';
    }
    return 'アクセス ' + md(r.start) + '〜' + md(r.end) + ' の30日' + upd;
  }
  function md(iso) {
    var m = String(iso || '').match(/^\d{4}-(\d{2})-(\d{2})$/);
    return m ? (parseInt(m[1], 10) + '/' + parseInt(m[2], 10)) : '';
  }

  // ── 描画 ─────────────────────────────────────
  function render(d) {
    var g = d.growth || {};
    var html = '';
    html += renderTotals(d.totals || {});
    html += section('show_chart', '日ごとの推移', '昨日までの30日', renderDaily(d.daily || []));
    html += section('conversion_path', 'チームマップの流れ', '30日・人数', renderFunnel(g.funnel));
    html += section('travel_explore', 'どこから来たか', '30日・訪問者',
      renderBars(g.sources || d.channels || [], '人') + renderVisitors(g.visitors));
    html += section('description', 'よく見られたページ', '30日・表示回数',
      renderBars(d.pages || [], '回') + renderCross(g.cross));
    html += section('location_city', '市町村ページ', '30日・表示回数', renderArea(g.area));
    html += section('qr_code_2', '掲載キット（チームの方へ）', '30日', renderKit(g.kit));
    html += section('search_off', '検索で見つからなかったことば', '30日・回数',
      renderNamed(g.misses, '回', 'GA4 にカスタム定義「検索語（query）」を登録した日（2026/12/8）以降の分から出ます。', 'この期間はありません。'));
    html += section('groups', 'よく開かれたチーム', '30日・回数',
      renderNamed(d.teams, '回', 'GA4 にカスタム定義「チーム名（team_name）」を登録した日（2026/12/8）以降の分から出ます。', 'この期間はありません。'));
    html += section('touch_app', '使われ方', '30日・回数', renderBars(d.events || [], '回'));
    html += section('devices', '端末', '30日・訪問者', renderBars(d.devices || [], '人'));
    html += '<p class="ac-note"><span class="msi">info</span><span>Cookie の利用に同意した人だけを数えています。実際の訪問者はこれより多くなります。数字は1時間ごとにまとめ直します。いますぐ取り直すときは右上の「更新」を押してください。</span></p>';
    return html;
  }

  function section(icon, title, sub, body) {
    return '<section class="ac-sec">' +
      '<h3 class="ac-h"><span class="msi">' + icon + '</span>' + esc(title) + '<span class="ac-sub">' + esc(sub) + '</span></h3>' +
      body + '</section>';
  }

  function renderTotals(t) {
    var diff = (t.u7 || 0) - (t.u7p || 0);
    var diffTxt = diff === 0 ? '前の7日と同じ' : ('前の7日より ' + (diff > 0 ? '+' : '−') + fmt(Math.abs(diff)) + '人');
    var diffCls = diff > 0 ? 'up' : (diff < 0 ? 'down' : '');
    return '<div class="ac-totals">' +
      '<div class="ac-t ac-t-main"><span class="ac-tl">訪問者（直近7日）</span><b class="num">' + fmt(t.u7) + '<small>人</small></b>' +
        '<span class="ac-diff ' + diffCls + '">' + diffTxt + '</span></div>' +
      '<div class="ac-t"><span class="ac-tl">表示（直近7日）</span><b class="num">' + fmt(t.v7) + '<small>回</small></b>' +
        '<span class="ac-diff">前の7日 ' + fmt(t.v7p) + '回</span></div>' +
      '<div class="ac-t"><span class="ac-tl">訪問者（30日）</span><b class="num">' + fmt(t.u30) + '<small>人</small></b>' +
        '<span class="ac-diff">表示 ' + fmt(t.v30) + '回・訪問 ' + fmt(t.s30) + '回</span></div>' +
    '</div>';
  }

  function renderDaily(daily) {
    if (!daily.length) return empty('データがありません。');
    var key = state.metric;
    var max = 1;
    daily.forEach(function (r) { if ((r[key] || 0) > max) max = r[key]; });
    var W = 600, H = 150, pad = 0, n = daily.length;
    var bw = (W - pad) / n;
    var bars = daily.map(function (r, i) {
      var v = r[key] || 0;
      var h = Math.round((v / max) * (H - 4));
      var x = pad + i * bw;
      var dow = new Date(r.d + 'T00:00:00').getDay();
      var cls = (dow === 0 || dow === 6) ? 'ac-bar we' : 'ac-bar';
      return '<rect class="' + cls + '" x="' + (x + 1).toFixed(1) + '" y="' + (H - h) + '" width="' + Math.max(bw - 2, 1).toFixed(1) + '" height="' + Math.max(h, v ? 1 : 0) + '">' +
        '<title>' + md(r.d) + '（' + '日月火水木金土'.charAt(dow) + '）' + fmt(v) + (key === 'u' ? '人' : '回') + '</title></rect>';
    }).join('');
    var axis = '<line class="ac-axis" x1="' + pad + '" y1="' + H + '" x2="' + W + '" y2="' + H + '"/>';
    var seg = '<div class="ac-seg" role="group" aria-label="表示する数">' +
      '<button type="button" data-metric="u" aria-pressed="' + (key === 'u') + '">訪問者</button>' +
      '<button type="button" data-metric="v" aria-pressed="' + (key === 'v') + '">表示回数</button></div>';
    var rows = daily.slice().reverse().map(function (r) {
      return '<tr><td>' + md(r.d) + '</td><td class="num">' + fmt(r.u) + '</td><td class="num">' + fmt(r.v) + '</td></tr>';
    }).join('');
    return seg +
      '<p class="ac-cap">いちばん多い日 ' + fmt(max) + (key === 'u' ? '人' : '回') + '</p>' +
      '<svg class="ac-chart" viewBox="0 0 ' + W + ' ' + (H + 2) + '" preserveAspectRatio="none" role="img" aria-label="日ごとの' + (key === 'u' ? '訪問者' : '表示回数') + '">' +
        axis + bars +
      '</svg>' +
      '<p class="ac-dates"><span>' + md(daily[0].d) + '</span><span>' + md(daily[n - 1].d) + '</span></p>' +
      '<p class="ac-legend"><i class="sw"></i>平日 <i class="sw we"></i>土日</p>' +
      '<details class="ac-table"><summary>表で見る</summary><table><thead><tr><th>日付</th><th>訪問者</th><th>表示</th></tr></thead><tbody>' + rows + '</tbody></table></details>';
  }

  function renderBars(list, unit) {
    if (!list || !list.length) return empty('この期間はありません。');
    var max = 1;
    list.forEach(function (r) { if ((r.x || 0) > max) max = r.x; });
    return '<ul class="ac-bars">' + list.map(function (r) {
      var w = Math.round(((r.x || 0) / max) * 100);
      return '<li><span class="ac-bn">' + esc(r.n) + '</span><span class="ac-bt"><i style="width:' + w + '%"></i></span><span class="ac-bv num">' + fmt(r.x) + unit + '</span></li>';
    }).join('') + '</ul>';
  }

  function renderNamed(list, unit, notYet, none) {
    if (list === null || list === undefined) return empty(notYet);
    if (!list.length) return empty(none);
    return renderBars(list, unit);
  }

  function renderFunnel(f) {
    if (!f) return empty('この数字はまだ取れていません。');
    var first = (f[0] && f[0].x) || 0;
    return '<ol class="ac-funnel">' + f.map(function (s, i) {
      var pct = first ? Math.round((s.x / first) * 100) : 0;
      return '<li><span class="ac-fs">' + (i + 1) + '</span><span class="ac-bn">' + esc(s.n) + '</span>' +
        '<span class="ac-bt"><i style="width:' + pct + '%"></i></span>' +
        '<span class="ac-bv num">' + fmt(s.x) + '人' + (i ? '<small>（' + pct + '%）</small>' : '') + '</span></li>';
    }).join('') + '</ol>' +
    '<p class="ac-hint">チームマップを開いた人のうち、チームのピンを開いた人・チームのHPやSNSへ進んだ人の割合です。</p>';
  }

  function renderVisitors(v) {
    if (!v || !v.length) return '';
    var a = v[0].x || 0, b = (v[1] && v[1].x) || 0, sum = a + b;
    var pa = sum ? Math.round((a / sum) * 100) : 0;
    return '<div class="ac-split"><div class="ac-split-bar"><i style="width:' + pa + '%"></i></div>' +
      '<p><span>' + esc(v[0].n) + ' <b class="num">' + fmt(a) + '人</b></span><span>' + esc(v[1] ? v[1].n : '') + ' <b class="num">' + fmt(b) + '人</b></span></p></div>';
  }

  function renderCross(c) {
    if (!c) return '';
    return '<p class="ac-hint">ほかのページからチームマップへ：公園マップから <b class="num">' + fmt(c.fromParks) + '回</b>・市町村ページから <b class="num">' + fmt(c.fromArea) + '回</b>・掲載キットから <b class="num">' + fmt(c.fromKit) + '回</b></p>';
  }

  function renderArea(a) {
    if (!a) return empty('この数字はまだ取れていません。');
    if (!a.views) return empty('この期間に市町村ページの表示はありません。');
    return '<p class="ac-big">合計 <b class="num">' + fmt(a.views) + '回</b></p>' + renderBars(a.top || [], '回');
  }

  function renderKit(k) {
    if (!k) return empty('この数字はまだ取れていません。');
    var line = '<dl class="ac-kv">' +
      '<div><dt>ページの表示</dt><dd class="num">' + fmt(k.views) + '回</dd></div>' +
      '<div><dt>操作（チームを選ぶ・コピー・保存）</dt><dd class="num">' + fmt(k.uses) + '回</dd></div>' +
      '<div><dt>キットのリンク・QRから来た訪問</dt><dd class="num">' + fmt(k.arrivals) + '回</dd></div>' +
    '</dl>';
    return line + (k.by && k.by.length ? renderBars(k.by, '回') : '');
  }

  function empty(msg) { return '<p class="ac-empty">' + esc(msg) + '</p>'; }

  function bind() {
    document.querySelectorAll('#list .ac-seg button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!state.data || state.metric === b.dataset.metric) return;
        state.metric = b.dataset.metric;
        document.getElementById('list').innerHTML = render(state.data);
        bind();
      });
    });
  }

  window.ShoninAccess = { load: load };
})();
