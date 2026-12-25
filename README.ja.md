# dashboard-kit

社内の誰でも高品質なダッシュボードを作り、Tableau の Data App として公開できるようにするための、Claude Code プラグインとスターターです。

English: [README.md](README.md)

- `starter/` … Vite・React・Tailwind v4・shadcn/ui（Base UI）で作ったダッシュボードのスターター。Tableau の中で Data App として動き、`queryAsync()` で Tableau のデータを読みます。詳しくは [starter/README.md](starter/README.md)（英語）。第三者の素材は [starter/THIRD_PARTY.md](starter/THIRD_PARTY.md)。
- `prototypes/showcase/` … ショーケースのテンプレート。大きなチャートが形を変えて切り替わり、パネルが浮かび、数値はマウスを乗せたときに出る、デモ向けの1画面です。見た目は8種類（明るい5つと暗い3つ）から利用者が選び、どのデータをどこに出すかを短いレシピで決めます。詳しくは [prototypes/showcase/README.md](prototypes/showcase/README.md) と [SHOWCASE.md](prototypes/showcase/SHOWCASE.md)（英語）。
- `plugins/dashboard-kit/` … Claude Code プラグイン。スキルは3つ。`showcase` は Excel や CSV からデモ用の画面を1回のコマンドで仕上げ、`build-dashboard` は日々の業務で使うダッシュボードを作り、`setup-dashboard` はスターターかショーケースのテンプレートを新しいプロジェクトにコピーします（第三者の素材は [plugins/dashboard-kit/THIRD_PARTY.md](plugins/dashboard-kit/THIRD_PARTY.md)）。
- `.claude-plugin/marketplace.json` … このリポジトリをプラグインのマーケットプレイスにする設定。ここからプラグインをインストールします。
- `docs/publish-trial.md` … スターターを Tableau Cloud に一度だけ公開して確かめる手順（英語。日本語版は下の「試し公開」）。
- `docs/reference-skills.md` … 以前同梱していた、ほかのプロジェクトの6つのスキルの一覧。出典、選んだ役割、今どこに残っているか（英語）。

## ショーケースの見た目

ショーケースの見た目は8種類あります。`/dashboard-kit:showcase` は、利用者のデータを入れた「触って選ぶページ」を開き、利用者がそこで配置と見た目を選びます。下の画像は見本です（`prototypes/showcase/looks/`。見た目を変えたら `npm run look-images` で撮り直します）。

画面は「配置 × 見た目」の組み合わせです。配置は23種類あり、データに合うものがすべて候補に出ます（おすすめの3つが先頭）。おもなもの：Stage（大きなチャートが形を変える）、Timeline（順位が期間を追って動く）、Particles（合計が粒になって集まり直す）、Face-off（2つを左右で比べる）、Scene deck（1画面1メッセージで進める）、Split map（規模と伸びの円が分裂する）、Drop（玉が箱に落ち、つかんで投げられる）、Magnets（磁石を動かして似たものを探す）、Guess（続きを予想して描き、答え合わせをする）。画像は [README.md](README.md) にあります。

| Editorial Paper | Tactile Pop |
|---|---|
| ![Editorial Paper](prototypes/showcase/looks/editorial-paper.png) | ![Tactile Pop](prototypes/showcase/looks/tactile-pop.png) |
| **Obsidian Stage**（暗い見た目） | **Precision Glass** |
| ![Obsidian Stage](prototypes/showcase/looks/obsidian-stage.png) | ![Precision Glass](prototypes/showcase/looks/precision-glass.png) |
| **Swiss Poster** | **Blueprint**（暗い見た目） |
| ![Swiss Poster](prototypes/showcase/looks/swiss-poster.png) | ![Blueprint](prototypes/showcase/looks/blueprint.png) |
| **Risograph** | **Aurora Night**（暗い見た目） |
| ![Risograph](prototypes/showcase/looks/risograph.png) | ![Aurora Night](prototypes/showcase/looks/aurora-night.png) |

## 推奨のモデル

Claude Code では **Sonnet 5.5、Effort は high** を使ってください。このモデルが手順どおりに進められるように書いてあります。スターターのプロジェクト設定（`starter/.claude/settings.json`。新しいプロジェクトにそのままコピーされます）で `"effortLevel": "high"` を指定しているので、Effort は最初から high です。モデルは指定していないので、`/model` で Sonnet 5.5 を各自で選んでください。

