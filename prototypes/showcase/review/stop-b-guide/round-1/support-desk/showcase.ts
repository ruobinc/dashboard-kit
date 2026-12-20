// The display text of this data set's screen, in every locale.
// Keys under `views` and `kpis` are the ids in recipe.ts.

const en = {
  title: "Support desk",
  period: "Last {days} days vs previous {days}",
  filterLabel: "Priority",
  allFilter: "All",
  viewsLabel: "Chart view",
  views: { day: "Day", hour: "Hour", weekday: "Weekday", agent: "Agent", channel: "Channel" },
  measureTitle: "Tickets",
  deltaNote: "vs previous {days} days",
  kpis: { avgResolution: "Avg. resolution", reopenRate: "Reopen rate" },
  tooltipShare: "{share} of {total}",
  seriesTitle: "By category",
  rankingTitle: "Top agents",
  other: "Other",
  loading: "Loading…",
  empty: "No data for this period.",
  error: "Couldn't load this data. Reload the page.",
  /** Display names of data values. Values not listed are shown as they are. */
  values: {
    Urgent: "Urgent",
    High: "High",
    Normal: "Normal",
    Low: "Low",
  } as Record<string, string>,
}

/** Same keys as en: typecheck fails when a key is missing. */
const ja: typeof en = {
  title: "サポート窓口",
  period: "直近{days}日（前{days}日比）",
  filterLabel: "優先度",
  allFilter: "すべて",
  viewsLabel: "チャートの表示",
  views: { day: "日別", hour: "時間帯", weekday: "曜日", agent: "担当者", channel: "窓口" },
  measureTitle: "チケット",
  deltaNote: "前{days}日比",
  kpis: { avgResolution: "平均解決時間", reopenRate: "再オープン率" },
  tooltipShare: "{total} のうち {share}",
  seriesTitle: "カテゴリ別",
  rankingTitle: "上位担当者",
  other: "その他",
  loading: "読み込み中…",
  empty: "この期間のデータはありません。",
  error: "データを読み込めませんでした。ページを再読み込みしてください。",
  values: {
    Urgent: "緊急",
    High: "高",
    Normal: "通常",
    Low: "低",
    "How-to": "使い方",
    Billing: "請求",
    Bug: "不具合",
    Login: "ログイン",
    "Feature request": "機能要望",
    Email: "メール",
    Chat: "チャット",
    "Web form": "フォーム",
    Phone: "電話",
    Social: "SNS",
    Tokyo: "東京",
    Dublin: "ダブリン",
    Austin: "オースティン",
    Manila: "マニラ",
  } as Record<string, string>,
}

export const showcaseText = { en, ja }
