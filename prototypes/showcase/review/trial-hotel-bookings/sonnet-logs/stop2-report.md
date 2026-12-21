# 完成レポート（ホテル売上ショーケース / タイムライン × Editorial Paper）

**ライブ画面**: http://localhost:3000 （開発サーバー起動中。アプリは設定どおり日本語で開きます）

## スクリーンショット
- /home/user/hotel-demo/showcase/qa-screenshots/showcase/view-1-1440.png （英語・1440）
- /home/user/hotel-demo/showcase/qa-screenshots/showcase/view-1-ja-1440.png （日本語・1440）
- /home/user/hotel-demo/showcase/qa-screenshots/showcase/view-1-en-1280x720.png / /home/user/hotel-demo/showcase/qa-screenshots/showcase/view-1-ja-1280x720.png （1280）
- /home/user/hotel-demo/showcase/qa-screenshots/showcase/view-1-ja-1920.png （1920）
- /home/user/hotel-demo/showcase/qa-screenshots/showcase/hover-view-1-1440.png / /home/user/hotel-demo/showcase/qa-screenshots/showcase/hover-view-1-ja-1440.png （ホバー）
- /home/user/hotel-demo/showcase/qa-screenshots/showcase/filtered-1440.png / /home/user/hotel-demo/showcase/qa-screenshots/showcase/filtered-ja-1440.png （スタンダード絞り込み、旅行代理店オフ）
- /home/user/hotel-demo/showcase/qa-screenshots/showcase/play-frames-1440.png （再生中の連続フレーム）

## この画面で見えること
タイムラインはビュー切替がないため、レシピのビュー（日別・カレンダー・ホテル・分布・地域）は表示されません。代わりに:
- 中央: 13ホテルの売上が12月の28日間でどう順位を入れ替えるか（販売経路で色分け、薄い帯は前期の同時点）。下の再生バーで日ごとに進みます。
- 左上: 売上 ¥124,550,600（前期の同時点比 −11.2%）、予約数・1泊単価・取消率。
- 左下: 販売経路の内訳（公式サイト43%・OTA35%・法人14%・旅行代理店7%）。
- 右上: 順位の動き。右下: 比べる（目標ペース、棒を外して比較、もしも：公式サイトを±50%）。
- 上部タブ: 客室タイプ（すべて・スタンダード・デラックス・スイート）。

## チェック結果
typecheck / lint / lint:design / check:theme / npm test（125件）/ check:showcase / build / check:package: **すべて合格**。check:showcase の注記は 0 件。

## スコア（RUBRIC）
| 項目 | 点 | 根拠 |
|---|---|---|
| 1 レイアウト | 4 | 1280・1440・1920で各パネルは所定位置、重なりなし |
| 2 色 | 4 | ルックのトークンのみ。4系列は区別でき、増減は▲▼＋符号 |
| 3 余白と文字 | **3** | 英語の「比べる」パネルで "Goal pa…" が切れる。「順位の動き」「販売経路」パネルの下半分が空 |
| 4 情報の優先度 | 4 | 総額→チャート→ランキングの順に読める。ホバーに区分・系列・値・割合 |
| 5 切替の動き | n/a | タイムラインにビュー切替がない。再生フレームは滑らかだが所要時間は静止画では測れない |
| 6 連動 | 4 | タブ・チェックでチャート／KPI／順位が同時に変わる。キーボード操作は未確認 |
| 7 正直さ | 4 | 販売経路の合計 53.7+43.7+17.8+9.3=124.5M が見出しと一致。スタンダード 46.2M も一致。期間は日単位 |
| 8 準拠 | **3** | チェックは全合格だが、英語で一部文言が収まらない（"Goal pa…"） |

## 残る課題（4未満）
- 項目3・8: 英語の "Goal pace" が目標額 ¥180,000,000 の桁数のため切れます。ラベルも金額表示もキット側（ComparePanel / 共通メッセージ）にあり、データ用の4ファイルでは直せないため、修正ラウンドは行っていません。日本語（目標ペース）は収まります。
- 見出しの売上は英語で ¥124,550,600、日本語で ￥1.2億 と表記が異なります（キットの仕様）。
- 目標 1.8億円に対し −30.8%（実績 1.245億円）。目標はご指定の値をそのまま使っています。