## 前提条件

- Node.js 22.18 以上（テストで Node 標準の TypeScript 実行を使うため）
- ui.shadcn.com への接続（スターターにない部品を `shadcn add` で足すときだけ）
- Claude Code v2.1.281 以上（`.claude/settings.json` で `"attribution": false` を使っているため）
- Tableau に公開するには:
  - Tableau Cloud 2026.3.1 以上。サイトで Data App（拡張機能パッケージ）が許可されていること、公開する権限があること
  - Claude Code の **tableau-plugin**（`tableau-data-app-authoring` スキル）。別途インストールします。dashboard-kit には同梱していません。
  - **Tableau MCP** に接続済みで、`scaffold-data-app`・`publish-workbook`・`request-workbook-upload` が使えること
  - `dashboard-kit:build-dashboard` スキルは、公開をこの2つに引き継ぎます。公開の手順は重ねて書いていません。

## プラグインのインストール

Claude Code v2.1.275 以上では:

```
/plugin install dashboard-kit --marketplace ruobinc/dashboard-kit
```

それより前のバージョンでは2段階で:

```
/plugin marketplace add ruobinc/dashboard-kit
/plugin install dashboard-kit@dashboard-kit
```

Claude Code は、各自のこのリポジトリへの Git のアクセス権でプラグインを取得します。

## プロジェクトの始め方

空のフォルダで Claude Code を開き、ダッシュボードのプロジェクトを用意するよう頼みます（または `/dashboard-kit:setup-dashboard` を実行）。テンプレートを聞かれます。**Standard**（スターター。複数画面、ライトとダーク、問いごとにチャートを選ぶ）か **Showcase**（デモ用1画面。見た目は明るい5つと暗い3つの8種類から選ぶ。幅 1280 px 以上、日次または月次のデータ）です。選んだテンプレートをフォルダにコピーし、`npm ci` とプロジェクトの `CLAUDE.md` にあるチェックを実行して報告します。上書きされるファイルがすでにあるときは、先に確認を求め、新しいサブフォルダを勧めます。そのあと、プロジェクトのフォルダで Claude Code を開き直してください（プロジェクトの `CLAUDE.md` を読み込むため）。

## ダッシュボードの作り方

プロジェクトの中で、作りたいダッシュボードを Claude Code に頼みます。`/dashboard-kit:build-dashboard` スキルが作業を進め、次の3回、止まって確認を求めます。

1. **ヒアリング**：目的、見る人、答えたい問い、データ、モード、表示言語を、選択肢付きで質問します。答えの内容を確認します。
2. **仕様書**：`docs/dashboard-spec.md`（画面、KPI、チャートの種類、注釈、連動、表示状態、見せ場、データの項目）を書きます。内容を承認します。
3. **実装とチェック**：画面を作り、`CLAUDE.md` のチェックを通し、コードをレビューし、スクリーンショットを採点表で採点します（すべての項目が5点中4点以上で合格。直すのは最大2回）。スクリーンショット、チェック結果、採点、残った課題を報告します。

ショーケースは `/dashboard-kit:showcase` に Excel か CSV のファイルをそのまま渡して実行します。聞くのは「何のための画面か」と「一番見せたいこと」、それに年度の始まる月など、ファイルだけでは決められないことだけです。必要ならプロジェクトを用意し、ファイルを読み取ってレシピ（どの列を主な数値・色・タブ・ランキング・ビューにするか）を書き、データに合う見せ方を実際の数字で触れるページを開いて、配置と見た目を選んでもらうところで止まります。そのあと仕上げ、チェックと採点をして、スクリーンショットを添えてもう一度止まります。止まるのはこの2回だけです。作例は小売・Web アクセス・サポート窓口（日次）と人事（月次）です。週ごと・四半期ごとのデータにも使えます。

公開は、そのあと頼んだときに行います。

## 表示言語

`starter/src/dashboard.config.ts` の `locale` を `"en"`（既定）か `"ja"` にします。通貨は別の設定（`currency`、既定は `"USD"`）です。
言語を足すときは、`starter/src/i18n/messages/<code>.ts` を作り、`starter/src/i18n/locales.ts` に1行追加します。

