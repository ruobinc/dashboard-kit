// Strings for the samples page (samples.html, dev only). They live here rather
// than in the app's locale files so the app build carries none of them.

import { locale } from "@/i18n"

const en = {
  title: "Chart samples",
  intro:
    "One sample per chart type, built the way DESIGN.md asks. Copy the one you need; there is no generic chart component.",
  controls: { theme: "Theme", language: "Language", mode: "Mode", standard: "Standard", demo: "Demo" },
  sections: {
    basic: "Basic",
    expressive: "Expressive",
    motion: "Motion (demo mode)",
  },
  kinds: {
    kpi: "KPI + sparkline",
    line: "Line, annotated",
    table: "Table with bars and sparklines",
    column: "Column",
    bar: "Bar",
    stacked: "Stacked bar, 4 colors + Other",
    difference: "Difference bar",
    ranking: "Ranking list",
    bullet: "Bullet",
    multiples: "Small multiples",
    heatmap: "Heatmap, weekday × hour",
    calendar: "Calendar heatmap",
    target: "Line with a target",
    countUp: "Count-up",
    draw: "Line drawing",
    reveal: "Staggered reveal",
  },
  overviewNote: "Linked: select a table row to filter the KPIs and the chart. Hover any date to see it in every time series.",
  column: {
    headline: (day: string) => `${day} brings the most orders`,
    description: "Average orders per day of the week, last 30 days",
  },
  bar: {
    headline: (region: string, value: string) => `${region} leads revenue at ${value}`,
    description: "Revenue by region, last 30 days",
  },
  stacked: {
    headline: (region: string, share: string) => `${region} makes up ${share} of weekly revenue`,
    description: "Weekly revenue by region, last 8 weeks. Select a legend item to show that region alone.",
    other: "Other",
    weekOf: (date: string) => `Week of ${date}`,
  },
  difference: {
    headline: (up: number, total: number, region: string, change: string) =>
      `${up} of ${total} regions grew; ${region} fell the most (${change})`,
    headlineAllUp: (total: number) => `All ${total} regions grew`,
    description: "Revenue change by region, last 30 days vs the previous 30 days",
  },
  ranking: {
    headline: (date: string, value: string) => `The best day was ${date} at ${value}`,
    description: "Top 5 days by revenue, last 30 days",
  },
  bullet: {
    headline: (met: number, total: number) => `${met} of ${total} metrics are on target`,
    description: "Last 30 days against target. The bar is this period, the gray band the previous period, the line the target.",
    target: (value: string) => `Target ${value}`,
  },
  multiples: {
    headline: (best: string, bestChange: string, worst: string, worstChange: string) =>
      `${best} grew fastest (${bestChange}); ${worst} fell the most (${worstChange})`,
    description: (range: string) =>
      `Daily revenue by region, last 30 days. Every panel uses the same scale, ${range}.`,
  },
  heatmap: {
    headline: "Orders peak on weekday evenings, 19:00–21:00",
    description: "Average orders by day of the week and hour. Illustrative data: the sample CSV is daily.",
    low: "Fewer",
    high: "More",
    cell: (day: string, hour: string, value: string) => `${day} ${hour}: ${value} orders`,
  },
  calendar: {
    headline: (day: string) => `${day} is the strongest day of the week`,
    description: "Daily revenue, last 60 days. The stronger the blue, the higher.",
  },
  target: {
    headline: (days: number, total: number) => `Orders beat the daily target on ${days} of ${total} days`,
    description: "Daily orders, last 30 days, against a target of 650 a day",
  },
  motion: {
    standardNote: "Shown still in standard mode. Switch to demo mode to see it move.",
    replay: "Replay",
    countUp: "KPI values count up once, when first shown.",
    draw: "The line draws from left to right, once.",
    reveal: "Cards appear one after another, 40ms apart.",
  },
}

