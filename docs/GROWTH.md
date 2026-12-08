# 入口を増やす仕掛け（市町村ページ・掲載キット）

2026年12月時点のアクセスは、ほぼ検索だけ（30日117人中94人）で、SNS やほかのサイトからは0でした。
チームマップは地図の中にしか情報がないため検索に出にくく、チーム側にも広める手段がありませんでした。
そこで、次の2つを用意しています。

## 1. 市町村ページ（`/area/`）

市町村ごとの「〇〇市の野球チーム一覧」です。検索（「川越市 少年野球 チーム」など）から来た人を、チームマップへ案内します。

- `area/index.html`：市町村から探す（一覧・絞り込み）
- `area/<自治体コード>.html`：市町村ごとのページ（例：`area/11201.html` = 川越市）。さいたま市は区ごと＋市全体（`11100`）
- `area/district.html`：市町村ではなく地区（入間西・比企 など）で登録されているチーム
- 小学生 → 中学生（クラブ）→ 中学校の野球部 → 高校 → 大学 → 一般 の順に、チーム名・連盟・軟式／硬式・活動場所・Instagram／HP／X・地図へのリンクを載せます
- 構造化データ（BreadcrumbList・ItemList / SportsTeam）と sitemap.xml を出力します

**更新のしかた**：`data/teams-data.js` を更新したら（`apply-sns-updates.js` の後も）次を実行してコミットします。

```bash
node scripts/build-area-pages.js
```

`area/`・`sitemap.xml`・`data/teams-index.js`（掲載キットの検索用）が書き直されます。手で編集しないでください。

**公開したら**：Google Search Console で `https://map.saitamabaseball.com/sitemap.xml` を送信すると、市町村ページが早く検索に載ります。

## 2. 掲載キット（`/team-kit.html`）

掲載されている2,055チームが、自分のチームを広めるための道具を無料で作れるページです。

- チーム専用のリンク：`/team.html?tk=<短いID>&utm_source=team_kit&utm_medium=link`
  - 短いID（`tk`）はチーム名と市町村の FNV-1a ハッシュ。`js/team-map.js` の深いリンク処理が同じ計算でチームを探して開きます
  - チーム名か市町村が変わると、そのチームの古いリンクは地図の全体表示になります
- QRコード（PNG）・正方形の掲載バッジ（1080×1080、協議会ロゴ・チーム名・QR入り）・投稿の文例・ホームページ用のバッジ（`img/badge-listed.png`）
- 入口：チームのポップアップの「チームの方へ：QR・バッジ」、市町村ページ、トップページ、各ページのフッター
- QRコードは `js/vendor/qrcode-generator.js`（MIT）でブラウザ内で作ります

**協議会からの案内の例**：加盟チームへのお知らせで「掲載キットで、部員募集のチラシ用のQRコードやInstagram用のバッジを無料で作れます」と紹介してください。

## 効果の見かた

管理者用ページ「アクセス」タブの **より使ってもらうための数字** に出ます（docs/ACCESS_STATS.md の `growth`）。

| 見る数字 | 増えていれば |
|---|---|
| 市町村ページの表示・よく見られた市町村 | 検索からの新しい入口が働いている |
| 掲載キットのリンク・QRから来た（QR・リンク・バッジ別） | チームが広めてくれている |
| どのサイトから来たか に Instagram・掲載キット | SNS からの流入が生まれている |
| チームマップの流れ（ピン → HP・SNS の割合） | マップがチームとの出会いにつながっている |

計測イベント：`team_kit`（掲載キットの操作。kit_action = select / copy_link / copy_text / copy_embed / download_qr / download_square）、`list_item_click`（list_type = area_map / area_citymap / area_kit / kit_popup など）。

## デザインの約束ごと

- **書体**：和文は Murecho（見出し 800〜900、本文 400）、数字・英字は Barlow Semi Condensed（600〜700）。どちらも Google Fonts。`css/area.css` の `--font-jp` / `--font-num`
- **ロゴ**：協議会ロゴの軽い版 `img/logo-192.png`（約8KB）をヘッダー・フッター・バッジに使う。元の `logo.png`（約540KB）は直接使わない
- **ホームページ用バッジ**：ほかのサイトに `<img>` で貼ると Webフォントが読めないため、文字ごと画像にしている。元データは `og-src/badge.html`、作り直しは `node scripts/build-badge.js`（Playwright が必要）。`img/badge-listed.svg` は同じ画像を包んだもの（以前の埋め込みコード用）
- **チーム名・学校名の改行**：「高等学|校」のように言葉の途中で折れないよう、`js/jp-phrase.js` で改行してよい位置だけに `<wbr>` を入れ、CSS は `word-break:keep-all; overflow-wrap:anywhere; text-wrap:balance` と組み合わせる。正方形バッジ（canvas）は `JPPhrase.split2` でいちばん釣り合いのよい2行に分ける。新しくチーム名を表示する所でも `JPPhrase.wrapHTML(name, esc)` を使う。折れ方がおかしい名前を見つけたら、`KEEP`（途中で切らない語）や `KATA_WORDS`（前で切ってよいカタカナ語）に足す
