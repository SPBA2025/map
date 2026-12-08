/**
 * 承認ページ「SNS・HP」タブ — shonin-sns.js
 *
 * チーム承認 GAS（SnsStats.gs）の ?action=sns&token=合言葉 を読み、
 *  - Instagram（API で自動。フォロワー・直近7日の表示や反応・最近の投稿）
 *  - X（無料の API では数字が取れないため、事務局が週1回ここから入れる）
 *  - ホームページ（Wix に入れた GA4）
 * を表示する。GAS 側は1時間キャッシュ。「更新」のときだけ fresh=1。
 *
 * shonin.js から window.ShoninSns.load({ url, token, fresh, onTokenError, setStatus, isStale }) で呼ぶ。
 * 今週タブからは window.ShoninSns.fetchSummary(url, token) で同じ数字を読む。
 */
(function () {
  'use strict';

  var lastOpt = null;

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
      list.innerHTML = '<div class="sn">' + renderIg(d.ig || {}) + renderX(d.x || {}) + renderHp(d.hp || {}) + '</div>';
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
    var posts = ig.posts || [];
    if (posts.length) {
      body += '<p class="wk-lead">最近の投稿</p><div class="sn-scroll"><table class="wk-table sn-posts"><thead><tr><th>日付</th><th>投稿</th><th>見た人</th><th>いいね</th><th>保存</th><th>シェア</th></tr></thead><tbody>' +
        posts.map(function (p) {
          return '<tr><td class="sn-date">' + md(p.date) + '</td><td><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.cap || '(本文なし)') + '</a><small>' + esc(p.type) + '</small></td>' +
            '<td>' + fmt(p.reach) + '</td><td>' + fmt(p.likes) + '</td><td>' + fmt(p.saves) + '</td><td>' + fmt(p.shares) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    return sec('photo_camera', 'Instagram', ig.username ? '@' + esc(ig.username) : '', body);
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
    if ((hp.pages || []).length) body += '<p class="wk-lead">よく見られたページ（30日）</p>' + bars(hp.pages, '回');
    if ((hp.channels || []).length) body += '<p class="wk-lead">どこから来たか（30日）</p>' + bars(hp.channels, '人');
    return sec('language', 'ホームページ', 'saitamabaseball.com', body);
  }

  window.ShoninSns = { load: load, fetchSummary: fetchSummary };
})();