## モードとチャートの見本

`starter/src/dashboard.config.ts` の `mode` を `"standard"`（既定。マウスを乗せたときやフォーカスの小さな動きだけ）か `"demo"`（KPI のカウントアップなど、1画面に1つの見せ場を加える）にします。OS で「視差効果を減らす」などを設定している閲覧者には、どちらのモードでも動きをすべて止めます。

`npm run dev` のあと `http://localhost:3000/samples.html` を開くと、チャートの種類ごとの見本（縦棒・横棒、積み上げ棒、差の棒、ランキングリスト、ブレットチャート、small multiples、ヒートマップ、注釈つき折れ線、デモモードの動き）を、テーマ・言語・モードを切り替えて見られます。チャートの選び方、見出しと注釈、連動のルールは `starter/DESIGN.md` にあります。このページは開発用で、ビルドには含まれません。

## データソース

`npm run dev` では同梱のサンプルデータ（`starter/data/sample.csv`）を使います。Tableau 用のビルド（`npm run build`）は、Data App のワークブックにつないだデータソースを、`tableauDataSourceName`（`starter/src/lib/data/fields.ts`）の名前で探して読みます。Tableau のフィールド名の対応も同じファイルで設定します。クエリは Tableau の中で閲覧者の権限で動くため、アプリには認証情報・秘密の値・環境変数を一切持たせません。

## メンテナー向け

`starter/` が正本です。setup-dashboard スキルは、その写しを `plugins/dashboard-kit/skills/setup-dashboard/template/` に、`prototypes/showcase/` の写し（`review/` は `RUBRIC.md` だけ）を `template-showcase/` に持っています。写しは手で直さないでください。スターターかショーケースを変えたら、変更をコミット（または `git add`）してから、リポジトリのルートで次を実行します。

```bash
node scripts/sync-template.mjs          # Git 管理下のファイルを両方のテンプレートにコピー
node scripts/sync-template.mjs --check  # どちらかのテンプレートが古ければ終了コード 1
```

リリースのたびに `plugins/dashboard-kit/.claude-plugin/plugin.json` の `version` を上げてください。インストール済みのプラグインは、バージョンが変わったときだけ更新されます。プラグインは `claude plugin validate plugins/dashboard-kit`、マーケットプレイスは `claude plugin validate .` で確かめます。

## 試し公開（Tableau Data App）

英語版の手順は [docs/publish-trial.md](docs/publish-trial.md) にあります。結果は同じファイルの最後の表に記入してください。

### 前提

- Tableau Cloud 2026.3.1 以上（`DataSource.queryAsync()` を使うため。Extensions API 1.18.1）
- Creator または Explorer（公開可能）のサイトロールと、公開先プロジェクト（または個人用スペース）への公開権限
- サイト管理者が、サイトで拡張機能パッケージ（Data App）を許可していること
- Claude Code の tableau-plugin と、Tableau MCP（`scaffold-data-app`・`publish-workbook`・`request-workbook-upload`）
- 読みに行く公開済みデータソース。フィールド名が `starter/src/lib/data/fields.ts` の `tableauFields` と合っていること（合わなければ右側の名前を自分のデータに合わせて変えます）

### 手順

1. **Tableau 用にビルドする**
   ```bash
   cd starter
   npm install
   npm run build          # Tableau 用ビルド → dist/
   npm run check:package  # 最後に「✓ dist/ is ready for a Data App package」と出ること
   ```
   日本語版を確かめるときは、`src/dashboard.config.ts` を `locale: "ja"` にしてもう一度ビルドし、言語ごとに別のワークブックとして公開します（例:「Dashboard trial (en)」「Dashboard trial (ja)」）。
2. **Data App のひな形を作る**: Claude Code（tableau-plugin）に Data App のひな形づくりを頼みます（`scaffold-data-app` を使います）。手で作らないでください。
3. **ビルドを `content/` に置く**: `Packages/com.tableau.mcp.<slug>/content/` の中で、
   1. ひな形のアプリ（`index.html`・`src/app.js`・`src/styles.css`）を消す
   2. `src/tableau.extensions.1.latest.min.js` は**残す**（ビルドした `index.html` が `./src/` から読み込みます）
   3. `starter/dist/` の中身（`index.html`・`boot-error.js`・`assets/`・`licenses/`）をすべて `content/` にコピーする
