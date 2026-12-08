/**
 * jp-phrase.js — チーム名・学校名を「言葉のまとまり」で改行するための小さな道具
 *
 * 日本語はふつう1文字ずつどこでも改行されるため、「城西大学附属川越高等学 / 校」のように
 * 言葉の途中で切れてしまう。ここでは改行してよい位置だけを決める。
 *   - Intl.Segmenter（日本語の単語区切り）を土台にする
 *   - 「高等学校」「中学校」「少年団」「野球部」などは途中で切らない
 *   - カタカナの続き（例：ワイルドダックス）と英数字の続きは途中で切らない
 *     （ただし「スポーツ」「クラブ」など決まった語の前後では切ってよい）
 *   - 最初・最後の1文字だけが行に残る切り方はしない
 *
 * 使い方
 *   ブラウザ: <script src="/js/jp-phrase.js"></script> → window.JPPhrase
 *   Node    : const JPPhrase = require('./js/jp-phrase.js')
 *   JPPhrase.wrapHTML(name, esc)  … 改行してよい位置に <wbr> を入れた HTML（CSS は word-break:keep-all と組み合わせる）
 *   JPPhrase.split2(name, widthOf, maxW) … 2行に分けるときのいちばん釣り合いのよい分け方 [1行目, 2行目]（canvas 用）
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JPPhrase = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // 途中で切らない語（長いものから順に）
  var KEEP = [
    '中等教育学校', '義務教育学校', 'スポーツ少年団', '野球スポーツ少年団', '高等学校', '野球少年団', '少年野球団',
    '軟式野球部', '硬式野球部', '軟式野球', '硬式野球', '少年野球', '野球クラブ', '野球部', '野球団',
    '中学校', '小学校', '高等部', '中等部', '少年団', 'リトルシニア', '学校', '大学', '附属', '付属', '女子'
  ];
  // カタカナの続きの中でも、この語の「前」では切ってよい
  // （後ろでは切らない：「リトル|ジャイアンツ」のように愛称が割れるため）
  var KATA_WORDS = ['スポーツ', 'クラブ', 'ジュニア', 'シニア', 'ボーイズ', 'ガールズ', 'ベースボール', 'リトル', 'ヤング', 'ポニー', 'レディース'];

  var isKata = function (c) { return /[゠-ヿㇰ-ㇿｦ-ﾟ]/.test(c); };
  var isAlnum = function (c) { return /[A-Za-z0-9０-９Ａ-Ｚａ-ｚ]/.test(c); };
  var NO_START = '）)」』】〕、。，．・ーｰ々ゝゞヽヾぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ!?！？:：;；';
  var NO_END = '（(「『【〔';

  var segmenter = null;
  try { if (typeof Intl !== 'undefined' && Intl.Segmenter) segmenter = new Intl.Segmenter('ja', { granularity: 'word' }); } catch (e) { segmenter = null; }

  function findAll(s, w) { var out = [], i = s.indexOf(w); while (i >= 0) { out.push(i); i = s.indexOf(w, i + 1); } return out; }

  // 改行してよい位置（0 < i < s.length、s[i] の前で改行できる）を小さい順に返す
  function breaks(text) {
    var s = Array.from(String(text || ''));          // サロゲートペアも1文字として扱う
    var str = s.join(''), n = s.length;
    if (n < 4) return [];
    var ok = new Array(n + 1).fill(false);
    // 1) 土台：単語の区切り（使えなければ、文字の種類が変わる所）
    if (segmenter) {
      var pos = 0;
      var segs = segmenter.segment(str);
      for (var it = segs[Symbol.iterator](), r = it.next(); !r.done; r = it.next()) { pos += Array.from(r.value.segment).length; if (pos < n) ok[pos] = true; }
    } else {
      for (var i = 1; i < n; i++) if (isKata(s[i]) !== isKata(s[i - 1]) || isAlnum(s[i]) !== isAlnum(s[i - 1])) ok[i] = true;
    }
    // 1文字の漢字どうしの間は切らない（例：西|武 → 西武）
    var isKanji = function (c) { return /[\u4E00-\u9FFF\u3400-\u4DBF\uF900-\uFAFF々]/.test(c); };
    var bl = [0]; for (var x = 1; x < n; x++) if (ok[x]) bl.push(x); bl.push(n);
    for (var y = 1; y < bl.length - 1; y++) {
      if (bl[y] - bl[y - 1] === 1 && bl[y + 1] - bl[y] === 1 && isKanji(s[bl[y] - 1]) && isKanji(s[bl[y]])) ok[bl[y]] = false;
    }
    // 漢字1文字だけの区切りは前の漢字にくっつける（例：商用|車システム → 商用車|システム、宮代|町|須賀 → 宮代町|須賀）
    for (var z = 1; z < bl.length - 1; z++) {
      var st = bl[z], en = bl[z + 1];
      if (en - st === 1 && en < n && isKanji(s[st]) && isKanji(s[st - 1])) { ok[st] = false; ok[en] = true; }
    }
    // 空白の後ろは切ってよい（空白の前では切らない）
    for (var j = 1; j < n; j++) { if (/\s/.test(s[j - 1])) ok[j] = true; if (/\s/.test(s[j])) ok[j] = false; }
    // 2) カタカナの決まった語の前後は切ってよい
    var kataBound = {};
    KATA_WORDS.forEach(function (w) {
      findAll(str, w).forEach(function (u) {
        kataBound[Array.from(str.slice(0, u)).length] = true;
      });
    });
    // 3) 切ってはいけない所を消す
    for (var k = 1; k < n; k++) {
      if (!ok[k] && !kataBound[k]) continue;
      var p = s[k - 1], c = s[k];
      if (isKata(p) && isKata(c) && !kataBound[k]) ok[k] = false;
      else if (isKata(p) && isKata(c) && kataBound[k]) ok[k] = true;
      if (isAlnum(p) && isAlnum(c)) ok[k] = false;
      if (NO_START.indexOf(c) >= 0 || NO_END.indexOf(p) >= 0) ok[k] = false;
      if (k < 2 || k > n - 2) ok[k] = false;          // 1文字だけが行に残らないように
    }
    KEEP.forEach(function (w) {
      findAll(str, w).forEach(function (u) {
        var a = Array.from(str.slice(0, u)).length, b = a + Array.from(w).length;
        for (var m = a + 1; m < b; m++) ok[m] = false;
      });
    });
    var out = [];
    for (var q = 1; q < n; q++) if (ok[q]) out.push(q);
    return out;
  }

  function wrapHTML(text, esc) {
    esc = esc || function (x) { return x; };
    var s = Array.from(String(text || '')), b = breaks(text), out = '', last = 0;
    b.forEach(function (i) { out += esc(s.slice(last, i).join('')) + '<wbr>'; last = i; });
    return out + esc(s.slice(last).join(''));
  }

  // 2行に分ける：両方が maxW に収まる分け方のうち、長いほうの行がいちばん短いもの。なければ null
  function split2(text, widthOf, maxW) {
    var s = Array.from(String(text || '')), best = null, bestW = Infinity;
    breaks(text).forEach(function (i) {
      var a = s.slice(0, i).join('').replace(/\s+$/, ''), b = s.slice(i).join('').replace(/^\s+/, '');
      var wa = widthOf(a), wb = widthOf(b), w = Math.max(wa, wb);
      if (wa <= maxW && wb <= maxW && w < bestW) { bestW = w; best = [a, b]; }
    });
    return best;
  }

  return { breaks: breaks, wrapHTML: wrapHTML, split2: split2 };
});
