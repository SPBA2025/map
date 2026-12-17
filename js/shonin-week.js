/**
 * 承認ページ「今週」タブ — shonin-week.js
 *
 * 事務局がページを開いたら最初に見る1画面。いまある受け口だけを読んでまとめる（GAS の変更なし）。
 *  - 対応が必要なこと … 公園 adminList / チーム adminTeamList（7日以上待っているものを一覧）
 *  - この7日にしたこと … 公園 adminHistory / チーム adminTeamHistory
 *  - マップの見られ方 … チーム GAS action=analytics（直近7日とその前の7日）
 *  - 掲載をお願いする候補 … analytics の「検索で見つからなかったことば」
 *  - これまでの更新 … チーム GAS 既定の GET（承認済みの差分）と公園の承認履歴
 * どれかが読めなくても、ほかの欄は表示する。
 *
 * shonin.js から window.ShoninWeek.load({ parkUrl, teamUrl, token, fresh, onTokenError, setStatus, isStale, goTab }) で呼ぶ。
 */
(function () {
  'use strict';

  var DAY = 86400000;
  var WAIT_DAYS = 7;      // これ以上待っている承認待ちを「放置」として出す
  var lastOpt = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
    });
  }
  function fmt(n) { return (Number(n) || 0).toLocaleString('ja-JP'); }
  function md(ms) { var d = new Date(ms); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function ymdJ(ms) {
    var d = new Date(ms);
    var s = (d.getMonth() + 1) + '/' + d.getDate();
    return d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '/' + s : s;
  }
  function num(v) { var n = Number(v); return isNaN(n) ? 0 : n; }

  // 失敗しても止めない fetch（{ok:false} や通信失敗は null。合言葉違いは 'token'）
  function getJson(url) {
    return fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok === false && j.error === 'token') return 'token';
        return (j && j.ok !== false) ? j : null;
      })
      .catch(function () { return null; });
  }
  function withQ(base, q) { return base + (base.indexOf('?') >= 0 ? '&' : '?') + q; }

  function load(opt) {
    lastOpt = opt;
    var my = opt;
    var list = document.getElementById('list');
    opt.setStatus('今週のまとめを読み込み中…', true);
    var t = 'token=' + encodeURIComponent(opt.token);
    var team = opt.teamUrl;
    var jobs = [
      opt.parkUrl ? getJson(withQ(opt.parkUrl, 'action=adminList&' + t)) : Promise.resolve(null),
      team ? getJson(withQ(team, 'action=adminTeamList&' + t)) : Promise.resolve(null),
      opt.parkUrl ? getJson(withQ(opt.parkUrl, 'action=adminHistory&' + t)) : Promise.resolve(null),
      team ? getJson(withQ(team, 'action=adminTeamHistory&' + t)) : Promise.resolve(null),
      team ? getJson(withQ(team, 'action=analytics&' + t + (opt.fresh ? '&fresh=1' : ''))) : Promise.resolve(null),
      team ? getJson(team) : Promise.resolve(null),
      (team && window.ShoninSns) ? window.ShoninSns.fetchSummary(team, opt.token, false) : Promise.resolve(null)
    ];
    Promise.all(jobs).then(function (r) {
      if ((opt.isStale && opt.isStale()) || my !== lastOpt) return;
      if (r.indexOf('token') >= 0) { opt.onTokenError(); return; }
      var d = {
        parkPending: r[0] && r[0].items, teamPending: r[1] && r[1].items,
        parkHist: r[2], teamHist: r[3], ga: (r[4] && r[4].totals) ? r[4] : null, overrides: r[5],
        sns: (r[6] && r[6].ok !== false) ? r[6] : null
      };
      var now = Date.now();
      opt.setStatus('今週のまとめ（' + md(now - 7 * DAY) + '〜' + md(now) + '）', false);
      var ic = document.querySelector('#status-bar .msi'); if (ic) ic.textContent = 'today';
      list.innerHTML = render(d, now);
      bind(opt);
      bindPeriod(opt);
    });
  }

  // ── 描画 ─────────────────────────────────────
  function render(d, now) {
    return '<div class="wk">' +
      renderSay(d, now) +
      renderTodo(d, now) +
      renderNotice(d) +
      renderAccess(d.ga) +
      renderSns(d.sns) +
      renderReport(d, now) +
      renderDone(d, now) +
      renderMisses(d.ga) +
      renderFresh(d) +
      '</div>';
  }

  function sec(icon, title, sub, body) {
    return '<section class="ac-sec wk-sec"><h3 class="ac-h"><span class="msi">' + icon + '</span>' + esc(title) +
      (sub ? '<span class="ac-sub">' + sub + '</span>' : '') + '</h3>' + body + '</section>';
  }
  function cannot(what) { return '<p class="ac-empty">' + esc(what) + 'を読めませんでした。右上の「更新」で読み直してください。</p>'; }

  // いちばん上の1行：いま何をすればいいか
  function renderSay(d, now) {
    if (!d.parkPending && !d.teamPending) return '';
    var people = 0, auto = 0, oldest = 0;
    (d.parkPending || []).forEach(function (p) {
      people++;
      var first = Math.min.apply(null, (p.tsList || []).map(num).filter(Boolean).concat([now]));
      oldest = Math.max(oldest, Math.floor((now - first) / DAY));
    });
    (d.teamPending || []).forEach(function (p) {
      if (String(p.submitter || '').indexOf('自動調査') >= 0) { auto++; return; }
      people++;
      if (num(p.ts)) oldest = Math.max(oldest, Math.floor((now - num(p.ts)) / DAY));
    });
    var main = people ? '人からの情報提供が ' + fmt(people) + '件、返事を待っています。' : '人からの情報提供で、待たせているものはありません。';
    var subs = [];
    if (people && oldest >= 1) subs.push('いちばん古いものは ' + oldest + '日前です。');
    if (auto) subs.push('自動調査の分（' + fmt(auto) + '件）は急ぎません。');
    return '<p class="dk-say">' + main + (subs.length ? '<small>' + subs.join('') + '</small>' : '') + '</p>';
  }

  // 気づいたこと：数字から自動で出す
  function renderNotice(d) {
    var rows = [], s = d.sns || {}, fl = s.flow, ig = s.ig || {}, g = (d.ga || {}).growth || {};
    var row = function (title, body, tab, subKey, label) {
      rows.push('<li><span><b>' + title + '</b><small>' + body + '</small></span><button type="button" class="wk-go" data-go="' + tab + '"' + (subKey ? ' data-sub="' + subKey + '"' : '') + '>' + label + '<span class="msi">chevron_right</span></button></li>');
    };
    var v7 = num((ig.t7 || {}).views);
    if (fl && fl.ok && ig.ok && v7 >= 1000 && num(fl.src.ig[0]) <= 2) {
      row('Instagram からマップへ来た人が ' + fmt(fl.src.ig[0]) + '人です。', '表示は ' + fmt(v7) + '回あります。プロフィールのリンクと、投稿でのマップ紹介を見直す余地があります。', 'sns', 'flow', '広報で見る');
    }
    var ms = (g.misses || [])[0];
    if (ms && num(ms.x) >= 2) row('「' + esc(ms.n) + '」が ' + fmt(ms.x) + '回、検索で見つかりませんでした。', '載っていないチームや公園を探している人がいます。', 'access', 'search', '見られ方で見る');
    var t = (d.ga || {}).totals || {};
    if (num(t.u7p) >= 10 && num(t.u7) <= num(t.u7p) * 0.6) row('マップに来た人が前の7日より減っています（' + fmt(t.u7p) + '人→' + fmt(t.u7) + '人）。', 'どこから来た人が減ったかを確かめられます。', 'access', 'all', '見られ方で見る');
    // 季節の知らせ：入部が動く時期・夏休み前
    var mo = new Date().getMonth() + 1;
    if (mo >= 1 && mo <= 4) row('入部が動く時期です（1〜4月）。', '体験会・部員募集の投稿に、そのチームが開くリンクを付けると問い合わせまで進みやすくなります。', 'sns', 'link', 'リンクを作る');
    else if (mo === 6 || mo === 7) row('夏休みの前です。', '親子でキャッチボールができる公園の投稿に、その公園が開くリンクを付けると行き方まで進みやすくなります。', 'sns', 'link', 'リンクを作る');
    else if (mo === 12) row('年明けから入部が動きます。', '1月に出す体験会・部員募集の投稿と、貼るリンクを今のうちに用意できます。', 'sns', 'link', 'リンクを作る');
    if (!rows.length) return '';
    return sec('lightbulb', '気づいたこと', '数字から自動で出しています', '<ul class="dk-notice">' + rows.join('') + '</ul>');
  }

  // 対応が必要なこと
  function renderTodo(d, now) {
    var waits = [];
    var autoOld = 0;
    var body = '<ul class="wk-todo">';
    if (d.parkPending) {
      var pOld = 0;
      d.parkPending.forEach(function (p) {
        var first = Math.min.apply(null, (p.tsList || []).map(num).filter(Boolean).concat([now]));
        var days = Math.floor((now - first) / DAY);
        if (days >= WAIT_DAYS) { pOld++; waits.push({ kind: '公園', name: p.name, sub: p.update ? '更新報告' : '新しい公園', days: days }); }
      });
      body += todoRow('park', 'park', '公園の承認待ち', d.parkPending.length, pOld, '');
    } else body += '<li class="wk-row"><span class="msi">park</span><span class="wk-rt">公園の承認待ち</span><span class="wk-rv">—</span></li>';
    if (d.teamPending) {
      var tOld = 0, auto = 0;
      d.teamPending.forEach(function (p) {
        var isAuto = String(p.submitter || '').indexOf('自動調査') >= 0;
        if (isAuto) auto++;
        var days = Math.floor((now - num(p.ts)) / DAY);
        if (num(p.ts) && days >= WAIT_DAYS) {
          tOld++;
          // 自動調査の分は件数が多いので一覧には出さず、件数だけ添える（人からの情報提供を見落とさないため）
          if (isAuto) autoOld++;
          else waits.push({ kind: 'チーム', name: p.name, sub: (p.city ? p.city + '・' : '') + '情報提供', days: days });
        }
      });
      var people = d.teamPending.length - auto;
      var split = d.teamPending.length ? '人から ' + people + '件・自動調査 ' + auto + '件' : '';
      body += todoRow('team', 'groups', 'チームの承認待ち', d.teamPending.length, tOld, split);
    } else body += '<li class="wk-row"><span class="msi">groups</span><span class="wk-rt">チームの承認待ち</span><span class="wk-rv">—</span></li>';
    body += '</ul>';

    if (!d.parkPending || !d.teamPending) body += cannot(!d.parkPending && !d.teamPending ? '承認待ち' : (!d.parkPending ? '公園の承認待ち' : 'チームの承認待ち'));

    if (waits.length) {
      waits.sort(function (a, b) { return b.days - a.days; });
      var max = 10;
      body += '<p class="wk-lead"><b>' + WAIT_DAYS + '日以上</b>待っているもの（古い順）</p><table class="wk-table"><tbody>' +
        waits.slice(0, max).map(function (w) {
          return '<tr><td class="wk-k">' + w.kind + '</td><td>' + esc(w.name) + '<small>' + esc(w.sub) + '</small></td><td class="wk-d">' + w.days + '日</td></tr>';
        }).join('') + '</tbody></table>' +
        (waits.length > max ? '<p class="ac-hint">ほか ' + (waits.length - max) + '件。各タブで確認できます。</p>' : '');
    } else if (d.parkPending && d.teamPending) {
      body += '<p class="ac-hint">' + WAIT_DAYS + '日以上待っているもの（人からの情報提供・公園）はありません。</p>';
    }
    if (autoOld) {
      body += '<p class="ac-hint">チームの自動調査の分は一覧に出していません（' + WAIT_DAYS + '日以上が ' + fmt(autoOld) + '件）。チームタブでまとめて確認できます。</p>';
    }
    return sec('task_alt', '承認するもの', '', body);
  }
  function todoRow(tab, icon, label, n, old, split) {
    return '<li class="wk-row"><span class="msi">' + icon + '</span><span class="wk-rt">' + label +
      (split ? '<small>' + esc(split) + '</small>' : '') + '</span>' +
      '<span class="wk-rv"><b class="num">' + fmt(n) + '</b>件' + (old ? '<em>うち' + old + '件が' + WAIT_DAYS + '日以上</em>' : '') + '</span>' +
      '<button type="button" class="wk-go" data-go="' + tab + '">見る<span class="msi">chevron_right</span></button></li>';
  }

  // この7日にしたこと
  function renderDone(d, now) {
    var from = now - 7 * DAY;
    var inWeek = function (ms) { var n = num(ms); return n >= from && n <= now; };
    var cnt = function (arr, key) { return (arr || []).filter(function (x) { return inWeek(x[key]); }).length; };
    if (!d.parkHist && !d.teamHist) return sec('history', 'この7日にしたこと', '', cannot('承認の履歴'));
    var rows = [];
    if (d.parkHist) rows.push(['公園', cnt(d.parkHist.approved, 'approvedAt'), cnt(d.parkHist.rejected, 'rejectedAt')]);
    if (d.teamHist) rows.push(['チーム', cnt(d.teamHist.approved, 'when'), cnt(d.teamHist.rejected, 'rejectedAt')]);
    var body = '<table class="wk-table wk-num"><thead><tr><th></th><th>承認</th><th>却下</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + fmt(r[1]) + '件</td><td>' + fmt(r[2]) + '件</td></tr>'; }).join('') +
      '</tbody></table>';
    if (!d.parkHist || !d.teamHist) body += cannot(!d.parkHist ? '公園の履歴' : 'チームの履歴');
    return sec('history', 'この7日にしたこと', '', body);
  }

  // マップの見られ方（直近7日）
  // ── 月の報告文（理事会・定例にそのまま貼れる文面） ──
  function reportText(d, now) {
    var L = [], ga = d.ga || {}, t = ga.totals || {}, g = ga.growth || {}, s = d.sns || {}, ig = s.ig || {}, hp = s.hp || {};
    var from = now - 30 * 86400000;
    var dt = function (ms) { var x = new Date(ms); return (x.getMonth() + 1) + '/' + x.getDate(); };
    var cnt = function (arr, key) { return (arr || []).filter(function (x) { return num(x[key]) >= from; }).length; };
    L.push('埼玉県野球マップ・広報の報告（' + dt(from) + '〜' + dt(now) + 'の30日）');
    L.push('');
    L.push('■ マップ');
    if (d.ga) {
      L.push('・訪問者 ' + fmt(t.u30) + '人、ページの表示 ' + fmt(t.v30) + '回');
      var pages = (ga.pages || []).slice(0, 3);
      if (pages.length) L.push('・よく見られたページ：' + pages.map(function (p) { return p.n + ' ' + fmt(p.x) + '回'; }).join('、'));
      var tm = (ga.teams || []).slice(0, 5);
      if (tm.length) L.push('・よく開かれたチーム：' + tm.map(function (p) { return p.n + '（' + fmt(p.x) + '回）'; }).join('、'));
      var ar = ((g.area || {}).top || []).filter(function (p) { return p.n !== 'その他'; }).slice(0, 5);
      if (ar.length) L.push('・よく見られた市町村：' + ar.map(function (p) { return p.n + '（' + fmt(p.x) + '回）'; }).join('、'));
      var ms = (g.misses || []).slice(0, 5);
      if (ms.length) L.push('・検索で見つからなかったことば：' + ms.map(function (p) { return p.n + '（' + fmt(p.x) + '回）'; }).join('、'));
    } else L.push('・数字を読めませんでした');
    L.push('');
    L.push('■ 情報の更新');
    if (d.parkHist) L.push('・公園：承認 ' + cnt(d.parkHist.approved, 'approvedAt') + '件、却下 ' + cnt(d.parkHist.rejected, 'rejectedAt') + '件');
    if (d.teamHist) L.push('・チーム：承認 ' + cnt(d.teamHist.approved, 'when') + '件、却下 ' + cnt(d.teamHist.rejected, 'rejectedAt') + '件');
    L.push('');
    L.push('■ Instagram' + (ig.username ? '（@' + ig.username + '）' : ''));
    if (ig.ok) {
      L.push('・フォロワー ' + fmt(ig.followers) + '人（30日で +' + fmt(ig.newF30) + '人）');
      L.push('・表示 ' + fmt((ig.t30 || {}).views) + '回、反応 ' + fmt((ig.t30 || {}).total_interactions) + '件' + (ig.allViews ? '（これまでの表示の合計 ' + fmt(ig.allViews.v) + '回・全' + fmt(ig.allViews.n) + '投稿）' : ''));
      var d30 = new Date(from), iso = d30.getFullYear() + '-' + ('0' + (d30.getMonth() + 1)).slice(-2) + '-' + ('0' + d30.getDate()).slice(-2);
      var top = (ig.posts || []).filter(function (p) { return p.date >= iso && p.views != null; }).sort(function (a, b) { return num(b.views) - num(a.views); }).slice(0, 3);
      top.forEach(function (p, i) { L.push('・よく見られた投稿' + (i + 1) + '：' + md(Date.parse(p.date + 'T00:00:00')) + '「' + (p.cap || '').slice(0, 28) + '」表示 ' + fmt(p.views) + '回・いいね ' + fmt(p.likes)); });
    } else L.push('・数字を読めませんでした');
    L.push('');
    L.push('■ ホームページ');
    if (hp.ok) {
      L.push('・訪問者 ' + fmt(hp.totals.u30) + '人、ページの表示 ' + fmt(hp.totals.v30) + '回（計測は 12/9 に開始）');
      var hpP = (hp.pages || []).slice(0, 3);
      if (hpP.length) L.push('・よく見られたページ：' + hpP.map(function (p) { return p.n + ' ' + fmt(p.x) + '回'; }).join('、'));
    } else L.push('・数字を読めませんでした');
    var fl = s.flow;
    if (fl && fl.ok) {
      L.push('');
      L.push('■ 周知からマップへ（直近7日）');
      L.push('・Instagram からマップへ ' + fmt(fl.src.ig[0]) + '人、ホームページからマップへ ' + fmt(fl.src.hp[0]) + '人');
      L.push('・チームを開いた ' + fmt((fl.ev.team_pin_click || [0])[0]) + '回、チームの HP・SNS へ進んだ ' + fmt((fl.ev.external_link || [0])[0]) + '回、体験申込 ' + fmt((fl.ev.cta_apply || [0])[0]) + '回');
    }
    return L.join('\n');
  }
  // ── 期間を指定したまとめ ──
  var lastData = null;
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function jdate(s) { var a = String(s).split('-'); return Number(a[0]) + '/' + Number(a[1]) + '/' + Number(a[2]); }
  function presets() {
    var n = new Date(), y = n.getFullYear(), m = n.getMonth();
    var fy = y - (m < 3 ? 1 : 0);
    var yest = new Date(y, m, n.getDate() - 1);
    return {
      lastmonth: [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))],
      thismonth: [iso(new Date(y, m, 1)), iso(yest)],
      d90: [iso(new Date(y, m, n.getDate() - 90)), iso(yest)],
      fy: [fy + '-04-01', iso(yest)]
    };
  }
  function periodText(ga, d) {
    var L = [], p = ga.period, t = ga.totals || {}, g = ga.growth || {}, s = ga.sns || {}, ig = s.ig, hp = s.hp, fl = s.flow;
    var a = Date.parse(p.start + 'T00:00:00'), b = Date.parse(p.end + 'T00:00:00') + DAY;
    var cnt = function (arr, key) { return (arr || []).filter(function (x) { var v = num(x[key]); return v >= a && v < b; }).length; };
    var list = function (arr, n, u) { return (arr || []).filter(function (x) { return x.n !== 'その他'; }).slice(0, n).map(function (x) { return x.n + '（' + fmt(x.x) + u + '）'; }).join('、'); };
    L.push('埼玉県野球マップ・広報のまとめ（' + jdate(p.start) + '〜' + jdate(p.end) + '・' + p.days + '日）');
    L.push('');
    L.push('■ マップ');
    L.push('・訪問者 ' + fmt(t.u) + '人、ページの表示 ' + fmt(t.v) + '回' + (t.up ? '（その前の同じ日数は 訪問者 ' + fmt(t.up) + '人・表示 ' + fmt(t.vp) + '回）' : ''));
    if ((ga.pages || []).length) L.push('・よく見られたページ：' + list(ga.pages, 3, '回'));
    if ((ga.teams || []).length) L.push('・よく開かれたチーム：' + list(ga.teams, 5, '回'));
    if (((g.area || {}).top || []).length) L.push('・よく見られた市町村：' + list(g.area.top, 5, '回'));
    if ((g.misses || []).length) L.push('・検索で見つからなかったことば：' + list(g.misses, 5, '回'));
    L.push('');
    L.push('■ 情報の更新');
    if (d.parkHist) L.push('・公園：承認 ' + cnt(d.parkHist.approved, 'approvedAt') + '件、却下 ' + cnt(d.parkHist.rejected, 'rejectedAt') + '件');
    if (d.teamHist) L.push('・チーム：承認 ' + cnt(d.teamHist.approved, 'when') + '件、却下 ' + cnt(d.teamHist.rejected, 'rejectedAt') + '件');
    L.push('');
    L.push('■ Instagram');
    if (ig) {
      L.push('・この期間に出した投稿 ' + fmt(ig.n) + '本（表示の合計 ' + fmt(ig.views) + '回、いいね ' + fmt(ig.likes) + '、コメント ' + fmt(ig.comments) + '）');
      var kv = function (o) { return Object.keys(o || {}).sort(function (x, y) { return o[y] - o[x]; }).map(function (k) { return k + ' ' + o[k] + '本'; }).join('、'); };
      if (ig.n) { L.push('・ジャンル：' + kv(ig.genre)); L.push('・型：' + kv(ig.type)); }
      if (ig.fol) L.push('・フォロワー ' + fmt(ig.fol.a) + '人（' + jdate(ig.fol.from) + '）→ ' + fmt(ig.fol.b) + '人（' + jdate(ig.fol.to) + '）');
      else L.push('・フォロワーの推移は 2026/12/9 から記録しています（それより前は出せません）');
      (ig.top || []).slice(0, 5).forEach(function (q, i) {
        L.push('・よく見られた投稿' + (i + 1) + '：' + jdate(q.date) + ' ' + q.at + '［' + q.type + '・' + q.genre + '］「' + String(q.cap || '').slice(0, 28) + '」表示 ' + (q.views == null ? '—' : fmt(q.views) + '回') + '・いいね ' + fmt(q.likes));
      });
      L.push('・表示・いいねは今日までの累計です（期間内だけの数ではありません）');
    } else L.push('・投稿の一覧をまだ読めません（毎朝6時台の集計のあとに出ます）');
    L.push('');
    L.push('■ ホームページ');
    if (hp) {
      L.push('・訪問者 ' + fmt(hp.u) + '人、ページの表示 ' + fmt(hp.v) + '回（計測は 2026/12/9 に開始）');
      if ((hp.pages || []).length) L.push('・よく見られたページ：' + list(hp.pages, 3, '回'));
    } else L.push('・数字を読めませんでした');
    if (fl) {
      L.push('');
      L.push('■ 周知からマップへ');
      L.push('・Instagram からマップへ ' + fmt(fl.ig) + '人、ホームページからマップへ ' + fmt(fl.hp) + '人');
      L.push('・チームを開いた ' + fmt(fl.ev.team_pin_click) + '回、チームの HP・SNS へ進んだ ' + fmt(fl.ev.external_link) + '回、体験申込 ' + fmt(fl.ev.cta_apply) + '回');
    }
    return L.join('\n');
  }
  function runPeriod(opt) {
    var f = document.getElementById('wk-from'), t = document.getElementById('wk-to'), msg = document.getElementById('wk-pmsg'), ta = document.getElementById('wk-report'), btn = document.getElementById('wk-prun');
    if (!f || !t || !f.value || !t.value) { msg.textContent = '開始日と終了日を入れてください。'; return; }
    if (f.value > t.value) { msg.textContent = '開始日が終了日より後になっています。'; return; }
    msg.textContent = 'まとめています…（30秒ほど）'; btn.disabled = true;
    getJson(withQ(opt.teamUrl, 'action=analytics&token=' + encodeURIComponent(opt.token) + '&start=' + f.value + '&end=' + t.value)).then(function (ga) {
      btn.disabled = false;
      if (ga === 'token') { opt.onTokenError(); return; }
      if (!ga || !ga.period) { msg.textContent = 'この期間の数字を読めませんでした。日付を確かめてください。'; return; }
      ta.value = periodText(ga, lastData || {});
      var note = (ga.period.start !== f.value || ga.period.end !== t.value) ? '（数字があるのは ' + jdate(ga.period.start) + '〜' + jdate(ga.period.end) + ' なので、その範囲でまとめました）' : '';
      msg.textContent = jdate(ga.period.start) + '〜' + jdate(ga.period.end) + ' のまとめを出しました。' + note;
    });
  }
  function bindPeriod(opt) {
    var box = document.getElementById('wk-period');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.preset) {
        var p = presets()[b.dataset.preset];
        document.getElementById('wk-from').value = p[0]; document.getElementById('wk-to').value = p[1];
        runPeriod(opt);
      } else if (b.id === 'wk-prun') runPeriod(opt);
    });
  }

  function renderReport(d, now) {
    lastData = d;
    return sec('assignment', '報告文', '理事会や定例に貼る用・期間を選べます',
      '<div class="wk-period" id="wk-period">' +
        '<div class="wk-presets"><button type="button" data-preset="lastmonth">先月</button><button type="button" data-preset="thismonth">今月</button><button type="button" data-preset="d90">90日</button><button type="button" data-preset="fy">今年度</button></div>' +
        '<label>開始日 <input type="date" id="wk-from"></label><label>終了日 <input type="date" id="wk-to"></label>' +
        '<button type="button" class="wk-copy" id="wk-prun">この期間でまとめる</button>' +
      '</div><p class="ac-hint" id="wk-pmsg">いまは直近30日のまとめです。期間を選ぶと、その期間の内容に入れ替わります。</p>' +
      '<textarea class="wk-report" id="wk-report" readonly rows="14">' + esc(reportText(d, now)) + '</textarea>' +
      '<p><button type="button" class="wk-copy" data-copy="wk-report"><span class="msi">content_copy</span>コピーする</button><span class="sn-msg" id="wk-copied"></span></p>');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy]');
    if (!b) return;
    var ta = document.getElementById(b.getAttribute('data-copy')), msg = document.getElementById('wk-copied');
    if (!ta) return;
    var done = function () { if (msg) msg.textContent = 'コピーしました'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); document.execCommand('copy'); done(); });
    else { ta.select(); document.execCommand('copy'); done(); }
  });

  function renderAccess(ga) {
    if (!ga) return sec('insights', 'マップの見られ方', '直近7日', cannot('アクセスの数字'));
    var t = ga.totals || {};
    var diff = function (cur, prev, unit) {
      cur = num(cur); prev = num(prev);
      if (!prev) return '<span class="ac-diff">前の7日 —</span>';
      var dd = cur - prev, pct = Math.round(dd / prev * 100);
      var cls = dd > 0 ? 'up' : (dd < 0 ? 'down' : '');
      return '<span class="ac-diff ' + cls + '">前の7日より ' + (dd > 0 ? '+' : '') + fmt(dd) + unit + '（' + (pct > 0 ? '+' : '') + pct + '%）</span>';
    };
    var body = '<div class="ac-totals">' +
      '<div class="ac-t ac-t-main"><span class="ac-tl">訪問者</span><b class="num">' + fmt(t.u7) + '<small>人</small></b>' + diff(t.u7, t.u7p, '人') + '</div>' +
      '<div class="ac-t"><span class="ac-tl">ページの表示</span><b class="num">' + fmt(t.v7) + '<small>回</small></b>' + diff(t.v7, t.v7p, '回') + '</div>' +
      '</div>';
    var pages = (ga.pages || []).slice(0, 3);
    if (pages.length) {
      body += '<p class="ac-hint">30日でよく見られたページ：' + pages.map(function (p) { return '<b>' + esc(p.n) + '</b> ' + fmt(p.x) + '回'; }).join('、') + '</p>';
    }
    body += '<button type="button" class="wk-link" data-go="access">アクセスタブで詳しく見る<span class="msi">chevron_right</span></button>';
    return sec('insights', 'マップの見られ方', '直近7日', body);
  }

  // SNS・ホームページ（1行ずつ。詳しくは SNS・HP タブ）
  function renderSns(s) {
    if (!s) return '';
    var rows = [];
    var dd = function (cur, prev, unit) {
      if (cur == null || prev == null || !num(prev)) return '';
      var x = num(cur) - num(prev);
      return '<span class="ac-diff ' + (x > 0 ? 'up' : (x < 0 ? 'down' : '')) + '">（' + (x > 0 ? '+' : '') + fmt(x) + unit + '）</span>';
    };
    var ig = s.ig || {};
    if (ig.ok) rows.push('<li><span class="wk-rt">Instagram</span><span>フォロワー <b class="num">' + fmt(ig.followers) + '</b>人（7日で +' + fmt(ig.newF7) + '人）・表示 ' + fmt((ig.t7 || {}).views) + '回' + dd((ig.t7 || {}).views, (ig.t7p || {}).views, '回') + '</span></li>');
    else rows.push('<li><span class="wk-rt">Instagram</span><span class="wk-na">' + (ig.error === 'no_token' ? 'まだつながっていません' : (ig.error === 'token_expired' ? 'トークンが切れています' : '読めませんでした')) + '</span></li>');
    var xw = (s.x && s.x.weeks) || [];
    var SHOW_X = false; // X は自動で取れないので当面出さない
    if (!SHOW_X) { /* 出さない */ }
    else if (xw.length) rows.push('<li><span class="wk-rt">X</span><span>フォロワー <b class="num">' + fmt(xw[0].f) + '</b>人' + dd(xw[0].f, (xw[1] || {}).f, '人') + '・表示 ' + fmt(xw[0].imp) + '回（' + md(Date.parse(xw[0].w + 'T00:00:00')) + 'までの週）</span></li>');
    else rows.push('<li><span class="wk-rt">X</span><span class="wk-na">今週の数字がまだ入っていません</span></li>');
    var hp = s.hp || {};
    if (hp.ok) rows.push('<li><span class="wk-rt">ホームページ</span><span>訪問者 <b class="num">' + fmt(hp.totals.u7) + '</b>人' + dd(hp.totals.u7, hp.totals.u7p, '人') + '・表示 ' + fmt(hp.totals.v7) + '回</span></li>');
    else rows.push('<li><span class="wk-rt">ホームページ</span><span class="wk-na">' + (hp.error === 'no_property' ? 'GA4 がまだ入っていません' : '読めませんでした') + '</span></li>');
    return sec('campaign', 'SNS・ホームページ', '直近7日', '<ul class="wk-fresh wk-sns">' + rows.join('') + '</ul>' +
      '<button type="button" class="wk-link" data-go="sns">SNS・HP タブで詳しく見る<span class="msi">chevron_right</span></button>');
  }

  // 掲載をお願いする候補（検索で見つからなかったことば）
  function renderMisses(ga) {
    if (!ga) return '';
    var g = ga.growth || {};
    var body;
    if (g.misses === null || g.misses === undefined) {
      body = '<p class="ac-empty">GA4 に「検索語」を登録した 2026/12/8 以降の検索から集まります。</p>';
    } else if (!g.misses.length) {
      body = '<p class="ac-empty">この30日、見つからなかった検索はありません。</p>';
    } else {
      var top = g.misses.slice(0, 5);
      var mx = Math.max.apply(null, top.map(function (m) { return num(m.x); }).concat([1]));
      body = '<ul class="ac-bars">' + top.map(function (m) {
        return '<li><span class="ac-bn">' + esc(m.n) + '</span><span class="ac-bt"><i style="width:' + Math.round(num(m.x) / mx * 100) + '%"></i></span><span class="ac-bv">' + fmt(m.x) + '<small>回</small></span></li>';
      }).join('') + '</ul><p class="ac-hint">探されたのに地図に出てこなかったことばです。チーム名や地域なら、掲載をお願いする候補になります。</p>';
    }
    return sec('person_search', '掲載をお願いする候補', '検索で見つからなかったことば・30日', body);
  }

  // これまでの更新（情報の新しさ）
  function renderFresh(d) {
    var rows = [];
    if (d.overrides && d.overrides.overrides) {
      var o = d.overrides.overrides;
      var nNew = o.filter(function (x) { return x.type === 'new' || /新規/.test(x.type || ''); }).length;
      var up = d.overrides.updated ? new Date(d.overrides.updated).getTime() : 0;
      rows.push('<li><span class="wk-rt">チーム</span><span>承認して地図に反映したチーム <b class="num">' + fmt(o.length) + '</b>件' +
        (nNew ? '（うち新しいチーム ' + fmt(nNew) + '件）' : '') + (up ? '・最後の反映 ' + ymdJ(up) : '') + '</span></li>');
    }
    if (d.parkHist && d.parkHist.approved) {
      var ap = d.parkHist.approved;
      var last = ap.reduce(function (m, x) { return Math.max(m, num(x.approvedAt)); }, 0);
      rows.push('<li><span class="wk-rt">公園</span><span>承認済みの公園 <b class="num">' + fmt(ap.length) + '</b>件' + (last ? '・最後の承認 ' + ymdJ(last) : '') + '</span></li>');
    }
    if (!rows.length) return '';
    return sec('update', 'これまでの更新', '', '<ul class="wk-fresh">' + rows.join('') + '</ul>' +
      '<p class="ac-hint">チームの元データは 2025年度の名簿です。ここに数えたチーム以外は、2025年度の情報のままです。</p>');
  }

  function bind(opt) {
    document.querySelectorAll('#list [data-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        var sk = b.getAttribute('data-sub'), tab = b.getAttribute('data-go');
        if (sk && window.ShoninDesk) window.ShoninDesk.open(tab, sk);
        if (opt.goTab) opt.goTab(tab);
      });
    });
  }

  window.ShoninWeek = { load: load };
})();
