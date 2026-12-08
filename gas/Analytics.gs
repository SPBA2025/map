/**
 * 埼玉県野球マップ アクセス集計（GA4 Data API）
 *
 * 【役割】管理者用ページ「チームマップ更新記録」のアクセスタブに出す数字を、GA4 から集計して返す。
 *  - TeamCode.gs の doGet が action=analytics&token=合言葉 でこの analytics_() を呼ぶ
 *  - 合言葉（APPROVE_TOKEN）が合わないときは何も返さない（数字は公開しない）
 *  - 1時間キャッシュする（GA4 API の呼び出し回数を抑える）
 *
 * 【セットアップ】（詳しくは docs/ACCESS_STATS.md）
 *  1. TeamCode.gs と同じ Apps Script プロジェクトに、このファイルを追加して保存
 *  2. 左の「サービス」→「Google Analytics Data API」を追加（ID は AnalyticsData のまま）
 *  3. 「プロジェクトの設定」→「スクリプト プロパティ」に GA4_PROPERTY_ID を追加
 *     （値は GA4 の 管理 → プロパティの設定 にある「プロパティ ID」= 数字だけ。G- で始まる測定IDではない）
 *  4. エディタで testAnalytics を一度実行して、権限を許可（GA4 を見られるアカウントで）
 *  5. デプロイ → デプロイを管理 → 編集 → バージョン「新バージョン」→ デプロイ（URL は変わらない）
 *
 * 【注意】マップは Cookie の同意をした人だけを計測する（cookie-consent.js）。実際の訪問者はこれより多い。
 */

var GA_CACHE_KEY = 'ga_summary_v2';
var GA_CACHE_SEC = 3600;

var GA_EVENT_LABELS = {
  team_pin_click: 'チームのピンを開いた',
  park_pin_click: '公園のピンを開いた',
  external_link: 'HP・SNSのリンクを開いた',
  keyword_search: 'キーワードで検索した',
  filter_change: '絞り込みを変えた',
  municipality_view: '市町村を表示した',
  info_missing_report: '情報の不足を報告した',
  cta_apply: '体験申込ボタンを押した',
  map_zoom: '地図を拡大・縮小した',
  list_item_click: '一覧・近くのチームから開いた',
  empty_result: '検索で見つからなかった',
  gps_use: '現在地ボタンを使った',
  modal_open: 'グラフ・比較の画面を開いた',
  city_compare: '市町村を比べた',
  team_kit: '掲載キットを使った'
};

