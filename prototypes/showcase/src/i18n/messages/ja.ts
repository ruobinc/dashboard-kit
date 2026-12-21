import type { HeadlineParts, Messages } from "./en"
import { showcaseText } from "./showcase.ts"

export const ja: Messages = {
  app: {
    title: "ダッシュボード",
    description: "社内ダッシュボード",
    name: "売上の概要",
    loadFailed:
      "ダッシュボードを読み込めませんでした。ページを再読み込みしてください。繰り返す場合は、ダッシュボードの管理者に連絡してください。",
  },
  nav: {
    overview: "概要",
    reports: "レポート",
    customers: "顧客",
    settings: "設定",
    toggleSidebar: "サイドバーの表示切り替え",
  },
  units: {
    points: "pt",
  },
  theme: {
    label: "テーマ",
    light: "ライト",
    dark: "ダーク",
  },
  kpi: {
    revenue: "売上",
    orders: "注文数",
    averageOrderValue: "平均注文額",
    churnRate: "解約率",
    comparison: "前の30日比",
    trend: (metric: string) => `${metric}、日別、直近30日`,
  },
  chart: {
    title: "日別の売上",
    headline: ({ scope, direction, signedChange, leaders }: HeadlineParts) => {
      const subject = scope ? `${scope}の売上` : "売上"
      if (direction === "flat") return `${subject}は前の30日から横ばい`
      const led =
        !scope && leaders.length > 0 && direction === "up" ? `、${leaders.join("と")}がけん引` : ""
      return `${subject}は前の30日比 ${signedChange}${led}`
    },
    description: "日別の売上。直近30日と、その前の30日の比較",
    current: "直近30日",
    previous: "前の30日",
  },
  annotation: {
    high: "最高",
    low: "最低",
    target: "目標",
    events: {
      campaign: "冬のキャンペーン",
    },
  },
  filter: {
    showing: (region: string) => `${region}で絞り込み中`,
    clear: "絞り込みを解除",
  },
  table: {
    title: "地域別の売上",
    headline: (leader: string, share: string) => `${leader}が売上の${share}を占める`,
    description: "直近30日の地域別売上。行を選ぶと、ダッシュボード全体をその地域に絞り込みます。",
    share: "構成比",
    trend: "推移",
    select: (region: string) => `ダッシュボードを${region}に絞り込む`,
    region: "地域",
    revenue: "売上",
    orders: "注文数",
    change: "増減",
    sortAscending: "昇順で並べ替え中",
    sortDescending: "降順で並べ替え中",
  },
  state: {
    loading: "読み込み中…",
    empty: "この期間のデータはありません。",
    error: "データを読み込めませんでした。",
    errorHint: "ページを再読み込みしてください。繰り返す場合は、ダッシュボードの管理者に連絡してください。",
    sourceError: "データソースに接続できませんでした。",
  },
  regions: {
    north: "北部",
    east: "東部",
    south: "南部",
    west: "西部",
    central: "中部",
    online: "オンライン",
  },
  showcase: showcaseText.ja,
  showcaseKit: {
    scaleLabel: "値の見せ方",
    amount: "実数",
    share: "構成比",
    find: "探す",
    findLabel: "名前で探す",
    findPlaceholder: "名前で探す…",
    findClose: "検索を閉じる",
    findNone: "見つかりません",
    shareUnavailable: "構成比は棒とダンベルで見られます",
    standing: "{count}件中{rank}位・上位{top}",
    timeLabel: "時間",
    play: "再生",
    pause: "一時停止",
    fromThumb: "比べる起点",
    toThumb: "ここまで",
    paceNote: "前期の同じ時点比",
    racePrevious: "前期の同じ時点：{value}",
    raceKey: "■ 前期の同じ時点",
    moversTitle: "順位の動き",
    moversSince: "{date}から",
    moversNone: "この間に順位の動きはありません",
  },
  qa: {
    title: "QA プレビュー",
    description: "ダッシュボードを 375px・1440px・3440px（縮小表示）で表示します。",
    phone: "スマートフォン · 375px",
    laptop: "ノートPC · 1440px",
    ultraWide: "ウルトラワイド · 3440px（縮小）",
    language: "言語",
    state: "状態",
    stateNormal: "通常",
  },
}