const ja: typeof en = {
  title: "チャートの見本",
  intro:
    "チャートの種類ごとに1つずつ、DESIGN.md のとおりに作った見本です。必要なものをコピーして使います。汎用のチャート部品はありません。",
  controls: { theme: "テーマ", language: "言語", mode: "モード", standard: "標準", demo: "デモ" },
  sections: {
    basic: "基本",
    expressive: "表現力",
    motion: "動き（デモモード）",
  },
  kinds: {
    kpi: "KPI とスパークライン",
    line: "折れ線（注釈つき）",
    table: "表（棒とスパークライン入り）",
    column: "縦棒",
    bar: "横棒",
    stacked: "積み上げ棒（4色とその他）",
    difference: "差の棒",
    ranking: "ランキングリスト",
    bullet: "ブレットチャート",
    multiples: "small multiples",
    heatmap: "ヒートマップ（曜日×時間帯）",
    calendar: "カレンダーヒートマップ",
    target: "折れ線（目標の線）",
    countUp: "カウントアップ",
    draw: "折れ線が描かれる動き",
    reveal: "カードの順番の表示",
  },
  overviewNote:
    "連動：表の行を選ぶと、KPI とグラフがその地域に絞り込まれます。日付にマウスを乗せると、すべての時系列に表示されます。",
  column: {
    headline: (day: string) => `注文が最も多いのは${day}`,
    description: "曜日ごとの1日あたり平均注文数、直近30日",
  },
  bar: {
    headline: (region: string, value: string) => `売上の1位は${region}で ${value}`,
    description: "地域別の売上、直近30日",
  },
  stacked: {
    headline: (region: string, share: string) => `週の売上の${share}を${region}が占める`,
    description: "地域別の週の売上、直近8週。凡例を選ぶと、その地域だけを表示します。",
    other: "その他",
    weekOf: (date: string) => `${date}の週`,
  },
  difference: {
    headline: (up: number, total: number, region: string, change: string) =>
      `${total}地域のうち${up}地域が増加、最も減ったのは${region}（${change}）`,
    headlineAllUp: (total: number) => `${total}地域すべてが増加`,
    description: "地域別の売上の増減、直近30日と前の30日の比較",
  },
  ranking: {
    headline: (date: string, value: string) => `売上が最も多かった日は${date}の ${value}`,
    description: "売上の多い日 上位5日、直近30日",
  },
  bullet: {
    headline: (met: number, total: number) => `${total}つの指標のうち${met}つが目標を達成`,
    description: "直近30日と目標の比較。棒は今期、灰色の帯は前期、線は目標です。",
    target: (value: string) => `目標 ${value}`,
  },
  multiples: {
    headline: (best: string, bestChange: string, worst: string, worstChange: string) =>
      `最も伸びたのは${best}（${bestChange}）、最も減ったのは${worst}（${worstChange}）`,
    description: (range: string) =>
      `地域別の日別売上、直近30日。すべてのグラフは同じ目盛り（${range}）です。`,
  },
  heatmap: {
    headline: "注文のピークは平日の夜 19〜21時",
    description: "曜日と時間帯ごとの平均注文数。説明用のデータです（見本の CSV は日別のため）。",
    low: "少ない",
    high: "多い",
    cell: (day: string, hour: string, value: string) => `${day} ${hour}：${value}件`,
  },
  calendar: {
    headline: (day: string) => `1週間で最も売上が多いのは${day}`,
    description: "日別の売上、直近60日。青が強いほど多い。",
  },
  target: {
    headline: (days: number, total: number) => `${total}日のうち${days}日で注文数が目標を上回った`,
    description: "日別の注文数、直近30日。目標は1日650件",
  },
  motion: {
    standardNote: "標準モードでは止まった状態で表示します。デモモードに切り替えると動きます。",
    replay: "もう一度",
    countUp: "KPI の値が、最初に表示されたときに一度だけカウントアップします。",
    draw: "折れ線が左から右へ一度だけ描かれます。",
    reveal: "カードが 40ms ずつずれて順に表示されます。",
  },
}

export const m = locale === "ja" ? ja : en