var GA_PAGE_LABELS = [
  [/^\/team(\.html)?$/, 'チームマップ'],
  [/^\/parks(\.html)?$/, '公園マップ'],
  [/^\/(index(\.html)?)?$/, 'トップ'],
  [/^\/privacy(\.html)?$/, 'プライバシーポリシー'],
  [/^\/(shonin|admin)(\.html)?$/, '事務局用ページ'],
  [/^\/area\//, '市町村ページ'],
  [/^\/team-kit(\.html)?$/, '掲載キット（チームの方へ）']
];

// どのサイトから来たか（sessionSource）の表示名
var GA_SOURCE_LABELS = [
  [/^\(direct\)$/, '直接（ブックマーク・URL入力）'],
  [/^google$/, 'Google 検索'],
  [/^yahoo$/, 'Yahoo! 検索'],
  [/^bing$/, 'Bing 検索'],
  [/instagram/, 'Instagram'],
  [/^(t\.co|x\.com|twitter)/, 'X'],
  [/facebook/, 'Facebook'],
  [/line/, 'LINE'],
  [/^team_kit$/, '掲載キット（チームのリンク・QR）'],
  [/saitamabaseball\.com$/, '協議会サイト']
];
var GA_KIT_MEDIUM_LABELS = { qr: 'QRコード', link: '専用リンク', badge: '掲載バッジ', post: '投稿の文例' };

var GA_CHANNEL_LABELS = {
  'Organic Search': '検索（Google など）',
  'Direct': '直接（ブックマーク・URL入力）',
  'Referral': 'ほかのサイトのリンク',
  'Organic Social': 'SNS',
  'Paid Social': 'SNS広告',
  'Email': 'メール',
  'Paid Search': '検索広告',
  'Unassigned': '不明'
};

var GA_DEVICE_LABELS = { mobile: 'スマホ', desktop: 'パソコン', tablet: 'タブレット', smarttv: 'テレビ' };

function analytics_(opt) {
  opt = opt || {};
  var cache = CacheService.getScriptCache();
  if (!opt.fresh) {
    var hit = cache.get(GA_CACHE_KEY);
    if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  }
  var pid = PropertiesService.getScriptProperties().getProperty('GA4_PROPERTY_ID');
  if (!pid) return { ok: false, error: 'no_property', message: 'スクリプト プロパティ GA4_PROPERTY_ID が未設定です' };
  if (typeof AnalyticsData === 'undefined') return { ok: false, error: 'no_service', message: 'サービス「Google Analytics Data API」が追加されていません' };
  pid = String(pid).replace(/^properties\//, '').trim();
  var prop = 'properties/' + pid;

  try {
    var tz = Session.getScriptTimeZone() || 'Asia/Tokyo';
    // 1) 日ごと（昨日までの30日）
    var daily = ga_run_(prop, {
      dateRanges: [{ startDate: '30daysAgo', endDate: 'yesterday' }],
      dimensions: [{ name: 'date' }],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
      orderBys: [{ dimension: { dimensionName: 'date' } }],
      keepEmptyRows: true
    }).map(function (r) {
      var d = r.d[0];
      return { d: d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8), u: r.m[0], v: r.m[1] };
    });
    daily = ga_fill_(daily, tz);

    // 2) 直近7日と、その前の7日（訪問者は重複を除いた数なので、日ごとの和ではなく別に集計）
    var tot = ga_run_(prop, {
      dateRanges: [
        { startDate: '7daysAgo', endDate: 'yesterday', name: 'cur' },
        { startDate: '14daysAgo', endDate: '8daysAgo', name: 'prev' },
        { startDate: '30daysAgo', endDate: 'yesterday', name: 'm30' }
      ],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }]
    });
    var byRange = {};
    tot.forEach(function (r) { byRange[r.d[0]] = r.m; });
    var c = byRange.cur || [0, 0, 0], p = byRange.prev || [0, 0, 0], m = byRange.m30 || [0, 0, 0];

    var last30 = [{ startDate: '30daysAgo', endDate: 'yesterday' }];
    // 3) ページ（30日・表示回数）
    var pagesRaw = ga_run_(prop, {
      dateRanges: last30, dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }],
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 50
    });
    var pageAgg = {};
    pagesRaw.forEach(function (r) { var n = ga_pageLabel_(r.d[0]); pageAgg[n] = (pageAgg[n] || 0) + r.m[0]; });
    var pages = ga_top_(pageAgg, 6, 'その他のページ');

    // 4) 流入元（30日・訪問者）
    var chRaw = ga_run_(prop, {
      dateRanges: last30, dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'activeUsers' }],
      orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }], limit: 20
    });
    var chAgg = {};
    chRaw.forEach(function (r) { var n = GA_CHANNEL_LABELS[r.d[0]] || r.d[0]; chAgg[n] = (chAgg[n] || 0) + r.m[0]; });
    var channels = ga_top_(chAgg, 5, 'その他');

    // 5) 端末（30日・訪問者）
    var devRaw = ga_run_(prop, {
      dateRanges: last30, dimensions: [{ name: 'deviceCategory' }], metrics: [{ name: 'activeUsers' }],
      orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }]
    });
    var devices = devRaw.map(function (r) { return { n: GA_DEVICE_LABELS[r.d[0]] || r.d[0], x: r.m[0] }; });

    // 6) 使われ方（30日・カスタムイベントの回数）
    var evRaw = ga_run_(prop, {
      dateRanges: last30, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }],
      dimensionFilter: { filter: { fieldName: 'eventName', inListFilter: { values: Object.keys(GA_EVENT_LABELS) } } },
      orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }]
    });
    var events = evRaw.map(function (r) { return { n: GA_EVENT_LABELS[r.d[0]] || r.d[0], k: r.d[0], x: r.m[0] }; });

    // 7) よく開かれたチーム（30日・team_pin_click の team_name）。カスタムディメンション未登録なら空
    var teams = [];
    try {
      teams = ga_run_(prop, {
        dateRanges: last30, dimensions: [{ name: 'customEvent:team_name' }], metrics: [{ name: 'eventCount' }],
        dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'team_pin_click' } } },
        orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 11
      }).filter(function (r) { return r.d[0] && r.d[0] !== '(not set)'; }).slice(0, 10)
        .map(function (r) { return { n: r.d[0], x: r.m[0] }; });
    } catch (e) { teams = null; }

    var growth = ga_growth_(prop, last30);

    var out = {
      ok: true,
      updated: new Date().toISOString(),
      range: { start: daily.length ? daily[0].d : '', end: daily.length ? daily[daily.length - 1].d : '' },
      totals: { u7: c[0], v7: c[1], s7: c[2], u7p: p[0], v7p: p[1], s7p: p[2], u30: m[0], v30: m[1], s30: m[2] },
      daily: daily, pages: pages, channels: channels, devices: devices, events: events, teams: teams,
      growth: growth
    };
    cache.put(GA_CACHE_KEY, JSON.stringify(out), GA_CACHE_SEC);
    return out;
  } catch (err) {
    var msg = String(err && err.message || err);
    var code = /permission|PERMISSION_DENIED|403/i.test(msg) ? 'permission' : 'api';
    return { ok: false, error: code, message: msg.slice(0, 300) };
  }
}

