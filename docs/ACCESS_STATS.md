# アクセス集計（管理者用ページの「アクセス」タブ）

マップ（map.saitamabaseball.com）が どれくらい見られているかを、管理者用ページ「チームマップ更新記録」の **アクセス** タブで見られるようにする仕組みです。

## しくみ

```
GA4（G-FBG0XHM8JM）
   │  GA4 Data API（AnalyticsData 高度なサービス）
   ▼
承認ページの GAS（TeamCode.gs + Analytics.gs）
   │  ?action=analytics&token=合言葉   ← 合言葉がないと何も返さない
   ▼
定期の自動更新（月・水・金）／ 管理者用ページの「今すぐ更新」
   │  ArtifactData で stats/ga に保存
   ▼
管理者用ページ「アクセス」タブ（グラフ・表で表示）
```

- 管理者用ページは外部のサイトに直接つなげないので、Claude の自動更新が GAS から数字を受け取り、ページのデータベース（`stats/ga`）に保存します。
- 数字は **月・水・金の自動更新のたび** に新しくなります。急ぐときは、アクセスタブまたは設定タブの「今すぐ更新」ボタンで集計だけを動かせます（2〜5分）。
- GAS の結果は1時間キャッシュします（`fresh=1` で取り直し）。

### 事務局が見る場所：承認ページの「アクセス」タブ（2026-12-08〜）

「チームマップ更新記録」は Claude の Artifact で、持ち主（岩間）しか開けません。事務局は **承認ページ**（https://map.saitamabaseball.com/shonin.html）の「アクセス」タブで同じ数字を見ます。

```
承認ページ（shonin.html・合言葉はいつもの承認と同じ）
   │  fetch: TEAM_GAS_URL?action=analytics&token=合言葉
   ▼
承認ページの GAS（上と同じ）→ その場で表示（保存はしない）
```

- Claude のアカウントや自動更新は要りません。開いたときに GAS から直接読みます（GAS 側は1時間キャッシュ）。
- 右上の「更新」を押したときだけ `fresh=1` で GA4 から取り直します（30秒ほど）。
- 表示の部品は `js/shonin-access.js`。タブの切り替えは `js/shonin.js`。
- 期間を選べる（2026-12-08〜）：直近30日（既定）／直近90日／今年度（4/1〜）／計測開始から（2026-05-25〜）／日付を指定。
  GAS には `&start=YYYY-MM-DD&end=YYYY-MM-DD` を付けて頼む（TeamCode.gs が `analytics_()` に start/end を渡す）。
  期間を付けたときは totals に期間の合計 `u/v/s` と、直前の同じ長さの期間 `up/vp/sp` が入る。直前の期間に計測前の日が入るときは増減を出さない。
  92日を超えると推移は週ごと（月曜はじまり）、400日を超えると月ごとの合計にまとめる。キャッシュは期間ごと（1時間）。
  付けないときは今までどおり昨日までの30日（Artifact の自動更新もこちら）。

### 今週タブと週1回の Teams まとめ（2026-12-08〜）

- 承認ページは最初に「今週」タブを開く（`js/shonin-week.js`）。GAS の変更なしで、いまある受け口を読んでまとめる。
  - 対応が必要なこと：公園 `adminList`・チーム `adminTeamList` の件数。7日以上待っているものを古い順に一覧（チームは人から／自動調査の内訳も）
  - この7日にしたこと：`adminHistory`・`adminTeamHistory` の承認・却下の件数
  - マップの見られ方：`analytics` の直近7日（訪問者・表示）と前の7日との増減
  - 掲載をお願いする候補：`analytics` の「検索で見つからなかったことば」
  - これまでの更新：チーム GAS 既定の GET（承認済みの差分）の件数と、公園の承認件数。チームごとの更新日は元データに無いので「1年以上前」の判定はしていない
- 週1回の Teams まとめ：`gas/WeeklyDigest.gs`（チーム GAS に追加）。`previewWeeklyDigest` で内容だけ確認、`setupWeeklyDigestTrigger` で毎週月曜 8時台に `weeklyDigest` が `TEAMS_WEBHOOK_URL` へ送る。止めるときは `removeWeeklyDigestTrigger`。

### SNS・HP タブ（2026-12-08〜）

- `js/shonin-sns.js` ← チーム GAS の `?action=sns&token=合言葉`（`gas/SnsStats.gs`、1時間キャッシュ）
- **Instagram**：graph.instagram.com（Instagram ログイン版 API）から自動。スクリプト プロパティ `IG_STATS_TOKEN`（長期トークン）が必要。`setupSnsTriggers` で毎週日曜にトークンを延ばす（`refreshIgStatsToken`）
- **X**：無料の API では数字が取れないため、事務局が週1回 SNS・HP タブの欄から入れる（POST `xEntry` → シート「X記録」。同じ週を入れ直すと後のほうを使う）
- **ホームページ**（Wix・saitamabaseball.com）：GA4 が未導入。協議会 HP 用の GA4 プロパティを作り、Wix の「マーケティング連携 → Google アナリティクス」に測定ID を入れ、スクリプト プロパティ `HP_GA4_PROPERTY_ID` に数字のプロパティID を入れると出る
- 今週タブと週1回の Teams まとめにも1行ずつ出る

## 表示する数字

