// The display text of this data set's screen, in every locale.
// Keys under `views` and `kpis` are the ids in recipe.ts.

const en = {
  title: "Now playing",
  period: "Last {days} days vs previous {days}",
  filterLabel: "Device",
  allFilter: "All",
  viewsLabel: "Chart view",
  views: { day: "Day", country: "Country", artist: "Artist", change: "Change" },
  measureTitle: "Plays",
  deltaNote: "vs previous {days} days",
  kpis: { minutes: "Minutes", minutesPerPlay: "Min. per play" },
  tooltipShare: "{share} of {total}",
  tooltipPrevious: "Previous {days} days: {value}",
  waffleUnit: "■ = {value}",
  dumbbellKey: "○ Previous   ● Current",
  seriesTitle: "Genre mix",
  rankingTitle: "Top artists",
  other: "Other",
  loading: "Loading…",
  empty: "No data for this period.",
  error: "Couldn't load this data. Reload the page.",
  /** Display names of data values. Values not listed are shown as they are. */
  values: {
    Desktop: "Desktop",
    Phone: "Phone",
    Speaker: "Speaker",
  } as Record<string, string>,
}

/** Same keys as en: typecheck fails when a key is missing. */
const ja: typeof en = {
  title: "いま聴かれる音楽",
  period: "直近{days}日（前{days}日比）",
  filterLabel: "端末",
  allFilter: "すべて",
  viewsLabel: "チャートの表示",
  views: { day: "日別", country: "国", artist: "歌手", change: "変化" },
  measureTitle: "再生数",
  deltaNote: "前{days}日比",
  kpis: { minutes: "再生分数", minutesPerPlay: "分/再生" },
  tooltipShare: "{total} のうち {share}",
  tooltipPrevious: "前{days}日間：{value}",
  waffleUnit: "■ = {value}",
  dumbbellKey: "○ 前の期間　● 今の期間",
  seriesTitle: "ジャンル",
  rankingTitle: "上位アーティスト",
  other: "その他",
  loading: "読み込み中…",
  empty: "この期間のデータはありません。",
  error: "データを読み込めませんでした。ページを再読み込みしてください。",
  values: {
    Desktop: "PC",
    Phone: "スマホ",
    Speaker: "スピーカー",
    Pop: "ポップ",
    Rock: "ロック",
    Classical: "クラシック",
    Jazz: "ジャズ",
    Electronic: "電子",
    "Hip-hop": "ラップ",
    US: "米国",
    Japan: "日本",
    Brazil: "ブラジル",
    India: "インド",
    UK: "英国",
    Germany: "ドイツ",
    Mexico: "メキシコ",
  } as Record<string, string>,
}

export const showcaseText = { en, ja }