// 「より使ってもらう」ための集計（30日）。項目ごとに失敗しても null にして続ける
//  funnel   : チームマップを開いた人 → チームを開いた人 → HP・SNSへ進んだ人（チームマップ上の人数）
//  visitors : 初めての人 / また来た人
//  sources  : どのサイトから来たか（上位）
//  cross    : 公園マップ・市町村ページからチームマップへ移った表示回数
//  area     : 市町村ページの表示と、よく見られた市町村
//  kit      : 掲載キットのページ表示・操作回数・掲載キットのリンクから来た人（QR・リンク・バッジ別）
//  misses   : 検索で見つからなかったことば（GA4 にカスタム定義 query を登録したときだけ）
function ga_growth_(prop, range) {
  var g = {};
  var TEAM_PAGES = ['/team.html', '/team'];
  var safe = function (fn) { try { return fn(); } catch (e) { return null; } };

  g.funnel = safe(function () {
    var rows = ga_run_(prop, {
      dateRanges: range, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'totalUsers' }],
      dimensionFilter: { andGroup: { expressions: [
        { filter: { fieldName: 'pagePath', inListFilter: { values: TEAM_PAGES } } },
        { filter: { fieldName: 'eventName', inListFilter: { values: ['page_view', 'team_pin_click', 'external_link'] } } }
      ] } }
    });
    var by = {}; rows.forEach(function (r) { by[r.d[0]] = r.m[0]; });
    return [
      { n: 'チームマップを開いた', x: by.page_view || 0 },
      { n: 'チームを開いた', x: by.team_pin_click || 0 },
      { n: 'HP・SNSへ進んだ', x: by.external_link || 0 }
    ];
  });

  g.visitors = safe(function () {
    var rows = ga_run_(prop, { dateRanges: range, dimensions: [{ name: 'newVsReturning' }], metrics: [{ name: 'activeUsers' }] });
    var by = {}; rows.forEach(function (r) { by[r.d[0]] = r.m[0]; });
    return [{ n: '初めての人', x: by['new'] || 0 }, { n: 'また来た人', x: by.returning || 0 }];
  });

  g.sources = safe(function () {
    var rows = ga_run_(prop, {
      dateRanges: range, dimensions: [{ name: 'sessionSource' }], metrics: [{ name: 'activeUsers' }],
      orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }], limit: 30
    });
    var agg = {};
    rows.forEach(function (r) { var n = ga_label_(GA_SOURCE_LABELS, r.d[0]); agg[n] = (agg[n] || 0) + r.m[0]; });
    return ga_top_(agg, 8, 'その他');
  });

  g.cross = safe(function () {
    var rows = ga_run_(prop, {
      dateRanges: range, dimensions: [{ name: 'pageReferrer' }], metrics: [{ name: 'screenPageViews' }],
      dimensionFilter: { filter: { fieldName: 'pagePath', inListFilter: { values: TEAM_PAGES } } }, limit: 500
    });
    var parks = 0, area = 0, kit = 0;
    rows.forEach(function (r) {
      var ref = String(r.d[0] || '');
      if (/saitamabaseball\.com\/parks/.test(ref)) parks += r.m[0];
      else if (/saitamabaseball\.com\/area\//.test(ref)) area += r.m[0];
      else if (/saitamabaseball\.com\/team-kit/.test(ref)) kit += r.m[0];
    });
    return { fromParks: parks, fromArea: area, fromKit: kit };
  });

  g.area = safe(function () {
    var rows = ga_run_(prop, {
      dateRanges: range, dimensions: [{ name: 'pageTitle' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }],
      dimensionFilter: { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'BEGINS_WITH', value: '/area/' } } },
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }], limit: 100
    });
    var v = 0, top = {};
    rows.forEach(function (r) {
      v += r.m[0];
      var n = String(r.d[0] || '').split('｜')[0].replace(/の野球チーム一覧.*$/, '').replace(/野球チームを探す$/, '一覧').replace(/^市町村から/, '市町村の') || '(不明)';
      top[n] = (top[n] || 0) + r.m[0];
    });
    return { views: v, top: ga_top_(top, 8, 'その他') };
  });

  g.kit = safe(function () {
    var pv = ga_run_(prop, {
      dateRanges: range, metrics: [{ name: 'screenPageViews' }],
      dimensionFilter: { filter: { fieldName: 'pagePath', inListFilter: { values: ['/team-kit.html', '/team-kit'] } } }
    });
    var ev = ga_run_(prop, {
      dateRanges: range, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }],
      dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'team_kit' } } }
    });
    var arr = ga_run_(prop, {
      dateRanges: range, dimensions: [{ name: 'sessionMedium' }], metrics: [{ name: 'sessions' }],
      dimensionFilter: { filter: { fieldName: 'sessionSource', stringFilter: { value: 'team_kit' } } },
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }]
    });
    var by = arr.map(function (r) { return { n: GA_KIT_MEDIUM_LABELS[r.d[0]] || r.d[0], x: r.m[0] }; });
    return {
      views: pv.length ? pv[0].m[0] : 0,
      uses: ev.length ? ev[0].m[0] : 0,
      arrivals: by.reduce(function (s, r) { return s + r.x; }, 0),
      by: by
    };
  });

  g.misses = safe(function () {
    return ga_run_(prop, {
      dateRanges: range, dimensions: [{ name: 'customEvent:query' }], metrics: [{ name: 'eventCount' }],
      dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { value: 'empty_result' } } },
      orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 16
    }).filter(function (r) { return r.d[0] && r.d[0] !== '(not set)'; }).slice(0, 15)
      .map(function (r) { return { n: r.d[0].slice(0, 40), x: r.m[0] }; });
  });

  return g;
}