| 項目 | 内容 |
|---|---|
| 訪問者（直近7日・30日） | GA4 の activeUsers。直近7日は、その前の7日との増減も出す |
| ページの表示（直近7日・30日） | screenPageViews |
| 日ごとの推移（30日） | 訪問者 / 表示回数を切り替えて表示。表でも見られる |
| よく見られたページ | チームマップ・トップ・公園マップ など（pagePath をまとめたもの） |
| どこから来たか | 検索・直接・SNS・ほかのサイト など（sessionDefaultChannelGroup） |
| 端末 | スマホ・パソコン・タブレット |
| 使われ方 | analytics.js のカスタムイベント（チームのピンを開いた、HP・SNSのリンクを開いた、検索した など） |
| よく開かれたチーム | `team_pin_click` の team_name。GA4 にカスタム定義を登録したときだけ |

### より使ってもらうための数字（`growth`・30日）

市町村ページ・掲載キットなど「入口を増やす仕掛け」の効果を見るための数字です（docs/GROWTH.md）。

| 項目 | 内容 |
|---|---|
| 市町村ページの表示 | `/area/` で始まるページの表示回数と、よく見られた市町村（pageTitle から市町村名を取り出す） |
| 掲載キットのリンク・QRから来た | `utm_source=team_kit` のセッション数を、QRコード・専用リンク・掲載バッジ・投稿の文例（utm_medium）別に |
| 公園マップ → チームマップ | チームマップの表示のうち、直前のページ（pageReferrer）が公園マップ・市町村ページ・掲載キットだったもの |
| チームマップの流れ | チームマップ上で page_view → team_pin_click → external_link をした人数（totalUsers） |
| 初めての人・また来た人 | newVsReturning |
| どのサイトから来たか | sessionSource（Google・Yahoo!・Instagram・掲載キット など） |
| 検索で見つからなかったことば | `empty_result` の query。GA4 にカスタム定義を登録したときだけ |

**注意**：マップは Cookie の利用に同意した人だけを計測しています（`cookie-consent.js`）。実際の訪問者はこの数字より多くなります。

## セットアップ（1回だけ・10分ほど）

承認ページの GAS（チーム情報フォームの回答シート → 拡張機能 → Apps Script）で行います。

1. **ファイルを追加・更新する**
   - `gas/Analytics.gs` を新しいスクリプトファイルとして貼り付ける。
   - `gas/TeamCode.gs` を最新版に差し替える（`action=analytics` の受け口が増えています）。
   - 既存の `APPROVE_TOKEN`（合言葉）の値は消さずに残すこと。
2. **サービスを追加する**：左の「サービス」の ＋ →「Google Analytics Data API」→ 追加（ID は `AnalyticsData` のまま）。
3. **プロパティIDを設定する**：「プロジェクトの設定」（歯車）→「スクリプト プロパティ」→ `GA4_PROPERTY_ID` に、GA4 の **管理 → プロパティの設定** にある数字のプロパティIDを入れる（`G-` で始まる測定IDではありません）。
4. **権限を許可する**：エディタで関数 `testAnalytics` を選んで実行 → 権限を許可。実行ログに `OK: 直近7日の訪問者 …人` と出れば成功。
   - GAS を動かす Google アカウントに、その GA4 プロパティの「閲覧者」以上の権限が必要です。
5. **デプロイし直す**：「デプロイ」→「デプロイを管理」→ 鉛筆（編集）→ バージョン「新バージョン」→ デプロイ。URL は変わりません。
6. 管理者用ページの「アクセス」タブで「集計を試す」を押す（または次の自動更新を待つ）。

### よく開かれたチーム・見つからなかった検索を出したいとき（任意）

GA4 の **管理 → カスタム定義 → カスタム ディメンションを作成** で、次の2つを登録します（範囲はどちらも「イベント」）。登録した日以降のデータから集計されます。

| ディメンション名 | イベント パラメータ | 出る場所 |
|---|---|---|
| チーム名 | `team_name` | よく開かれたチーム |
| 検索語 | `query` | 検索で見つからなかったことば |

## うまくいかないとき

アクセスタブに理由が出ます。

| 表示 | 対処 |
|---|---|
| Analytics.gs が入っていない／新しいバージョンでデプロイされていない | 手順1と5 |
| GA4_PROPERTY_ID が未設定 | 手順3 |
| Google Analytics Data API が追加されていない | 手順2 |
| GA4 プロパティの閲覧権限がない | GA4 の「プロパティのアクセス管理」で、GAS を動かすアカウントを閲覧者として追加 |
| 合言葉が一致しない／保存されていない | 管理者用ページの「設定」タブで合言葉を保存し直す |

## データの形（`stats/ga`）

```js
{
  ok: true, updated: "ISO日時",
  range: { start: "YYYY-MM-DD", end: "YYYY-MM-DD" },
  totals: { u7, v7, s7, u7p, v7p, s7p, u30, v30, s30 }, // u=訪問者 v=表示 s=セッション, p=前の7日
  daily: [{ d: "YYYY-MM-DD", u, v }],                  // 30日分（欠けた日は0）
  pages: [{ n, x }], channels: [{ n, x }], devices: [{ n, x }],
  events: [{ n, k, x }],                               // k=イベント名
  teams: [{ n, x }] | null,                            // null=カスタム定義なし
  growth: {                                            // より使ってもらうための数字（各項目は失敗すると null）
    funnel: [{ n, x }],            // チームマップを開いた → チームを開いた → HP・SNSへ進んだ（人数）
    visitors: [{ n, x }],          // 初めての人 / また来た人
    sources: [{ n, x }],           // どのサイトから来たか
    cross: { fromParks, fromArea, fromKit },
    area: { views, top: [{ n, x }] },
    kit: { views, uses, arrivals, by: [{ n, x }] },
    misses: [{ n, x }] | null      // null=カスタム定義 query なし
  },
  // 失敗時に追記: error, message, error_at（前回の数字は残す）
}
```
