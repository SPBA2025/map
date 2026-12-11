/**
 * 承認ページ「アクセス」タブ — shonin-access.js
 *
 * チーム承認 GAS（TeamCode.gs + Analytics.gs）の ?action=analytics&token=合言葉 を読み、
 * GA4 の数字（直近7日・30日、日ごとの推移、チームマップの流れ、流入元、市町村ページ、
 * 掲載キット、検索で見つからなかったことば など）を表示する。
 * GAS 側は1時間キャッシュ。「更新」ボタンのときだけ fresh=1 で取り直す。
 * 期間は 直近30日（既定）／90日／今年度／計測開始から／日付を指定 から選ぶ（&start=&end= を付ける）。
 * 期間が長いときは、推移を週ごと・月ごとにまとめる。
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

  var MIN_DATE = '2026-05-25';   // GA4 で計測を始めた日
  var state = { data: null, metric: 'u', period: '30', from: '', to: '' };
  var lastOpt = null;

  function ymd(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function yesterday() { var d = new Date(); d.setDate(d.getDate() - 1); return ymd(d); }

  // 選んだ期間 → {start, end}（直近30日は null＝GAS の既定）
  function periodRange() {
    var y = yesterday();
    var d = new Date();
    switch (state.period) {
      case '90': d.setDate(d.getDate() - 90); return { start: ymd(d), end: y };
      case 'fy': {
        var t = new Date(); t.setDate(t.getDate() - 1);
        var fy = t.getFullYear() - (t.getMonth() < 3 ? 1 : 0);
        return { start: fy + '-04-01', end: y };
      }
      case 'all': return { start: MIN_DATE, end: y };
      case 'custom':
        if (state.from && state.to) return { start: state.from, end: state.to };
        return null;
      default: return null;
    }
  }

  function load(opt) {
    lastOpt = opt;
    var list = document.getElementById('list');
    var base = opt.url;
    if (!base) {
      opt.setStatus('チーム承認APIが未設定のため、アクセスの数字を読めません。', false);
      list.innerHTML = '';
      return;
    }
    opt.setStatus(opt.fresh ? 'GA4 から取り直しています…（30秒ほど）' : '読み込み中…', true);
    var sep = base.indexOf('?') >= 0 ? '&' : '?';
    var pr = periodRange();
    var url = base + sep + 'action=analytics&token=' + encodeURIComponent(opt.token) + (opt.fresh ? '&fresh=1' : '') +
      (pr ? '&start=' + pr.start + '&end=' + pr.end : '');
    var myOpt = opt;
    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if ((opt.isStale && opt.isStale()) || myOpt !== lastOpt) return;
        if (!res || res.ok === false) {
          if (res && res.error === 'token') { opt.onTokenError(); return; }
          var code = (res && res.error) || '';
          // 旧GAS（analytics 未対応）は action を無視して別の JSON を返す
          if (res && !code && !res.totals) code = 'no_file';
          opt.setStatus(ERR_MSG[code] || ('取得に失敗しました（' + esc(code || '不明') + '）'), false);
          list.innerHTML = renderPicker();
          bindPicker();
          return;
        }
        if (!res.totals) {
          opt.setStatus('チーム承認 GAS が古い版です。Analytics.gs を追加して「新バージョン」でデプロイしてください。', false);
          list.innerHTML = '';
          return;
        }
        res.__asked = pr;
        state.data = res;
        opt.setStatus(statusText(res), false);
        list.innerHTML = render(res);
        bind();
      })
      .catch(function (err) {
        if ((opt.isStale && opt.isStale()) || myOpt !== lastOpt) return;
        opt.setStatus('通信に失敗しました。更新ボタンで再試行してください。', false);
        console.warn('analytics error', err);
      });
  }

  function statusText(d) {
    var r = d.period || d.range || {};
    var upd = '';
    if (d.updated) {
      var t = new Date(d.updated);
      if (!isNaN(t.getTime())) upd = '（集計 ' + (t.getMonth() + 1) + '/' + t.getDate() + ' ' + t.getHours() + ':' + ('0' + t.getMinutes()).slice(-2) + '）';
    }
    var days = d.period ? d.period.days : (d.daily || []).length;
    return 'アクセス ' + ymdJ(r.start) + '〜' + ymdJ(r.end) + ' の' + days + '日' + upd;
  }
  function md(iso) {
    var m = String(iso || '').match(/^\d{4}-(\d{2})-(\d{2})$/);
    return m ? (parseInt(m[1], 10) + '/' + parseInt(m[2], 10)) : '';
  }
  // 年が今年でなければ年も付ける
  function ymdJ(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    var s = parseInt(m[2], 10) + '/' + parseInt(m[3], 10);
    return (parseInt(m[1], 10) !== new Date().getFullYear()) ? (m[1] + '/' + s) : s;
  }
  function periodWord(d) {
    if (!d.period) return '30日';
    return d.period.days + '日';
  }

  // ── 描画 ─────────────────────────────────────
  function render(d) {
    var g = d.growth || {};
    var P = periodWord(d);
    var html = renderPicker();
    if (d.__asked && !d.period) {
      html += '<p class="ac-warn"><span class="msi">warning</span><span>事務局デスクの GAS が期間の指定にまだ対応していないため、昨日までの30日を表示しています（TeamCode.gs と Analytics.gs を最新版にして「新バージョン」でデプロイすると選べます）。</span></p>';
    }
    var D = window.ShoninDesk || { sub: function () { return ''; }, grp: function (n, k, f, h) { return h; } };
    var tt = d.totals || {}, topPage = (d.pages || [])[0];
    html += '<p class="dk-say">この' + P + 'で ' + fmt(d.period ? tt.u : tt.u30) + '人が来ました。' + (topPage ? 'いちばん見られたのは「' + esc(topPage.n) + '」です。' : '') + '</p>';
    html += D.sub('access', [['all', '全体'], ['team', 'チーム'], ['area', '市町村'], ['search', '検索']]);
    html += D.grp('access', 'all', 'all', renderGoals(g) + (d.period ? renderTotalsPeriod(d.totals || {}, d.period, d.minDate || MIN_DATE) : renderTotals(d.totals || {})) +
      section('show_chart', '推移', (d.period ? P : '昨日までの30日'), renderDaily(d.daily || [])) +
      section('travel_explore', 'どこから来たか', P + '・訪問者',
      renderBars(g.sources || d.channels || [], '人') + renderVisitors(g.visitors)) +
      section('description', 'よく見られたページ', P + '・表示回数',
      renderBars(d.pages || [], '回') + renderCross(g.cross)) +
      section('touch_app', '使われ方', P + '・回数', renderBars(d.events || [], '回')) +
      section('devices', '端末', P + '・訪問者', renderBars(d.devices || [], '人')));
    html += D.grp('access', 'team', 'all', section('conversion_path', 'チームマップの流れ', P + '・人数', renderFunnel(g.funnel)) +
      section('groups', 'よく開かれたチーム', P + '・回数',
      renderNamed(d.teams, '回', 'GA4 にカスタム定義「チーム名（team_name）」を登録した日（2026/12/8）以降の分から出ます。', 'この期間はありません。')) +
      section('link_off', '問い合わせ先が載っていないチーム', 'HP・SNS の登録', renderNoContact(d.teams)) +
      section('qr_code_2', '掲載キット（チームの方へ）', P, renderKit(g.kit)));
    html += D.grp('access', 'area', 'all', section('location_city', '市町村ページ', P + '・表示回数', renderArea(g.area)));
    html += D.grp('access', 'search', 'all', section('search_off', '検索で見つからなかったことば', P + '・回数',
      renderNamed(g.misses, '回', 'GA4 にカスタム定義「検索語（query）」を登録した日（2026/12/8）以降の分から出ます。', 'この期間はありません。')));
    html += '<p class="ac-note"><span class="msi">info</span><span>Cookie の利用に同意した人だけを数えています。実際の訪問者はこれより多くなります。数字は1時間ごとにまとめ直します。いますぐ取り直すときは右上の「更新」を押してください。計測を始めたのは 2026年5月25日で、それより前の数字はありません。</span></p>';
    return html;
  }

  var PERIODS = [['30', '直近30日'], ['90', '直近90日'], ['fy', '今年度'], ['all', '計測開始から'], ['custom', '日付を指定']];

  function renderPicker() {
    var btns = PERIODS.map(function (p) {
      return '<button type="button" data-period="' + p[0] + '" aria-pressed="' + (state.period === p[0]) + '">' + p[1] + '</button>';
    }).join('');
    var y = yesterday();
    var custom = state.period === 'custom'
      ? '<div class="ac-custom"><label>から <input type="date" id="ac-from" min="' + MIN_DATE + '" max="' + y + '" value="' + esc(state.from) + '"></label>' +
        '<label>まで <input type="date" id="ac-to" min="' + MIN_DATE + '" max="' + y + '" value="' + esc(state.to) + '"></label>' +
        '<button type="button" class="ac-go" id="ac-go">表示</button></div>'
      : '';
    return '<div class="ac-period"><div class="ac-seg ac-pseg" role="group" aria-label="期間">' + btns + '</div>' + custom + '</div>';
  }

  function bindPicker() {
    document.querySelectorAll('#list .ac-pseg button').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.dataset.period;
        if (p === state.period && p !== 'custom') return;
        state.period = p;
        if (p === 'custom') {
          if (!state.from) { var d = new Date(); d.setDate(d.getDate() - 14); state.from = ymd(d) < MIN_DATE ? MIN_DATE : ymd(d); }
          if (!state.to) state.to = yesterday();
          // 日付を選ぶ欄だけ出す（まだ読み込まない）
          var box = document.querySelector('#list .ac-period');
          if (box) { box.outerHTML = renderPicker(); bindPicker(); }
          return;
        }
        reload();
      });
    });
    var go = document.getElementById('ac-go');
    if (go) go.addEventListener('click', function () {
      var f = (document.getElementById('ac-from') || {}).value || '';
      var t = (document.getElementById('ac-to') || {}).value || '';
      if (!f || !t) { alert('はじめの日と終わりの日を選んでください。'); return; }
      if (f > t) { var x = f; f = t; t = x; }
      state.from = f; state.to = t;
      reload();
    });
  }

  function reload() {
    if (!lastOpt) return;
    document.querySelectorAll('#list .ac-pseg button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.period === state.period));
    });
    var o = {}; for (var k in lastOpt) o[k] = lastOpt[k];
    o.fresh = false;
    load(o);
  }

  function renderTotalsPeriod(t, per, minDate) {
    var canCompare = per.prevStart >= minDate;
    var diffLine = function (cur, prev, unit) {
      if (!canCompare) return '';
      var df = (cur || 0) - (prev || 0);
      var cls = df > 0 ? 'up' : (df < 0 ? 'down' : '');
      var txt = df === 0 ? '前の' + per.days + '日と同じ' : ('前の' + per.days + '日より ' + (df > 0 ? '+' : '−') + fmt(Math.abs(df)) + unit);
      return '<span class="ac-diff ' + cls + '">' + txt + '</span>';
    };
    return '<div class="ac-totals">' +
      '<div class="ac-t ac-t-main"><span class="ac-tl">訪問者（' + per.days + '日）</span><b class="num">' + fmt(t.u) + '<small>人</small></b>' + diffLine(t.u, t.up, '人') + '</div>' +
      '<div class="ac-t"><span class="ac-tl">表示（' + per.days + '日）</span><b class="num">' + fmt(t.v) + '<small>回</small></b>' + diffLine(t.v, t.vp, '回') + '</div>' +
      '<div class="ac-t"><span class="ac-tl">訪問（' + per.days + '日）</span><b class="num">' + fmt(t.s) + '<small>回</small></b>' + diffLine(t.s, t.sp, '回') + '</div>' +
    '</div>' +
    (canCompare ? '' : '<p class="ac-hint ac-hint-top">直前の同じ長さの期間（' + ymdJ(per.prevStart) + '〜）には計測を始める前の日が入るため、増減は出していません。</p>');
  }

  // 期間が長いときは週ごと（月曜はじまり）・月ごとに足し合わせる
  function bucket(daily) {
    var n = daily.length;
    var unit = n > 400 ? 'month' : (n > 92 ? 'week' : 'day');
    if (unit === 'day') return { unit: unit, rows: daily.map(function (r) { return { d: r.d, label: md(r.d), u: r.u || 0, v: r.v || 0 }; }) };
    var out = [], cur = null;
    daily.forEach(function (r) {
      var key;
      if (unit === 'month') key = r.d.slice(0, 7);
      else {
        var dt = new Date(r.d + 'T00:00:00');
        var back = (dt.getDay() + 6) % 7;   // 月曜まで戻る日数
        dt.setDate(dt.getDate() - back);
        key = ymd(dt);
      }
      if (!cur || cur.key !== key) {
        cur = { key: key, d: r.d, u: 0, v: 0, n: 0 };
        cur.label = unit === 'month' ? (parseInt(key.slice(5, 7), 10) + '月') : (md(r.d) + '〜');
        out.push(cur);
      }
      cur.u += r.u || 0; cur.v += r.v || 0; cur.n++;
      cur.last = r.d;
    });
    // 日数が足りない週・月（期間のはじめと終わり）に印を付ける
    out.forEach(function (b) {
      if (unit === 'week') b.part = b.n < 7;
      else {
        var y = +b.key.slice(0, 4), m = +b.key.slice(5, 7);
        b.part = b.n < new Date(y, m, 0).getDate();
      }
    });
    return { unit: unit, rows: out };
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

  function renderDaily(daily0) {
    if (!daily0.length) return empty('データがありません。');
    var bk = bucket(daily0);
    if (bk.unit !== 'day') return renderBucketed(bk);
    var daily = daily0;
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
    var seg = '<div class="ac-seg ac-mseg" role="group" aria-label="表示する数">' +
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

  function renderBucketed(bk) {
    var key = state.metric, rows = bk.rows, n = rows.length;
    var max = 1;
    rows.forEach(function (r) { if ((r[key] || 0) > max) max = r[key]; });
    var W = 600, H = 150, bw = W / n;
    var unitWord = bk.unit === 'month' ? '月' : '週';
    var bars = rows.map(function (r, i) {
      var v = r[key] || 0, h = Math.round((v / max) * (H - 4));
      var span = bk.unit === 'month' ? r.label : (md(r.d) + '〜' + md(r.last));
      return '<rect class="ac-bar' + (r.part ? ' part' : '') + '" x="' + (i * bw + 1).toFixed(1) + '" y="' + (H - h) + '" width="' + Math.max(bw - 2, 1).toFixed(1) + '" height="' + Math.max(h, v ? 1 : 0) + '">' +
        '<title>' + span + ' ' + fmt(v) + (key === 'u' ? '人' : '回') + (r.part ? '（' + r.n + '日分）' : '') + '</title></rect>';
    }).join('');
    var hasPart = rows.some(function (r) { return r.part; });
    var seg = '<div class="ac-seg ac-mseg" role="group" aria-label="表示する数">' +
      '<button type="button" data-metric="u" aria-pressed="' + (key === 'u') + '">訪問者</button>' +
      '<button type="button" data-metric="v" aria-pressed="' + (key === 'v') + '">表示回数</button></div>';
    var tr = rows.slice().reverse().map(function (r) {
      var span = bk.unit === 'month' ? (r.key.slice(0, 4) + '年' + r.label) : (md(r.d) + '〜' + md(r.last));
      return '<tr><td>' + span + (r.part ? '<small class="muted">（' + r.n + '日分）</small>' : '') + '</td><td class="num">' + fmt(r.u) + '</td><td class="num">' + fmt(r.v) + '</td></tr>';
    }).join('');
    return seg +
      '<p class="ac-cap">' + unitWord + 'ごとの合計。いちばん多い' + unitWord + ' ' + fmt(max) + (key === 'u' ? '人' : '回') + '</p>' +
      '<svg class="ac-chart" viewBox="0 0 ' + W + ' ' + (H + 2) + '" preserveAspectRatio="none" role="img" aria-label="' + unitWord + 'ごとの' + (key === 'u' ? '訪問者' : '表示回数') + '">' +
        '<line class="ac-axis" x1="0" y1="' + H + '" x2="' + W + '" y2="' + H + '"/>' + bars +
      '</svg>' +
      '<p class="ac-dates"><span>' + (bk.unit === 'month' ? rows[0].label : md(rows[0].d)) + '</span><span>' + (bk.unit === 'month' ? rows[n - 1].label : md(rows[n - 1].last)) + '</span></p>' +
      (hasPart ? '<p class="ac-legend"><i class="sw"></i>' + unitWord + 'まるごと <i class="sw part"></i>日数が足りない' + unitWord + '（期間のはじめ・終わり）</p>' : '') +
      (key === 'u' ? '<p class="ac-hint">訪問者は日ごとの人数を足したものです（同じ人が別の日に来ると2人と数えます）。</p>' : '') +
      '<details class="ac-table"><summary>表で見る</summary><table><thead><tr><th>' + unitWord + '</th><th>訪問者</th><th>表示</th></tr></thead><tbody>' + tr + '</tbody></table></details>';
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

  // 目で見る流れ：段ごとに幅がせばまる帯。段の間に「次へ進んだ割合」、いちばん減った所に印
  function renderGoalFunnel(title, goal, f) {
    if (!f || !f.length) return '';
    var first = f[0].x || 0;
    if (!first) return '<div class="fn"><h4>' + esc(title) + '</h4><p class="ac-empty">この期間に開いた人はいません。</p></div>';
    var worst = -1, worstRate = 2;
    for (var i = 1; i < f.length; i++) { if (f[i - 1].x >= 5) { var r = f[i].x / f[i - 1].x; if (r < worstRate) { worstRate = r; worst = i; } } }
    var html = '<div class="fn"><h4>' + esc(title) + '<small>ゴール：' + esc(goal) + '</small></h4>';
    f.forEach(function (s, i) {
      if (i) {
        var prev = f[i - 1].x, rate = prev ? Math.round(s.x / prev * 100) : 0;
        html += '<div class="fn-gap' + (i === worst ? ' fn-worst' : '') + '"><span class="msi">arrow_downward</span>' + (prev ? rate + '% が次へ' : '—') +
          (i === worst ? '<b>ここでいちばん減っています（' + fmt(prev - s.x) + '人が止まる）</b>' : '') + '</div>';
      }
      var w = Math.max(Math.round(s.x / first * 100), 3), last = i === f.length - 1;
      html += '<div class="fn-step' + (last ? ' fn-goal' : '') + '"><div class="fn-bar" style="width:' + w + '%"></div>' +
        '<div class="fn-txt"><span>' + esc(s.n) + '</span><b class="num">' + fmt(s.x) + '<small>人</small></b><em>' + (i ? Math.round(s.x / first * 100) + '%' : '100%') + '</em></div></div>';
    });
    var end = f[f.length - 1].x;
    html += '<p class="fn-sum">開いた人 ' + fmt(first) + '人のうち、ゴールまで進んだのは <b>' + fmt(end) + '人（' + (Math.round(end / first * 1000) / 10) + '%）</b></p></div>';
    return html;
  }
  function renderGoals(g) {
    var tf = g.funnel, pf = g.parkFunnel;
    if (!tf && !pf) return '';
    return section('flag', 'ゴールまで進んだ人', '人数・帯の幅は「開いた人」を100とした割合',
      '<div class="fn-wrap">' + renderGoalFunnel('チームマップ', 'チームの HP・SNS へ進む（問い合わせの入口）', tf) +
      renderGoalFunnel('公園マップ', '行き方を調べる・くわしいページへ進む（公園へ行く手前）', pf) + '</div>' +
      '<p class="ac-hint">入部やキャッチボールそのものは画面では数えられないので、その一歩手前の行動をゴールにしています。公園マップの段は、この集計を入れた日（2026/12/10）以降に開くと出ます。</p>');
  }

  // HP・SNS の登録がないチームは、見られても問い合わせまで進めない
  function renderNoContact(teams) {
    var idx = window.TEAM_INDEX;
    if (!idx || !idx.length || idx[0].length < 4) return empty('チームの一覧を読み込めませんでした。');
    var has = 0, by = {};
    idx.forEach(function (t) { if (t[3]) has++; (by[t[0]] = by[t[0]] || []).push(t); });
    var html = '<p class="ac-hint" style="margin-top:0">載っている ' + fmt(idx.length) + 'チームのうち、HP・SNS があるのは <b class="num">' + fmt(has) + 'チーム（' + Math.round(has / idx.length * 100) + '%）</b>。残りの ' + fmt(idx.length - has) + 'チームは、開かれても問い合わせ先へ進めません。<small>（元の一覧での数です。承認であとから足した HP・SNS は含みません）</small></p>';
    var hit = (teams || []).filter(function (r) { var l = by[r.n]; return l && !l.some(function (t) { return t[3]; }); }).slice(0, 10);
    if (!hit.length) return html + '<p class="ac-hint">この期間によく開かれたチームの中には、登録のないチームはありません。</p>';
    return html + '<p class="ac-hint">よく開かれているのに登録がないチーム（上から順に埋めると効きます）</p><ol class="ac-bars">' + hit.map(function (r) {
      var t = by[r.n][0];
      return '<li><span class="ac-bn">' + esc(r.n) + '<small>　' + esc(t[1]) + '</small></span><span></span><span class="ac-bv num">' + fmt(r.x) + '回　<a href="team.html?team=' + encodeURIComponent(t[0]) + '&tcity=' + encodeURIComponent(t[1]) + '" target="_blank" rel="noopener">マップで見る</a></span></li>';
    }).join('') + '</ol>';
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
    return '<p class="ac-big">合計 <b class="num">' + fmt(a.views) + '回</b></p>' + renderBars(a.top || [], '回') + renderAreaGap(a.all);
  }

  // 市町村ごと：ページの表示と、マップに載っているチーム数を並べる（次に声をかける先を決めるため）
  function renderAreaGap(all) {
    if (!all || !window.TEAM_INDEX || !window.SAITAMA_MUNI) return '';
    var teams = {};
    window.TEAM_INDEX.forEach(function (t) {
      var m = t[1] || ''; teams[m] = (teams[m] || 0) + 1;
      if (m.indexOf('さいたま市') === 0 && m !== 'さいたま市') teams['さいたま市'] = (teams['さいたま市'] || 0) + 1;
    });
    var names = {}; Object.keys(window.SAITAMA_MUNI).forEach(function (k) { names[window.SAITAMA_MUNI[k]] = 1; });
    var rows = Object.keys(names).map(function (n) { return { n: n, v: Number(all[n]) || 0, t: teams[n] || 0 }; });
    var seen = rows.filter(function (r) { return r.v > 0; }).sort(function (x, y) { return y.v - x.v; });
    if (!seen.length) return '';
    var unseen = rows.filter(function (r) { return !r.v; });
    var per = function (r) { return r.t ? Math.round(r.v / r.t * 10) / 10 : null; };
    var table = function (list) {
      return '<div class="sn-scroll"><table class="wk-table sn-pages"><thead><tr><th>市町村</th><th>ページの表示</th><th>載っているチーム</th><th>1チームあたりの表示</th></tr></thead><tbody>' +
        list.map(function (r) { var p = per(r); return '<tr><td><b>' + esc(r.n) + '</b></td><td>' + fmt(r.v) + '回</td><td>' + fmt(r.t) + '</td><td>' + (p == null ? '<span class="ac-diff down">掲載なし</span>' : fmt(p) + '回') + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    };
    var cand = seen.filter(function (r) { return r.v >= 3; }).sort(function (x, y) {
      var px = x.t ? x.v / x.t : Infinity, py = y.t ? y.v / y.t : Infinity; return (py - px) || (y.v - x.v);
    }).slice(0, 5);
    var html = '<p class="wk-lead">市町村ごとの見られ方と、載っているチーム数（上位12）</p>' + table(seen.slice(0, 12));
    if (cand.length) html += '<p class="wk-lead">声をかける候補（見られているのに、載っているチームが少ない順）</p>' + table(cand) +
      '<p class="ac-hint">探している人がいるのにチームの情報が少ない市町村です。連盟や学校へ掲載をお願いする先の目安になります。</p>';
    html += '<p class="ac-hint">この期間に1回も見られていない市町村：' + unseen.length + '（' + rows.length + 'のうち）。さいたま市は区の分も合わせたチーム数です。</p>';
    return html;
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
    bindPicker();
    document.querySelectorAll('#list .ac-mseg button').forEach(function (b) {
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
