# dashboard-kit

社内の誰でも高品質な Web ダッシュボードを作れるようにするための、Claude Code プラグインとスターターです。

English: [README.md](README.md)

- `starter/` … Next.js（App Router）・Tailwind v4・shadcn/ui（Base UI）で作ったダッシュボードのスターター

## 前提条件

- Node.js 22.18 以上（テストで Node 標準の TypeScript 実行を使うため）
- ui.shadcn.com への接続が必要（`shadcn init` / `shadcn add` が使います）
- Claude Code v2.1.281 以上（`.claude/settings.json` で `"attribution": false` を使っているため）

## 表示言語

`starter/src/dashboard.config.ts` の `locale` を `"en"`（既定）か `"ja"` にします。通貨は別の設定（`currency`、既定は `"USD"`）です。
言語を足すときは、`starter/src/i18n/messages/<code>.ts` を作り、`starter/src/i18n/locales.ts` に1行追加します。

## データソース

既定では `starter/data/sample.csv` を読みます。Tableau を使うときは、`starter/.env.example` を `starter/.env.local`（Git の管理対象外）にコピーし、`DATA_SOURCE=tableau` と `TABLEAU_*` の値を入れます。Tableau の認証情報はサーバー側の環境変数にだけ置きます。列名や Tableau のフィールド名の対応は `starter/src/lib/data/fields.ts` で設定します。