function ga_label_(table, v) {
  var s = String(v || '');
  for (var i = 0; i < table.length; i++) if (table[i][0].test(s)) return table[i][1];
  return s || '(不明)';
}

// runReport を呼んで {d:[次元の値], m:[指標の数値]} の配列にする
function ga_run_(prop, req) {
  var res = AnalyticsData.Properties.runReport(req, prop);
  return (res.rows || []).map(function (row) {
    return {
      d: (row.dimensionValues || []).map(function (x) { return x.value; }),
      m: (row.metricValues || []).map(function (x) { return Number(x.value) || 0; })
    };
  });
}

// 欠けている日を 0 で埋めて、ちょうど30日分にする
function ga_fill_(rows, tz) {
  var map = {};
  rows.forEach(function (r) { map[r.d] = r; });
  var out = [];
  var now = new Date();
  for (var i = 30; i >= 1; i--) {
    var d = Utilities.formatDate(new Date(now.getTime() - i * 86400000), tz, 'yyyy-MM-dd');
    out.push(map[d] || { d: d, u: 0, v: 0 });
  }
  return out;
}

function ga_pageLabel_(path) {
  var p = String(path || '').split('?')[0];
  for (var i = 0; i < GA_PAGE_LABELS.length; i++) if (GA_PAGE_LABELS[i][0].test(p)) return GA_PAGE_LABELS[i][1];
  return p || '(不明)';
}

function ga_top_(agg, n, otherLabel) {
  var arr = Object.keys(agg).map(function (k) { return { n: k, x: agg[k] }; }).sort(function (a, b) { return b.x - a.x; });
  if (arr.length <= n) return arr;
  var rest = arr.slice(n - 1).reduce(function (s, r) { return s + r.x; }, 0);
  return arr.slice(0, n - 1).concat([{ n: otherLabel, x: rest }]);
}

// エディタから実行して、権限の許可と動作確認をする
function testAnalytics() {
  var r = analytics_({ fresh: true });
  Logger.log(r.ok ? ('OK: 直近7日の訪問者 ' + r.totals.u7 + '人 / 表示 ' + r.totals.v7 + '回') : ('NG: ' + r.error + ' ' + (r.message || '')));
  if (r.ok && r.growth) Logger.log('growth: ' + JSON.stringify(r.growth));
}
