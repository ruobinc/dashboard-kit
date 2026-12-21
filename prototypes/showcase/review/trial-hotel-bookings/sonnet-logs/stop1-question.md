# Stop 1 — what Claude would say and ask (Japanese)

## Message to the user

ホテル売上のデモ画面を、お持ちの `hotel-bookings.csv`（日次・2026-01-01〜12-20、13ホテル）で組み立てました。
直近28日の売上目標 1億8,000万円は「タイムライン」レイアウトに目標として入れてあります。
通貨は列名（`revenue_jpy`）から円と判断しました。

構成（レシピ）:
- 売上 = `revenue_jpy`、直近28日を前の28日と比較
- 色分け = 販売経路（公式サイト・OTA・法人・旅行代理店）、上部タブ = 客室タイプ、右パネル = ホテル別ランキング
- ビュー: 日別 → カレンダー → ホテル（ツリーマップ）→ 分布 → 地域（前期比）
- 「チェーン全体の売上がホテルごとにどう動くか」を一番見せたいので、最初のビューは日別（時間の変化）、ホテルごとの動きはタイムライン向きです。

次の3つのテンプレートから選んでください。実際のデータでの画面は下のリンクで見られます（開発サーバー起動中）。

1. **タイムライン × Editorial Paper（おすすめ）** — 明るい（ライト）。温かい紙色にインクとローズ。落ち着いた動きで、よくできたレポートのように見える。ホテルが期間を通して順位を入れ替えるレース＋目標との差。
   - サンプル画像: `showcase/looks/editorial-paper.timeline.png`
   - ライブ: http://localhost:3000/?look=editorial-paper&layout=timeline
2. **ステージ × Tactile Pop** — 明るい。ネイビーにコーラルピンク・アクア。丸いパネルと小さな弾む動き。1つの大きなチャートがビューごとに形を変える。
   - サンプル画像: `showcase/looks/tactile-pop.png`
   - ライブ: http://localhost:3000/?look=tactile-pop&layout=stage
3. **タイムライン × Obsidian Stage** — 暗い。明るいマークと背後のやわらかい光、重く滑らかな動き。暗い会場やプロジェクター向け。
   - サンプル画像: `showcase/looks/obsidian-stage.timeline.png`
   - ライブ: http://localhost:3000/?look=obsidian-stage&layout=timeline

## AskUserQuestion (single question; currency is clear so no currency question)

- Header: テンプレート
- Question: どのテンプレートで仕上げますか？
- Options (deal order):
  1. タイムライン × Editorial Paper（おすすめ）
  2. ステージ × Tactile Pop
  3. タイムライン × Obsidian Stage