4. **データソースをつなぎ、その名前を設定する**: Claude Code（tableau-plugin）に公開済みデータソースをワークブックにつないでもらいます（`wire_datasource.py`）。ワークブック上でのデータソースの**名前**を確かめ、`starter/src/lib/data/fields.ts` の `tableauDataSourceName` に同じ名前を書きます。変えた場合は手順1と3をやり直します。
5. **.twbx にまとめる**: Claude Code（tableau-plugin）に頼みます（`package_twbx.py`）。手で zip しないでください。できた `.twbx` のサイズを控えます。
6. **公開する**: Claude Code（tableau-plugin）に頼みます（`publish-workbook`）。あわせて `request-workbook-upload` を一度だけ呼んで **`maxSizeBytes`** を読み、`.twbx` のサイズと並べて記録します（使わなかったアップロードは自然に期限切れになります）。

### Tableau 上で確かめること

公開したワークブックをブラウザで開きます。コンソールでの確認は、開発者ツールの Console で、拡張機能のフレーム（URL が `content/index.html` で終わるもの）を選んでから行います。

| # | 確認すること | 方法 | 期待する結果 |
|---|---|---|---|
| 1 | **Geist が読み込まれている**（代わりの字体になっていない） | Console: `[...document.fonts].map(f => f.family + ": " + f.status)` | `Geist: loaded`。何も出ないときは、Console に `assets/fonts.js` のエラーがないか見る |
| 2 | **日本語がゴシック体で出る**（ja 版） | Elements で日本語の文字を選ぶ → Computed → Rendered Fonts | Mac はヒラギノ角ゴ、Windows はメイリオ。明朝や serif が出ないこと |
| 3 | **ライト/ダークが Tableau の設定に従う** | Tableau のテーマ設定を切り替えてから、ビューを再読み込み（Tableau にはテーマ変更のイベントがないため、開いたときに読みます） | アプリのテーマが Tableau と同じ。Console: `tableau.extensions.environment.theme` |
| 4 | **データソースが名前で見つかる** | 画面を見る | 上部に「データソースに接続できませんでした。」が出ない。Console に `[data]` のエラーがない |
| 5 | **`queryAsync` が数値を返す** | KPI と表に値が出る。Console で下のコードを実行（名前は自分のものに置き換え） | `typeof row.revenue` が `"number"` |
| 6 | **エラーが画面に出る** | `tableauDataSourceName` をわざと違う名前（例 `"Wrong name"`）にしたコピーをもう1つ公開する（またはデータソースをつながずに開く） | 画面上部にメッセージが1つ、KPI は `—`、グラフと表は空の枠のまま。Console に `No data source named "Wrong name" in this workbook (found: …)`。真っ白な画面にならない |
| 7 | **パッケージのサイズ上限** | `maxSizeBytes` と `.twbx` のサイズを比べる | 両方を記録する |

5 のコード:

```js
const all = await tableau.extensions.workbook.getAllDataSourcesAsync()
const ds = all.find((d) => d.name === "Sales")
const result = await ds.queryAsync({
  fields: [{ fieldCaption: "Sales", function: "SUM", fieldAlias: "revenue" }],
})
console.log(result.data, typeof result.data[0].revenue)
```

### ローカルで確認済みのこと

試し公開の前に、Tableau 用ビルドを、Data App と同じ `null` オリジンになる sandbox の iframe の中で、偽の Extensions API を使って動かしました。

- スクリプトとスタイルシートは CORS なしの通常の読み込みで読まれ、画面が出ます。
- **どちらのテンプレートも、フォントをスクリプトとして持ち込みます**（`assets/fonts.js`、2026-12-25 から）。フォントのファイルは CORS モードで読まれるため、応答に `Access-Control-Allow-Origin` ヘッダーがないと読み込めず、data: URL は CSP で止められます。スクリプトなら何も読みに行かないので、確認 1 は `Geist: loaded` になるはずです。ショーケースは 2026-12-25 に本物の Tableau でフォントが出ることを確かめました。標準テンプレートは、ローカルでだけ確かめています。
