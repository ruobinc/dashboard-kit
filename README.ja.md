# dashboard-kit

社内の誰でも高品質な Web ダッシュボードを作れるようにするための、Claude Code プラグインとスターターです。

English: [README.md](README.md)

- `starter/` … Next.js（App Router）・Tailwind v4・shadcn/ui（Base UI）で作ったダッシュボードのスターター

## 前提条件

- Node.js 22 以上
- ui.shadcn.com への接続が必要（`shadcn init` / `shadcn add` が使います）
- Claude Code v2.1.281 以上（`.claude/settings.json` で `"attribution": false` を使っているため）

## 表示言語

`starter/src/dashboard.config.ts` の `locale` を `"en"`（既定）か `"ja"` にします。通貨は別の設定（`currency`、既定は `"USD"`）です。
言語を足すときは、`starter/src/i18n/messages/<code>.ts` を作り、`starter/src/i18n/locales.ts` に1行追加します。
