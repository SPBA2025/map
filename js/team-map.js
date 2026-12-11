// 競技者人口マップ（チームマップ）本体
// 依存: data/teams-data.js, data/geo-cities.js, data/geo-wards.js（先に読み込まれていること）
// ── データ（カテゴリ×性別）──────────────────────
const cityData = [
  {city:'さいたま市',lat:35.861,lng:139.645,region:'南部',children:68557,students:31876,elem_m:2344,elem_f:142,jhs_m:1776,jhs_f:58,hs_m:1015,hs_f:118,univ_m:0,univ_f:0,club_m:1997,club_f:27},
  {city:'川口市',lat:35.806,lng:139.724,region:'南部',children:28152,students:13538,elem_m:714,elem_f:50,jhs_m:533,jhs_f:13,hs_m:200,hs_f:10,univ_m:0,univ_f:0,club_m:831,club_f:9},
  {city:'草加市',lat:35.826,lng:139.807,region:'南部',children:11002,students:5563,elem_m:431,elem_f:59,jhs_m:242,jhs_f:1,hs_m:88,hs_f:18,univ_m:0,univ_f:0,club_m:196,club_f:1},
  {city:'越谷市',lat:35.889,lng:139.79,region:'南部',children:16949,students:8293,elem_m:647,elem_f:69,jhs_m:539,jhs_f:11,hs_m:262,hs_f:39,univ_m:0,univ_f:0,club_m:1314,club_f:3},
  {city:'八潮市',lat:35.82,lng:139.84,region:'南部',children:4267,students:2058,elem_m:115,elem_f:16,jhs_m:100,jhs_f:2,hs_m:19,hs_f:3,univ_m:0,univ_f:0,club_m:73,club_f:0},
  {city:'三郷市',lat:35.834,lng:139.877,region:'南部',children:7341,students:3256,elem_m:82,elem_f:9,jhs_m:127,jhs_f:6,hs_m:35,hs_f:0,univ_m:0,univ_f:0,club_m:109,club_f:1},
  {city:'吉川市',lat:35.892,lng:139.842,region:'南部',children:3896,students:2010,elem_m:124,elem_f:17,jhs_m:79,jhs_f:1,hs_m:3,hs_f:0,univ_m:0,univ_f:0,club_m:284,club_f:0},
  {city:'松伏町',lat:35.928,lng:139.834,region:'南部',children:1127,students:669,elem_m:38,elem_f:2,jhs_m:38,jhs_f:3,hs_m:1,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'蕨市',lat:35.826,lng:139.68,region:'南部',children:3168,students:1451,elem_m:72,elem_f:4,jhs_m:88,jhs_f:0,hs_m:83,hs_f:10,univ_m:0,univ_f:0,club_m:23,club_f:0},
  {city:'戸田市',lat:35.817,lng:139.677,region:'南部',children:7664,students:3696,elem_m:228,elem_f:18,jhs_m:202,jhs_f:4,hs_m:30,hs_f:5,univ_m:0,univ_f:0,club_m:1135,club_f:15},
  {city:'朝霞市',lat:35.794,lng:139.594,region:'南部',children:7703,students:3453,elem_m:212,elem_f:13,jhs_m:108,jhs_f:4,hs_m:54,hs_f:6,univ_m:0,univ_f:0,club_m:846,club_f:6},
  {city:'志木市',lat:35.834,lng:139.575,region:'南部',children:4086,students:1802,elem_m:123,elem_f:7,jhs_m:73,jhs_f:40,hs_m:151,hs_f:2,univ_m:0,univ_f:0,club_m:39,club_f:0},
  {city:'新座市',lat:35.794,lng:139.563,region:'南部',children:8288,students:4153,elem_m:180,elem_f:20,jhs_m:220,jhs_f:5,hs_m:161,hs_f:15,univ_m:134,univ_f:8,club_m:239,club_f:4},
  {city:'和光市',lat:35.78,lng:139.606,region:'南部',children:4257,students:1895,elem_m:226,elem_f:23,jhs_m:126,jhs_f:9,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:160,club_f:1},
  {city:'富士見市',lat:35.858,lng:139.549,region:'南部',children:5493,students:2711,elem_m:38,elem_f:4,jhs_m:182,jhs_f:1,hs_m:21,hs_f:2,univ_m:0,univ_f:0,club_m:61,club_f:24},
  {city:'ふじみ野市',lat:35.881,lng:139.521,region:'南部',children:5772,students:2938,elem_m:19,elem_f:0,jhs_m:127,jhs_f:0,hs_m:32,hs_f:0,univ_m:0,univ_f:0,club_m:529,club_f:23},
  {city:'三芳町',lat:35.851,lng:139.525,region:'南部',children:1738,students:946,elem_m:32,elem_f:2,jhs_m:35,jhs_f:2,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:20,club_f:0},
  {city:'川越市',lat:35.925,lng:139.486,region:'西部',children:16490,students:8610,elem_m:111,elem_f:4,jhs_m:575,jhs_f:9,hs_m:622,hs_f:32,univ_m:90,univ_f:29,club_m:136,club_f:3},
  {city:'所沢市',lat:35.799,lng:139.469,region:'西部',children:15174,students:7356,elem_m:117,elem_f:6,jhs_m:357,jhs_f:3,hs_m:121,hs_f:16,univ_m:0,univ_f:0,club_m:129,club_f:1},
  {city:'入間市',lat:35.854,lng:139.391,region:'西部',children:6246,students:3302,elem_m:122,elem_f:6,jhs_m:220,jhs_f:6,hs_m:152,hs_f:13,univ_m:0,univ_f:0,club_m:182,club_f:0},
  {city:'狭山市',lat:35.853,lng:139.412,region:'西部',children:5959,students:3208,elem_m:266,elem_f:22,jhs_m:277,jhs_f:2,hs_m:137,hs_f:15,univ_m:0,univ_f:0,club_m:696,club_f:2},
  {city:'飯能市',lat:35.856,lng:139.33,region:'西部',children:3486,students:1658,elem_m:202,elem_f:7,jhs_m:97,jhs_f:2,hs_m:118,hs_f:6,univ_m:0,univ_f:0,club_m:128,club_f:0},
  {city:'日高市',lat:35.907,lng:139.32,region:'西部',children:2215,students:1328,elem_m:0,elem_f:0,jhs_m:85,jhs_f:2,hs_m:4,hs_f:0,univ_m:0,univ_f:0,club_m:24,club_f:1},
  {city:'毛呂山町',lat:35.933,lng:139.31,region:'西部',children:1012,students:606,elem_m:24,elem_f:2,jhs_m:73,jhs_f:2,hs_m:44,hs_f:2,univ_m:0,univ_f:0,club_m:14,club_f:0},
  {city:'越生町',lat:35.96,lng:139.291,region:'西部',children:320,students:216,elem_m:4,elem_f:0,jhs_m:11,jhs_f:0,hs_m:79,hs_f:5,univ_m:0,univ_f:0,club_m:45,club_f:0},
  {city:'鶴ヶ島市',lat:35.937,lng:139.391,region:'西部',children:2935,students:1497,elem_m:0,elem_f:0,jhs_m:81,jhs_f:4,hs_m:33,hs_f:3,univ_m:0,univ_f:0,club_m:86,club_f:0},
  {city:'坂戸市',lat:35.957,lng:139.402,region:'西部',children:4307,students:2457,elem_m:97,elem_f:3,jhs_m:122,jhs_f:2,hs_m:124,hs_f:10,univ_m:107,univ_f:0,club_m:117,club_f:0},
  {city:'東松山市',lat:36.042,lng:139.401,region:'西部',children:4355,students:2154,elem_m:168,elem_f:6,jhs_m:161,jhs_f:4,hs_m:161,hs_f:1,univ_m:0,univ_f:0,club_m:125,club_f:0},
  {city:'滑川町',lat:36.063,lng:139.411,region:'西部',children:1291,students:586,elem_m:30,elem_f:5,jhs_m:38,jhs_f:2,hs_m:59,hs_f:6,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'嵐山町',lat:36.061,lng:139.327,region:'西部',children:654,students:330,elem_m:18,elem_f:3,jhs_m:73,jhs_f:1,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'小川町',lat:36.055,lng:139.262,region:'西部',children:822,students:484,elem_m:25,elem_f:3,jhs_m:25,jhs_f:2,hs_m:4,hs_f:1,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'ときがわ町',lat:36.023,lng:139.276,region:'西部',children:339,students:204,elem_m:12,elem_f:1,jhs_m:30,jhs_f:1,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:41,club_f:3},
  {city:'川島町',lat:36.003,lng:139.474,region:'西部',children:651,students:374,elem_m:49,elem_f:7,jhs_m:0,jhs_f:0,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'吉見町',lat:36.046,lng:139.454,region:'西部',children:568,students:328,elem_m:26,elem_f:0,jhs_m:16,jhs_f:0,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'鳩山町',lat:35.99,lng:139.34,region:'西部',children:396,students:202,elem_m:5,elem_f:0,jhs_m:11,jhs_f:2,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'春日部市',lat:35.975,lng:139.753,region:'東部',children:9349,students:5104,elem_m:299,elem_f:43,jhs_m:330,jhs_f:8,hs_m:248,hs_f:19,univ_m:136,univ_f:4,club_m:594,club_f:1},
  {city:'久喜市',lat:36.063,lng:139.668,region:'東部',children:6619,students:3316,elem_m:200,elem_f:22,jhs_m:191,jhs_f:6,hs_m:99,hs_f:9,univ_m:0,univ_f:0,club_m:362,club_f:0},
  {city:'幸手市',lat:36.081,lng:139.727,region:'東部',children:1791,students:1081,elem_m:64,elem_f:8,jhs_m:34,jhs_f:1,hs_m:4,hs_f:0,univ_m:0,univ_f:0,club_m:136,club_f:5},
  {city:'白岡市',lat:36.02,lng:139.674,region:'東部',children:2622,students:1249,elem_m:88,elem_f:4,jhs_m:41,jhs_f:2,hs_m:21,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'宮代町',lat:36.02,lng:139.728,region:'東部',children:1534,students:725,elem_m:55,elem_f:6,jhs_m:18,jhs_f:0,hs_m:13,hs_f:4,univ_m:0,univ_f:0,club_m:40,club_f:0},
  {city:'杉戸町',lat:36.025,lng:139.769,region:'東部',children:1718,students:960,elem_m:109,elem_f:14,jhs_m:8,jhs_f:1,hs_m:101,hs_f:10,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'蓮田市',lat:35.994,lng:139.658,region:'東部',children:2584,students:1345,elem_m:76,elem_f:18,jhs_m:56,jhs_f:3,hs_m:19,hs_f:0,univ_m:0,univ_f:0,club_m:410,club_f:2},
  {city:'上尾市',lat:35.977,lng:139.595,region:'東部',children:10705,students:5218,elem_m:350,elem_f:37,jhs_m:259,jhs_f:7,hs_m:130,hs_f:10,univ_m:0,univ_f:0,club_m:23,club_f:0},
  {city:'伊奈町',lat:35.99,lng:139.625,region:'東部',children:2217,students:1478,elem_m:88,elem_f:16,jhs_m:31,jhs_f:2,hs_m:147,hs_f:12,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'桶川市',lat:36.002,lng:139.554,region:'東部',children:3364,students:1748,elem_m:96,elem_f:10,jhs_m:56,jhs_f:2,hs_m:26,hs_f:1,univ_m:0,univ_f:0,club_m:36,club_f:0},
  {city:'北本市',lat:36.026,lng:139.527,region:'東部',children:2524,students:1312,elem_m:124,elem_f:10,jhs_m:51,jhs_f:14,hs_m:21,hs_f:2,univ_m:0,univ_f:0,club_m:70,club_f:0},
  {city:'鴻巣市',lat:36.066,lng:139.521,region:'東部',children:5241,students:2672,elem_m:219,elem_f:18,jhs_m:201,jhs_f:6,hs_m:28,hs_f:2,univ_m:0,univ_f:0,club_m:125,club_f:1},
  {city:'加須市',lat:36.131,lng:139.601,region:'東部',children:4820,students:2656,elem_m:179,elem_f:33,jhs_m:117,jhs_f:20,hs_m:184,hs_f:36,univ_m:73,univ_f:27,club_m:361,club_f:38},
  {city:'羽生市',lat:36.175,lng:139.548,region:'東部',children:2296,students:1178,elem_m:104,elem_f:7,jhs_m:40,jhs_f:0,hs_m:3,hs_f:3,univ_m:0,univ_f:0,club_m:31,club_f:0},
  {city:'行田市',lat:36.138,lng:139.455,region:'東部',children:3138,students:1729,elem_m:104,elem_f:8,jhs_m:131,jhs_f:3,hs_m:15,hs_f:1,univ_m:0,univ_f:0,club_m:445,club_f:6},
  {city:'熊谷市',lat:36.147,lng:139.389,region:'北部',children:8351,students:4324,elem_m:226,elem_f:14,jhs_m:325,jhs_f:16,hs_m:203,hs_f:12,univ_m:84,univ_f:4,club_m:666,club_f:3},
  {city:'深谷市',lat:36.198,lng:139.28,region:'北部',children:6437,students:3432,elem_m:245,elem_f:18,jhs_m:126,jhs_f:11,hs_m:129,hs_f:22,univ_m:0,univ_f:0,club_m:546,club_f:4},
  {city:'本庄市',lat:36.241,lng:139.189,region:'北部',children:3462,students:1817,elem_m:164,elem_f:28,jhs_m:136,jhs_f:8,hs_m:178,hs_f:12,univ_m:0,univ_f:0,club_m:341,club_f:5},
  {city:'美里町',lat:36.198,lng:139.387,region:'北部',children:459,students:248,elem_m:9,elem_f:6,jhs_m:14,jhs_f:0,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'神川町',lat:36.233,lng:139.109,region:'北部',children:479,students:282,elem_m:16,elem_f:4,jhs_m:12,jhs_f:0,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'上里町',lat:36.244,lng:139.218,region:'北部',children:1326,students:730,elem_m:39,elem_f:6,jhs_m:54,jhs_f:2,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'寄居町',lat:36.119,lng:139.196,region:'北部',children:1201,students:648,elem_m:104,elem_f:10,jhs_m:13,jhs_f:0,hs_m:5,hs_f:4,univ_m:0,univ_f:0,club_m:98,club_f:0},
  {city:'秩父市',lat:35.991,lng:139.086,region:'秩父',children:2429,students:1331,elem_m:99,elem_f:5,jhs_m:87,jhs_f:0,hs_m:31,hs_f:4,univ_m:0,univ_f:0,club_m:180,club_f:4},
  {city:'横瀬町',lat:35.993,lng:139.115,region:'秩父',children:307,students:172,elem_m:34,elem_f:1,jhs_m:21,jhs_f:1,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'皆野町',lat:36.072,lng:139.111,region:'秩父',children:343,students:211,elem_m:15,elem_f:0,jhs_m:18,jhs_f:0,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'長瀞町',lat:36.108,lng:139.119,region:'秩父',children:226,students:137,elem_m:13,elem_f:1,jhs_m:13,jhs_f:0,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'小鹿野町',lat:36.021,lng:139.027,region:'秩父',children:303,students:226,elem_m:21,elem_f:2,jhs_m:24,jhs_f:0,hs_m:10,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'東秩父村',lat:36.068,lng:139.183,region:'秩父',children:57,students:37,elem_m:0,elem_f:0,jhs_m:0,jhs_f:0,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
];
const wardData = [
  {city:'さいたま市西区',lat:35.868,lng:139.567,region:'南部',children:4976,students:2523,elem_m:0,elem_f:0,jhs_m:83,jhs_f:1,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:14},
  {city:'さいたま市北区',lat:35.908,lng:139.629,region:'南部',children:7130,students:3750,elem_m:67,elem_f:4,jhs_m:189,jhs_f:39,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'さいたま市大宮区',lat:35.906,lng:139.624,region:'南部',children:6815,students:3528,elem_m:467,elem_f:16,jhs_m:245,jhs_f:3,hs_m:383,hs_f:51,univ_m:0,univ_f:0,club_m:948,club_f:4},
  {city:'さいたま市見沼区',lat:35.919,lng:139.658,region:'南部',children:7120,students:3096,elem_m:75,elem_f:1,jhs_m:236,jhs_f:4,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'さいたま市中央区',lat:35.88,lng:139.622,region:'南部',children:4830,students:2264,elem_m:184,elem_f:8,jhs_m:72,jhs_f:2,hs_m:65,hs_f:5,univ_m:0,univ_f:0,club_m:221,club_f:0},
  {city:'さいたま市桜区',lat:35.852,lng:139.596,region:'南部',children:3964,students:2458,elem_m:159,elem_f:20,jhs_m:93,jhs_f:1,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'さいたま市浦和区',lat:35.858,lng:139.642,region:'南部',children:10291,students:3508,elem_m:884,elem_f:62,jhs_m:407,jhs_f:0,hs_m:484,hs_f:56,univ_m:0,univ_f:0,club_m:705,club_f:9},
  {city:'さいたま市南区',lat:35.829,lng:139.64,region:'南部',children:10220,students:4503,elem_m:196,elem_f:16,jhs_m:166,jhs_f:1,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:36,club_f:0},
  {city:'さいたま市緑区',lat:35.859,lng:139.686,region:'南部',children:8950,students:3960,elem_m:180,elem_f:7,jhs_m:151,jhs_f:0,hs_m:0,hs_f:0,univ_m:0,univ_f:0,club_m:0,club_f:0},
  {city:'さいたま市岩槻区',lat:35.946,lng:139.694,region:'南部',children:4261,students:2286,elem_m:132,elem_f:8,jhs_m:134,jhs_f:7,hs_m:83,hs_f:6,univ_m:0,univ_f:0,club_m:87,club_f:0},
];
const cityMap = {};
cityData.forEach(d=>cityMap[d.city]=d);
wardData.forEach(d=>cityMap[d.city]=d);
const CATS = ['elem','jhs','hs','univ','club'];
const CAT_JP = {elem:'小学生',jhs:'中学生',hs:'高校生',univ:'大学生',club:'企業・クラブ',independent:'独立'};
// 参加率の対象カテゴリと分母（children=児童数、students=中学生数。いずれも令和7年度埼玉県学校便覧）
const RATE_CATS = ['elem','jhs'];
const RATE_BASE = {elem:'children',jhs:'students'};
const RATE_BASE_JP = {elem:'児童数',jhs:'中学生数'};
const NO_TEAM_LABEL = '登録チームなし';
const NO_TEAM_COLOR = '#c9ced6'; // 色分け（参加率）で「登録チームなし」を塗る無彩色
// ── 状態 ────────────────────────────────────────────
let currentView     = 'plain';
let currentIndex    = 'abs';
let currentRateCat  = 'elem'; // 参加率の対象（elem=小学生 / jhs=中学生）
let currentGender   = 'all';
let activeCats      = new Set(['elem','jhs','hs','univ','club','independent']);
const activeRegions = new Set(['南部','東部','西部','北部','秩父']); // 全地域固定
let useWardView     = false;
let selectedCity    = '';
let selectedCityCat = null;
let choroLayer      = null;
let popupLayer      = null; // ヒートマップ/バブル時のポップアップ用透明オーバーレイ
let bubbleLayer     = null;
let bubbleMarkers   = [];
let markerGroup     = null;
let showPins        = true;
let teamPinLayers   = [];
let _pinDataCache = [];   // {lat,lng,t} per filtered pin
let _clusterMarkers = []; // currently rendered markers (individual or cluster)
let _pinInfoWindow  = null;
let _teamPickActive = null; // 新規チーム位置選択中のコールバック。非nullの間は市区町村/ピンのポップアップを抑止しタップを座標確定に振り替える
let _cityInfoWindow = null; // choroLayer/popupLayer 共通IW（ピンクリック時に閉じる）
// 市町村ポップアップ用 InfoWindow を初期化（domready で max-height を強制適用）
function _ensureCityInfoWindow() {
  if (_cityInfoWindow) return _cityInfoWindow;
  _cityInfoWindow = new google.maps.InfoWindow();
  // popup の DOM 完成後に max-height を強制設定 + Google Maps が書き換えても元に戻す
  google.maps.event.addListener(_cityInfoWindow, 'domready', () => {
    const enforce = () => {
      const el = document.querySelector('.city-popup-wrap');
      if (!el) return;
      const maxH = Math.round(window.innerHeight * 0.45);
      el.style.setProperty('max-height', maxH + 'px', 'important');
      el.style.setProperty('overflow', 'hidden', 'important');
      el.style.setProperty('display', 'flex', 'important');
      el.style.setProperty('flex-direction', 'column', 'important');
      // 親の .gm-style-iw-d / .gm-style-iw-c も同じ高さに揃える
      let p = el.parentElement;
      while (p && p !== document.body) {
        if (p.classList && (p.classList.contains('gm-style-iw-d') || p.classList.contains('gm-style-iw-c'))) {
          p.style.setProperty('max-height', (maxH + 50) + 'px', 'important');
          p.style.setProperty('overflow', 'visible', 'important');
        }
        p = p.parentElement;
      }
    };
    setTimeout(enforce, 0);
    setTimeout(enforce, 50);
    setTimeout(enforce, 200);
  });
  return _cityInfoWindow;
}
let _markerClicked  = false; // mousedownで先行セット → Dataレイヤーclick抑制
let teamActiveCats  = new Set(['elem']);
let teamListOpen    = false;
let currentRankCat  = 'all';
let currentRankGender = 'all';
let areaFilterActive = false;
let userLocMarker   = null;
let _choroMaxCache = 1;
let _choroRateMaxCache = 1;
let _choroSortedCache = [];
let _choroRateSortedCache = [];
let teamData        = [];
// 小学生参加率（%）= 小学生競技者数 ÷ 児童数
// 中学生参加率（%）= 中学生競技者数 ÷ 中学生数
// 現在の表示モード（abs/rate）に応じた値を返す
// ── Map init ─────────────────────────────────────────
window.onerror=function(msg,src,line,col,err){
  console.error('[GLOBAL ERROR]',msg,'@',src,line+':'+col);
  return false;
};
window.initMap = function() {
  // ディープリンク（initMap外のhandleTeamDeepLink）から参照するため公開（関数宣言は巻き上げ済み）
  window.__teamPopupHTML = teamPopupHTML;
  // ─── InfoWindow 排他制御 ───
  // 同時に複数のポップアップが表示されないよう、 すべての InfoWindow を追跡し
  // 新しい open() が呼ばれたら他を自動的に close する
  if (!window.__infoWindowExclusivePatched) {
    window.__infoWindowExclusivePatched = true;
    window.__allInfoWindows = window.__allInfoWindows || new Set();
    const OrigIW = google.maps.InfoWindow;
    google.maps.InfoWindow = function(opts) {
      const iw = new OrigIW(opts);
      window.__allInfoWindows.add(iw);
      const origOpen = iw.open.bind(iw);
      iw.open = function() {
        // 自分以外の全 InfoWindow を閉じる（排他制御）
        window.__allInfoWindows.forEach(other => {
          if (other !== iw && typeof other.close === 'function') {
            try { other.close(); } catch(e) {}
          }
        });
        return origOpen.apply(iw, arguments);
      };
      return iw;
    };
    // プロトタイプチェーンを維持
    google.maps.InfoWindow.prototype = OrigIW.prototype;
  }

  // さいたま市選択時に全区をマッチさせるヘルパー
  function _cityMatch(teamCity, filterCity) {
    return teamCity === filterCity ||
      (filterCity === 'さいたま市' && teamCity.startsWith('さいたま市'));
  }

  function getFiltered() {
    const base = useWardView
      ? [...wardData, ...cityData.filter(d=>d.city!=='さいたま市')]
      : cityData;
    let result = base.filter(d=>activeRegions.has(d.region));
    if(areaFilterActive){
      const bounds = map.getBounds();
      result = result.filter(d => d.lat && d.lng && bounds.contains(new google.maps.LatLng(d.lat, d.lng)));
    }
    return result;
  }
  // 動的スケール用ヘルパー（0〜1の比率で白→赤を均等補間）
  function _dynColor(ratio){
    function lerp(a,b,t){return Math.round(a+(b-a)*t);}
    function rgb(r,g,b){return 'rgb('+r+','+g+','+b+')';}
    // 白→薄青→水色→緑→黄緑→黄→オレンジ→赤（均等8ステップ）
    const stops=[
      [0,  [255,255,255]],
      [1/7,[190,225,255]],
      [2/7,[ 80,190,220]],
      [3/7,[ 50,175,100]],
      [4/7,[180,220, 50]],
      [5/7,[255,200,  0]],
      [6/7,[255, 90,  0]],
      [7/7,[180,  0,  0]],
    ];
    const r=Math.max(0,Math.min(1,ratio));
    for(let i=1;i<stops.length;i++){
      const [t0,c0]=stops[i-1],[t1,c1]=stops[i];
      if(r<=t1+0.0001){
        const t=(r-t0)/(t1-t0);
        return rgb(lerp(c0[0],c1[0],t),lerp(c0[1],c1[1],t),lerp(c0[2],c1[2],t));
      }
    }
    return 'rgb(180,0,0)';
  }
  // パーセンタイルランクで ratio を計算（分布に偏りがあっても色が均等に出る）
  function _percentileRatio(v, sortedVals){
    if(!sortedVals || sortedVals.length===0) return 0;
    let lo=0, hi=sortedVals.length-1;
    while(lo<hi){ const mid=(lo+hi)>>1; if(sortedVals[mid]<v) lo=mid+1; else hi=mid; }
    return lo / (sortedVals.length - 1);
  }
  function choroColor(v, maxV){
    if(!v || isNaN(v)) return 'rgb(245,248,255)';
    return _dynColor(_percentileRatio(v, _choroSortedCache));
  }
  function choroColorRate(v, maxV){
    if(!v || isNaN(v)) return 'rgb(245,248,255)';
    return _dynColor(_percentileRatio(v, _choroRateSortedCache));
  }
  function calcVal(d){
    return calcValForCat(d, 'all');
  }
  function calcRateFor(d, cat){
    const base = d[RATE_BASE[cat]];
    if(!base || base===0) return 0;
    const n = (currentGender==='all')   ? (d[cat+'_m']||0)+(d[cat+'_f']||0)
            : (currentGender==='male')  ? (d[cat+'_m']||0)
            :                             (d[cat+'_f']||0);
    return n / base * 100;
  }
  function calcRate(d){
    return calcRateFor(d, currentRateCat);
  }
  // 性別フィルターに関係なく全体で出す参加率（詳細グラフ・比較用）。分母がなければ null
  function rateAll(d, cat){
    const base = d[RATE_BASE[cat]];
    return base ? ((d[cat+'_m']||0)+(d[cat+'_f']||0)) / base * 100 : null;
  }
  // 登録チームなし = 協議会のデータにそのカテゴリのチームが1件もなく、競技者数も0の市町村
  // （チームが実際に無いとは限らないので、表示は必ず「登録チームなし」とする）
  function hasNoTeam(d, cat){
    if((d[cat+'_m']||0)+(d[cat+'_f']||0) > 0) return false;
    const src = teamData.length ? teamData : (window.TEAM_DATA_RAW || []);
    return !src.some(t => t.cat===cat && _cityMatch(t.city, d.city));
  }
  // 中学生チームの内訳（部活=中学校体育連盟に登録、クラブ=それ以外）
  function jhsBreakdown(d){
    const r = {bu:{n:0,p:0}, club:{n:0,p:0}};
    teamData.forEach(t => {
      if(t.cat!=='jhs' || !_cityMatch(t.city, d.city)) return;
      const k = (t.league||'').includes('中学校体育連盟') ? 'bu' : 'club';
      r[k].n++;
      r[k].p += (t.male||0)+(t.female||0);
    });
    return r;
  }
  function getDisplayVal(d){
    return currentIndex==='rate' ? calcRate(d) : calcVal(d);
  }
  // U5: ポップアップを閉じる共通関数（モバイルの下部「閉じる」バー用）
  window.closeMapPopup = function(){ try{ (window.__allInfoWindows||new Set()).forEach(iw => iw.close()); }catch(e){} };
  function popupHTML(d){
    const total=calcVal(d);
    const male=CATS.reduce((s,c)=>s+(activeCats.has(c)?d[c+'_m']||0:0),0);
    const fem =CATS.reduce((s,c)=>s+(activeCats.has(c)?d[c+'_f']||0:0),0);
    const gL=currentGender==='all'?'合計':currentGender==='male'?'男子':'女子';
    const childStr = d.children ? d.children.toLocaleString()+'人' : '－';
    const studentStr = d.students ? d.students.toLocaleString()+'人' : '－';
    // 参加率（小学生・中学生）: この市町村の率・県平均・比較ゲージをカテゴリごとに求める
    const allBase = useWardView ? [...wardData,...cityData.filter(x=>x.city!=='さいたま市')] : cityData;
    const rateInfo = {};
    RATE_CATS.forEach(c => {
      const rate = d[RATE_BASE[c]] ? calcRateFor(d, c) : null;
      // 県平均参加率（分母データのある市町村のみ）
      const withBase = allBase.filter(x=>x[RATE_BASE[c]]>0);
      const avg = withBase.length
        ? withBase.reduce((s,x)=>s+calcRateFor(x,c),0)/withBase.length : 0;
      // 比較ゲージ用スケール（最大値）
      const mx   = Math.max(rate||0, avg, 1);
      const diff = rate !== null ? (rate - avg) : null;
      rateInfo[c] = {
        rate, avg, noTeam: hasNoTeam(d, c),
        thisW: rate !== null ? Math.round(rate/mx*100) : 0,
        avgW:  Math.round(avg/mx*100),
        diffStr: diff !== null
          ? (diff>=0?'▲ +':'▼ ')+Math.abs(diff).toFixed(1)+'%（県平均比）' : '',
        diffColor: diff===null?'#888':diff>=0?'#059669':'#dc2626',
      };
    });
    const thisRate = rateInfo[currentRateCat].rate;
    // フィルター連動・県内順位（人数）
    const _filtered = getFiltered();
    const _sortedForRank = [..._filtered].sort((a,b)=>getDisplayVal(b)-getDisplayVal(a));
    const _rankIdx = _sortedForRank.findIndex(x=>x.city===d.city);
    const _rankTotal = _filtered.length; // 0件の市町村も含めた全体数
    const _rank = _rankIdx >= 0 ? _rankIdx + 1 : null;
    const _rankColor = _rank===1?'#d4a017':_rank===2?'#8a9aaa':_rank===3?'#b87333':'#555';
    const _rankLabel = _rank ? `第${_rank}位` : '－';
    const _rankMedal = _rank===1?'<span class="rank-medal gold">1</span>':_rank===2?'<span class="rank-medal silver">2</span>':_rank===3?'<span class="rank-medal bronze">3</span>':'';
    // 参加率順位（表示中の参加率カテゴリ・分母データあり。登録チームなしの市町村には順位を付けない）
    const _rateFiltered = _filtered.filter(x=>x[RATE_BASE[currentRateCat]]>0);
    const _rateSorted = [..._rateFiltered].sort((a,b)=>calcRate(b)-calcRate(a));
    const _rateRankIdx = _rateSorted.findIndex(x=>x.city===d.city);
    const _rateRank = (thisRate!==null && !rateInfo[currentRateCat].noTeam && _rateRankIdx>=0) ? _rateRankIdx+1 : null;
    const _rateRankTotal = _rateFiltered.length;
    const _rateRankColor = _rateRank===1?'#d4a017':_rateRank===2?'#8a9aaa':_rateRank===3?'#b87333':'#059669';
    const _rateRankMedal = _rateRank===1?'<span class="rank-medal gold">1</span>':_rateRank===2?'<span class="rank-medal silver">2</span>':_rateRank===3?'<span class="rank-medal bronze">3</span>':'';
    // チームバッジ
    const CAT_COLORS2={elem:'#3b82f6',jhs:'#059669',hs:'#d97706',univ:'#7c3aed',club:'#dc2626',independent:'#64748b'};
    const CAT_JP3={elem:'小学生',jhs:'中学生',hs:'高校生',univ:'大学生',club:'企業・クラブ',independent:'独立'};
    const cityTeams=teamData.filter(t=>t.city===d.city);
    let teamSection='';
    if(cityTeams.length){
      const catCounts={};
      cityTeams.forEach(t=>{catCounts[t.cat]=(catCounts[t.cat]||0)+1;});
      const badges=Object.entries(catCounts).map(([c,n])=>
        `<span class="pu-cat-badge" style="background:${CAT_COLORS2[c]||'#888'};"
          onclick="window.applyCityFilterByCat('${d.city}','${c}')" title="${CAT_JP3[c]||c}チームを一覧表示">
          ${n} ${CAT_JP3[c]||c} ▶
        </span>`).join('');
      teamSection=`<div class="pu-teams-section">
        <div class="pu-teams-title">登録チーム ${cityTeams.length}件 <span style="font-size:8px;color:#999;font-weight:400;">タップで一覧</span></div>
        <div class="pu-cat-row">${badges}</div>
      </div>`;
    }
    // カテゴリ別グリッド
    const CAT_COLORS3={elem:'#3b82f6',jhs:'#059669',hs:'#d97706',univ:'#7c3aed',club:'#dc2626',independent:'#64748b'};
    const catGrid=[...activeCats].map(c=>{
      const n=calcSingle(d,c);
      return `<div class="pu-cat-cell" onclick="window.applyCityFilterByCat('${d.city}','${c}')" title="${CAT_JP[c]}チームを一覧表示">
        <div class="pu-cat-cell-num" style="color:${CAT_COLORS3[c]};">${n}</div>
        <div class="pu-cat-cell-lbl">${CAT_JP[c]} <span style="font-size:8px;color:#999;">▶</span></div>
      </div>`;
    }).join('');
    // 参加率チップ（小学生・中学生）。登録チームなしは数字の代わりにその旨を出す
    const RATE_COLORS={elem:'#3b82f6',jhs:'#059669'};
    const rateChips = RATE_CATS.map(c => {
      const r = rateInfo[c];
      if (r.rate === null) return '';
      return `
          <div class="pu-rate-chip">
            <span class="pu-rate-chip-label">${CAT_JP[c]}参加率</span>
            <span class="pu-rate-chip-val"${r.noTeam?' style="color:var(--ink-3);"':''}>${r.noTeam ? NO_TEAM_LABEL : r.rate.toFixed(1)+'%'}</span>
          </div>`;
    }).join('');
    // 中学生チームの内訳（部活・クラブ）。チームデータと突き合わせられる市町村だけ出す
    const jb = jhsBreakdown(d);
    const jhsRows = (jb.bu.n + jb.club.n) ? `
          <div class="pu-row pu-row-sub" style="font-size:10px;margin-top:4px;"><span>部活（中体連）</span><span>${jb.bu.n}チーム・${jb.bu.p.toLocaleString()}人</span></div>
          <div class="pu-row pu-row-sub" style="font-size:10px;"><span>クラブ</span><span>${jb.club.n}チーム・${jb.club.p.toLocaleString()}人</span></div>` : '';
    // 参加率の県平均比較（小学生・中学生）
    const rateCmp = RATE_CATS.map(c => {
      const r = rateInfo[c];
      if (r.rate === null) return '';
      if (r.noTeam) return `
        <div class="pu-rate-cmp">
          <div class="pu-rate-cmp-title">${CAT_JP[c]}参加率</div>
          <div style="font-size:12px;font-weight:700;color:var(--ink-2);">${NO_TEAM_LABEL}</div>
          <div style="font-size:9px;color:var(--ink-3);margin-top:2px;line-height:1.5;">埼玉県野球協議会の2025年度データに${CAT_JP[c]}チームの登録がありません</div>
        </div>`;
      return `
        <div class="pu-rate-cmp">
          <div class="pu-rate-cmp-title">${CAT_JP[c]}参加率 県平均比較</div>
          <div class="pu-rate-cmp-row">
            <span class="pu-rate-cmp-lbl">この市町村</span>
            <div class="pu-rate-cmp-bar">
              <div class="pu-rate-cmp-fill" style="width:${r.thisW}%;background:${c==='elem'?'var(--action)':RATE_COLORS[c]};"></div>
            </div>
            <span class="pu-rate-cmp-val" style="color:${RATE_COLORS[c]};">${r.rate.toFixed(1)}%</span>
          </div>
          <div class="pu-rate-cmp-row">
            <span class="pu-rate-cmp-lbl">県平均</span>
            <div class="pu-rate-cmp-bar">
              <div class="pu-rate-cmp-fill" style="width:${r.avgW}%;background:#c0cce0;"></div>
            </div>
            <span class="pu-rate-cmp-val" style="color:#999;">${r.avg.toFixed(1)}%</span>
          </div>
          <div class="pu-rate-diff" style="color:${r.diffColor};">${r.diffStr}</div>${c==='jhs' ? jhsRows : ''}
        </div>`;
    }).join('');
    return `<div class="city-popup-wrap" style="max-height:45vh !important;overflow:hidden !important;display:flex !important;flex-direction:column !important">
      <div class="pu-header">
        <div class="pu-city">${d.city}</div>
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:3px;">
          ${_rank ? `<span style="display:inline-flex;align-items:center;gap:2px;padding:2px 7px;border-radius:4px;font-size:10px;font-weight:600;background:#eff6ff;color:${_rankColor};border:1px solid ${_rankColor}40;">${_rankMedal}人数 ${_rankLabel}<span style="font-size:8px;font-weight:400;color:#999;margin-left:1px;">/${_rankTotal}</span></span>` : ''}
          ${_rateRank ? `<span style="display:inline-flex;align-items:center;gap:2px;padding:2px 7px;border-radius:4px;font-size:10px;font-weight:600;background:#ecfdf5;color:${_rateRankColor};border:1px solid ${_rateRankColor}40;">${_rateRankMedal}${currentRateCat==='jhs'?'中学生':''}参加率 第${_rateRank}位<span style="font-size:8px;font-weight:400;color:#999;margin-left:1px;">/${_rateRankTotal}</span></span>` : ''}
          ${rateChips}
        </div>
      </div>
      <div class="pu-body">
        <div class="pu-row pu-row-total"><span>${gL}計</span><span>${total}人</span></div>
        ${currentGender==='all'?`
        <div class="pu-row pu-row-sub"><span>　男子</span><span>${male}人</span></div>
        <div class="pu-row pu-row-sub"><span>　女子</span><span>${fem}人</span></div>`:''}
        <div class="pu-cat-grid">${catGrid}</div>
        <div class="pu-row pu-row-sub" style="font-size:10px;border-top:1px solid rgba(15,30,58,0.06);padding-top:4px;">
          <span>児童数（公立小学校・義務教育学校1〜6年）</span><span style="color:#999;">${childStr}</span>
        </div>
        <div class="pu-row pu-row-sub" style="font-size:10px;">
          <span>中学生数（公立。義務教育学校7〜9年・中等教育学校前期を含む）</span><span style="color:#999;">${studentStr}</span>
        </div>
        ${rateCmp}
        ${teamSection}
      </div>
      <div class="pu-foot">
        <button class="pu-btn pu-btn-chart" onclick="window.openChartModal('${d.city}')"><span class="msi" style="font-size:14px">bar_chart</span>詳細グラフ</button>
        <button class="pu-btn pu-btn-cmp" onclick="window.openCmpModal('${d.city}')"><span class="msi" style="font-size:14px">balance</span>比較</button>
      </div>
      <button type="button" class="pu-close-bar" onclick="window.closeMapPopup()">閉じる</button>
    </div>`;
  }
  function calcSingle(d,c){
    if(currentGender==='all') return (d[c+'_m']||0)+(d[c+'_f']||0);
    return currentGender==='male'?d[c+'_m']||0:d[c+'_f']||0;
  }
  function isMobile(){
    const ua = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    return ua || window.innerWidth <= 768;
  }
  // ── Google Maps 初期化 ──
  const SAITAMA_BOUNDS_ARRAY = [[35.77, 138.95], [36.28, 139.92]];
  // 前回表示位置を復元（24時間以内のみ）
  const LAST_VIEW_KEY = 'mapLastView';
  const LAST_VIEW_TTL = 24 * 60 * 60 * 1000;
  let initialCenter = { lat: 36.0, lng: 139.4 };
  let initialZoom = 9;
  try {
    const raw = localStorage.getItem(LAST_VIEW_KEY);
    if (raw) {
      const v = JSON.parse(raw);
      if (v && v.ts && (Date.now() - v.ts < LAST_VIEW_TTL) && typeof v.lat === 'number' && typeof v.lng === 'number') {
        initialCenter = { lat: v.lat, lng: v.lng };
        if (typeof v.zoom === 'number' && v.zoom >= 7 && v.zoom <= 18) initialZoom = v.zoom;
      }
    }
  } catch(e) {}
  const map = window.__gmap = new google.maps.Map(document.getElementById('map'), {
    center: initialCenter,
    zoom: initialZoom,
    mapId: 'DEMO_MAP_ID',
    mapTypeControl: false,
    fullscreenControl: false,
    streetViewControl: false,
    rotateControl: false,
    // cameraControl: Google Maps 新機能（3D傾き・回転） — このマップでは不要なので明示的に無効化
    cameraControl: false,
    zoomControl: true,
    zoomControlOptions: { position: google.maps.ControlPosition.LEFT_BOTTOM },
  });
  // idle時に表示位置を保存（debounce）+ スケルトン非表示
  let _saveViewT = null;
  let _skeletonHidden = false;
  map.addListener('idle', () => {
    if (!_skeletonHidden) {
      const sk = document.getElementById('map-skeleton');
      if (sk) sk.classList.add('hidden');
      _skeletonHidden = true;
    }
    clearTimeout(_saveViewT);
    _saveViewT = setTimeout(() => {
      try {
        const c = map.getCenter();
        if (!c) return;
        localStorage.setItem(LAST_VIEW_KEY, JSON.stringify({
          lat: c.lat(), lng: c.lng(), zoom: map.getZoom(), ts: Date.now()
        }));
      } catch(e) {}
    }, 800);
  });
  // 安全策：4秒経過したら強制的にスケルトン非表示
  setTimeout(() => {
    const sk = document.getElementById('map-skeleton');
    if (sk && !_skeletonHidden) { sk.classList.add('hidden'); _skeletonHidden = true; }
  }, 4000);
  // ボタンをGoogleマップのコントロールレイヤーに登録（重なり防止）
  map.controls[google.maps.ControlPosition.TOP_RIGHT].push(
    document.getElementById('map-type-bar')
  );
  map.controls[google.maps.ControlPosition.LEFT_TOP].push(
    document.getElementById('map-action-btns')
  );
  const SAITAMA_BOUNDS = new google.maps.LatLngBounds(
    {lat: 35.77, lng: 138.95},
    {lat: 36.28, lng: 139.92}
  );
  function maxVal(){
    const base=useWardView?[...wardData,...cityData.filter(d=>d.city!=='さいたま市')]:cityData;
    return Math.max(...base.map(getDisplayVal),1);
  }
  // ── BUBBLE ──
  function updateBubble(data){
    removeBubble();
    const mx=maxVal();
    const iw = new google.maps.InfoWindow();
    data.forEach(d=>{
      const v=getDisplayVal(d),r=Math.sqrt(v/mx)*30+4;
      const pct=v/mx;
      const col=(currentIndex==='rate' && hasNoTeam(d,currentRateCat))?NO_TEAM_COLOR
        :pct>.7?'#ff3300':pct>.45?'#ff8800':pct>.25?'#ffcc00':pct>.12?'#00ee88':'#0088ff';
      const el=document.createElement('div');
      el.style.cssText=`width:${r*2}px;height:${r*2}px;border-radius:50%;background:${col};opacity:.7;border:1px solid rgba(255,255,255,.35);cursor:pointer`;
      const m=new google.maps.marker.AdvancedMarkerElement({position:{lat:d.lat,lng:d.lng},content:el,title:d.city,map});
      m._data=d;
      m.addEventListener('gmp-click',()=>{iw.setContent(popupHTML(d));iw.open({map, anchor: m});});
      bubbleMarkers.push(m);
    });
  }
  function removeBubble(){bubbleMarkers.forEach(m=>m.map=null);bubbleMarkers=[];}
  // ── CHORO ──
  // ヒートマップ/バブル用・透明ポップアップオーバーレイ
  function initPopupLayer() {
    if (popupLayer) { popupLayer.setMap(null); popupLayer = null; }
    const geo = useWardView ? geoDataWard : geoDataCity;
    popupLayer = new google.maps.Data({map: null});
    popupLayer.addGeoJson(geo);
    popupLayer.setStyle({ fillOpacity: 0, strokeOpacity: 0, strokeWeight: 0 });
    popupLayer.addListener('click', function(event) {
      if (_teamPickActive) { _teamPickActive(event.latLng); return; }
      if (_markerClicked) return;
      const name = event.feature.getProperty('name') || '';
      const d = cityMap[name];
      if (!d) return;
      _ensureCityInfoWindow();
      _cityInfoWindow.setContent(popupHTML(d));
      _cityInfoWindow.setPosition(event.latLng);
      _cityInfoWindow.open(map);
      _filterCityOnly(d.city);
      setTimeout(_panForPopup, 300);
      // アナリティクス: 市町村ポップアップ表示
      if (window.Analytics) window.Analytics.municipalityView(d.city);
    });
  }
  function showPopupLayer() {
    if (!popupLayer) initPopupLayer();
    popupLayer.setMap(map);
  }
  function hidePopupLayer() {
    if (popupLayer) popupLayer.setMap(null);
  }

  function updateChoro(){
    if(choroLayer){choroLayer.setMap(null);choroLayer=null;}
    const base = useWardView
      ? [...wardData,...cityData.filter(d=>d.city!=='さいたま市')]
      : cityData;
    let activeData = base.filter(d => activeRegions.has(d.region));
    if(areaFilterActive){
      const bounds = map.getBounds();
      activeData = activeData.filter(d => d.lat && d.lng && bounds.contains(new google.maps.LatLng(d.lat, d.lng)));
    }
    _choroMaxCache = Math.max(1, ...activeData.map(d => calcVal(d)));
    _choroSortedCache = activeData.map(d=>calcVal(d)).filter(v=>v>0).sort((a,b)=>a-b);
    _choroRateSortedCache = activeData.map(d=>calcRate(d)).filter(v=>v>0).sort((a,b)=>a-b);
    _choroRateMaxCache = Math.max(1, ...activeData.map(d => calcRate(d)));
    const geo = useWardView ? geoDataWard : geoDataCity;
    _ensureCityInfoWindow();
    const iw = _cityInfoWindow;
    choroLayer = new google.maps.Data({map});
    choroLayer.addGeoJson(geo);
    choroLayer.setStyle(function(feature){
      const name = feature.getProperty('name') || '';
      const d = cityMap[name];
      if(!d || !activeRegions.has(d.region)) return {fillColor:'#f5f5f5',strokeColor:'#e0e0de',strokeWeight:0.8,fillOpacity:0.5};
      if(areaFilterActive && d.lat && d.lng && !map.getBounds().contains(new google.maps.LatLng(d.lat, d.lng)))
        return {fillColor:'#e8eef4',strokeColor:'#e0e0de',strokeWeight:0.5,fillOpacity:0.3};
      // シンプル表示：競技者数による濃淡をつけず薄い単色で塗る（境界＋チームピンのみ）
      // 境界線は市区町村の区切りが分かるよう、はっきりした単色ネイビーで描く
      if(currentView==='plain')
        return {fillColor:'#e8edf5',strokeColor:'#3d4f73',strokeWeight:1.3,fillOpacity:0.45};
      // 参加率モード: 登録チームなしは 0% の色ではなく無彩色で塗る
      if(currentIndex==='rate' && hasNoTeam(d, currentRateCat))
        return {fillColor:NO_TEAM_COLOR,strokeColor:'rgba(255,255,255,0.6)',strokeWeight:1,fillOpacity:0.85};
      const dv = currentIndex==='rate' ? calcRate(d) : calcVal(d);
      const fc = currentIndex==='rate' ? choroColorRate(dv,_choroRateMaxCache) : choroColor(dv,_choroMaxCache);
      return {fillColor:fc,strokeColor:'rgba(255,255,255,0.6)',strokeWeight:1,fillOpacity:0.85};
    });
    choroLayer.addListener('mouseover', function(event){
      choroLayer.overrideStyle(event.feature, {strokeWeight:2,strokeColor:'rgba(255,255,255,0.9)',fillOpacity:0.95});
    });
    choroLayer.addListener('mouseout', function(event){
      choroLayer.revertStyle(event.feature);
    });
    choroLayer.addListener('click', function(event){
      if (_teamPickActive) { _teamPickActive(event.latLng); return; }
      if (_markerClicked) return;
      const name = event.feature.getProperty('name') || '';
      const d = cityMap[name];
      if(!d) return;
      iw.setContent(popupHTML(d));
      iw.setPosition(event.latLng);
      iw.open(map);
      choroLayer.overrideStyle(event.feature,{strokeWeight:2,strokeColor:'rgba(255,255,255,0.9)',fillOpacity:0.92});
      _filterCityOnly(d.city);
      setTimeout(() => {
        google.maps.event.addListenerOnce(iw, 'closeclick', () => {
          choroLayer.revertStyle(event.feature);
          _filterCityOnly(null);
        });
      }, 0);
    });
  }
  function removeChoro(){if(choroLayer){choroLayer.setMap(null);choroLayer=null;}}
  // ── UPDATE ALL ──
  const RANK_CAT_COLORS = {all:'#555',elem:'#3b82f6',jhs:'#059669',hs:'#d97706',univ:'#7c3aed',club:'#dc2626',independent:'#64748b'};
  function calcValForCat(d, cat) {
    // all_male / elem_female 等の男女別ランキングに対応
    let genderOverride = null;
    let baseCat = cat;
    if (cat && cat.endsWith('_male'))   { baseCat = cat.replace('_male','');   genderOverride = 'male'; }
    if (cat && cat.endsWith('_female')) { baseCat = cat.replace('_female',''); genderOverride = 'female'; }
    const g = genderOverride || currentGender;
    const cats = baseCat === 'all' ? Array.from(activeCats) : (activeCats.has(baseCat) ? [baseCat] : []);
    let v = 0;
    cats.forEach(c => {
      if (g==='all')    v += (d[c+'_m']||0)+(d[c+'_f']||0);
      else if (g==='male')   v += (d[c+'_m']||0);
      else              v += (d[c+'_f']||0);
    });
    return v;
  }
  function updateRanking(data) {
    const rl = document.getElementById('rank-list'); rl.innerHTML = '';
    const isRate = currentIndex==='rate';
    const getVal = d => isRate ? calcRate(d) : calcValForCat(d, currentRankCat);
    const sorted = [...data].sort((a,b)=>getVal(b)-getVal(a));
    const MEDALS = ['<span class="rank-medal gold">1</span>','<span class="rank-medal silver">2</span>','<span class="rank-medal bronze">3</span>'];
    // TOP10を先に収集して最大値を確定
    const top10 = [];
    let rank = 0;
    for (const d of sorted) {
      const v = getVal(d);
      if (v <= 0) continue;
      rank++;
      if (rank > 10) break;
      top10.push({ d, v, rank });
    }
    const maxV = top10.length > 0 ? top10[0].v : 1;
    top10.forEach(({ d, v, rank }) => {
      const li = document.createElement('li');
      const isTop3 = rank <= 3;
      li.className = 'rank-item' + (isTop3 ? ' top3-item' : '');
      const medalOrNum = isTop3
        ? `<span class="rank-medal">${MEDALS[rank-1]}</span>`
        : `<span class="rank-num">${rank}</span>`;
      const valStr = isRate
        ? `${v.toFixed(1)}<span>%</span>`
        : `${Math.round(v).toLocaleString()}<span>人</span>`;
      const barPct = Math.round(v / maxV * 100);
      li.innerHTML = `
        <div class="rank-row">
          ${medalOrNum}
          <span class="rank-city">${d.city}</span>
          <span class="rank-val">${valStr}</span>
        </div>
        <div class="rank-bar-wrap">
          <div class="rank-bar-track">
            <div class="rank-bar-fill" style="width:${barPct}%"></div>
          </div>
        </div>`;
      li.onclick = () => { if(window.focusCity) window.focusCity(d.city); };
      // 比較ボタン
      const cmpBtn = document.createElement('button');
      cmpBtn.className = 'rank-cmp-btn';
      cmpBtn.innerHTML = '<span class="msi" style="font-size:14px">balance</span>';
      cmpBtn.title = `${d.city}を比較`;
      cmpBtn.onclick = e => { e.stopPropagation(); window.openCmpModal(d.city); };
      li.querySelector('.rank-row').appendChild(cmpBtn);
      rl.appendChild(li);
    });
    // 登録チームなしの市町村（小学生・中学生を選んでいるときだけ、ランキングの下に並べる）
    const ntEl = document.getElementById('rank-noteam');
    if (ntEl) {
      const ntCat = isRate ? currentRateCat : currentRankCat.replace(/_male$|_female$/,'');
      const ntList = RATE_CATS.includes(ntCat) ? data.filter(d => hasNoTeam(d, ntCat)) : [];
      ntEl.style.display = ntList.length ? '' : 'none';
      ntEl.innerHTML = ntList.length
        ? `<div class="rank-noteam-title">${CAT_JP[ntCat]}の${NO_TEAM_LABEL}（${ntList.length}）</div>` +
          ntList.map(d => `
          <div class="rank-item" data-city="${_escHtml(d.city)}">
            <div class="rank-row">
              <span class="rank-num">－</span>
              <span class="rank-city">${_escHtml(d.city)}</span>
              <span class="rank-val rank-noteam-val">${NO_TEAM_LABEL}</span>
            </div>
          </div>`).join('')
        : '';
      ntEl.querySelectorAll('.rank-item').forEach(el => {
        el.onclick = () => { if(window.focusCity) window.focusCity(el.dataset.city); };
      });
    }
  }
  // ランキング: カテゴリプルダウン変更
  window._onRankCatChange = function(cat) {
    // 参加率モードは小学生・中学生のみ（プルダウンで選んだら参加率の対象を切り替える）
    if (currentIndex === 'rate') { window.setRateCat(cat); return; }
    currentRankCat = cat;
    _updateRankingFromUI();
  };
  // ランキング: 男女ボタン
  window._onRankGender = function(g) {
    currentRankGender = g;
    // ボタンスタイル更新
    ['all','male','fem'].forEach(x => {
      const btn = document.getElementById('rgb-' + x);
      if (!btn) return;
      const isOn = (x === 'all' && g === 'all') || (x === 'male' && g === 'male') || (x === 'fem' && g === 'female');
      btn.style.background = isOn ? '#2563eb' : '#f0efed';
      btn.style.color      = isOn ? '#fff'    : '#555';
      btn.style.fontWeight = isOn ? '700'     : '400';
    });
    _updateRankingFromUI();
  };
  // ランキング: カテゴリ+男女からcurrentRankCatを組み立てて更新
  function _updateRankingFromUI() {
    const baseCat = currentRankCat.replace(/_male$|_female$/,'');
    const isRate  = currentIndex === 'rate';
    // 参加率モードは全体固定
    const g = isRate ? 'all' : currentRankGender;
    const composed = g === 'all' ? baseCat : baseCat + '_' + g;
    window.setRankCat(composed);
  }
  window.setRankCat = function(cat) {
    currentRankCat = cat;
    updateRanking(getFiltered());
  };
  function updateHeaderBadges(){
    // 現在のフィルター状態（gender, selectedCity, areaFilter）を反映したチーム数をバッジに表示
    const bounds = areaFilterActive ? map.getBounds() : null;
    const counts = {elem:0,jhs:0,hs:0,univ:0,club:0,independent:0};
    teamData.forEach(t => {
      if(currentGender==='male'   && t.gender==='female') return;
      if(currentGender==='female' && t.gender==='male')   return;
      if(selectedCity && !_cityMatch(t.city, selectedCity)) return;
      if(bounds && !(t.lat && t.lng && bounds.contains([t.lat,t.lng]))) return;
      if(counts[t.cat] !== undefined) counts[t.cat]++;
    });
    const lbl = {elem:'小',jhs:'中',hs:'高',univ:'大',club:'企',independent:'独'};
    const ids  = {elem:'hdr-cat-elem',jhs:'hdr-cat-jhs',hs:'hdr-cat-hs',univ:'hdr-cat-univ',club:'hdr-cat-club',independent:'hdr-cat-ind'};
    Object.entries(ids).forEach(([cat,eid])=>{
      const el = document.getElementById(eid);
      if(el) el.innerHTML = counts[cat]+'<span class="hdr-cat-lbl">'+lbl[cat]+'</span>';
    });
  }

  function update(){
    const data=getFiltered();
    // header stat
    const total = currentIndex==='rate'
      ? (data.reduce((s,d)=>s+calcRate(d),0)/data.length)
      : data.reduce((s,d)=>s+calcVal(d),0);
    document.getElementById('hdr-p').textContent =
      currentIndex==='rate' ? total.toFixed(1)+'%平均' : Math.round(total).toLocaleString();
    // 市区町村数
    const cityEl = document.getElementById('hdr-city-count');
    const cityLbl = document.getElementById('hdr-city-lbl');
    if(cityEl) cityEl.textContent = data.length;
    if(cityLbl) cityLbl.textContent = useWardView ? '市区町村' : '市町村';
    // ranking
    updateRanking(data);
    // layers
    if (_teamPickActive) { /* 位置選択中は色分け/バブルを描かない（クリーンな地図でタップしやすく） */ }
    else if(currentView==='bubble'){removeChoro();updateBubble(data);showPopupLayer();}
    else{removeBubble();hidePopupLayer();updateChoro();} // 'plain'（既定）と 'choro' は同じ描画経路（塗りスタイルのみ切替）
    // 凡例の動的最大値更新（choroが計算した後に呼ぶ）
    updateLegend();
    _updateLegendVisibility(); // currentView/indexに応じて凡例の表示/非表示を同期（初期表示も含む）
    updateHeaderBadges();
  }
  update();
  // 初期表示を埼玉県全域にフィット（サイドバー幅考慮）
  const _fitSaitama = () => {
    if (window.__deepLinkView) return;   // ?team= / ?ll= で開いた場合は指定位置を優先（上書きしない）
    const sidebarW = !isMobile() ? 280 : 0;
    map.fitBounds(SAITAMA_BOUNDS, {
      left: sidebarW + 10, top: 10, right: 10, bottom: 10
    });
  };
  setTimeout(_fitSaitama, 300);
  google.maps.event.addListenerOnce(map, 'idle', _fitSaitama);
  // ── CONTROLS ──
  // ── 凡例 動的更新 ──────────────────────────────────
  function updateLegend() {
    // コロプレス凡例の最大値ラベルを動的更新
    const maxAbs = _choroMaxCache || 1;
    const maxRate = _choroRateMaxCache || 1;
    // 「少 / 多」ラベルは変わらないが、最大値を注記として表示
    const choroSec = document.getElementById('leg-choro');
    if (choroSec) {
      let note = choroSec.querySelector('[data-choro-note]');
      if (!note) {
        note = document.createElement('div');
        note.setAttribute('data-choro-note','1');
        note.style.cssText = 'font-size:9px;color:#999;margin-top:4px;';
        choroSec.appendChild(note);
      }
      note.textContent = `最大: ${Math.round(maxAbs).toLocaleString()}人（現在の表示条件）`;
    }
    const rateSec = document.getElementById('leg-rate');
    if (rateSec) {
      let note = rateSec.querySelector('[data-rate-note]');
      if (!note) {
        note = document.createElement('div');
        note.setAttribute('data-rate-note','1');
        note.style.cssText = 'font-size:9px;color:#999;margin-top:4px;';
        rateSec.appendChild(note);
      }
      note.textContent = `最大: ${maxRate.toFixed(1)}%（現在の表示条件）`;
    }
  }
  // ═══════════════════════════════════════
  // URL状態保存・復元
  // ═══════════════════════════════════════

  // ═══════════════════════════════════════
  // 表示エリア絞り込み
  // ═══════════════════════════════════════
  function _syncFabArea() {
    const aBtn = document.getElementById('mfi-area');
    const clr  = document.getElementById('mfi-area-clear');
    if (aBtn) aBtn.classList.toggle('active', areaFilterActive);
    if (clr)  clr.style.display = areaFilterActive ? '' : 'none';
  }

  window.toggleAreaFilter = function(){
    areaFilterActive = !areaFilterActive;
    const btn = document.getElementById('btn-area-filter');
    const clearBtn = document.getElementById('btn-area-filter-clear');
    if (btn) btn.classList.toggle('active', areaFilterActive);
    if (clearBtn) clearBtn.classList.toggle('show', areaFilterActive);
    _syncFabArea();
    update();
    _pushState();
  };

  window.clearAreaFilter = function(){
    areaFilterActive = false;
    const btn = document.getElementById('btn-area-filter');
    const clearBtn = document.getElementById('btn-area-filter-clear');
    if (btn) btn.classList.remove('active');
    if (clearBtn) clearBtn.classList.remove('show');
    _syncFabArea();
    update();
    _pushState();
    if (window.Toast) Toast.show('表示範囲の絞込を解除しました', { type: 'success' });
  };

  // ── チームロゴ アップロード（Cloudinary 無署名・無料。カード未登録のため課金なし） ──
  function _teamUploadCloudinary(file){
    const cfg = window.APP_CONFIG || {};
    if (!cfg.CLOUDINARY_CLOUD || !cfg.CLOUDINARY_PRESET) return Promise.reject(new Error('Cloudinary未設定'));
    const fd = new FormData();
    fd.append('file', file);
    fd.append('upload_preset', cfg.CLOUDINARY_PRESET);
    fd.append('folder', 'team-logos');
    return fetch('https://api.cloudinary.com/v1_1/' + cfg.CLOUDINARY_CLOUD + '/image/upload', { method:'POST', body:fd })
      .then(r => r.json())
      .then(j => { if (j.secure_url) return j.secure_url; throw new Error(j.error ? j.error.message : 'upload failed'); });
  }
  function _cldThumb(url, w){ if(!url || String(url).indexOf('/upload/')<0) return url||''; return String(url).replace('/upload/', '/upload/w_'+(w||200)+',h_'+(w||200)+',c_fill,q_auto,f_auto/'); }

  // ロゴ任意添付ダイアログ → フォームを開く。TEAM_FORM_ENTRY_LOGO 未設定なら従来どおり直接開く（安全）
  function openTeamForm(baseUrl){
    const cfg = window.APP_CONFIG || {};
    const logoEntry = cfg.TEAM_FORM_ENTRY_LOGO || '';
    if (!logoEntry) { window.open(baseUrl, '_blank', 'noopener'); return; }
    let logoUrl = '';
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:6000;background:rgba(10,22,40,.55);display:flex;align-items:center;justify-content:center;padding:18px';
    ov.innerHTML =
      '<div style="background:#fff;border-radius:16px;max-width:360px;width:100%;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.3);font-family:inherit">'
      + '<div style="font-size:16px;font-weight:700;color:#1b2842;margin-bottom:4px">チームロゴを追加（任意）</div>'
      + '<div style="font-size:12px;color:#5b6678;line-height:1.55;margin-bottom:14px">承認後、地図のポップアップに表示されます。なくても送信できます。</div>'
      + '<div class="tld-prev" style="display:none;justify-content:center;margin-bottom:12px"></div>'
      + '<button class="tld-pick" type="button" style="width:100%;padding:11px;border:1.5px dashed #c4ccd8;border-radius:10px;background:#f4f6f9;color:#1b2842;font-weight:700;font-size:14px;cursor:pointer;font-family:inherit;display:flex;align-items:center;justify-content:center;gap:6px"><span class="msi" style="font-size:18px">add_photo_alternate</span>ロゴ画像を選ぶ</button>'
      + '<input class="tld-file" type="file" accept="image/*" style="display:none">'
      + '<div style="display:flex;gap:10px;margin-top:14px">'
      +   '<button class="tld-skip" type="button" style="flex:1;padding:11px;border:1.5px solid #d4dae3;border-radius:10px;background:#fff;color:#5b6678;font-weight:700;font-size:14px;cursor:pointer;font-family:inherit">ロゴなしで進む</button>'
      +   '<button class="tld-go" type="button" style="flex:1;padding:11px;border:none;border-radius:10px;background:#1b2842;color:#fff;font-weight:700;font-size:14px;cursor:pointer;font-family:inherit;display:none">ロゴ付きで進む</button>'
      + '</div></div>';
    document.body.appendChild(ov);
    const q = s => ov.querySelector(s);
    const close = () => { try{ ov.remove(); }catch(e){} };
    const go = (withLogo) => {
      let u = baseUrl;
      if (withLogo && logoUrl) u += (u.indexOf('?')>=0?'&':'?') + logoEntry + '=' + encodeURIComponent(logoUrl);
      window.open(u, '_blank', 'noopener');
      close();
    };
    q('.tld-pick').onclick = () => q('.tld-file').click();
    q('.tld-skip').onclick = () => go(false);
    q('.tld-go').onclick   = () => go(true);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    q('.tld-file').onchange = async () => {
      const f = (q('.tld-file').files||[])[0];
      q('.tld-file').value = '';
      if (!f) return;
      if (f.size > 10*1024*1024) { if(window.Toast) Toast.show('10MBを超える画像は使えません', {type:'error'}); return; }
      const pick = q('.tld-pick');
      pick.disabled = true;
      pick.innerHTML = '<span class="msi" style="font-size:18px">hourglass_top</span>アップロード中…';
      try {
        logoUrl = await _teamUploadCloudinary(f);
        const prev = q('.tld-prev');
        prev.style.display = 'flex';
        prev.innerHTML = '<img src="'+_cldThumb(logoUrl,120)+'" style="width:84px;height:84px;object-fit:cover;border-radius:12px;border:1px solid #e3e8ef">';
        pick.innerHTML = '<span class="msi" style="font-size:18px">check_circle</span>ロゴを選び直す';
        pick.disabled = false;
        q('.tld-go').style.display = '';
      } catch(e) {
        if (window.Toast) Toast.show('ロゴのアップロードに失敗しました', {type:'error'});
        pick.innerHTML = '<span class="msi" style="font-size:18px">add_photo_alternate</span>ロゴ画像を選ぶ';
        pick.disabled = false;
      }
    };
  }

  // チーム情報修正の提案フォームを開く（GoogleフォームURLが設定されていればプリフィルで開く）
  window.reportTeamInfo = function(teamName, city, lat, lng) {
    try {
      if (window.Analytics) window.Analytics.infoMissingReport('team:' + (teamName || 'unknown'), 'team_report_form');
      const cfg = window.APP_CONFIG || {};
      const formUrl = cfg.TEAM_INFO_FORM_URL || '';
      if (formUrl) {
        // Google フォームの場合は ?usp=pp_url 形式
        const sep = formUrl.includes('?') ? '&' : '?';
        const add = (entry, val) => { if (entry && val !== undefined && val !== null && val !== '') url += '&' + entry + '=' + encodeURIComponent(val); };
        // entry.1520807350 = チーム名フィールド（既定）。種別=修正・市区町村・座標もプリフィル
        const eName = cfg.TEAM_FORM_ENTRY_NAME || 'entry.1520807350';
        let url = formUrl + sep + 'usp=pp_url';
        add(eName, teamName || '');
        // チーム名がある＝既存チームからの修正提案。種別=修正をプリフィル（汎用ボタンからは種別を固定しない）
        if (teamName) add(cfg.TEAM_FORM_ENTRY_TYPE, cfg.TEAM_FORM_TYPE_EDIT || '修正');
        add(cfg.TEAM_FORM_ENTRY_CITY, city || '');
        add(cfg.TEAM_FORM_ENTRY_LAT, (lat && parseFloat(lat)) ? lat : '');
        add(cfg.TEAM_FORM_ENTRY_LNG, (lng && parseFloat(lng)) ? lng : '');
        // 特定チームからの修正提案はロゴ添付ダイアログを挟む。汎用（チーム名なし）は直接開く
        if (teamName) openTeamForm(url); else window.open(url, '_blank', 'noopener');
      } else {
        // フォーム未設定時はお問い合わせページにフォールバック
        const fallback = cfg.CONTACT_URL || 'https://www.saitamabaseball.com/contact-8';
        window.open(fallback, '_blank', 'noopener');
        if (window.Toast) Toast.show('お問い合わせページへ移動します（' + (teamName || '') + '）', { duration: 3000 });
      }
    } catch(e) { console.warn('reportTeamInfo', e); }
  };

  // 「このマップにないチームを追加」: 地図をタップして活動場所の位置を選び、種別=新規でフォームを開く
  window.addNewTeam = function() {
    try {
      const cfg = window.APP_CONFIG || {};
      const formUrl = cfg.TEAM_INFO_FORM_URL || '';
      const openForm = (lat, lng) => {
        if (!formUrl) { window.open(cfg.CONTACT_URL || 'https://www.saitamabaseball.com/contact-8', '_blank', 'noopener'); return; }
        const sep = formUrl.includes('?') ? '&' : '?';
        let url = formUrl + sep + 'usp=pp_url';
        const add = (e, v) => { if (e && v !== undefined && v !== null && v !== '') url += '&' + e + '=' + encodeURIComponent(v); };
        add(cfg.TEAM_FORM_ENTRY_TYPE, cfg.TEAM_FORM_TYPE_NEW || '新規');
        add(cfg.TEAM_FORM_ENTRY_LAT, lat || '');
        add(cfg.TEAM_FORM_ENTRY_LNG, lng || '');
        openTeamForm(url);
      };
      if (window.Analytics) { try { window.Analytics.infoMissingReport('team:new', 'team_add_form'); } catch(e){} }
      let done = false;
      const banner = document.createElement('div');
      banner.id = 'team-pick-banner';
      banner.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:6000;background:#1b2842;color:#fff;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px;display:flex;align-items:center;gap:10px;font-family:inherit;font-size:14px;box-shadow:0 2px 10px rgba(0,0,0,.25)';
      banner.innerHTML = '<span class="msi" style="font-size:20px;flex-shrink:0">add_location_alt</span><span style="flex:1;line-height:1.35"><b>活動場所を地図でタップ</b><br><span style="font-size:12px;opacity:.85">新しいチームを追加します（グラウンド等の場所を選んでください）</span></span><button type="button" class="tpb-cancel" style="flex-shrink:0;align-self:center;background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:8px;padding:7px 13px;font-weight:700;cursor:pointer;font-family:inherit;font-size:13px">キャンセル</button>';
      const cleanup = () => {
        _teamPickActive = null;
        try { google.maps.event.removeListener(lis); } catch(e){}
        try { document.removeEventListener('keydown', onEsc); } catch(e){}
        try { map.setOptions({ draggableCursor: null }); } catch(e){}
        try { banner.remove(); } catch(e){}
        try { update(); } catch(e){}
        try { if (window.renderTeamPins) window.renderTeamPins(); } catch(e){}
      };
      const finish = (lat, lng) => { if (done) return; done = true; cleanup(); openForm(lat, lng); };
      const cancel = () => { if (done) return; done = true; cleanup(); if (window.Toast) Toast.show('チーム追加をキャンセルしました', { duration: 2000 }); };
      const onEsc = (e) => { if (e.key === 'Escape') cancel(); };
      // 選択中は市区町村・ピンのポップアップを抑止し、タップを座標確定に振り替える
      _teamPickActive = (latLng) => finish(latLng.lat().toFixed(6), latLng.lng().toFixed(6));
      // 選択中は地図をクリーンに（色分け・バブル・透明レイヤー・ピンを隠す）
      try { if (choroLayer) choroLayer.setMap(null); } catch(e){}
      try { if (popupLayer) popupLayer.setMap(null); } catch(e){}
      try { removeBubble(); } catch(e){}
      try { _clusterMarkers.forEach(m => { m.map = null; }); _clusterMarkers = []; } catch(e){}
      try { map.setOptions({ draggableCursor: 'crosshair' }); } catch(e){}
      const lis = map.addListener('click', (e) => { finish(e.latLng.lat().toFixed(6), e.latLng.lng().toFixed(6)); });
      document.addEventListener('keydown', onEsc);
      document.body.appendChild(banner);
      banner.querySelector('.tpb-cancel').addEventListener('click', cancel);
    } catch (e) { console.warn('addNewTeam', e); }
  };

  // 現在の表示状態をクリップボードにコピー（共有用）
  window.shareCurrentView = function() {
    try {
      // 最新の状態をURLに反映してから取得
      _pushState();
      const url = window.location.href;
      const useNative = navigator.share && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (useNative) {
        navigator.share({
          title: '埼玉県野球チームマップ',
          text: '埼玉県の野球チーム分布を表示しています',
          url: url
        }).catch(() => {
          // キャンセル時など → クリップボードコピーにフォールバック
          _copyToClipboard(url);
        });
      } else {
        _copyToClipboard(url);
      }
    } catch(e) { console.warn('share', e); }
  };
  function _copyToClipboard(text) {
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position='fixed'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch(e) {}
      document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => { if (window.Toast) Toast.show('共有リンクをコピーしました', { type: 'success' }); },
        () => { fallback(); if (window.Toast) Toast.show('共有リンクをコピーしました', { type: 'success' }); }
      );
    } else {
      fallback();
      if (window.Toast) Toast.show('共有リンクをコピーしました', { type: 'success' });
    }
  }

  // すべての絞込をリセット（空状態カードから呼ばれる）
  window.clearAllFilters = function() {
    try {
      // 性別フィルター
      currentGender = 'all';
      document.querySelectorAll('.gender-btn').forEach(b => b.classList.toggle('on', b.dataset.gender === 'all'));
      // 市町村絞込
      if (typeof window.clearCityFilter === 'function') window.clearCityFilter();
      // エリア絞込
      areaFilterActive = false;
      document.getElementById('btn-area-filter')?.classList.remove('active');
      document.getElementById('btn-area-filter-clear')?.classList.remove('show');
      _syncFabArea && _syncFabArea();
      // タブを全件に
      if (typeof window.setTlpTab === 'function') window.setTlpTab('all');
      // 検索キーワード
      const ts = document.getElementById('tlp-search-input');
      if (ts) ts.value = '';
      const hs = document.getElementById('hdr-search-input');
      if (hs) hs.value = '';
      update();
      _pushState && _pushState();
      if (window.Toast) Toast.show('絞込をリセットしました', { type: 'success' });
    } catch(e) { console.warn('clearAllFilters', e); }
  };

  // 地図移動時にエリアフィルター中なら再描画
  // ポップアップがパネルに隠れないよう自動パン
  // ポップアップ連動：ズーム・再表示なしで絞り込みだけ行う
  // ── ヘッダーチーム名検索 ─────────────────────────────
  const CAT_COLOR_MAP = {elem:'#3b82f6',jhs:'#059669',hs:'#d97706',univ:'#7c3aed',club:'#dc2626',independent:'#64748b'};
  // U3: 日本語あいまい一致用の正規化（全角/半角・カタカナ/ひらがな・記号差を吸収）
  function _normJP(s){
    return (s||'').normalize('NFKC').toLowerCase()
      .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
      .replace(/[\s　・･_\-‐－—~〜/／()（）「」『』.,、。]/g, '');
  }
  function _jpInc(hay, needle){ return _normJP(hay).includes(_normJP(needle)); }
  function _jpStarts(hay, needle){ return _normJP(hay).startsWith(_normJP(needle)); }
  let _hdrMatches = [];
  window.onHdrSearch = function(val) {
    const q = val.trim();
    const clearBtn = document.getElementById('hdr-search-clear');
    const dd = document.getElementById('hdr-search-dropdown');
    clearBtn.classList.toggle('show', q.length > 0);
    if (!q) { dd.classList.remove('show'); dd.innerHTML=''; _hdrMatches=[]; return; }
    // チーム名・市町村名で前方一致→部分一致の順でソート
    _hdrMatches = teamData
      .filter(t => _jpInc(t.name, q) || _jpInc(t.city, q))
      .sort((a,b) => {
        const aStart = _jpStarts(a.name, q) ? 0 : 1;
        const bStart = _jpStarts(b.name, q) ? 0 : 1;
        return aStart - bStart || a.name.localeCompare(b.name,'ja');
      })
      .slice(0, 30);
    let html = '';
    if (_hdrMatches.length) {
      html = _hdrMatches.map((t,i) =>
        `<div class="hdr-sd-item" onclick="window.hdrSearchJump(${i})">
          <div class="hdr-sd-dot" style="background:${CAT_COLOR_MAP[t.cat]||'#888'};"></div>
          <div class="hdr-sd-name">${_escHtml(t.name)}</div>
          <div class="hdr-sd-city">${_escHtml(t.city)}</div>
        </div>`
      ).join('');
    }
    // 住所検索オプション（2文字以上で常に表示）
    if (q.length >= 2) {
      html += `<div class="hdr-sd-addr" id="hdr-addr-btn" onclick="window.searchByAddress()">
        <span class="addr-icon msi" style="font-size:16px">place</span>
        <span class="addr-text">
          「<strong>${_escHtml(q)}</strong>」の住所で近くのチームを検索
          <span class="addr-sub">Enterキーでも検索できます</span>
        </span>
      </div>`;
    }
    if (!html) {
      html = '<div class="hdr-sd-empty">見つかりません</div>';
    }
    dd.innerHTML = html;
    dd.classList.add('show');
  };

  // Enterキー: チームマッチがあれば最初のチームへ、なければ住所検索
  window.hdrSearchEnter = function() {
    if (_hdrMatches.length > 0) {
      window.hdrSearchJump(0);
    } else {
      window.searchByAddress();
    }
  };

  // ── 住所ジオコーディング（Nominatim + GSI フォールバック）──
  const NOMINATIM_API = 'https://nominatim.openstreetmap.org/search?format=json&countrycodes=jp&limit=3&q=';

  async function _geocodeAddress(query) {
    // 1) Nominatim (OpenStreetMap) を試行
    try {
      const nRes = await fetch(NOMINATIM_API + encodeURIComponent(query + ' 埼玉県'), {
        headers: { 'Accept-Language': 'ja' }
      });
      if (nRes.ok) {
        const nData = await nRes.json();
        if (nData && nData.length > 0) {
          return [parseFloat(nData[0].lat), parseFloat(nData[0].lon)];
        }
      }
      // 「埼玉県」なしで再試行
      const nRes2 = await fetch(NOMINATIM_API + encodeURIComponent(query), {
        headers: { 'Accept-Language': 'ja' }
      });
      if (nRes2.ok) {
        const nData2 = await nRes2.json();
        if (nData2 && nData2.length > 0) {
          return [parseFloat(nData2[0].lat), parseFloat(nData2[0].lon)];
        }
      }
    } catch(e) { console.warn('Nominatim failed:', e.message); }

    // 2) GSI (国土地理院) フォールバック
    try {
      const gRes = await fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(query + ' 埼玉'));
      if (gRes.ok) {
        const gData = await gRes.json();
        if (gData && gData.length > 0) {
          const [lng, lat] = gData[0].geometry.coordinates;
          return [lat, lng];
        }
      }
    } catch(e) { console.warn('GSI fallback failed:', e.message); }

    return null;
  }

  window.searchByAddress = async function() {
    const q = (document.getElementById('hdr-search-input').value || '').trim();
    if (!q) return;
    const dd = document.getElementById('hdr-search-dropdown');
    const addrBtn = document.getElementById('hdr-addr-btn');
    if (addrBtn) { addrBtn.classList.add('loading'); addrBtn.querySelector('.addr-text').innerHTML = '<span class="msi" style="font-size:13px;vertical-align:-2px">refresh</span> 「' + q + '」を検索中...'; }

    try {
      const coords = await _geocodeAddress(q);
      dd.classList.remove('show');
      if (coords) {
        _cachedUserLoc = { lat: coords[0], lng: coords[1], _ts: Date.now() };
        _doNearbySearch(coords[0], coords[1], false);
      } else {
        if (addrBtn) {
          addrBtn.classList.remove('loading');
          addrBtn.querySelector('.addr-text').innerHTML = '<span class="msi" style="font-size:13px;vertical-align:-2px;color:#dc2626">error</span> 住所が見つかりませんでした。もう少し詳しく入力してください。';
          dd.classList.add('show');
          setTimeout(() => { dd.classList.remove('show'); }, 3000);
        }
      }
    } catch(e) {
      console.error('Address geocode error:', e);
      if (addrBtn) {
        addrBtn.classList.remove('loading');
        addrBtn.querySelector('.addr-text').innerHTML = '<span class="msi" style="font-size:13px;vertical-align:-2px;color:#dc2626">error</span> 検索に失敗しました';
        setTimeout(() => { dd.classList.remove('show'); }, 2000);
      }
    }
  };
  window.hdrSearchJump = function(idx) {
    const t = _hdrMatches[idx];
    if (!t) return;
    document.getElementById('hdr-search-input').value = t.name;
    document.getElementById('hdr-search-dropdown').classList.remove('show');
    document.getElementById('hdr-search-clear').classList.add('show');

    // サイドバー検索にも反映してチームリストをフィルタリング
    const sideSearch = document.getElementById('team-search');
    if (sideSearch) {
      sideSearch.value = t.name;
      const sideBtn = document.getElementById('search-clear');
      if (sideBtn) sideBtn.classList.add('show');
    }
    renderTeamPins(); // フィルター適用

    // チームリストパネルを開く
    if (!teamListOpen) window.toggleTeamList();

    // 小学生チームはピンにジャンプ
    if (t.cat === 'elem') {
      // ピンのマーカーを名前で検索（座標ずれを考慮）
      const _findAndOpenPin = () => {
        let found = false;
        teamPinLayers.forEach(marker => {
          if (marker._teamName === t.name) {
            map.setCenter(marker.position); map.setZoom(15);
            setTimeout(() => {
              const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
              _iw.open({map, anchor: marker});
            }, 300);
            found = true;
          }
        });
        return found;
      };
      if (!showPins) { showPins=true; const cb=document.getElementById('chk-pins'); if(cb) cb.checked=true; renderTeamPins(); }
      // 活動場所座標を優先
      const _pc = (t.place && t.place!=='-') ? PLACE_COORDS[t.place] : null;
      const _lat = _pc ? _pc[0] : t.lat;
      const _lng = _pc ? _pc[1] : t.lng;
      if (_lat && _lng) {
        map.setCenter({lat:_lat, lng:_lng}); map.setZoom(16);
        setTimeout(_findAndOpenPin, 500);
      }
    } else {
      // その他カテゴリは市町村にズーム＋ポップアップ表示
      const cityEntry = (useWardView?[...wardData,...cityData.filter(x=>x.city!=='さいたま市')]:cityData)
        .find(x=>x.city===t.city);
      if (cityEntry) {
        map.setCenter({lat:cityEntry.lat, lng:cityEntry.lng}); map.setZoom(13);
        // チーム情報のポップアップを表示
        setTimeout(() => {
          const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
          _iw.setPosition(new google.maps.LatLng(cityEntry.lat, cityEntry.lng));
          _iw.open(map);
          _panForPopup();
        }, 400);
      }
    }

    // モバイルではサイドバーを閉じる
    if (isMobile()) {
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('backdrop');
      const hb = document.getElementById('hbg');
      if (sb) sb.style.transform = 'translateX(100%)';
      if (bd) bd.classList.remove('show');
      if (hb) hb.classList.remove('open');
    }
  };
  window.clearHdrSearch = function() {
    document.getElementById('hdr-search-input').value = '';
    document.getElementById('hdr-search-dropdown').classList.remove('show');
    document.getElementById('hdr-search-clear').classList.remove('show');
    _hdrMatches = [];
    // サイドバー検索もクリア
    const sideSearch = document.getElementById('team-search');
    if (sideSearch && sideSearch.value) {
      sideSearch.value = '';
      const sideBtn = document.getElementById('search-clear');
      if (sideBtn) sideBtn.classList.remove('show');
      filterTeamPins();
    }
  };
  // ドロップダウン外クリックで閉じる
  document.addEventListener('click', e => {
    const wrap = document.getElementById('hdr-search-wrap');
    if (wrap && !wrap.contains(e.target)) {
      document.getElementById('hdr-search-dropdown').classList.remove('show');
    }
  });

  // ── チームリスト内 検索→地図ジャンプ ──────────────────
  let _tlpMatches = [];
  window.onTlpSearch = function(val) {
    const q = val.trim();
    const clearBtn = document.getElementById('tlp-search-clear-btn');
    const dd = document.getElementById('tlp-search-dd');
    clearBtn.classList.toggle('show', q.length > 0);
    if (!q) { dd.classList.remove('show'); dd.innerHTML=''; _tlpMatches=[]; return; }
    _tlpMatches = teamData
      .filter(t => _jpInc(t.name, q) || _jpInc(t.city, q))
      .sort((a,b) => {
        const aS = _jpStarts(a.name, q) ? 0 : 1;
        const bS = _jpStarts(b.name, q) ? 0 : 1;
        return aS - bS || a.name.localeCompare(b.name,'ja');
      })
      .slice(0, 25);
    if (!_tlpMatches.length) {
      dd.innerHTML = '<div style="padding:10px;text-align:center;color:#9ab0c8;font-size:11px;">見つかりません</div>';
    } else {
      const CAT_CM = {elem:'#3b82f6',jhs:'#059669',hs:'#d97706',univ:'#7c3aed',club:'#dc2626',independent:'#64748b'};
      const CAT_JM = {elem:'小',jhs:'中',hs:'高',univ:'大',club:'企',independent:'独'};
      dd.innerHTML = _tlpMatches.map((t,i) =>
        `<div class="tlp-sd-item" onclick="window.tlpSearchJump(${i})">
          <div class="tlp-sd-dot" style="background:${CAT_CM[t.cat]||'#888'};"></div>
          <div class="tlp-sd-name">${t.name}</div>
          <div class="tlp-sd-meta">${t.city}・${CAT_JM[t.cat]||''}</div>
        </div>`
      ).join('');
    }
    dd.classList.add('show');
  };
  window.tlpSearchJump = function(idx) {
    const t = _tlpMatches[idx];
    if (!t) return;
    document.getElementById('tlp-search-input').value = t.name;
    document.getElementById('tlp-search-dd').classList.remove('show');
    document.getElementById('tlp-search-clear-btn').classList.add('show');
    if (t.cat === 'elem') {
      if (!showPins) { showPins=true; const cb=document.getElementById('chk-pins'); if(cb) cb.checked=true; renderTeamPins(); }
      const _pc = (t.place && t.place!=='-') ? PLACE_COORDS[t.place] : null;
      const _lat = _pc ? _pc[0] : t.lat;
      const _lng = _pc ? _pc[1] : t.lng;
      if (_lat && _lng) {
        map.setCenter({lat:_lat, lng:_lng}); map.setZoom(16);
        if (isMobile()) window.closeTeamList();
        setTimeout(() => {
          teamPinLayers.forEach(marker => {
            if (marker._teamName === t.name) {
              map.setCenter(marker.position); map.setZoom(15);
              setTimeout(() => {
                const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
                _iw.open({map, anchor: marker});
              }, 300);
            }
          });
        }, 500);
      }
    } else {
      // 非小学生カテゴリ：市町村にズーム＋チーム情報ポップアップ表示
      const ce = (useWardView?[...wardData,...cityData.filter(x=>x.city!=='さいたま市')]:cityData).find(x=>x.city===t.city);
      if (ce) {
        map.setCenter({lat:ce.lat, lng:ce.lng}); map.setZoom(13);
        setTimeout(() => {
          const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
          _iw.setPosition(new google.maps.LatLng(ce.lat, ce.lng));
          _iw.open(map);
          _panForPopup();
        }, 400);
      }
    }
  };
  window.clearTlpSearch = function() {
    document.getElementById('tlp-search-input').value = '';
    document.getElementById('tlp-search-dd').classList.remove('show');
    document.getElementById('tlp-search-clear-btn').classList.remove('show');
    _tlpMatches = [];
  };
  document.addEventListener('click', e => {
    const row = document.getElementById('tlp-search-row');
    if (row && !row.contains(e.target)) {
      const dd = document.getElementById('tlp-search-dd');
      if (dd) dd.classList.remove('show');
    }
  });

  function _filterCityOnly(cityName) {
    selectedCity    = cityName || null;
    selectedCityCat = null;
    const bar = document.getElementById('city-filter-bar');
    if (selectedCity) {
      const count = teamData.filter(t => _cityMatch(t.city, selectedCity)).length;
      document.getElementById('city-filter-name').innerHTML = '<span class="msi" style="font-size:14px;vertical-align:-2px">place</span> ' + selectedCity;
      document.getElementById('city-filter-count').textContent = count + 'チーム';
      bar.classList.add('show');
      if (!teamListOpen) window.toggleTeamList();
    } else {
      bar.classList.remove('show');
      if (teamListOpen) window.closeTeamList();
    }
    const sel = document.getElementById('city-select');
    if (sel) sel.value = selectedCity || '';
    if (!selectedCity && typeof window.setTlpTab === 'function') window.setTlpTab('all');
    renderTeamPins();
  }

  function _panForPopup() {
    // Google Maps InfoWindow では自動パンされるため最小限の実装
    _shrinkListForPopup();
  }

  // ポップアップ下端に合わせてリストパネルを縮める
  function _shrinkListForPopup() {
    if (!teamListOpen) return;
    const iwEl = document.querySelector('.gm-style-iw');
    if (!iwEl) return;
    const tlpPanel = document.getElementById('team-list-panel');
    if (!tlpPanel) return;
    const popRect = iwEl.getBoundingClientRect();
    const needed = popRect.bottom + 16;
    const tlpRect = tlpPanel.getBoundingClientRect();
    if (needed > tlpRect.top) {
      const mapContainer = document.getElementById('map-container');
      const headerH = document.getElementById('header').offsetHeight || 48;
      const isMob = isMobile();
      const bnavH = isMob ? 56 : 0;
      const availH = window.innerHeight - headerH - bnavH;
      const newPanelH = window.innerHeight - needed - bnavH;
      const minPanelH = 80;
      const clampedH = Math.max(newPanelH, minPanelH);
      tlpPanel.style.height = clampedH + 'px';
      tlpPanel.style.maxHeight = clampedH + 'px';
      mapContainer.style.height = (availH - clampedH) + 'px';
    }
  }

  // ── ローディング非表示 ──────────────────────────────────
  google.maps.event.addListenerOnce(map, 'tilesloaded', function() {
    setTimeout(function() {
      var ov = document.getElementById('loading-overlay');
      if (ov) {
        ov.classList.add('fade-out');
        setTimeout(function() { ov.classList.add('hidden'); }, 520);
      }
    }, 600);
  });

  google.maps.event.addListener(map, 'idle', function(){
    if(areaFilterActive) update();
    // アナリティクス: 地図移動完了でズーム＋中心座標を記録
    if (window.Analytics) {
      const c = map.getCenter();
      window.Analytics.mapZoom(map.getZoom(), c ? {lat: c.lat(), lng: c.lng()} : null);
    }
  });
  let _zoomDebounceTimer = null;
  map.addListener('zoom_changed', function() {
    clearTimeout(_zoomDebounceTimer);
    _zoomDebounceTimer = setTimeout(() => {
      if (showPins && _pinDataCache.length > 0) _drawPinsByZoom(map.getZoom());
    }, 120);
  });

  function _pushState(){
    const state = {
      view:   currentView,
      idx:    currentIndex,
      rcat:   currentRateCat,
      gender: currentGender,
      city:   selectedCity || '',
      area:   areaFilterActive ? '1' : '',
    };
    try {
      // URL のクエリパラメータにも書く（共有用）
      const url = new URL(window.location.href);
      const params = url.searchParams;
      // 既定値は省略してURL短縮
      const setOrDelete = (k, v, defaultVal) => {
        if (v && v !== defaultVal) params.set(k, v);
        else params.delete(k);
      };
      setOrDelete('view',   state.view,   'plain');
      setOrDelete('idx',    state.idx,    'abs');
      setOrDelete('rcat',   state.rcat,   'elem');
      setOrDelete('gender', state.gender, 'all');
      setOrDelete('city',   state.city,   '');
      setOrDelete('area',   state.area,   '');
      const newUrl = url.pathname + (params.toString() ? '?' + params.toString() : '') + url.hash;
      history.replaceState(state, '', newUrl);
    } catch(e) {
      // about:srcdoc など replaceState 不可の環境では history.state のみ更新
      try { history.replaceState(state, ''); } catch(e2) {}
    }
  }
  function _restoreState(){
    // URL クエリパラメータを最優先（共有リンク経由の復元）
    let state = null;
    try {
      const url = new URL(window.location.href);
      const params = url.searchParams;
      if (params.has('view') || params.has('idx') || params.has('rcat') || params.has('gender') || params.has('city') || params.has('area')) {
        state = {
          view:   params.get('view')   || '',
          idx:    params.get('idx')    || '',
          rcat:   params.get('rcat')   || '',
          gender: params.get('gender') || '',
          city:   params.get('city')   || '',
          area:   params.get('area')   || '',
        };
      }
    } catch(e) {}
    if (!state) state = history.state;
    if(!state) return;
    if(state.view)   window.setView(state.view);
    if(state.rcat && state.rcat!==currentRateCat) window.setRateCat(state.rcat);
    if(state.idx)    window.setIndex(state.idx);
    if(state.gender) window.setGender(state.gender);
    if(state.city)   window.applyCityFilter(state.city);
    if(state.area==='1') window.toggleAreaFilter();
  }
  window.setIndex=function(idx){
    if (window.Analytics) window.Analytics.filterChange('index', idx);
    currentIndex=idx;
    ['abs','rate'].forEach(x=>document.getElementById('idx-'+x).classList.remove('on'));
    document.getElementById('idx-'+idx).classList.add('on');
    const isRate = idx === 'rate';

    // 参加率時: 性別選択を非表示・全体にリセット
    const genderWrap = document.getElementById('gender-wrap');
    if (genderWrap) genderWrap.style.display = isRate ? 'none' : '';
    if (isRate && currentGender !== 'all') {
      window.setGender('all');
    }

    const sel = document.getElementById('rank-cat-select');

    // 参加率モード: カテゴリは小学生・中学生のみ有効、他はdisabled（分母データがあるのはこの2つ）
    if (sel) {
      Array.from(sel.options).forEach(opt => {
        const ok = RATE_CATS.includes(opt.value);
        opt.disabled = isRate && !ok;
        opt.style.color = (isRate && !ok) ? '#bbb' : '';
      });
    }
    // 参加率の対象（小学生／中学生）の切替ボタン・注記・ランキングのプルダウンを合わせる
    const rateCatWrap = document.getElementById('rate-cat-wrap');
    if (rateCatWrap) rateCatWrap.style.display = isRate ? '' : 'none';
    _syncRateCatUI();

    // 参加率モード: 男女ボタンをdisabled + 全体にリセット
    ['male','fem'].forEach(x => {
      const btn = document.getElementById('rgb-' + x);
      if (!btn) return;
      btn.disabled = isRate;
      btn.style.opacity = isRate ? '0.35' : '1';
      btn.style.cursor  = isRate ? 'not-allowed' : 'pointer';
    });
    if (isRate && currentRankGender !== 'all') {
      window._onRankGender('all');
    }

    document.getElementById('rate-note').style.display = idx==='rate'?'':'none';
    const rankRateNote = document.getElementById('rank-rate-note');
    if(rankRateNote) rankRateNote.style.display = idx==='rate' ? '' : 'none';
    _updateLegendVisibility();
    update();
    _pushState();
  };
  // 参加率の対象（小学生／中学生）を切り替える
  window.setRateCat=function(cat){
    if(!RATE_CATS.includes(cat)) return;
    if (window.Analytics) window.Analytics.filterChange('rate_cat', cat);
    currentRateCat=cat;
    _syncRateCatUI();
    update();
    _pushState();
  };
  function _syncRateCatUI(){
    RATE_CATS.forEach(c=>{
      const b=document.getElementById('rc-'+c);
      if(b) b.classList.toggle('on', c===currentRateCat);
    });
    // data-rate-cat を持つ注記・凡例タイトルは、対象カテゴリのものだけ見せる
    document.querySelectorAll('[data-rate-cat]').forEach(el=>{
      el.style.display = el.dataset.rateCat===currentRateCat ? '' : 'none';
    });
    if(currentIndex==='rate'){
      currentRankCat = currentRateCat;
      const sel = document.getElementById('rank-cat-select');
      if(sel) sel.value = currentRateCat;
    }
  }
  window.setView=function(mode){
    if (window.Analytics) window.Analytics.filterChange('view_style', mode);
    currentView=mode;
    document.querySelectorAll('.vbtn').forEach(b=>b.classList.remove('on'));
    document.getElementById('btn-'+mode).classList.add('on');
    _updateLegendVisibility();
    update();
    _pushState();
  };
  function _updateLegendVisibility(){
    const isRate  = currentIndex==='rate';
    const isPlain = currentView==='plain';
    // シンプル表示は濃淡なし → 競技者数/参加率の凡例は隠す
    document.getElementById('leg-choro').style.display = (!isPlain && !isRate) ? '' : 'none';
    document.getElementById('leg-rate').style.display  = (!isPlain &&  isRate) ? '' : 'none';
  }
  window.toggleCat=function(cat,btn){
    activeCats.has(cat)?activeCats.delete(cat):activeCats.add(cat);
    btn.classList.toggle('on');
    if (window.Analytics) window.Analytics.filterChange('category', cat + ':' + (activeCats.has(cat) ? 'on' : 'off'));
    update();
  };
  window.setGender=function(g){
    if (window.Analytics) window.Analytics.filterChange('gender', g);
    currentGender=g;
    ['all','male','fem'].forEach(x=>{
      const el=document.getElementById('gb-'+x);
      if(el) el.classList.remove('on');
    });
    const btnId = g==='female'?'fem':g;
    const el=document.getElementById('gb-'+btnId);
    if(el) el.classList.add('on');
    updateLegend();
    update();
    renderTeamPins();
    _pushState();
    if (window.Toast) {
      const lbl = g==='male'?'男子':g==='female'?'女子':'全体';
      Toast.show(`性別フィルター: ${lbl}`);
    }
  };
  window.toggleWard=function(v){useWardView=v;if(popupLayer){popupLayer.setMap(null);popupLayer=null;}initCitySelect();update();};
  
  // ═══════════════════════════════════════════════
  // チームデータ（ダミー10件 ── 実データに差し替え）
  // 列: name, cat, gender, city, lat, lng, address, days, contact, note
  // cat: elem / jhs / hs / univ / club
  // gender: male / female / mixed
  // ═══════════════════════════════════════════════
  // /* __TEAM_DATA_START__ */
    teamData = window.TEAM_DATA_RAW || [];
  // /* __TEAM_DATA_END__ */
  // CSVが揃ったらここを差し替えます。lat/lngがない場合は住所から変換対応。
  const CAT_COLOR={elem:'#3b82f6',jhs:'#059669',hs:'#d97706',univ:'#7c3aed',club:'#dc2626',independent:'#64748b'};
  const CAT_JP2  ={elem:'小学生',jhs:'中学生',hs:'高校生',univ:'大学生',club:'企業・クラブ',independent:'独立'};
  const GEN_JP   ={male:'男子',female:'女子',mixed:'混合'};
  const GEN_TAG  ={male:'tag-m',female:'tag-f',mixed:'tag-mix'};
  // ※ renderTeamPins()はbuildTeamList定義後に呼ぶ（後述）
  function makeTeamIconHTML(cat, gender, ball){
    const basecol = CAT_COLOR[cat] || '#888';

    // 性別による色: female=ピンク, mixed=紫, male/both=カテゴリ色
    let col = basecol;
    if (gender === 'female') col = '#e0448a';
    else if (gender === 'mixed') col = '#8844cc';

    // 内部マーク: female=♀, mixed=両丸（硬式の◇マークは廃止）
    let inner = '';
    if (gender === 'female') {
      inner = `<div style="
        width:7px;height:7px;border-radius:50%;
        background:rgba(255,255,255,0.9);
        position:absolute;top:6px;left:6px;
      "></div>`;
    } else if (gender === 'mixed') {
      inner = `<div style="
        width:5px;height:5px;border-radius:50%;
        background:rgba(255,255,255,0.85);
        position:absolute;top:5px;left:5px;
        box-shadow:4px 4px 0 rgba(255,255,255,0.7);
      "></div>`;
    }

    return `<div style="
      position:relative;
      width:30px;height:30px;
      background:linear-gradient(135deg,${col},${col}cc);
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      border:2.5px solid rgba(255,255,255,0.95);
      box-shadow:0 3px 10px rgba(0,0,0,0.35),0 1px 3px rgba(0,0,0,0.2);
      cursor:pointer;
      position:relative;
    ">${inner}<!-- タッチエリア拡大（モバイル時のみ有効、見た目に影響なし） -->
    <div style="position:absolute;top:-8px;left:-8px;width:44px;height:44px;border-radius:50%;background:transparent;"></div>
    </div>`;
  }
  // ユーザー投稿（承認済み差分）由来の値をHTMLへ差し込む前のエスケープ
  function _escHtml(v){
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  // チーム → 近くのキャッチボールできる公園。活動場所の実座標（PLACE_COORDS）があるチームだけ出す
  // （市中心の代表座標から「近く」を出すと別地域の公園を案内してしまうため）
  function _nearbyParksHtml(t){
    try {
      if (typeof parkData === 'undefined' || !t || !t.place) return '';
      const pc = window.PLACE_COORDS && window.PLACE_COORDS[t.place];
      if (!pc) return '';
      const km = (a, b, c, d) => {
        const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180;
        const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
      };
      const list = parkData.filter(p => p.catchball === true && p.lat && p.lng)
        .map(p => ({ p, d: km(pc[0], pc[1], p.lat, p.lng) }))
        .filter(x => x.d <= 3).sort((a, b) => a.d - b.d).slice(0, 2);
      if (!list.length) return '';
      const e = _escHtml;
      return `<div class="pu-parks" style="margin:8px 0 2px;padding:8px 10px;border-radius:9px;background:rgba(0,168,84,0.07);border:1px solid rgba(0,168,84,0.25)">
        <div style="font-size:11px;font-weight:700;color:#00854a;margin-bottom:4px;display:flex;align-items:center;gap:4px"><span class="msi" style="font-size:14px">park</span>近くのキャッチボールできる公園</div>
        ${list.map(x => `<a href="parks.html?park=${encodeURIComponent(x.p.name)}" data-xpark="${e(x.p.name)}" style="display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--ink);text-decoration:none;padding:3px 0"><span style="font-weight:600">${e(x.p.name)}</span><span style="color:var(--ink-3);white-space:nowrap">${x.d < 1 ? Math.round(x.d * 100) * 10 + 'm' : x.d.toFixed(1) + 'km'}</span></a>`).join('')}
      </div>`;
    } catch (err) { return ''; }
  }
  function teamPopupHTML(t){
    // 空欄判定: '-', '', null, undefined はすべて非表示
    // 空欄・システム内部メモは非表示
    const NOTE_EXCLUDE = new Set(['両方に登録','構成員未登録','学童(連盟)のみ','スポ少のみ']);
    const has = v => v && v !== '-' && String(v).trim() !== '';
    const e = _escHtml;
    const hasNote2 = has(t.note) && !NOTE_EXCLUDE.has(String(t.note).trim());
    const hasPlace  = has(t.place);
    const hasDays   = has(t.days);
    const hasNote   = hasNote2;
    const hasBall   = has(t.ball);
    const hasLeague = has(t.league);
    const hasAddr   = has(t.address);
    const hasContact= has(t.contact);
    const hasHp     = has(t.hp);
    const hasX      = has(t.x_url);
    const hasIg     = has(t.ig);
    const hasOther  = has(t.other_url);
    const hasOldUrl = !hasHp && has(t.url);
    const hasLogo   = has(t.logo);
    // SNSリンク群（アイコンは他セクションと統一: Material Symbols + ブランドSVG）
    const X_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
    const IG_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>';
    const snsLinks = [
      hasHp     ? `<a href="${e(t.hp)}"        target="_blank" rel="noopener" class="pu-sns-link pu-sns-hp" style="display:inline-flex;align-items:center;gap:4px"><span class="msi" style="font-size:14px">public</span>HP</a>` : '',
      hasX      ? `<a href="${e(t.x_url)}"     target="_blank" rel="noopener" class="pu-sns-link pu-sns-x"  style="display:inline-flex;align-items:center;gap:4px;color:#000">${X_SVG}X</a>` : '',
      hasIg     ? `<a href="${e(t.ig)}"        target="_blank" rel="noopener" class="pu-sns-link pu-sns-ig" style="display:inline-flex;align-items:center;gap:4px;color:#e1306c">${IG_SVG}Instagram</a>` : '',
      hasOther  ? `<a href="${e(t.other_url)}" target="_blank" rel="noopener" class="pu-sns-link pu-sns-other" style="display:inline-flex;align-items:center;gap:4px"><span class="msi" style="font-size:14px">link</span>Link</a>` : '',
      hasOldUrl ? `<a href="${e(t.url)}"       target="_blank" rel="noopener" class="pu-sns-link pu-sns-hp" style="display:inline-flex;align-items:center;gap:4px"><span class="msi" style="font-size:14px">public</span>HP</a>` : '',
    ].filter(Boolean).join('');
    // いちばん目立つボタン：公式サイト → Instagram → X → その他 の順で1つだけ
    const ctaTo = hasHp ? [t.hp, 'HP', '公式サイト'] : hasIg ? [t.ig, 'Instagram', 'Instagram'] : hasX ? [t.x_url, 'X', 'X'] : hasOther ? [t.other_url, 'Link', 'チームのページ'] : hasOldUrl ? [t.url, 'HP', '公式サイト'] : null;
    const ctaHtml = ctaTo
      ? `<a href="${e(ctaTo[0])}" target="_blank" rel="noopener" class="pu-cta" data-ext-link="1" data-cta-team="${e(t.name)}" title="${ctaTo[1]}"><span><b>見学・体験を問い合わせる</b><small>${ctaTo[2]}を開きます</small></span><span class="msi">arrow_forward</span></a>`
      : (hasContact ? '' : `<div class="pu-cta-none">連絡先はまだ載っていません。<a href="javascript:void(0)" data-team-name="${e(t.name)}" data-city="${e(t.city)}" data-lat="${t.lat||''}" data-lng="${t.lng||''}" onclick="window.reportTeamInfo && window.reportTeamInfo(this.dataset.teamName, this.dataset.city, this.dataset.lat, this.dataset.lng)">ご存じの方は教えてください</a></div>`);
    return `<div class="team-popup-wrap">
      <div class="pu-header">
        <div class="pu-header-icon">${hasLogo ? `<img src="${e(_cldThumb(t.logo,96))}" alt="${e(t.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block">` : `<span class="msi" style="font-size:18px">sports_baseball</span>`}</div>
        <div>
          <div class="pu-team-name">${window.JPPhrase ? window.JPPhrase.wrapHTML(t.name, e) : e(t.name)}</div>
          <div class="pu-team-loc" style="display:inline-flex;align-items:center;gap:3px"><span class="msi" style="font-size:13px">place</span>${e(t.city)}</div>
        </div>
      </div>
      <div class="team-popup-tags">
        <span class="pu-tag tag-${t.cat}">${CAT_JP2[t.cat]}</span>
        ${t.gender==='female'?`<span class="pu-tag tag-f">女子</span>`:''}
        ${t.gender==='mixed'?`<span class="pu-tag" style="background:#8844cc">混合</span>`:''}
        ${hasBall?`<span class="pu-tag" style="background:var(--ink-3)">${e(t.ball)}</span>`:''}
      </div>
      ${ctaHtml}
      ${(hasLeague||hasPlace||hasAddr||hasDays||hasContact)?`<div class="team-popup-rows">
        ${hasLeague  ? `<div class="team-popup-row"><span>所属</span><span>${e(t.league)}</span></div>` : ''}
        ${hasPlace   ? `<div class="team-popup-row"><span>活動場所</span><span>${e(t.place)}</span></div>` : ''}
        ${hasAddr    ? `<div class="team-popup-row"><span>住所</span><span>${e(t.address)}</span></div>` : ''}
        ${hasDays    ? `<div class="team-popup-row"><span>活動日</span><span>${e(t.days)}</span></div>` : ''}
        ${hasContact ? `<div class="team-popup-row"><span>連絡先</span><span>${e(t.contact)}</span></div>` : ''}
      </div>`:''}
      ${snsLinks ? `<div class="pu-sns-row">${snsLinks}</div>` : ''}
      ${hasNote  ? `<div class="team-popup-note">${e(t.note)}</div>` : ''}
      ${_nearbyParksHtml(t)}
      <div class="pu-foot">
        <a href="javascript:void(0)" class="pu-report" data-team-name="${e(t.name)}" data-city="${e(t.city)}" data-lat="${t.lat||''}" data-lng="${t.lng||''}" onclick="window.reportTeamInfo && window.reportTeamInfo(this.dataset.teamName, this.dataset.city, this.dataset.lat, this.dataset.lng)">
          <span class="msi" style="font-size:12px;vertical-align:-2px">edit_note</span>情報の修正を提案
        </a>
        <a href="/team-kit.html?team=${encodeURIComponent(t.name)}&tcity=${encodeURIComponent(t.city)}" class="pu-report pu-kit" data-kit-team="${e(t.name)}" data-kit-city="${e(t.city)}">
          <span class="msi" style="font-size:12px;vertical-align:-2px">qr_code_2</span>チームの方へ：QR・バッジ
        </a>
      </div>
      <button type="button" class="pu-close-bar" onclick="window.closeMapPopup()">閉じる</button>
    </div>`;
  }
  window.PLACE_COORDS = window.PLACE_COORDS || {};
  const PLACE_COORDS = window.PLACE_COORDS;
  Object.assign(PLACE_COORDS, {
    '入間市立新久小学校':[35.820526,139.363481],
    '入間市立藤沢北小学校':[35.826654,139.402558],
    '入間市立豊岡小学校':[35.838305,139.393893],
    '入間市立高倉小学校':[35.834833,139.378615],
    '入間市立黒須小学校第二グラウンド':[35.849972,139.386782],
    '所沢市立泉小学校':[35.783295,139.44813],
    '所沢市立美原小学校':[35.809239,139.462314],
    '西富小学校':[35.816763,139.443633],
    'in加須きずなスタジアム':[36.136834,139.608619],
    'さいたま市立三橋小学校':[35.903715,139.604859],
    'さいたま市立上落合小学校':[35.894028,139.625641],
    'さいたま市立下落合小学校':[35.890207,139.631412],
    'さいたま市立与野本町小学校':[35.883652,139.622824],
    'さいたま市立与野西北小学校':[35.887711,139.60794],
    'さいたま市立仲町小学校':[35.863938,139.640457],
    'さいたま市立北浦和小学校':[35.87737,139.648349],
    'さいたま市立向小学校':[35.857192,139.696005],
    'さいたま市立和土小学校':[35.926176,139.720684],
    'さいたま市立善前小学校':[35.853194,139.685949],
    'さいたま市立土合小学校':[35.857844,139.626776],
    'さいたま市立大宮東小学校':[35.913914,139.635668],
    'さいたま市立大東小学校':[35.883182,139.664595],
    'さいたま市立大砂土小学校':[35.93758,139.626921],
    'さいたま市立大砂土東小学校':[35.937472,139.646783],
    'さいたま市立大谷口小学校':[35.862487,139.683336],
    'さいたま市立大門小学校':[35.880727,139.733724],
    'さいたま市立宮前小学校':[35.922968,139.595003],
    'さいたま市立尾間木小学校':[35.869166,139.697003],
    'さいたま市立岩槻小学校':[35.953349,139.698736],
    'さいたま市立島小学校':[35.946794,139.651617],
    'さいたま市立常盤小学校':[35.868773,139.643152],
    'さいたま市立指扇小学校':[35.922828,139.573451],
    'さいたま市立新和小学校':[35.910936,139.732555],
    'さいたま市立春岡小学校':[35.949506,139.662106],
    'さいたま市立木崎小学校':[35.882823,139.653053],
    'さいたま市立本太小学校':[35.86541,139.657532],
    'さいたま市立東大成小学校':[35.92494,139.61888],
    'さいたま市立柏崎小学校':[35.933438,139.701655],
    'さいたま市立栄和小学校':[35.861751,139.617553],
    'さいたま市立桜木小学校':[35.903439,139.617291],
    'さいたま市立植水小学校':[35.894519,139.594969],
    'さいたま市立植竹小学校':[35.929805,139.626003],
    'さいたま市立沼影小学校':[35.839036,139.646004],
    'さいたま市立泰平小学校':[35.950043,139.626234],
    'さいたま市立浦和大里小学校':[35.84477,139.643629],
    'さいたま市立片柳小学校':[35.910706,139.670694],
    'さいたま市立神田小学校':[35.875104,139.607409],
    'さいたま市立芝原小学校':[35.881918,139.69157],
    'さいたま市立芝川小学校':[35.905139,139.644953],
    'さいたま市立西原小学校':[35.952706,139.683599],
    'さいたま市立西浦和小学校':[35.838261,139.630287],
    'さいたま市立谷田小学校':[35.856333,139.677921],
    'さいたま市立辻小学校':[35.833035,139.658297],
    'さいたま市立道祖土小学校':[35.874642,139.668814],
    'さいたま市立野田小学校':[35.900136,139.704031],
    'さいたま市立針ヶ谷小学校':[35.881888,139.64907],
    'さいたま市立鈴谷小学校':[35.87137,139.631391],
    'さいたま市立高砂小学校':[35.856519,139.656804],
    'さいたま市芝原小学校':[35.915835,139.656533],
    'ときがわ町立明覚小学校':[36.003305,139.276699],
    'ふじみ野市立上野台小学校':[35.878968,139.521222],
    'ふるさと広場':[36.123312,139.607866],
    'みずほグラウンド':[36.150219,139.38542],
    'グラウンド':[35.994983,139.087107],
    'メインに氷川小学校':[35.821315,139.802455],
    '三橋小学校':[35.903715,139.604859],
    '三芳町立藤久保小学校':[35.840778,139.530282],
    '三角広場':[35.804638,139.717584],
    '三郷市立前川小学校':[35.828534,139.877813],
    '三郷市立彦成小学校':[35.839466,139.846585],
    '三郷市立新和小学校':[35.819053,139.876686],
    '三郷市立瑞木小学校':[35.849605,139.870034],
    '三郷市立高州小学校':[35.788856,139.878628],
    '上尾市民球場':[35.977365,139.601955],
    '上尾市立今泉小学校':[35.962814,139.570703],
    '上尾市立原市南小学校':[35.959529,139.633619],
    '上尾市立原市小学校':[35.967213,139.624754],
    '上尾市立大石南小学校':[35.96904,139.553913],
    '上尾市立大石小学校':[35.975778,139.559454],
    '上尾市立富士見小学校':[35.970584,139.581238],
    '上尾市立平方小学校':[35.947083,139.557005],
    '上尾市立東小学校':[35.985583,139.595311],
    '上尾市立東町小学校':[35.974318,139.605465],
    '上尾市立瓦葺小学校':[35.959388,139.646949],
    '上里町立七本木小学校':[36.236666,139.137699],
    '上里町立神保原小学校':[36.261138,139.152061],
    '下鎌田小学校':[35.998701,139.470315],
    '主に常盤小学校':[35.861303,139.635028],
    '久喜市立久喜小学校':[36.067496,139.669809],
    '久喜市立太田小学校':[36.06919,139.687602],
    '久喜市立栢間小学校':[36.035972,139.579283],
    '久喜市立鷲宮小学校':[36.093861,139.657895],
    '井泉グラウンド':[36.175009,139.542858],
    '伊奈町立小室小学校':[35.991638,139.630616],
    '伊奈町立小針北小学校':[36.018074,139.604654],
    '入間市立宮寺小学校':[35.792305,139.378503],
    '入間市立東町小学校':[35.835139,139.399893],
    '入間市立東金子小学校':[35.829528,139.365781],
    '入間市立藤沢南小学校':[35.81217,139.400688],
    '入間市立藤沢東小学校':[35.815555,139.409781],
    '入間市立金子小学校':[35.815216,139.334563],
    '八幡北小学校':[35.857612,139.811722],
    '八潮市立八條小学校':[35.835944,139.838005],
    '八潮市立大原小学校':[35.814092,139.83111],
    '八潮市立大曽根小学校':[35.803666,139.835449],
    '八潮市立大瀬小学校':[35.809333,139.849505],
    '八潮市立松之木小学校':[35.827611,139.828949],
    '加須きずなスタジアム':[36.135458,139.601486],
    '加須市立三俣小学校':[36.132805,139.614117],
    '加須市立元和小学校':[36.141412,139.669598],
    '加須市立北川辺西小学校':[36.194613,139.650933],
    '加須市立礼羽小学校':[36.129805,139.58308],
    '北本市立中丸小学校':[36.025365,139.523883],
    '北本市立石戸小学校':[36.018765,139.518837],
    '北桜ファイターズ＝埼玉県行田市総合公園野球場':[36.137853,139.459687],
    '半田公園・番匠免グラウンド':[35.834574,139.881195],
    '南越谷小学校':[35.874944,139.785755],
    '又グラウンド':[35.872914,139.570676],
    '吉川市立北谷小学校':[35.876007,139.858123],
    '吉川市立旭小学校':[35.918058,139.851556],
    '吉川市立栄小学校':[35.891547,139.856671],
    '吉見町立南小学校':[36.027472,139.447757],
    '和光市立北原小学校':[35.792222,139.606115],
    '和光市立広沢小学校':[35.782881,139.606936],
    '和光市立新倉小学校':[35.793333,139.619754],
    '和光市立白子小学校':[35.784861,139.624671],
    '和光市立第三小学校':[35.7851,139.611415],
    '和光市立第五小学校':[35.771079,139.616751],
    '唐子中央公園':[36.038932,139.407384],
    '坂戸市内グラウンド':[35.956664,139.400426],
    '埼玉上尾ボーイズ専用グラウンド（岩槻）':[35.984424,139.587973],
    '埼玉県越谷市越ヶ谷小学校':[35.88131,139.790631],
    '場所】旭公園球場':[35.888321,139.846931],
    '多目的グラウンド':[36.234745,139.189061],
    '大利根運動公園野球場':[36.129854,139.598929],
    '大沼公園':[36.181602,139.553928],
    '大泉緑地公園':[36.144445,139.395085],
    '大田スタジアム':[36.12437,139.600776],
    '大石北小学校':[35.985663,139.561693],
    '大野小学校':[35.857878,139.68728],
    '大阪シティ信用金庫スタジアム':[36.055785,139.669703],
    '宝珠花河川敷グラウンド':[35.970847,139.756056],
    '宮代町立笠原小学校':[36.019138,139.720783],
    '宮代町立須賀小学校':[36.037585,139.701413],
    '宮原公園':[35.903527,139.630428],
    '寄居小グラウンド':[36.116055,139.187199],
    '寄居町立折原小学校':[36.103119,139.18802],
    '富士見市運動公園':[35.855203,139.556914],
    '小室小学校グラウンド':[35.989731,139.620795],
    '小川町立八和田小学校':[36.077027,139.287893],
    '岩槻城址公園野球場':[35.9424,139.689571],
    '岩槻川通公園野球場':[35.944631,139.696076],
    '嵐山町立菅谷小学校':[36.039444,139.323032],
    '川口市営球場':[35.800528,139.723068],
    '川口市立上青木小学校':[35.8287,139.716729],
    '川口市立元郷小学校':[35.800555,139.741949],
    '川口市立差間小学校':[35.867639,139.729172],
    '川口市立幸町小学校':[35.805494,139.717876],
    '川口市立新郷南小学校':[35.820132,139.753655],
    '川口市立新郷小学校':[35.8285,139.764783],
    '川口市立朝日東小学校':[35.806769,139.748997],
    '川口市立朝日西小学校':[35.809889,139.742199],
    '川口市立柳崎小学校':[35.856503,139.700698],
    '川口市立芝中央小学校':[35.843083,139.697674],
    '川口市立芝西小学校':[35.841324,139.683508],
    '川口市立辻小学校':[35.821563,139.732605],
    '川口市立里小学校':[35.836619,139.73322],
    '川口市立青木中央小学校':[35.810086,139.72264],
    '川口市立青木北小学校':[35.814,139.715505],
    '川口市立飯塚小学校':[35.798528,139.711421],
    '川口市立鳩ヶ谷小学校':[35.833186,139.737892],
    '川越市立仙波小学校':[35.905295,139.487793],
    '川越市立武蔵野小学校':[35.893234,139.470198],
    '川越市立泉小学校':[35.9176,139.464874],
    '川越市立高階南小学校':[35.880209,139.499165],
    '川通球場':[35.926938,139.658466],
    '市民球場':[35.89244,139.783216],
    '平方野球場':[35.98234,139.598257],
    '幸手市立上高野小学校':[36.066222,139.712284],
    '幸手市立八代小学校':[36.055333,139.744256],
    '幸手市立幸手小学校':[36.075888,139.722256],
    '影森グラウンド':[35.987618,139.07999],
    '志木市立宗岡第三小学校':[35.831133,139.592445],
    '志木市立志木小学校':[35.83092,139.57654],
    '志木市立志木第三小学校':[35.833194,139.569532],
    '志木市立志木第二小学校':[35.827083,139.56331],
    '志木市立志木第四小学校':[35.826361,139.560504],
    '成田小学校グラウンド':[36.142394,139.393765],
    '戸塚第二公園':[35.808728,139.72789],
    '戸田市立喜沢小学校':[35.812,139.696393],
    '戸田市立戸田東小学校':[35.813958,139.686966],
    '戸田市立戸田第一小学校':[35.813472,139.676949],
    '戸田市立戸田第二小学校':[35.804555,139.692116],
    '戸田市立新曽小学校':[35.810528,139.663671],
    '戸田市立笹目東小学校':[35.81525,139.651143],
    '戸田市立美女木小学校':[35.828028,139.646949],
    '戸田市立美谷本小学校':[35.82609,139.63714],
    '所沢市立北中小学校':[35.806069,139.428971],
    '所沢市立北小学校':[35.805033,139.450539],
    '所沢市立安松小学校':[35.787324,139.503385],
    '所沢市立小手指小学校':[35.791327,139.435614],
    '所沢市立山口小学校':[35.779739,139.433621],
    '所沢市立若狭小学校':[35.808136,139.420218],
    '手子林公民館グラウンド':[36.182647,139.550532],
    '折之口ふれあい公園':[36.199936,139.281754],
    '新座市営馬場運動場':[35.800555,139.556176],
    '新座市立八石小学校':[35.765583,139.557476],
    '新座市立大和田小学校':[35.805613,139.556505],
    '新座市立新座小学校':[35.819505,139.554502],
    '新座市立新開小学校':[35.810884,139.555519],
    '新座市立東北小学校':[35.817666,139.568198],
    '新座市立東野小学校':[35.807944,139.567393],
    '新座市立栄小学校':[35.77851,139.587959],
    '新座市立栗原小学校':[35.763278,139.551115],
    '新座市立西堀小学校':[35.776417,139.539615],
    '新座市立野寺小学校':[35.759694,139.556504],
    '新座市立野火止小学校':[35.800694,139.556893],
    '於：総合公園野球場':[36.018379,139.52209],
    '春日小学校':[36.192149,139.273847],
    '春日部市立上沖小学校':[35.965916,139.757172],
    '春日部市立小渕小学校':[35.998469,139.749304],
    '春日部市立武里南小学校':[35.943806,139.770998],
    '春日部市立武里小学校':[35.955375,139.762609],
    '春日部市立牛島小学校':[35.985888,139.777839],
    '春日部市立立野小学校':[35.965425,139.738539],
    '春日部市立粕壁小学校':[35.979014,139.759478],
    '春日部市立豊春小学校':[35.967842,139.731514],
    '春日部市立豊野小学校':[35.960111,139.786144],
    '朝霞市営球場':[35.800445,139.595848],
    '朝霞市立朝霞第三小学校':[35.819305,139.600171],
    '朝霞市立朝霞第二小学校':[35.809249,139.604256],
    '朝霞市立朝霞第八小学校':[35.790778,139.595837],
    '朝霞市立朝霞第六小学校':[35.804528,139.596504],
    '朝霞市立朝霞第十小学校':[35.804426,139.584547],
    '朝霞第4小学校':[35.791157,139.590006],
    '朝霞第7小学校':[35.793901,139.587287],
    '本庄市立北泉小学校':[36.221583,139.188477],
    '杉戸町立杉戸小学校':[36.034194,139.731589],
    '杉戸町立西小学校':[36.048583,139.709283],
    '村君小学校':[36.181014,139.544214],
    '東松山市立唐子小学校':[36.03006,139.365084],
    '東松山市立大岡小学校':[36.081712,139.396479],
    '東松山市立青鳥小学校':[36.031166,139.38256],
    '松伏町立松伏小学校':[35.926345,139.825875],
    '松伏町立金杉小学校':[35.948416,139.824839],
    '栗橋西小学校':[36.118749,139.682423],
    '桜ヶ丘小学校':[36.186283,139.279794],
    '桶川市立加納小学校':[36.018176,139.579064],
    '桶川市立日出谷小学校':[36.007646,139.540901],
    '桶川市立朝日小学校':[35.989359,139.570165],
    '武里地区公民館グラウンド、正善小学校、備後小学校':[35.976575,139.752386],
    '毛呂山町立毛呂山小学校':[35.941055,139.311143],
    '江南グラウンド':[36.122741,139.203448],
    '江南総合グラウンドCコート':[36.154747,139.382575],
    '江面小学校':[36.056133,139.666895],
    '江面第2小学校':[36.059375,139.673356],
    '浦和総合運動場':[35.869528,139.657304],
    '深谷市浄化センターとなりグラウンド':[36.200129,139.280774],
    '深谷市立常盤小学校':[36.194887,139.299374],
    '深谷市立深谷小学校':[36.199912,139.283639],
    '深谷市立深谷西小学校':[36.197712,139.273331],
    '滑川町立福田小学校':[36.082833,139.354866],
    '潮止小や大瀬小学校':[35.81601,139.834792],
    '熊谷市立別府小学校':[36.193222,139.341422],
    '熊谷市立吉見小学校':[36.088194,139.412699],
    '熊谷市立大麻生小学校':[36.1495,139.339783],
    '狭山市児童公園野球場':[35.855547,139.417413],
    '狭山市立入間川小学校':[35.854419,139.396706],
    '狭山市立入間川東小学校':[35.860389,139.413837],
    '狭山市立入間野小学校':[35.840687,139.422115],
    '狭山市立南小学校':[35.828435,139.423519],
    '狭山市立堀兼小学校':[35.860361,139.445393],
    '狭山市立奥富小学校':[35.87841,139.423898],
    '狭山市立富士見小学校':[35.850488,139.424324],
    '狭山市立山王小学校':[35.84056,139.438235],
    '狭山市立広瀬小学校':[35.863555,139.395282],
    '狭山市立狭山台小学校':[35.852897,139.433598],
    '狭山市立笹井小学校':[35.853694,139.37067],
    '町民グラウンド':[36.02492,139.723047],
    '白岡市立南小学校':[36.00998,139.670662],
    '白岡市立白岡東小学校':[36.037307,139.67867],
    '白岡市立西小学校':[36.022058,139.654059],
    '皆野スポーツ公園多目的グラウンド':[36.068241,139.116959],
    '目白台グラウンド':[35.926293,139.311733],
    '県営大宮球場':[35.911486,139.628416],
    '石井前原グラウンド':[35.959978,139.401844],
    '秩父市立南小学校':[35.985908,139.084086],
    '立野球場':[35.793528,139.596424],
    '第3球場':[36.139162,139.396169],
    '第二小学校グラウンド':[35.854467,139.330234],
    '総合運動公園多目的公園内・野球場':[36.0655895,139.6668895],
    '総合運動場':[35.799983,139.475644],
    '美南小学校':[35.863591,139.851621],
    '羽生中央公園野球場':[36.18281,139.550523],
    '羽生市立羽生北小学校':[36.17634,139.539205],
    '肥塚公園':[36.153106,139.384902],
    '舟戸グラウンド':[35.80287,139.723882],
    '若泉Cグラウンド':[36.245448,139.189212],
    '若泉運動公園第一グラウンド':[36.233006,139.185591],
    '草加市立八幡小学校':[35.848821,139.813986],
    '草加市立新田小学校':[35.851555,139.789755],
    '草加市立松原小学校':[35.842394,139.791242],
    '草加市立栄小学校':[35.844614,139.797897],
    '草加市立清門小学校':[35.853916,139.778088],
    '草加市立瀬崎小学校':[35.815347,139.806423],
    '草加市立花栗南小学校':[35.837855,139.794438],
    '草加市立草加小学校':[35.832083,139.805172],
    '草加市立西町小学校':[35.828039,139.794313],
    '草加市立谷塚小学校':[35.815895,139.79485],
    '草加市立高砂小学校':[35.82594,139.808218],
    '荒川河川敷第6グラウンド':[36.152615,139.383909],
    '蓮田南小学校':[35.97679,139.65185],
    '蓮田市立蓮田中央小学校':[35.988676,139.654288],
    '蕨市立北小学校':[35.827005,139.678481],
    '蕨市立南小学校':[35.818199,139.692185],
    '蕨市立西小学校':[35.830194,139.668116],
    '蕨高校のグラウンド':[35.819943,139.68757],
    '行田市立下忍小学校':[36.118161,139.468244],
    '行田市立北小学校':[36.161179,139.461973],
    '行田市立南小学校':[36.130972,139.4602],
    '行田市立埼玉小学校':[36.116604,139.489568],
    '行田市立東小学校':[36.137978,139.47273],
    '行田市立泉小学校':[36.121233,139.446345],
    '豊野台公園・大利根西部公園':[36.124107,139.60517],
    '越生町立越生小学校':[35.967944,139.292282],
    '越谷市立出羽小学校':[35.880056,139.772371],
    '越谷市立北越谷小学校':[35.902009,139.771882],
    '越谷市立千間台小学校':[35.93195,139.764483],
    '越谷市立南越谷小学校':[35.874944,139.785755],
    '越谷市立城ノ上小学校':[35.900627,139.807516],
    '越谷市立大沢小学校':[35.900671,139.784735],
    '越谷市立大相模小学校':[35.886151,139.820089],
    '越谷市立大袋北小学校':[35.930615,139.771902],
    '越谷市立大袋小学校':[35.920691,139.769116],
    '越谷市立大間野小学校':[35.865913,139.782972],
    '越谷市立宮本小学校':[35.889924,139.773696],
    '越谷市立川柳小学校':[35.87311,139.812955],
    '越谷市立平方小学校':[35.947154,139.784665],
    '越谷市立桜井小学校':[35.939246,139.783388],
    '越谷市立花田小学校':[35.905478,139.801756],
    '越谷市立荻島小学校':[35.905849,139.765577],
    '越谷市立蒲生小学校':[35.868799,139.798117],
    '越谷市立西方小学校':[35.884856,139.7971],
    '越谷市立鷺後小学校':[35.910602,139.787105],
    '運動公園野球場':[35.828962,139.872462],
    '道満グリーンパーク野球場':[35.806415,139.723311],
    '野球場':[35.778163,139.607225],
    '長瀞第一／近隣の小学校':[36.114463,139.119729],
    '開進第二小学校':[35.89205,139.792036],
    '青葉グラウンド':[36.056136,139.670098],
    '青葉台球場':[35.796757,139.590312],
    '飯能市立南高麗小学校':[35.840639,139.278031],
    '飯能市立双柳小学校':[35.853833,139.339393],
    '飯能市立富士見小学校':[35.856833,139.326893],
    '飯能市立精明小学校':[35.865944,139.342809],
    '飯能市立飯能第一小学校':[35.858554,139.314664],
    '鳩山町の小学校':[35.994972,139.336269],
    '鴻巣市立下忍小学校':[36.10883,139.459696],
    '鴻巣市立広田小学校':[36.109055,139.511533],
    '鴻巣市立松原小学校':[36.036697,139.519518],
    '鴻巣市立田間宮小学校':[36.065021,139.490959],
    '鴻巣市立箕田小学校':[36.076555,139.482588],
    '鴻巣市立赤見台第一小学校':[36.08286,139.482949],
    '鴻巣市立馬室小学校':[36.043636,139.506228],
    '鷲宮運動広場':[36.06201,139.668281],
    '黒浜小学校':[35.990315,139.67138],
    '／明治神宮野球場':[36.135522,139.598555],
    '鴻巣市立鴻巣南小学校':[36.05411,139.515477],
    '上里町立上里東小学校':[36.243944,139.147505],
    '杉戸町立杉戸第三小学校':[36.015583,139.760453],
    '美里町立大沢小学校':[36.155541,139.179768],
    '蕨市立中央小学校':[35.821389,139.683533],
    '本庄市立本庄南小学校':[36.231982,139.170672],
    'さいたま市立中島小学校':[35.865354,139.623896],
    '長瀞町立長瀞第一小学校':[36.104388,139.107727]
  });
  function _drawPinsByZoom(zoom) {
    _clusterMarkers.forEach(m => { m.map = null; });
    _clusterMarkers = [];
    if (_teamPickActive) return; // 位置選択中はピンを描かない（クリーンな地図でタップしやすく）
    if (!showPins || _pinDataCache.length === 0) return;
    // モバイルではピンが指で押しづらくなるため、 ひとつ深いズームレベルまで
    // クラスタ表示を維持する（11 → 12）
    const indivZoomThreshold = isMobile() ? 12 : 11;
    if (zoom >= indivZoomThreshold) {
      // 個別マーカー表示
      teamPinLayers = []; // ズーム変化時も再同期
      _pinDataCache.forEach(({lat, lng, t}) => {
        const el = document.createElement('div');
        el.innerHTML = makeTeamIconHTML(t.cat, t.gender, t.ball);
        const content = el.firstElementChild || el;
        // mousedown でフラグを立て、Data層のクリックを抑制
        content.addEventListener('mousedown', () => {
          _markerClicked = true;
          setTimeout(() => { _markerClicked = false; }, 600);
        }, true);
        // DOM click でポップアップを開く（gmp-click より確実）
        content.addEventListener('click', (e) => {
          e.stopPropagation();
          if (_teamPickActive) { _teamPickActive(new google.maps.LatLng(lat, lng)); return; }
          if (!_pinInfoWindow) return;
          if (_cityInfoWindow) _cityInfoWindow.close();
          _pinInfoWindow.setContent(teamPopupHTML(t));
          _pinInfoWindow.setPosition({lat, lng});
          _pinInfoWindow.open(map);
          if (window.Analytics) window.Analytics.teamPinClick(t);
        });
        const m = new google.maps.marker.AdvancedMarkerElement({
          position: {lat, lng}, content,
          title: t.name, map,
        });
        m._teamName = t.name;
        _clusterMarkers.push(m);
        teamPinLayers.push(m);
      });
    } else {
      // クラスター表示中は個別マーカーなし
      teamPinLayers = [];
      // 市区町村単位でグループ化
      const groups = {};
      _pinDataCache.forEach(({lat, lng, t}) => {
        const key = t.city || '不明';
        if (!groups[key]) groups[key] = {lat, lng, count: 0};
        else { groups[key].lat = (groups[key].lat * groups[key].count + lat) / (groups[key].count + 1);
               groups[key].lng = (groups[key].lng * groups[key].count + lng) / (groups[key].count + 1); }
        groups[key].count++;
      });
      Object.entries(groups).forEach(([city, {lat, lng, count}]) => {
        const size = count < 5 ? 36 : count < 15 ? 44 : 52;
        const bg   = count < 5 ? '#3b82f6' : count < 15 ? '#f59e0b' : '#ef4444';
        const div = document.createElement('div');
        div.style.cssText = [
          `width:${size}px;height:${size}px`, `background:${bg}`,
          'border-radius:50%', 'border:2.5px solid #fff',
          'display:flex;align-items:center;justify-content:center',
          'color:#fff;font-size:13px;font-weight:700;font-family:inherit',
          'box-shadow:0 2px 8px rgba(0,0,0,.25)', 'cursor:pointer',
        ].join(';');
        div.textContent = count;
        div.addEventListener('mousedown', () => {
          _markerClicked = true;
          setTimeout(() => { _markerClicked = false; }, 600);
        }, true);
        const m = new google.maps.marker.AdvancedMarkerElement({
          position: {lat, lng}, content: div, map,
          zIndex: 1000 + count,
        });
        m.addEventListener('gmp-click', () => {
          map.setCenter({lat, lng});
          map.setZoom(Math.min((map.getZoom() || 9) + 2, 13));
        });
        _clusterMarkers.push(m);
      });
    }
  }

  window.renderTeamPins = function renderTeamPins(){
    teamPinLayers=[];

    const kw=(document.getElementById('team-search').value||'').trim();
    const _areaBounds = areaFilterActive ? map.getBounds() : null;
    // 共通フィルター条件（性別・検索ワード・市区町村・エリア）
    const baseFilter = t => {
      if(currentGender==='male' && t.gender==='female') return false;
      if(currentGender==='female' && t.gender!=='female' && t.gender!=='mixed') return false;
      if(kw&&!_jpInc(t.name,kw)&&!_jpInc(t.city,kw)) return false;
      if(selectedCity && !_cityMatch(t.city, selectedCity)) return false;
      if(selectedCityCat && t.cat !== selectedCityCat) return false;
      if(_areaBounds && !(t.lat && t.lng && _areaBounds.contains(new google.maps.LatLng(t.lat, t.lng)))) return false;
      return true;
    };
    // リスト：全カテゴリ（showPinsに関係なく常に更新）
    const listFiltered = teamData.filter(t => baseFilter(t));
    tlpAllFiltered = listFiltered;
    updateTlpTabCounts(listFiltered);
    renderTlpBody(listFiltered);
    updateHeaderBadges();

    if(!showPins) {
      _drawPinsByZoom(map.getZoom()); // 既存マーカーを消去
      document.getElementById('team-count').textContent='チーム数: 0件表示中';
      document.getElementById('hdr-teams').textContent = '－';
      updateBnavBadge(0);
      return;
    }

    // ピン：小学生のみ
    const pinFiltered = teamData.filter(t => t.cat === 'elem' && baseFilter(t));
    const LEAGUE_FALLBACK = {
      '入間西':[35.856,139.330],'入間東':[35.830,139.490],
      '比企':[36.050,139.350],'北葛':[36.120,139.720],
      '南埼':[35.870,139.800],'白岡町':[36.017,139.678],
      '埼玉県':[36.000,139.400]
    };
    _pinInfoWindow = _pinInfoWindow || new google.maps.InfoWindow({
      pixelOffset: new google.maps.Size(0, -8)
    });
    _pinDataCache = [];
    pinFiltered.forEach(t => {
      const _pc = (t.place && t.place!=='-') ? PLACE_COORDS[t.place] : null;
      let _lat = _pc ? _pc[0] : t.lat;
      let _lng = _pc ? _pc[1] : t.lng;
      if(!_lat || !_lng) {
        const fb = LEAGUE_FALLBACK[t.city] || (cityMap[t.city] ? [cityMap[t.city].lat, cityMap[t.city].lng] : null);
        if(fb){ _lat=fb[0]; _lng=fb[1]; } else return;
      }
      _pinDataCache.push({lat: _lat, lng: _lng, t});
    });
    _drawPinsByZoom(map.getZoom());
    document.getElementById('team-count').textContent=`少年野球ピン: ${pinFiltered.length}件表示中`;
    updateBnavBadge(pinFiltered.length);
    updateFilterBadge();
    // ヘッダー統計更新（ピン数）
    document.getElementById('hdr-teams').textContent = pinFiltered.length.toLocaleString();
  };
  const renderTeamPins = window.renderTeamPins; // ローカル参照も保持
  // ── チームリスト ─────────────────────────────────────
  let tlpActiveCat = 'all';
  let tlpSortKey = 'cat'; // 'cat' | 'name' | 'city' // 現在のタブ
  let tlpAllFiltered = [];  // buildTeamListに渡された全データを保持


  // ── 検索クリアボタン制御 ──────────────────────────────
  let _searchEventTimer;
  window.onSearchInput = function() {
    const val = document.getElementById('team-search').value;
    const btn = document.getElementById('search-clear');
    if (btn) btn.classList.toggle('show', val.length > 0);
    filterTeamPins();
    // 検索キーワードがある場合はチームリストパネルを自動的に開く
    const kw = val.trim();
    if (kw.length > 0) {
      if (!teamListOpen) window.toggleTeamList();
      // ヘッダー検索にも反映
      const hdrInput = document.getElementById('hdr-search-input');
      if (hdrInput) hdrInput.value = kw;
      const hdrClear = document.getElementById('hdr-search-clear');
      if (hdrClear) hdrClear.classList.toggle('show', kw.length > 0);
    }
    // アナリティクス: 検索イベント（debounce 700ms）
    clearTimeout(_searchEventTimer);
    _searchEventTimer = setTimeout(() => {
      if (kw.length < 2) return; // 短すぎる入力は無視
      const matched = teamData.filter(t => _jpInc(t.name + ' ' + (t.city||'') + ' ' + (t.league||''), kw));
      if (window.Analytics) {
        window.Analytics.keywordSearch(kw, matched.length);
        if (matched.length === 0) {
          window.Analytics.emptyResult(kw, 'team_search');
        }
      }
    }, 700);
  };
  // サイドバー検索で1件に絞り込まれた場合にポップアップ表示
  window.onSearchInputJump = function() {
    const kw = (document.getElementById('team-search').value || '').trim();
    if (!kw) return;
    // 現在のフィルター結果からチェック
    const matched = tlpAllFiltered.filter(t => _jpInc(t.name, kw));
    if (matched.length === 1) {
      const t = matched[0];
      if (t.cat === 'elem') {
        const _pc = (t.place && t.place!=='-') ? PLACE_COORDS[t.place] : null;
        const _lat = _pc ? _pc[0] : t.lat;
        const _lng = _pc ? _pc[1] : t.lng;
        if (_lat && _lng) {
          if (!showPins) { showPins=true; const cb=document.getElementById('chk-pins'); if(cb) cb.checked=true; renderTeamPins(); }
          map.setCenter({lat:_lat, lng:_lng}); map.setZoom(16);
          setTimeout(() => {
            teamPinLayers.forEach(marker => {
              if (marker._teamName === t.name) {
                map.setCenter(marker.position); map.setZoom(15);
                setTimeout(() => {
                  const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
                  _iw.open({map, anchor: marker});
                }, 300);
              }
            });
          }, 500);
        }
      } else {
        const cityEntry = (useWardView?[...wardData,...cityData.filter(x=>x.city!=='さいたま市')]:cityData)
          .find(x=>x.city===t.city);
        if (cityEntry) {
          map.setCenter({lat:cityEntry.lat, lng:cityEntry.lng}); map.setZoom(13);
          setTimeout(() => {
            const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
            _iw.setPosition(new google.maps.LatLng(cityEntry.lat, cityEntry.lng));
            _iw.open(map);
            _panForPopup();
          }, 400);
        }
      }
    } else if (matched.length === 0 || kw.length >= 2) {
      // チームが見つからない or 2文字以上 → 住所検索を試行
      // ヘッダー検索に転送して住所検索実行
      const hdrInput = document.getElementById('hdr-search-input');
      if (hdrInput) hdrInput.value = kw;
      window.searchByAddress();
    }
  };
  window.clearSearch = function() {
    const inp = document.getElementById('team-search');
    if (inp) { inp.value = ''; inp.focus(); }
    const btn = document.getElementById('search-clear');
    if (btn) btn.classList.remove('show');
    // ヘッダー検索もクリア
    const hdrInput = document.getElementById('hdr-search-input');
    if (hdrInput) hdrInput.value = '';
    const hdrClear = document.getElementById('hdr-search-clear');
    if (hdrClear) hdrClear.classList.remove('show');
    filterTeamPins();
  };

  // ── チームリストフィルター状態バー ────────────────────
  function updateTlpFilterBar() {
    const bar = document.getElementById('tlp-filter-bar');
    if (!bar) return;
    // ラベル以外のchipを削除
    bar.querySelectorAll('.tlp-chip').forEach(el => el.remove());

    const chips = [];
    // 市区町村
    if (selectedCity) {
      chips.push({ label: '<span class="msi" style="font-size:12px;vertical-align:-2px">place</span> ' + selectedCity + (selectedCityCat ? '｜' + ({elem:'小学生',jhs:'中学生',hs:'高校生',univ:'大学生',club:'企業・クラブ'}[selectedCityCat]||selectedCityCat) : ''), action: () => window.clearCityFilter() });
    }
    // キーワード
    const kw = (document.getElementById('team-search') || {}).value || '';
    if (kw.trim()) {
      chips.push({ label: '<span class="msi" style="font-size:12px;vertical-align:-2px">search</span> ' + kw.trim(), action: () => window.clearSearch() });
    }
    // 性別
    if (currentGender !== 'all') {
      const gLabel = {male:'男子のみ', female:'女子のみ'}[currentGender] || currentGender;
      chips.push({ label: '<span class="msi" style="font-size:12px;vertical-align:-2px">person</span> ' + gLabel, action: null });
    }

    if (chips.length === 0) {
      bar.classList.remove('show');
      return;
    }
    bar.classList.add('show');
    chips.forEach(c => {
      const chip = document.createElement('span');
      chip.className = 'tlp-chip';
      chip.innerHTML = c.label;
      if (c.action) {
        const x = document.createElement('button');
        x.className = 'tlp-chip-x';
        x.innerHTML = '<span class="msi" style="font-size:12px">close</span>';
        x.onclick = c.action;
        chip.appendChild(x);
      }
      bar.appendChild(chip);
    });
  }

  window.setTlpSort = function(key) {
    tlpSortKey = key;
    renderTlpBody(tlpAllFiltered);
  };

  window.setTlpTab = function(cat) {
    tlpActiveCat = cat;
    // タブのon切り替え
    document.querySelectorAll('.tlp-tab').forEach(btn => {
      btn.classList.toggle('on', btn.dataset.cat === cat);
    });
    // 現在の全データから再描画
    renderTlpBody(tlpAllFiltered);
  };

  function updateTlpTabCounts(filtered) {
    const cats = ['all','elem','jhs','hs','club'];
    cats.forEach(c => {
      const el = document.getElementById('tlp-tab-n-' + c);
      if (!el) return;
      const n = c === 'all' ? filtered.length : filtered.filter(t => t.cat === c).length;
      el.textContent = n > 0 ? n : '';
    });
  }

  function renderTlpBody(filtered) {
    updateTlpFilterBar();
    const body = document.getElementById('tlp-body');
    const count = document.getElementById('tlp-count');
    // タブでフィルタリング
    const toShow = tlpActiveCat === 'all' ? filtered : filtered.filter(t => t.cat === tlpActiveCat);
    count.textContent = toShow.length + '件';
    body.innerHTML = '';
    if (toShow.length === 0) {
      // 市町村＋小学生/中学生で絞り込んで0件のとき、協議会データに登録がなければ「登録チームなし」と出す
      const ntCity = selectedCity ? cityMap[selectedCity] : null;
      const isNoTeam = !!ntCity && RATE_CATS.includes(tlpActiveCat) && hasNoTeam(ntCity, tlpActiveCat);
      body.innerHTML = `
        <div class="tlp-empty">
          <div class="tlp-empty-icon"><span class="msi">search_off</span></div>
          <div class="tlp-empty-title">${isNoTeam ? _escHtml(selectedCity)+'の'+CAT_JP[tlpActiveCat]+'は'+NO_TEAM_LABEL : '条件に一致するチームがありません'}</div>
          <div class="tlp-empty-sub">${isNoTeam ? '埼玉県野球協議会の2025年度データに登録がありません' : '絞込条件を変えるか、リセットしてもう一度お試しください'}</div>
          <button class="tlp-empty-btn" onclick="window.clearAllFilters && window.clearAllFilters()">
            <span class="msi" style="font-size:14px;vertical-align:-2px;margin-right:4px">refresh</span>絞込をリセット
          </button>
        </div>`;
      return;
    }
    // ソート
    const catOrder = {elem:0,jhs:1,hs:2,univ:3,club:4,independent:5};
    const sorted = [...toShow].sort((a,b)=>{
      if(tlpSortKey==='name') return a.name.localeCompare(b.name,'ja');
      if(tlpSortKey==='city') return a.city.localeCompare(b.city,'ja')||a.name.localeCompare(b.name,'ja');
      // cat (default): カテゴリ→市区町村→チーム名
      return (catOrder[a.cat]||0)-(catOrder[b.cat]||0)||a.city.localeCompare(b.city,'ja')||a.name.localeCompare(b.name,'ja');
    });
    sorted.forEach(t => {
      const col = CAT_COLOR[t.cat] || '#888';
      const genLabel = GEN_JP[t.gender] || t.gender;
      const item = document.createElement('div');
      item.className = 'tlp-item';
      const ballBadge = t.ball==='硬式'
        ? `<span style="display:inline-block;padding:1px 5px;border-radius:8px;font-size:9px;font-weight:700;background:#fff3cc;color:#a07000;border:1px solid #e8c840;">硬式</span>`
        : t.ball==='軟式'
        ? `<span style="display:inline-block;padding:1px 5px;border-radius:8px;font-size:9px;font-weight:700;background:#e8f3ff;color:#1a6ab0;border:1px solid #a8ccee;">軟式</span>`
        : '';
      item.innerHTML = `
        <div class="tlp-dot" style="background:${t.gender==='female'?'#e0448a':t.gender==='mixed'?'#8844cc':col};"></div>
        <div class="tlp-name">${window.JPPhrase ? window.JPPhrase.wrapHTML(t.name, _escHtml) : _escHtml(t.name)}</div>
        <div class="tlp-city">${_escHtml(t.city)}</div>
        <div class="tlp-tags">
          <span class="tlp-tag" style="background:${col};">${CAT_JP2[t.cat]}</span>
          ${ballBadge}
          ${t.gender==='female'?`<span class="tlp-tag" style="background:#e0448a;">女子</span>`
            :t.gender==='mixed'?`<span class="tlp-tag" style="background:#8844cc;">混合</span>`
            :''}
        </div>
        ${t.league?`<div style="font-size:9px;color:#999;margin-top:3px;line-height:1.3;padding-left:14px;">${_escHtml(t.league)}</div>`:''}
        ${(()=>{const lks=[
          t.hp&&t.hp!=='-'?`<a href="${_escHtml(t.hp)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:#3b82f6;text-decoration:none;display:inline-flex;align-items:center" title="HP"><span class="msi" style="font-size:14px">public</span></a>`:'',
          t.x_url&&t.x_url!=='-'?`<a href="${_escHtml(t.x_url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:#000;text-decoration:none;display:inline-flex;align-items:center" title="X (Twitter)"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>`:'',
          t.ig&&t.ig!=='-'?`<a href="${_escHtml(t.ig)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:#e1306c;text-decoration:none;display:inline-flex;align-items:center" title="Instagram"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg></a>`:'',
          t.other_url&&t.other_url!=='-'?`<a href="${_escHtml(t.other_url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:#555;text-decoration:none;display:inline-flex;align-items:center" title="Link"><span class="msi" style="font-size:14px">link</span></a>`:'',
        ].filter(Boolean);return lks.length?`<div style="display:flex;gap:6px;align-items:center;margin-top:4px;padding-left:14px;">${lks.join('')}</div>`:''})()}`;
      // タップで地図ジャンプ＋ポップアップ
      item.addEventListener('click', () => {
        if (t.cat === 'elem') {
          // 小学生：地図移動＋ピンポップアップ（チーム名で正確にマッチ）
          if (!showPins) { showPins = true; const cb=document.getElementById('chk-pins'); if(cb) cb.checked=true; renderTeamPins(); }
          const _pc = (t.place && t.place!=='-') ? PLACE_COORDS[t.place] : null;
          const _lat = _pc ? _pc[0] : t.lat;
          const _lng = _pc ? _pc[1] : t.lng;
          if (_lat && _lng) { map.setCenter({lat:_lat, lng:_lng}); map.setZoom(15); }
          if (isMobile()) window.closeTeamList();
          setTimeout(() => {
            const target = teamPinLayers.find(layer => layer._teamName === t.name);
            if (target) {
              map.setCenter(target.position); map.setZoom(15);
              setTimeout(() => {
                const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
                _iw.open({map, anchor: target});
              }, 300);
            }
          }, 450);
        } else {
          // 中学生以上：市町村にズーム＋チーム情報ポップアップ表示
          const cityEntry = (useWardView ? [...wardData,...cityData.filter(x=>x.city!=='さいたま市')] : cityData)
            .find(x => x.city === t.city);
          if (isMobile()) window.closeTeamList();
          if (cityEntry && cityEntry.lat && cityEntry.lng) {
            map.setCenter({lat:cityEntry.lat, lng:cityEntry.lng}); map.setZoom(13);
            setTimeout(() => {
              const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
              _iw.setPosition(new google.maps.LatLng(cityEntry.lat, cityEntry.lng));
              _iw.open(map);
              _panForPopup();
            }, 400);
          }
          item.style.background = '#eef4ff';
          setTimeout(() => { item.style.background = ''; }, 800);
        }
      });
      body.appendChild(item);
    });
  }
  function applyMapPadding(open) {
    const isMob = isMobile();
    // ボトムナビ(#bnav)の実高さを実測で確保する。
    // CSS では height:calc(64px + env(safe-area-inset-bottom)) かつ bottom:var(--safari-chrome-bottom,0)
    // のため、実測 offsetHeight + そのオフセット分を引かないと地図下端がナビ下に潜り込み、
    // Google のズーム(-)・©Google 表記が隠れてしまう。
    let bnavH = 0;
    if (isMob) {
      const bnavEl = document.getElementById('bnav');
      const measured = bnavEl ? bnavEl.offsetHeight : 0;
      // Safari の下部クロム(URLバー/翻訳バー)分。#bnav は bottom:var(--safari-chrome-bottom) で持ち上がるため、
      // 地図下端も同量さらに上げる必要がある。
      const chrome = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--safari-chrome-bottom')
      ) || 0;
      // 実測が取れない初期化タイミング向けのフォールバック（64px + 一般的な safe-area 約34px 相当）
      bnavH = (measured || 64) + chrome;
    }
    const panelH = open
      ? Math.round(window.innerHeight * (isMob ? 0.45 : 0.40))
      : 0;
    const totalReserved = panelH + bnavH;
    const mapContainer = document.getElementById('map-container');
    // 上部 (site-header + map-header) と下部 (site-footer) を差し引く
    // ただし panel 開時は team-list-panel が site-footer を覆うため、site-footer 分は差し引かない
    const siteHeaderH = document.getElementById('site-header')?.offsetHeight || 0;
    const mapHeaderH = document.getElementById('header')?.offsetHeight || 48;
    const siteFooterH = (isMob || open) ? 0 : (document.getElementById('site-footer')?.offsetHeight || 0);
    const availH = window.innerHeight - siteHeaderH - mapHeaderH - siteFooterH - totalReserved;
    mapContainer.style.height = availH + 'px';
    mapContainer.style.paddingBottom = '';
    // Google Maps にリサイズを通知 + 開いているポップアップを再オープン（auto-pan を新サイズで再評価）
    requestAnimationFrame(() => {
      google.maps.event.trigger(map, 'resize');
      try {
        if (_cityInfoWindow && _cityInfoWindow.getMap && _cityInfoWindow.getMap()) {
          const pos = _cityInfoWindow.getPosition && _cityInfoWindow.getPosition();
          const content = _cityInfoWindow.getContent && _cityInfoWindow.getContent();
          if (pos && content) {
            // 一度閉じて再オープン → Google Maps の auto-pan が新 viewport で再計算される
            _cityInfoWindow.close();
            setTimeout(() => {
              _cityInfoWindow.setPosition(pos);
              _cityInfoWindow.open(map);
            }, 60);
          }
        }
      } catch(e) {}
    });
  }
  window.toggleTeamList = function() {
    teamListOpen = !teamListOpen;
    document.getElementById('team-list-panel').classList.toggle('open', teamListOpen);
    document.getElementById('btn-show-list').style.display = teamListOpen ? 'none' : 'flex';
    applyMapPadding(teamListOpen);
  };
  window.closeTeamList = function() {
    teamListOpen = false;
    document.getElementById('team-list-panel').classList.remove('open');
    document.getElementById('btn-show-list').style.display = 'flex';
    applyMapPadding(false);
  };
  // カテゴリバッジ固定値セット（teamData代入後に一度だけ実行）
  (function(){
    const _cc = {elem:0,jhs:0,hs:0,univ:0,club:0,independent:0};
    teamData.forEach(t=>{ if(_cc[t.cat]!==undefined) _cc[t.cat]++; });
    const _lbl = {elem:'小',jhs:'中',hs:'高',univ:'大',club:'企',independent:'独'};
    const _id  = {elem:'hdr-cat-elem',jhs:'hdr-cat-jhs',hs:'hdr-cat-hs',univ:'hdr-cat-univ',club:'hdr-cat-club',independent:'hdr-cat-ind'};
    Object.entries(_id).forEach(([cat,eid])=>{
      const el=document.getElementById(eid);
      if(el) el.innerHTML = _cc[cat]+'<span class="hdr-cat-lbl">'+_lbl[cat]+'</span>';
    });
  })();
  renderTeamPins(); // チームピン初期表示（全関数定義後）
  initCitySelect();  // 市区町村ドロップダウン初期化
  window.togglePins=function(v){showPins=v;renderTeamPins();};

  window.toggleTeamCat=function(cat,btn){
    teamActiveCats.has(cat)?teamActiveCats.delete(cat):teamActiveCats.add(cat);
    btn.classList.toggle('on');renderTeamPins();
  };
  window.filterTeamPins=function(){renderTeamPins();};
  // ── HAMBURGER ──
  const sidebar=document.getElementById('sidebar');
  const backdrop=document.getElementById('backdrop');
  const hbg=document.getElementById('hbg');
  // desktop: show / mobile: hidden（ハンバーガーで開閉）
  if(isMobile()){
    sidebar.classList.add('hidden');
  } else {
    sidebar.classList.remove('hidden');
  }
  // ══════════════════════════════════════════
  // 市町村詳細グラフ
  // ══════════════════════════════════════════
  const CHART_COLORS = {
    elem:'#3b82f6', jhs:'#059669', hs:'#d97706', univ:'#7c3aed', club:'#dc2626'
  };
  const CHART_CATS  = ['elem','jhs','hs','univ','club'];
  const CHART_LABELS= {elem:'小学生',jhs:'中学生',hs:'高校生',univ:'大学生',club:'企業・クラブ'};
  window.openChartModal = function(cityName) {
    const d = cityMap[cityName];
    if (!d) return;
    if (window.Analytics) window.Analytics.modalOpen('chart', {city: cityName});
    const modal = document.getElementById('chart-modal');
    document.getElementById('chart-title').textContent = cityName + ' 野球人口詳細';
    // 参加率（小学生・中学生）。登録チームなしは数字の代わりにその旨を出す
    const RATE_SRC = {elem:'令和7年度学校便覧・義務教育学校1〜6年を含む', jhs:'令和7年度学校便覧・市町村立中学校＋義務教育学校7〜9年'};
    const rateArea = document.getElementById('chart-rate-area');
    rateArea.innerHTML = RATE_CATS.map((c,i) => {
      const rate = rateAll(d, c);
      if (rate === null) return '';
      const noTeam = hasNoTeam(d, c);
      return `<div class="chart-rate-box"${i>0?' style="border-top:1px solid var(--border);border-radius:0;"':''}>
           <div class="chart-rate-num"${noTeam?' style="font-size:16px;color:var(--ink-3);"':''}>${noTeam ? NO_TEAM_LABEL : rate.toFixed(1)+'%'}</div>
           <div class="chart-rate-label">${CAT_JP[c]}参加率<br><span style="font-size:9px;">${RATE_BASE_JP[c]} ${d[RATE_BASE[c]].toLocaleString()}人（${RATE_SRC[c]}）</span></div>
         </div>`;
    }).join('');
    const total = CHART_CATS.reduce((s,c)=>(s+(d[c+'_m']||0)+(d[c+'_f']||0)), 0);
    document.getElementById('chart-sub').textContent = `合計 ${total}人`;
    const bars = document.getElementById('chart-bars');
    bars.innerHTML = '';
    // カテゴリ別棒グラフ（男女セット）
    bars.innerHTML += '<div class="chart-section">▌ カテゴリ別人数</div>';
    const catMax = Math.max(1, ...CHART_CATS.map(c=>(d[c+'_m']||0)+(d[c+'_f']||0)));
    CHART_CATS.forEach(c => {
      const m = d[c+'_m']||0, f = d[c+'_f']||0, tot = m+f;
      if (tot === 0) return;
      const pct = Math.round(tot/catMax*100);
      bars.innerHTML += `
        <div class="chart-bar-wrap">
          <div class="chart-bar-label"><span>${CHART_LABELS[c]}</span><span>${tot}人 (男${m} 女${f})</span></div>
          <div class="chart-bar-track">
            <div class="chart-bar-fill" style="width:${pct}%;background:${CHART_COLORS[c]};">
              <span class="chart-bar-val">${tot > 0 ? tot+'人' : ''}</span>
            </div>
          </div>
        </div>`;
    });
    // チーム数（カテゴリ別）
    const cityTeams = teamData.filter(t => t.city === d.city);
    if (cityTeams.length > 0) {
      const teamCatColors = {elem:'#3b82f6',jhs:'#059669',hs:'#d97706',univ:'#7c3aed',club:'#dc2626'};
      const catCounts = {};
      cityTeams.forEach(t => { catCounts[t.cat] = (catCounts[t.cat]||0)+1; });
      const teamMax = Math.max(...Object.values(catCounts));
      bars.innerHTML += '<div class="chart-section">チーム数</div>';
      bars.innerHTML += `<div style="font-size:11px;color:#999;margin-bottom:8px;">登録チーム合計 <span style="font-size:18px;font-variant-numeric:tabular-nums;color:var(--ink);">${cityTeams.length}</span> 件</div>`;
      CHART_CATS.forEach(c => {
        const n = catCounts[c] || 0;
        if (!n) return;
        const pct = Math.round(n / teamMax * 100);
        bars.innerHTML += `
          <div class="chart-bar-wrap">
            <div class="chart-bar-label"><span>${CHART_LABELS[c]}</span><span>${n}チーム</span></div>
            <div class="chart-bar-track">
              <div class="chart-bar-fill" style="width:${pct}%;background:${teamCatColors[c]};">
                <span class="chart-bar-val">${n}チーム</span>
              </div>
            </div>
          </div>`;
      });
    }
    // 県内順位（市町村データ全体で何位か）
    const allCities = Object.values(cityMap).filter(x=>!x.city.includes('区')||x.city==='さいたま市');
    const sorted = [...allCities].sort((a,b)=>
      (CHART_CATS.reduce((s,c)=>(s+(b[c+'_m']||0)+(b[c+'_f']||0)),0)) -
      (CHART_CATS.reduce((s,c)=>(s+(a[c+'_m']||0)+(a[c+'_f']||0)),0))
    );
    const rank = sorted.findIndex(x=>x.city===d.city) + 1;
    // 参加率順位（小学生・中学生。登録チームなしの市町村には順位を付けない）
    const rateRankHtml = RATE_CATS.map(c => {
      if (rateAll(d, c) === null || hasNoTeam(d, c)) return '';
      const withBase = allCities.filter(x=>x[RATE_BASE[c]]>0);
      const rateSorted = [...withBase].sort((a,b)=>rateAll(b,c)-rateAll(a,c));
      const rateRank = rateSorted.findIndex(x=>x.city===d.city)+1;
      return rateRank ? `<div>
          <span style="font-size:10px;color:#999;">${CAT_JP[c]}参加率</span><br>
          <span style="font-size:20px;font-weight:700;color:var(--ink);">第 <span style="font-size:28px;">${rateRank}</span> 位</span>
          <span style="font-size:11px;color:#999;"> / ${withBase.length}</span>
        </div>` : '';
    }).join('');
    bars.innerHTML += `<div class="chart-section">県内順位</div>
      <div style="display:flex;gap:16px;align-items:baseline;padding:6px 0;flex-wrap:wrap;">
        <div>
          <span style="font-size:10px;color:#999;">人数</span><br>
          <span style="font-size:20px;font-weight:700;color:var(--ink);">第 <span style="font-size:28px;">${rank}</span> 位</span>
          <span style="font-size:11px;color:#999;"> / ${sorted.length}</span>
        </div>
        ${rateRankHtml}
      </div>`;
    modal.classList.add('open');
    modal.onclick = e => { if (e.target === modal) window.closeChartModal(); };
  };
  window.closeChartModal = function() {
    document.getElementById('chart-modal').classList.remove('open');
  };

  // ── 全モーダル共通: ESCで閉じる ──
  document.addEventListener('keydown', function(e) {
    if (e.key !== 'Escape') return;
    // 開いているモーダルを優先度順に閉じる
    const chart = document.getElementById('chart-modal');
    const cmp = document.getElementById('cmp-modal');
    if (chart && chart.classList.contains('open')) { window.closeChartModal(); return; }
    if (cmp && cmp.classList.contains('open')) { window.closeCmpModal && window.closeCmpModal(); return; }
    // チームリストパネル
    const tlp = document.getElementById('team-list-panel');
    if (tlp && tlp.classList.contains('open')) { window.closeTeamList && window.closeTeamList(); return; }
    // 近傍パネル
    const nbp = document.getElementById('nearby-panel');
    if (nbp && nbp.classList.contains('open')) { window.closeNearby && window.closeNearby(); return; }
    // モバイルのサイドバー
    const sb = document.getElementById('sidebar');
    if (sb && !sb.classList.contains('hidden') && window.innerWidth <= 768) {
      window.closeSidebar && window.closeSidebar(); return;
    }
  });

  // ══════════════════════════
  // 市町村比較モード
  // ══════════════════════════
  const CMP_CATS   = ['elem','jhs','hs','univ','club'];
  const CMP_LABELS = {elem:'小学生',jhs:'中学生',hs:'高校生',univ:'大学生',club:'企業・クラブ'};
  const CMP_COLORS = {elem:'#3b82f6',jhs:'#059669',hs:'#d97706',univ:'#7c3aed',club:'#dc2626'};

  function _cmpInitSelects(defaultA) {
    const cities = Object.values(cityMap)
      .filter(d => !d.city.includes('区') || d.city === 'さいたま市')
      .map(d => d.city).sort((a,b)=>a.localeCompare(b,'ja'));
    ['cmp-sel-a','cmp-sel-b'].forEach((id,idx) => {
      const sel = document.getElementById(id);
      if (!sel || sel.options.length > 1) return;
      sel.innerHTML = '<option value="">選択してください</option>';
      cities.forEach(c => {
        const o = document.createElement('option');
        o.value = o.textContent = c;
        sel.appendChild(o);
      });
    });
    if (defaultA) document.getElementById('cmp-sel-a').value = defaultA;
  }

  window.renderCmp = function() {
    const nameA = document.getElementById('cmp-sel-a').value;
    const nameB = document.getElementById('cmp-sel-b').value;
    const body  = document.getElementById('cmp-body');
    if (!nameA || !nameB) { body.innerHTML = '<div style="text-align:center;color:#999;padding:20px;font-size:12px;">2つの市町村を選択してください</div>'; return; }
    const dA = cityMap[nameA], dB = cityMap[nameB];
    if (!dA || !dB) return;
    // アナリティクス: 市町村比較イベント
    if (window.Analytics) window.Analytics.cityCompare(nameA, nameB);

    const totalA = CMP_CATS.reduce((s,c)=>s+(dA[c+'_m']||0)+(dA[c+'_f']||0),0);
    const totalB = CMP_CATS.reduce((s,c)=>s+(dB[c+'_m']||0)+(dB[c+'_f']||0),0);
    // 参加率（小学生・中学生）。登録チームなしは数字の代わりにその旨を出す
    const rateTxt = (dX, c) => {
      const r = rateAll(dX, c);
      return r===null ? '－' : hasNoTeam(dX, c) ? NO_TEAM_LABEL : r.toFixed(1)+'%';
    };
    const rateKpi = (dX, c) => hasNoTeam(dX, c) && rateAll(dX, c)!==null
      ? `<span style="font-size:12px;color:var(--ink-3);">${NO_TEAM_LABEL}</span>` : rateTxt(dX, c);
    const teamsA = teamData.filter(t=>t.city===nameA).length;
    const teamsB = teamData.filter(t=>t.city===nameB).length;

    // 県内順位
    const allCities = Object.values(cityMap).filter(d=>!d.city.includes('区')||d.city==='さいたま市');
    const sorted = [...allCities].sort((a,b)=>
      CMP_CATS.reduce((s,c)=>(s+(b[c+'_m']||0)+(b[c+'_f']||0)),0) -
      CMP_CATS.reduce((s,c)=>(s+(a[c+'_m']||0)+(a[c+'_f']||0)),0));
    const rankA = sorted.findIndex(d=>d.city===nameA)+1;
    const rankB = sorted.findIndex(d=>d.city===nameB)+1;

    function winner(a,b,higherIsBetter=true){
      if(a===null||b===null) return '';
      const win = higherIsBetter ? a>b : a<b;
      return win ? '<span class="cmp-winner a">◀ A</span>' : (a<b ? '<span class="cmp-winner b">B ▶</span>' : '');
    }
    function pct(v,max){ return max>0 ? Math.round(v/max*100) : 0; }

    // KPIカード
    const kpiHtml = `
      <div class="cmp-kpi-row">
        <div class="cmp-kpi" style="border-top:3px solid #2563eb">
          <div class="cmp-kpi-val" style="color:#2563eb">${totalA.toLocaleString()}</div>
          <div class="cmp-kpi-lbl">競技者数合計</div>
        </div>
        <div class="cmp-kpi" style="border-top:3px solid #d97706">
          <div class="cmp-kpi-val" style="color:#d97706">${totalB.toLocaleString()}</div>
          <div class="cmp-kpi-lbl">競技者数合計</div>
        </div>
      </div>
      ${RATE_CATS.map(c => `<div class="cmp-kpi-row">
        <div class="cmp-kpi">
          <div class="cmp-kpi-val">${rateKpi(dA, c)}</div>
          <div class="cmp-kpi-lbl">${CAT_JP[c]}参加率</div>
        </div>
        <div class="cmp-kpi">
          <div class="cmp-kpi-val">${rateKpi(dB, c)}</div>
          <div class="cmp-kpi-lbl">${CAT_JP[c]}参加率</div>
        </div>
      </div>`).join('')}
      <div class="cmp-kpi-row">
        <div class="cmp-kpi">
          <div class="cmp-kpi-val">${teamsA}</div>
          <div class="cmp-kpi-lbl">登録チーム数</div>
        </div>
        <div class="cmp-kpi">
          <div class="cmp-kpi-val">${teamsB}</div>
          <div class="cmp-kpi-lbl">登録チーム数</div>
        </div>
      </div>
      <div class="cmp-kpi-row">
        <div class="cmp-kpi">
          <div class="cmp-kpi-val">第${rankA}位</div>
          <div class="cmp-kpi-lbl">県内順位</div>
        </div>
        <div class="cmp-kpi">
          <div class="cmp-kpi-val">第${rankB}位</div>
          <div class="cmp-kpi-lbl">県内順位</div>
        </div>
      </div>`;

    // カテゴリ別棒グラフ（横並び）
    const catMax = Math.max(1,...CMP_CATS.map(c=>Math.max((dA[c+'_m']||0)+(dA[c+'_f']||0),(dB[c+'_m']||0)+(dB[c+'_f']||0))));
    let barsHtml = '<div class="cmp-bar-section">カテゴリ別 競技者数</div>';
    CMP_CATS.forEach(c => {
      const vA = (dA[c+'_m']||0)+(dA[c+'_f']||0);
      const vB = (dB[c+'_m']||0)+(dB[c+'_f']||0);
      if(!vA && !vB) return;
      barsHtml += `
        <div class="cmp-bar-wrap">
          <div class="cmp-bar-label">
            <span style="font-weight:700;color:${CMP_COLORS[c]}">${CMP_LABELS[c]}</span>
            <span>${vA.toLocaleString()} vs ${vB.toLocaleString()} 人 ${winner(vA,vB)}</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">
            <div class="cmp-bar-track"><div class="cmp-bar-fill" style="width:${pct(vA,catMax)}%;background:#2563eb"></div></div>
            <div class="cmp-bar-track"><div class="cmp-bar-fill" style="width:${pct(vB,catMax)}%;background:#d97706"></div></div>
          </div>
        </div>`;
    });

    // 参加率比較バー（小学生・中学生）
    RATE_CATS.forEach(c => {
      const rateA = rateAll(dA, c), rateB = rateAll(dB, c);
      if(rateA===null && rateB===null) return;
      const rMax = Math.max(rateA||0, rateB||0, 1);
      // どちらかが登録チームなしのときは勝ち負けを付けない
      const win = (hasNoTeam(dA, c) || hasNoTeam(dB, c)) ? '' : winner(rateA,rateB);
      barsHtml += `<div class="cmp-bar-section">${CAT_JP[c]}参加率</div>
        <div class="cmp-bar-wrap">
          <div class="cmp-bar-label"><span>参加率</span><span>${rateTxt(dA, c)} vs ${rateTxt(dB, c)} ${win}</span></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">
            <div class="cmp-bar-track"><div class="cmp-bar-fill" style="width:${pct(rateA||0,rMax)}%;background:#2563eb"></div></div>
            <div class="cmp-bar-track"><div class="cmp-bar-fill" style="width:${pct(rateB||0,rMax)}%;background:#d97706"></div></div>
          </div>
        </div>`;
    });

    body.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px">
        <div class="cmp-col-title a" style="display:inline-flex;align-items:center;gap:4px"><span class="msi" style="font-size:14px;color:#3b82f6">circle</span>${nameA}</div>
        <div class="cmp-col-title b" style="display:inline-flex;align-items:center;gap:4px"><span class="msi" style="font-size:14px;color:#d97706">circle</span>${nameB}</div>
      </div>
      ${kpiHtml}
      ${barsHtml}`;
  };

  window.openCmpModal = function(defaultCity) {
    if (window.Analytics) window.Analytics.modalOpen('compare', {city: defaultCity || ''});
    _cmpInitSelects(defaultCity);
    document.getElementById('cmp-modal').classList.add('open');
    window.renderCmp();
    document.getElementById('cmp-modal').onclick = e => {
      if(e.target===document.getElementById('cmp-modal')) window.closeCmpModal();
    };
  };
  window.closeCmpModal = function() {
    document.getElementById('cmp-modal').classList.remove('open');
  };
  // Escape キーでモーダルを閉じる
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      window.closeChartModal();
      if (window.closeCmpModal) window.closeCmpModal();
    }
  });
  // ══════════════════════════════════════════
  // 現在地から近いチーム検索
  // ══════════════════════════════════════════
  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLng = (lng2-lng1)*Math.PI/180;
    const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }

  // チームの最適座標を返す（活動場所座標 > チーム住所座標）
  function _teamBestCoords(t) {
    const _pc = (t.place && t.place !== '-') ? PLACE_COORDS[t.place] : null;
    const lat = _pc ? _pc[0] : t.lat;
    const lng = _pc ? _pc[1] : t.lng;
    if (!lat || !lng) {
      // cityDataからフォールバック
      const cd = cityMap[t.city];
      if (cd && cd.lat && cd.lng) return [cd.lat, cd.lng];
      return null;
    }
    return [lat, lng];
  }

  // 現在地キャッシュ（セッション中に再利用）
  let _cachedUserLoc = null;

  // 近くのチーム検索（位置情報 or 地図タップ or フォールバック）
  function _doNearbySearch(lat, lng, usedFallback) {
    const btn = document.getElementById('btn-nearby');
    btn.classList.remove('locating');
    btn.innerHTML = '<span class="msi" style="font-size:18px">my_location</span>';
    if (userLocMarker) userLocMarker.map = null;
    if (!usedFallback) {
      const el = document.createElement('div');
      el.className = 'loc-pulse';
      userLocMarker = new google.maps.marker.AdvancedMarkerElement({
        position: {lat, lng},
        content: el,
        map,
        title: '現在地',
      });
    }
    const visible = teamData.filter(t => teamActiveCats.has(t.cat));
    const withDist = visible
      .map(t => {
        const coords = _teamBestCoords(t);
        if (!coords) return null;
        return { ...t, _blat: coords[0], _blng: coords[1], km: haversineKm(lat, lng, coords[0], coords[1]) };
      })
      .filter(Boolean)
      .sort((a,b) => a.km - b.km)
      .slice(0, 20);
    const body = document.getElementById('nbp-body');
    body.innerHTML = '';
    const headerNote = usedFallback
      ? '<div style="font-size:10px;color:var(--caution);padding:4px 8px 0;text-align:center;display:flex;align-items:center;justify-content:center;gap:3px"><span class="msi" style="font-size:12px">push_pin</span>地図の中心から近い順に表示しています</div>'
      : '<div style="font-size:10px;color:#059669;padding:4px 8px 0;text-align:center;"><span style="display:inline-flex;align-items:center;gap:3px"><span class="msi" style="font-size:12px">place</span>指定地点から近い順に表示</span><br><span style="color:var(--ink-3);font-size:9px;">（再タップで地点を変更できます）</span></div>';
    if (!withDist.length) {
      body.innerHTML = headerNote + '<div class="nbp-empty">表示中のチームがありません。</div>';
    } else {
      const n=document.createElement('div'); n.innerHTML=headerNote; body.appendChild(n.firstElementChild);
      withDist.forEach((t, i) => {
        const col = CAT_COLOR[t.cat] || '#888';
        const km = t.km < 1 ? Math.round(t.km*1000)+'m' : t.km.toFixed(1)+'km';
        const item = document.createElement('div');
        item.className = 'nbp-item';
        const nbpBall = t.ball==='硬式'
          ? `<span style="display:inline-block;padding:0 4px;border-radius:6px;font-size:8px;font-weight:700;background:#fff3cc;color:#a07000;border:1px solid #e8c840;margin-left:3px;">硬式</span>`
          : t.ball==='軟式'
          ? `<span style="display:inline-block;padding:0 4px;border-radius:6px;font-size:8px;font-weight:700;background:#e8f3ff;color:#1a6ab0;border:1px solid #a8ccee;margin-left:3px;">軟式</span>`
          : '';
        const nbpLinks = [
          t.hp      && t.hp!=='-'      ? `<a href="${_escHtml(t.hp)}"        target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:#3b82f6;text-decoration:none;display:inline-flex;align-items:center" title="HP"><span class="msi" style="font-size:13px">public</span></a>` : '',
          t.x_url   && t.x_url!=='-'   ? `<a href="${_escHtml(t.x_url)}"     target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:#000;text-decoration:none;display:inline-flex;align-items:center" title="X (Twitter)"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>` : '',
          t.ig      && t.ig!=='-'      ? `<a href="${_escHtml(t.ig)}"        target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:#e1306c;text-decoration:none;display:inline-flex;align-items:center" title="Instagram"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg></a>` : '',
          t.other_url && t.other_url!=='-' ? `<a href="${_escHtml(t.other_url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:#555;text-decoration:none;display:inline-flex;align-items:center" title="Link"><span class="msi" style="font-size:13px">link</span></a>` : '',
        ].filter(Boolean).join(' ');
        item.innerHTML = `
          <div class="nbp-rank">${i+1}</div>
          <div class="nbp-dot" style="background:${col};"></div>
          <div class="nbp-info">
            <div class="nbp-name">${window.JPPhrase ? window.JPPhrase.wrapHTML(t.name, _escHtml) : _escHtml(t.name)}${nbpBall}</div>
            <div class="nbp-meta">${_escHtml(t.city)}・${CAT_JP2[t.cat]}${t.gender==='female'?' (女子)':''}${nbpLinks ? ' '+nbpLinks : ''}</div>
          </div>
          <div class="nbp-km">${km}</div>`;
        item.addEventListener('click', () => {
          const tLat = t._blat, tLng = t._blng;
          window.closeNearby();
          if (t.cat === 'elem') {
            // 小学生：ピンにジャンプ
            if (!showPins) { showPins=true; const cb=document.getElementById('chk-pins'); if(cb) cb.checked=true; renderTeamPins(); }
            map.setCenter({lat:tLat, lng:tLng}); map.setZoom(15);
            setTimeout(() => {
              const target = teamPinLayers.find(layer => layer._teamName === t.name);
              if (target) {
                map.setCenter(target.position); map.setZoom(15);
                setTimeout(() => {
                  const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
                  _iw.open({map, anchor: target});
                }, 300);
              }
            }, 500);
          } else {
            // 非小学生：市町村ズーム＋チーム情報ポップアップ
            const cityEntry = (useWardView ? [...wardData,...cityData.filter(x=>x.city!=='さいたま市')] : cityData)
              .find(x => x.city === t.city);
            const popLat = cityEntry ? cityEntry.lat : tLat;
            const popLng = cityEntry ? cityEntry.lng : tLng;
            map.setCenter({lat:popLat, lng:popLng}); map.setZoom(13);
            setTimeout(() => {
              const _iw = new google.maps.InfoWindow({content: teamPopupHTML(t)});
              _iw.setPosition(new google.maps.LatLng(popLat, popLng));
              _iw.open(map);
              _panForPopup();
            }, 400);
          }
        });
        body.appendChild(item);
      });
    }
    document.getElementById('nbp-dist').textContent =
      withDist.length ? `最寄り ${withDist[0].km < 1 ? Math.round(withDist[0].km*1000)+'m' : withDist[0].km.toFixed(1)+'km'}` : '';
    if (window.IgFeed) { try { window.IgFeed.nearby(body, lat, lng); } catch(e){} }
    document.getElementById('nearby-panel').classList.add('open');
    if (!usedFallback) { map.setCenter({lat, lng}); map.setZoom(13); }
  }

  // ── 地図タップモード管理 ──
  let _tapModeActive = false;
  let _tapOverlay = null; // 透明オーバーレイ要素

  function _enterTapMode() {
    _tapModeActive = true;
    const banner = document.getElementById('loc-tap-banner');
    const mapC = document.getElementById('map-container');
    if (banner) banner.classList.add('show');
    if (mapC) mapC.classList.add('tap-mode');
    const btn = document.getElementById('btn-nearby');
    btn.classList.remove('locating');
    btn.innerHTML = '<span class="msi" style="font-size:18px">my_location</span>';

    // 地図の上に透明オーバーレイを配置してすべてのレイヤークリックを遮断
    _tapOverlay = document.createElement('div');
    _tapOverlay.id = 'tap-overlay';
    _tapOverlay.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;z-index:900;cursor:crosshair;background:transparent;';
    const mapEl = document.getElementById('map');
    mapEl.parentElement.insertBefore(_tapOverlay, mapEl.nextSibling);

    _tapOverlay.addEventListener('click', function(e) {
      e.stopPropagation();
      e.preventDefault();
      // クリック位置をmap座標に変換（Google Maps Projection を使用）
      const mapRect = mapEl.getBoundingClientRect();
      const x = e.clientX - mapRect.left;
      const y = e.clientY - mapRect.top;
      const proj = map.getProjection();
      const topRight = proj.fromLatLngToPoint(map.getBounds().getNorthEast());
      const bottomLeft = proj.fromLatLngToPoint(map.getBounds().getSouthWest());
      const scale = Math.pow(2, map.getZoom());
      const worldPoint = new google.maps.Point(
        x / scale + bottomLeft.x,
        y / scale + topRight.y
      );
      const latlng = proj.fromPointToLatLng(worldPoint);
      _exitTapMode();
      _cachedUserLoc = { lat: latlng.lat(), lng: latlng.lng(), _ts: Date.now() };
      _doNearbySearch(latlng.lat(), latlng.lng(), false);
    });
  }

  function _exitTapMode() {
    _tapModeActive = false;
    const banner = document.getElementById('loc-tap-banner');
    const mapC = document.getElementById('map-container');
    if (banner) banner.classList.remove('show');
    if (mapC) mapC.classList.remove('tap-mode');
    if (_tapOverlay) {
      _tapOverlay.remove();
      _tapOverlay = null;
    }
  }

  window.cancelTapMode = function() {
    _exitTapMode();
  };

  window.searchNearby = function() {
    // タップモード中なら解除
    if (_tapModeActive) { _exitTapMode(); return; }

    const btn = document.getElementById('btn-nearby');

    // キャッシュがあれば再利用（5分以内は再取得しない）
    if (_cachedUserLoc && _cachedUserLoc._ts && (Date.now() - _cachedUserLoc._ts < 300000)) {
      _doNearbySearch(_cachedUserLoc.lat, _cachedUserLoc.lng, false);
      return;
    }

    // Geolocation失敗時 → 地図タップモードに切り替え
    const runWithTapMode = () => {
      btn.classList.remove('locating');
      btn.innerHTML = '<span class="msi" style="font-size:18px">my_location</span>';
      _enterTapMode();
    };

    if (!navigator.geolocation) { runWithTapMode(); if (window.Analytics) window.Analytics.gpsUse('unavailable'); return; }

    btn.classList.add('locating');
    btn.innerHTML = '<span class="msi" style="font-size:18px">hourglass_empty</span>';
    if (window.Analytics) window.Analytics.gpsUse('requested');

    const timer = setTimeout(() => { runWithTapMode(); }, 10000);

    navigator.geolocation.getCurrentPosition(
      pos => {
        clearTimeout(timer);
        _cachedUserLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude, _ts: Date.now() };
        if (window.Analytics) window.Analytics.gpsUse('granted');
        _doNearbySearch(pos.coords.latitude, pos.coords.longitude, false);
      },
      (err) => {
        clearTimeout(timer);
        console.warn('Geolocation error:', err.code, err.message);
        if (window.Analytics) window.Analytics.gpsUse(err.code === 1 ? 'denied' : 'unavailable');
        runWithTapMode();
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
    );
  };

  window.closeNearby = function() {
    document.getElementById('nearby-panel').classList.remove('open');
    _exitTapMode();
    if (window.IgFeed) { try { window.IgFeed.panelClosed(); } catch(e){} }
  };
  // ══════════════════════════════════════════
  // 市区町村フィルター
  // ══════════════════════════════════════════
  // ドロップダウンの選択肢を cityData から生成
  function initCitySelect() {
    const sel = document.getElementById('city-select');
    if (!sel) return;
    // 区ごと表示時は区＋さいたま市以外の市町村、通常は63市町村
    const cities = useWardView
      ? [...wardData.map(d => d.city), ...cityData.filter(d => d.city !== 'さいたま市').map(d => d.city)]
          .sort((a,b) => a.localeCompare(b, 'ja'))
      : [...new Set(cityData.map(d => d.city))].sort((a,b) => a.localeCompare(b, 'ja'));
    const placeholder = useWardView ? '── 市区町村を選択 ──' : '── 市町村を選択 ──';
    sel.innerHTML = `<option value="">${placeholder}</option>`;
    cities.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      sel.appendChild(opt);
    });
    // タイトル更新
    const titleEl = document.getElementById('city-section-title');
    if (titleEl) titleEl.textContent = useWardView ? '市区町村絞り込み' : '市町村絞り込み';
  }
  window.applyCityFilter = function(cityName) {
    selectedCity = cityName || null;
    selectedCityCat = null; // カテゴリ絞り込みリセット
    // フィルターバー表示
    const bar = document.getElementById('city-filter-bar');
    if (selectedCity) {
      const count = teamData.filter(t => _cityMatch(t.city, selectedCity)).length;
      document.getElementById('city-filter-name').innerHTML = '<span class="msi" style="font-size:14px;vertical-align:-2px">place</span> ' + selectedCity;
      document.getElementById('city-filter-count').textContent = count + 'チーム';
      bar.classList.add('show');
    } else {
      bar.classList.remove('show');
    }
    // ドロップダウン同期
    const sel = document.getElementById('city-select');
    if (sel) sel.value = selectedCity || '';
    // タブをリセット（絞り込み解除時は「全て」に戻す）
    if (!selectedCity && typeof window.setTlpTab === 'function') window.setTlpTab('all');
    // チームリスト更新 & 開く
    renderTeamPins();
    if (selectedCity) {
      if (!teamListOpen) window.toggleTeamList();
      // スマホはボトムナビバッジのactiveも更新
      const bnavBtn = document.getElementById('bnav-list');
      if (bnavBtn) bnavBtn.classList.add('active');
      // ── ズーム＋ポップアップ ──
      const zoomAndPopup = () => {
        // パネル分の下側パディングを確保（パネル高さ=60vh）
        const panelH = teamListOpen ? Math.round(window.innerHeight * 0.6) : 40;
        // 市区町村の中心座標を使ってズーム＋ポップアップ
        const all = useWardView
          ? [...wardData, ...cityData.filter(x => x.city !== 'さいたま市')]
          : cityData;
        const entry = all.find(d => d.city === selectedCity);
        if (entry && entry.lat && entry.lng) {
          map.setCenter({lat:entry.lat, lng:entry.lng}); map.setZoom(12);
          setTimeout(() => {
            const d = (useWardView ? [...wardData,...cityData.filter(x=>x.city!=='さいたま市')] : cityData).find(x=>x.city===selectedCity);
            if (d) {
              _ensureCityInfoWindow();
              const iw = _cityInfoWindow;
              iw.setContent(popupHTML(d));
              iw.setPosition(new google.maps.LatLng(entry.lat, entry.lng));
              iw.open(map);
              setTimeout(_panForPopup, 300);
            }
          }, 400);
        }
      };
      setTimeout(zoomAndPopup, 100);
    }
  }
  window.setMapType = function(type) {
    map.setMapTypeId(type);
    document.querySelectorAll('.mtype-btn,.smtype-btn').forEach(b => b.classList.toggle('active', b.dataset.mtype === type));
  };
  window.resetMapView = function() {
    const sidebarW = !isMobile() ? 280 : 0;
    map.fitBounds(SAITAMA_BOUNDS, {
      left: sidebarW + 10, top: 10, right: 10, bottom: 10
    });
    // エリアフィルター解除
    if (areaFilterActive) {
      areaFilterActive = false;
      const btn = document.getElementById('btn-area-filter');
      if (btn) { btn.innerHTML = '<span class="msi" style="font-size:14px;vertical-align:-2px">crop_free</span> エリア絞込'; btn.style.background = ''; }
      update();
    }
  };

  window.focusCity = function(cityName) {
    // モバイル: サイドバーを閉じて地図を見えるようにする
    if (isMobile()) {
      const sb = document.getElementById('sidebar');
      if (sb && !sb.classList.contains('hidden')) {
        sb.classList.add('hidden');
        const hbg = document.getElementById('hbg');
        if (hbg) hbg.classList.remove('open');
        const bd = document.getElementById('backdrop');
        if (bd) bd.classList.remove('show');
      }
    }
    window.applyCityFilter(cityName);
    _pushState();
  };
  window.selectCityFilter = function(cityName) {
    window.applyCityFilter(cityName);
  };
  window.clearCityFilter = function() {
    window.applyCityFilter('');
  };
  // カテゴリ指定付き市区町村フィルター（バッジタップ）
  window.applyCityFilterByCat = function(cityName, cat) {
    const CAT_JP3={elem:'小学生',jhs:'中学生',hs:'高校生',univ:'大学生',club:'企業・クラブ'};
    selectedCity = cityName;
    selectedCityCat = cat;
    // フィルターバー表示
    const bar = document.getElementById('city-filter-bar');
    const count = teamData.filter(t => _cityMatch(t.city, cityName) && t.cat === cat).length;
    document.getElementById('city-filter-name').innerHTML = '<span class="msi" style="font-size:14px;vertical-align:-2px">place</span> ' + cityName + '｜' + (CAT_JP3[cat]||cat);
    document.getElementById('city-filter-count').textContent = count + 'チーム';
    bar.classList.add('show');
    // ドロップダウン同期
    const sel = document.getElementById('city-select');
    if(sel) sel.value = cityName;
    // リスト更新して開く
    renderTeamPins();
    if(!teamListOpen) window.toggleTeamList();
    const bnavBtn = document.getElementById('bnav-list');
    if(bnavBtn) bnavBtn.classList.add('active');
    // タブをカテゴリに合わせる
    const tabCats = ['elem','jhs','hs','club'];
    window.setTlpTab(tabCats.includes(cat) ? cat : 'all');
    // ズーム（applyCityFilter と同じ処理）
    setTimeout(() => {
      const panelH = teamListOpen ? Math.round(window.innerHeight * 0.6) : 40;
      const all = useWardView ? [...wardData,...cityData.filter(x=>x.city!=='さいたま市')] : cityData;
      const entry = all.find(d => d.city === cityName);
      if (entry && entry.lat && entry.lng) {
        map.setCenter({lat:entry.lat, lng:entry.lng}); map.setZoom(12);
        setTimeout(() => {
          const d = cityMap[cityName];
          if (d) {
            _ensureCityInfoWindow();
            _cityInfoWindow.setContent(popupHTML(d));
            _cityInfoWindow.setPosition(new google.maps.LatLng(entry.lat, entry.lng));
            _cityInfoWindow.open(map);
          }
        }, 400);
      }
    }, 100);
  };
  // ══════════════════════════════════════════
  // スマホ ボトムナビ制御
  // ══════════════════════════════════════════
  const VIEW_LABELS = {plain:'シンプル', choro:'色分け', bubble:'バブル'};
  const VIEW_ORDER  = ['plain','choro','bubble'];
  window.bnavToggleList = function() {
    const panel = document.getElementById('team-list-panel');
    const isOpen = panel.classList.contains('open');
    // 近傍パネルは閉じる
    if(window.closeNearby) window.closeNearby();
    if (isOpen) {
      window.closeTeamList();
      document.getElementById('bnav-list').classList.remove('active');
    } else {
      window.toggleTeamList();
      document.getElementById('bnav-list').classList.add('active');
    }
  };
  window.bnavCycleView = function() {
    const idx = VIEW_ORDER.indexOf(currentView);
    const next = VIEW_ORDER[(idx + 1) % VIEW_ORDER.length];
    window.setView(next);
    // ボタンラベル更新
    const el = document.getElementById('bnav-view-label');
    if (el) el.textContent = VIEW_LABELS[next];
  };
  // チームリストが閉じたらバッジボタンのactiveを解除
  const _origCloseList = window.closeTeamList;
  window.closeTeamList = function() {
    _origCloseList();
    const btn = document.getElementById('bnav-list');
    if (btn) btn.classList.remove('active');
  };
  // ボトムナビのバッジ（チーム数）を renderTeamPins と同期
  function updateBnavBadge(n) {
    const el = document.getElementById('bnav-badge');
    if (el) el.textContent = n;
  }
  // 適用中の絞込数（市区町村 / キーワード / 性別）
  function _activeFilterCount() {
    let n = 0;
    if (selectedCity) n++;
    const kw = (document.getElementById('team-search') || {}).value || '';
    if (kw.trim()) n++;
    if (currentGender !== 'all') n++;
    return n;
  }
  // U4: サイドバー折りたたみ中/モバイルで絞込が見えなくなる問題対策。
  // 再展開導線（PC=折りたたみボタン / モバイル=絞込ボタン）に件数バッジを出す。
  function updateFilterBadge() {
    const n = _activeFilterCount();
    const cBadge = document.getElementById('collapse-badge');
    if (cBadge) {
      // 注意: 初期化中の renderTeamPins からも呼ばれるため、TDZ を避けて
      // クロージャの sidebar const ではなく getElementById で参照する
      const sb = document.getElementById('sidebar');
      const collapsed = !!sb && sb.classList.contains('pc-collapsed');
      if (n > 0 && collapsed) { cBadge.textContent = n; cBadge.classList.add('show'); }
      else cBadge.classList.remove('show');
    }
    const fBadge = document.getElementById('bnav-filter-badge');
    if (fBadge) {
      if (n > 0) { fBadge.textContent = n; fBadge.classList.add('show'); }
      else fBadge.classList.remove('show');
    }
  }
  window.toggleSidebar=function(){
    if(!isMobile()) return;
    const open=!sidebar.classList.contains('hidden');
    sidebar.classList.toggle('hidden',open);
    backdrop.classList.toggle('show',!open);
    hbg.classList.toggle('open',!open);
  };
  window.closeSidebar=function(){
    sidebar.classList.add('hidden');
    backdrop.classList.remove('show');
    hbg.classList.remove('open');
  };

  // ── PC サイドバー折りたたみ（マップ領域を最大化）──
  const PC_COLLAPSE_KEY = 'pcSidebarCollapsed';
  window.toggleSidebarPC = function() {
    const collapsed = sidebar.classList.toggle('pc-collapsed');
    const btn = document.getElementById('sidebar-collapse-btn');
    if (btn) {
      btn.classList.toggle('collapsed', collapsed);
      btn.setAttribute('aria-label', collapsed ? 'サイドバーを開く' : 'サイドバーを閉じる');
      btn.setAttribute('title', collapsed ? 'サイドバーを開く' : 'サイドバーを閉じる');
    }
    try { localStorage.setItem(PC_COLLAPSE_KEY, collapsed ? '1' : '0'); } catch(e) {}
    updateFilterBadge();
    _syncLegendFab(collapsed);
    // Google Maps にサイズ変更を通知
    setTimeout(() => {
      try { google.maps.event.trigger(map, 'resize'); } catch(e) {}
    }, 320);
  };
  // U2: 折りたたみ時のみ凡例FABを表示。展開時はポップを閉じる
  function _syncLegendFab(collapsed) {
    const fab = document.getElementById('legend-fab');
    if (fab) fab.style.display = (collapsed && !isMobile()) ? 'inline-flex' : 'none';
    if (!collapsed) {
      const pop = document.getElementById('legend-pop');
      if (pop) { pop.classList.remove('show'); pop.setAttribute('aria-hidden', 'true'); }
      if (fab) fab.setAttribute('aria-expanded', 'false');
    }
  }
  // U2: 凡例ポップオーバー（現在サイドバーに表示中の凡例セクションを複製して表示）
  window.toggleLegendPop = function() {
    const pop = document.getElementById('legend-pop');
    const fab = document.getElementById('legend-fab');
    if (!pop) return;
    const open = !pop.classList.contains('show');
    if (open) {
      const body = document.getElementById('legend-pop-body');
      if (body) {
        body.innerHTML = '';
        document.querySelectorAll('#sidebar .leg-section').forEach(sec => {
          if (getComputedStyle(sec).display === 'none') return;
          const clone = sec.cloneNode(true);
          clone.removeAttribute('id');
          clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
          body.appendChild(clone);
        });
        if (!body.children.length) body.innerHTML = '<div style="font-size:11px;color:var(--ink-3)">表示中の凡例はありません</div>';
      }
    }
    pop.classList.toggle('show', open);
    pop.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (fab) fab.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  // 初期状態を復元（PC のみ）
  try {
    if (!isMobile() && localStorage.getItem(PC_COLLAPSE_KEY) === '1') {
      sidebar.classList.add('pc-collapsed');
      const btn = document.getElementById('sidebar-collapse-btn');
      if (btn) {
        btn.classList.add('collapsed');
        btn.setAttribute('aria-label', 'サイドバーを開く');
        btn.setAttribute('title', 'サイドバーを開く');
      }
      _syncLegendFab(true);
    }
  } catch(e) {}

  // ── モバイル検索：チームリストを開いて検索欄にフォーカス ──
  window.mobOpenSearch = function() {
    const panel = document.getElementById('team-list-panel');
    if (!panel.classList.contains('open')) window.toggleTeamList();
    const btn = document.getElementById('bnav-list');
    if (btn) btn.classList.add('active');
    setTimeout(() => {
      const input = document.getElementById('tlp-search-input');
      if (input) { input.focus(); input.scrollIntoView({behavior:'smooth'}); }
    }, 320);
  };

  // ── FAB 展開/収縮 ──
  window.mobFabToggle = function() {
    const fab  = document.getElementById('mob-fab');
    const menu = document.getElementById('mob-fab-menu');
    const isOpen = menu.classList.toggle('open');
    fab.classList.toggle('open', isOpen);
    // エリア解除ボタンの表示制御
    const clr = document.getElementById('mfi-area-clear');
    if (clr) clr.style.display = areaFilterActive ? '' : 'none';
    const aBtn = document.getElementById('mfi-area');
    if (aBtn) aBtn.classList.toggle('active', areaFilterActive);
  };
  window.mobFabClose = function() {
    document.getElementById('mob-fab')?.classList.remove('open');
    document.getElementById('mob-fab-menu')?.classList.remove('open');
  };

  // ── チームリスト 3段階サイズ ──
  window.mobTlpCycleSize = function() {
    const panel = document.getElementById('team-list-panel');
    const btn   = document.getElementById('tlp-expand');
    if (!panel.classList.contains('open')) {
      panel.classList.add('open');
      panel.classList.remove('full');
      if (btn) btn.textContent = '▲';
    } else if (!panel.classList.contains('full')) {
      panel.classList.add('full');
      if (btn) btn.textContent = '▼';
    } else {
      panel.classList.remove('open','full');
      if (btn) btn.textContent = '▲';
      const listBtn = document.getElementById('bnav-list');
      if (listBtn) listBtn.classList.remove('active');
    }
  };

  // モバイルのみ展開ボタンを表示
  if (window.isMobile && isMobile()) {
    const eb = document.getElementById('tlp-expand');
    if (eb) eb.style.display = '';
  }

  applyMapPadding(false); // 初期高さを設定
  _restoreState();

  window.addEventListener('resize',()=>{
    applyMapPadding(teamListOpen);
    if(!isMobile()){
      sidebar.classList.remove('hidden');
      backdrop.classList.remove('show');
      const eb = document.getElementById('tlp-expand');
      if (eb) eb.style.display = 'none';
    } else {
      const eb = document.getElementById('tlp-expand');
      if (eb) eb.style.display = '';
    }
    update();
  });
}; // end initMap

  // ══════════════════════════════════════════════
  // 活動場所座標キャッシュ
  //   座標は静的 PLACE_COORDS が正。過去のジオコーディングで localStorage に
  //   保存された座標があれば、起動時に一度だけ上書き適用する。
  //   ※ブラウザからの再ジオコーディング（google.maps.Geocoder / Places 等の
  //     課金SKU呼び出し）は禁止。復活させないこと（COST_GUIDE.md 参照）。
  // ══════════════════════════════════════════════
  const GEO_CACHE_KEY = 'saitama_place_coords_v3';
  let _geoCache = {};

  function _loadGeoCache() {
    try {
      const s = localStorage.getItem(GEO_CACHE_KEY);
      if (s) _geoCache = JSON.parse(s);
    } catch(e) { _geoCache = {}; }
  }

  // PLACE_COORDSをジオキャッシュで上書き・追加する
  function _applyGeoCache() {
    const pc = window.PLACE_COORDS;
    if (!pc) return 0;
    let updated = 0;
    for (const [place, coords] of Object.entries(_geoCache)) {
      if (coords) {
        pc[place] = coords; // 既存更新 + 新規追加
        updated++;
      }
    }
    return updated;
  }

  // ── 起動時にキャッシュを一度だけ適用 ──
  (function initGeoCache() {
    _loadGeoCache();
    var nApplied = _applyGeoCache();
    if (nApplied > 0 && window.renderTeamPins) window.renderTeamPins();
  })();

  // ══════════════════════════════════════════
  // クラウドソーシング差分オーバーレイ
  //   承認済みのチーム情報（修正/新規）を GAS から取得し、土台(teams-data.js)に重ねる。
  //   - 修正(edit): 既存チームの非空フィールドを上書き（有効座標があれば移動も可）
  //   - 新規(new) : 新しいチームを追加（有効座標が必須）
  //   反映後 renderTeamPins()+update() でリスト・ピン・集計を再描画（git push 不要・即反映）
  //   TEAM_GAS_URL 未設定なら何もしない（従来どおり）
  // ══════════════════════════════════════════
  (function initTeamOverlay() {
    var cfg = window.APP_CONFIG || {};
    var url = cfg.TEAM_GAS_URL || '';
    if (!url) return;
    var EDIT_FIELDS = ['cat','gender','male','female','ball','league','hp','x_url','ig','other_url','place','days','contact','note','logo'];
    function norm(s){ s = String(s==null?'':s); try{ s = s.normalize('NFKC'); }catch(e){} return s.replace(/[\s　]+/g,'').toLowerCase(); }
    function keyOf(name, city){ return norm(name)+'|'+norm(city); }
    function num(v){ var n=parseFloat(v); return isNaN(n)?null:n; }
    function validLatLng(la, ln){ return la!=null && ln!=null && la>=35 && la<=37 && ln>=138 && ln<=141; }
    function apply(overrides){
      if (!overrides || !overrides.length) return 0;
      var index = {};
      teamData.forEach(function(t){ index[keyOf(t.name, t.city)] = t; });
      var changed = 0;
      overrides.forEach(function(o){
        if (!o || !o.name) return;
        var k = o.key || keyOf(o.name, o.city);
        var base = index[k];
        var la = num(o.lat), ln = num(o.lng);
        if (base) {
          EDIT_FIELDS.forEach(function(f){ if (o[f] !== undefined && o[f] !== '' && o[f] != null) base[f] = o[f]; });
          if (validLatLng(la, ln)) { base.lat = la; base.lng = ln; }
          changed++;
        } else {
          if (!validLatLng(la, ln)) return; // 座標が無い新規は地図に置けないのでスキップ
          var nt = {
            name: o.name, city: o.city || '',
            cat: o.cat || 'club', gender: o.gender || 'male',
            male: num(o.male)||0, female: num(o.female)||0, total: (num(o.male)||0)+(num(o.female)||0),
            lat: la, lng: ln,
            ball: o.ball || '', league: o.league || '',
            hp: o.hp || '-', x_url: o.x_url || '-', ig: o.ig || '-', other_url: o.other_url || '-',
            place: o.place || '-', days: o.days || '-', contact: o.contact || '-', note: o.note || '',
            logo: o.logo || '',
            _crowd: true
          };
          teamData.push(nt);
          if (Array.isArray(window.TEAM_DATA_RAW)) window.TEAM_DATA_RAW.push(nt);
          index[k] = nt;
          changed++;
        }
      });
      return changed;
    }
    var sep = url.indexOf('?')>=0 ? '&' : '?';
    fetch(url + sep + 'action=teamOverrides')
      .then(function(r){ return r.json(); })
      .then(function(res){
        if (!res || res.ok === false) return;
        var n = apply(res.overrides || []);
        if (n > 0) {
          if (typeof update === 'function') { try { update(); } catch(e){} }
          if (window.renderTeamPins) window.renderTeamPins();
        }
      })
      .catch(function(e){ console.warn('teamOverrides', e); });
  })();

  // ══════════════════════════════════════════
  // チームの新着投稿（Instagram） — 本体は js/ig-feed.js
  //   GAS の action=igFeed（InstaFeed.gs）が返す最新投稿を、右下カードと近くのチームパネルに出す。
  //   APP_CONFIG.TEAM_IG_FEED が false なら出さない。
  // ══════════════════════════════════════════
  (function initIgFeed() {
    var cfg = window.APP_CONFIG || {};
    if (!window.IgFeed || cfg.TEAM_IG_FEED === false || !cfg.TEAM_GAS_URL) return;
    window.IgFeed.start({
      url: cfg.TEAM_GAS_URL,
      teams: function(){ return teamData; },
      coords: _teamBestCoords,
      km: haversineKm,
      esc: _escHtml,
    });
  })();

  // ══════════════════════════════════════════
  // ディープリンク（承認ページ「マップで確認」用）
  //   ?team=名前&city=市区町村 → 該当チームのポップアップを開く
  //   ?ll=緯度,経度            → その地点へ移動（新規チーム提案の位置確認）
  // ══════════════════════════════════════════
  function openTeamOnMap(t) {
    const map = window.__gmap;                 // initMap内で公開された地図本体
    if (!map || !window.__teamPopupHTML) return false;
    const pin = teamPinLayers.find(l => l._teamName === t.name);
    if (pin) {
      map.setCenter(pin.position); map.setZoom(15);
      setTimeout(() => {
        const _iw = new google.maps.InfoWindow({ content: window.__teamPopupHTML(t) });
        _iw.open({ map, anchor: pin });
      }, 350);
      return true;
    }
    // ピンのないチームは市町村の位置で開く。区の表示がオフでも さいたま市○○区 のチームを開けるよう、区→市の順で探す
    const _pool = [...(useWardView ? [] : cityData), ...wardData, ...cityData];
    const ce = _pool.find(x => x.city === t.city) || _pool.find(x => x.city && String(t.city || '').indexOf(x.city) === 0);
    if (ce) {
      map.setCenter({ lat: ce.lat, lng: ce.lng }); map.setZoom(13);
      setTimeout(() => {
        const _iw = new google.maps.InfoWindow({ content: window.__teamPopupHTML(t) });
        _iw.setPosition(new google.maps.LatLng(ce.lat, ce.lng));
        _iw.open(map);
      }, 350);
      return true;
    }
    return false;
  }
  (function handleTeamDeepLink() {
    let q = null;
    try { q = new URLSearchParams(location.search); } catch (e) { return; }
    let name = q.get('team'), city = q.get('tcity') || '';  // cityは共有機能の既存パラメータと衝突するためtcity
    const ll = q.get('ll'), tk = q.get('tk');
    // ?tk=短いID（掲載キットのQR・リンク用）: チーム名と市町村から作る FNV-1a ハッシュ（team-kit.html と同じ計算）
    const nk = s => String(s || '').normalize('NFKC').replace(/[\s　]+/g, '').toLowerCase();
    const tkOf = t => { let h = 0x811c9dc5; const s = nk(t.name) + '|' + nk(t.city); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
    if (!name && !ll && !tk) return;
    window.__deepLinkView = true;   // 初期の県全域フィットを抑止（initMap の _fitSaitama が参照）
    const norm = s => String(s || '').normalize('NFKC').replace(/[\s　]+/g, '').toLowerCase();
    const MAX_TRIES = 25;           // 遅い回線・端末でも地図とデータの準備を待つ（約17秒）
    const giveUp = () => { window.__deepLinkView = false; if (window.resetMapView) window.resetMapView(); };
    let tries = 0;
    const attempt = () => {
      tries++;
      if (!name && tk) {   // チームデータの読み込みを待ってから短いIDを解決する
        const hit = teamData.length ? teamData.find(t => tkOf(t) === tk) : null;
        if (hit) { name = hit.name; city = hit.city; }
        else if (!teamData.length && tries < MAX_TRIES) { setTimeout(attempt, 700); return; }
        else { giveUp(); return; }
      }
      if (!name && ll) {
        const map = window.__gmap;
        const p = ll.split(',').map(Number);
        const z = parseInt(q.get('z'), 10);
        if (map && isFinite(p[0]) && isFinite(p[1])) { map.setCenter({ lat: p[0], lng: p[1] }); map.setZoom(z >= 8 && z <= 19 ? z : 16); }
        else if (!map && tries < MAX_TRIES) setTimeout(attempt, 700);
        else giveUp();
        return;
      }
      const t = teamData.find(x => norm(x.name) === norm(name) && (!city || norm(x.city) === norm(city)))
             || teamData.find(x => norm(x.name) === norm(name));
      if (t && openTeamOnMap(t)) return;
      if (tries < MAX_TRIES) setTimeout(attempt, 700);   // 地図・差分オーバーレイの準備待ち
      else giveUp();
    };
    setTimeout(attempt, 900);
  })();

  (function carryCenterToParks() {
    const sc = document.getElementById('site-cross');
    if (!sc) return;
    const upd = () => {
      try {
        const m = window.__gmap;
        const c = m && m.getCenter();
        if (c && m.getZoom() >= 11) sc.href = 'parks.html?ll=' + c.lat().toFixed(5) + ',' + c.lng().toFixed(5) + '&z=' + Math.min(m.getZoom(), 15);
      } catch (e) {}
    };
    sc.addEventListener('pointerdown', upd);
    sc.addEventListener('keydown', upd);
  })();
  document.addEventListener('click', function(e) {
    const k = e.target.closest('[data-kit-team]');
    if (k && window.Analytics && window.Analytics.listItemClick) window.Analytics.listItemClick('kit_popup', { id: '', name: k.dataset.kitTeam || '', city: k.dataset.kitCity || '' });
    const a = e.target.closest('[data-xpark]');
    if (a && window.Analytics && window.Analytics.listItemClick) window.Analytics.listItemClick('xpark_popup', { id: '', name: a.dataset.xpark || '' });
  });

  // ── アナリティクス: 外部SNSリンク・チームリスト項目クリックを捕捉 ──
  document.addEventListener('click', function(e) {
    if (!window.Analytics) return;
    // 外部SNSリンク
    const link = e.target.closest('.pu-sns-link, .pu-sns-row a, [data-ext-link]');
    if (link) {
      let type = 'other';
      if (link.classList.contains('pu-sns-hp') || link.title === 'HP') type = 'hp';
      else if (link.classList.contains('pu-sns-x') || link.title.startsWith('X')) type = 'x';
      else if (link.classList.contains('pu-sns-ig') || link.title === 'Instagram') type = 'instagram';
      else if (link.classList.contains('pu-sns-other') || link.title === 'Link') type = 'other';
      window.Analytics.externalLink(link.href, type);
      if (link.dataset.ctaTeam && window.Analytics.ctaApply) window.Analytics.ctaApply({ name: link.dataset.ctaTeam });
      return;
    }
    // チーム一覧パネル / 近傍パネルの項目クリック
    const listItem = e.target.closest('.tlp-item, .nbp-item');
    if (listItem) {
      const name = listItem.querySelector('.tlp-name, .nbp-name')?.textContent?.trim() || '';
      const city = listItem.querySelector('.tlp-city, .nbp-city')?.textContent?.trim() || '';
      const listType = listItem.classList.contains('nbp-item') ? 'nearby' : 'team';
      window.Analytics.listItemClick(listType, {id:'', name, city});
    }
  }, true);

