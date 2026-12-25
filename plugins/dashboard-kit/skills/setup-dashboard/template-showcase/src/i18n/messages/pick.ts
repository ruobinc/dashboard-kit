import type { Lack } from "../../showcase/layoutFacts.ts"
import type { LayoutName, PeriodUnit } from "../../showcase/recipe.types.ts"

// The words of the pick page (dev server only, pick/): the kit's own, the same for every data set. Nobody writes
// them per project. `{least}`, `{things}`, `{steps}` and the like are the layout's LIMITS, `{unit}` the unit of the
// recipe's period.

type PickText = {
  title: string
  read: string
  readFix: string
  total: string
  rows: string
  period: string
  seriesColumn: string
  recommended: string
  tells: string
  touch: string
  why: string
  lacksTitle: string
  look: string
  moreLooks: string
  showAll: string
  showFewer: string
  others: string
  missed: string
  choose: string
  addSwitch: string
  added: string
  switchNote: string
  switchFull: string
  units: Record<PeriodUnit, string>
  chosen: string
  back: string
  failed: string
  none: string
  wide: string
  belowZero: string
  numbersOff: string
  lacks: Record<Lack, string>
  /** Said only when the user asked what made it change: the one question that needs a view of its own. */
  drove: string
  droveEach: string
  droveWhole: string
  goalOnly: string
  layouts: Record<LayoutName, { tells: string; touch: string; needs?: string }>
}

const en: PickText = {
  title: "Pick how to show it",
  read: "Read as:",
  readFix: "If a column is wrong, say so in the chat.",
  total: "{measure} in total: {value}",
  rows: "{count} rows",
  period: "Period",
  seriesColumn: "Colors",
  recommended: "Recommended",
  tells: "It tells",
  touch: "Touch it",
  why: "In this data",
  lacksTitle: "Not on this screen:",
  look: "Look",
  moreLooks: "All looks",
  showAll: "Show {count} more that fit",
  showFewer: "Show fewer",
  others: "{count} that do not suit this data",
  missed: "It would answer your question, but not with this data",
  choose: "Use this one",
  addSwitch: "Add a button",
  added: "Has a button",
  switchNote: "Buttons on the finished screen: {names}",
  switchFull: "Two buttons at most, beside the one you use",
  units: { day: "days", week: "weeks", month: "months", quarter: "quarters" },
  chosen: "Chosen: {layout}, {look}.",
  back: "Go back to the chat and say “I picked”.",
  failed: "Could not save it. Say this in the chat: {layout}, {look}",
  none: "No candidates yet. Run npm run pick first.",
  wide: "Needs a computer screen",
  belowZero: "the data has amounts below zero, which it cannot draw",
  numbersOff: "its numbers do not match the file",
  lacks: {
    filter: "tabs to narrow it to one {filter}",
    kpis: "{kpis}",
    time: "how it moved through the period",
    before: "the change from the period before",
    beforeTouch: "the change from the period before (only for the one you touch)",
    items: "single items, only totals",
    phone: "a phone screen (1280 px or wider)",
  },
  drove: "which {series} made it grow or shrink",
  droveEach: "which {series} made a single item grow (only the whole and the tabs)",
  droveWhole: "which {series} made a single item grow (only the whole)",
  goalOnly: "the goal (only the Timeline shows it)",
  layouts: {
    stage: { tells: "The whole picture, one chart after another", touch: "Switch the chart, press a bar" },
    timeline: { tells: "Who climbed and who fell in the ranking", touch: "Drag the time, or play it", needs: "needs {steps} or more {unit} and {things} or more items" },
    particles: { tells: "What the total is made of", touch: "Push the dots aside, regroup them" },
    faceoff: { tells: "Where two of them differ", touch: "Swipe to the next opponent", needs: "needs two or more items to compare" },
    deck: { tells: "One point after another, as you talk", touch: "Swipe to the next scene" },
    mosaic: { tells: "How the mix differs between groups", touch: "Press a column" },
    splitmap: { tells: "Which are large and which are growing", touch: "Press a circle to split it", needs: "needs {least} to {things} items" },
    drop: { tells: "Which group the large ones are in", touch: "Grab a ball and throw it", needs: "needs {least} to {things} items" },
    magnets: { tells: "Which ones are alike, and in what", touch: "Drag a magnet", needs: "needs {least} to {things} items that differ in more than size" },
    guess: { tells: "How far the second half was from what people expect", touch: "Draw the rest of the line", needs: "needs {steps} or more {unit}" },
    zipper: { tells: "When the gap opened, when the lead changed", touch: "Pull the slider", needs: "needs {steps} or more {unit} and two items" },
    cards: { tells: "How the mix inside two of them differs", touch: "Lay one card on another", needs: "needs {least} or more items and a way to split them" },
    strings: { tells: "Which ones move together, or one after another", touch: "Pluck a string", needs: "needs {least} or more items without gaps over {steps} {unit}" },
    balloons: { tells: "How much growth it takes to pass the next one", touch: "Pull a balloon up", needs: "needs {least} or more items" },
    droplets: { tells: "What any of them come to together", touch: "Run two drops together", needs: "needs {least} to {things} items" },
    knockout: { tells: "Who depends on what: the ranking without one part", touch: "Swipe a block out", needs: "needs {parts} or more kinds in the colors and {least} or more items" },
    balance: { tells: "How many small ones make up for a large one", touch: "Put them on the pans", needs: "needs {least} or more items" },
    water: { tells: "How many lie above a level, and which", touch: "Move the water", needs: "needs {steps} or more {unit}, or {least} to {peaks} items" },
    jackbox: { tells: "What made one item grow or shrink, as sizes side by side", touch: "Push a part back into the box", needs: "needs {least} or more items, a breakdown and a period before" },
    hops: { tells: "What made one item grow or shrink, one step after another", touch: "Take a step out", needs: "needs {least} or more items, a breakdown and a period before" },
    flow: { tells: "Where the total comes from and where it goes", touch: "Close a bar and see what still runs", needs: "needs colors and another field to run to" },
    trail: { tells: "How each item came to where it is", touch: "Pull a circle along its way through time", needs: "needs {least} or more items, {steps} {unit} or more, and a period before" },
    coil: { tells: "Whether something comes back, and how often", touch: "Wind the days up and pull them out again", needs: "needs {steps} {unit} of data" },
    dice: { tells: "Which two numbers of the items go together", touch: "Roll the box and another number comes to the front", needs: "needs {least} or more items with three numbers that differ" },
    town: { tells: "Whether a change is common to all items or the work of one, part by part", touch: "Turn the floor and the pillars pile up by part or by item", needs: "needs {least} or more items, a breakdown and a period before" },
    curtain: { tells: "Which items make a part grow or shrink, and what is left without them", touch: "Pull a string of beads out", needs: "needs {least} or more items, a breakdown and a period before" },
    cloth: { tells: "Who did better or worse than all the others in the same part", touch: "Pull the cloth from under the bars", needs: "needs {least} or more items, a breakdown and a period before" },
  },
}

const ja: PickText = {
  title: "見せ方を選ぶ",
  read: "こう読み込みました：",
  readFix: "違う列があれば、チャットで教えてください。",
  total: "{measure}の合計 {value}",
  rows: "{count}行",
  period: "期間",
  seriesColumn: "色分け",
  recommended: "おすすめ",
  tells: "わかること",
  touch: "触り方",
  why: "このデータでは",
  lacksTitle: "この画面に出ないもの：",
  look: "見た目",
  moreLooks: "見た目をすべて見る",
  showAll: "合う見せ方をあと{count}個見る",
  showFewer: "閉じる",
  others: "このデータに向かない見せ方 {count}個",
  missed: "知りたいことには答えられますが、このデータでは向きません",
  choose: "これにする",
  addSwitch: "切り替えに加える",
  added: "追加済み",
  switchNote: "完成画面の切り替えボタン：{names}",
  switchFull: "切り替えボタンは、選んだもののほかに2つまでです",
  units: { day: "日", week: "週", month: "か月", quarter: "四半期" },
  chosen: "{layout}（{look}）に決まりました。",
  back: "チャットに戻って「選んだ」と送ってください。",
  failed: "保存できませんでした。チャットに「{layout}、{look}にする」と送ってください",
  none: "候補がまだありません。先に npm run pick を実行してください。",
  wide: "PCの画面が必要",
  belowZero: "マイナスの値があり、描けません",
  numbersOff: "数字がファイルと合いません",
  lacks: {
    filter: "{filter}ごとの絞り込み",
    kpis: "{kpis}",
    time: "期間の中での動き",
    before: "前の期間との比較",
    beforeTouch: "前の期間との比較（触った1件だけに出ます）",
    items: "1件ごとの値（合計だけ）",
    phone: "スマホでの表示（横1280px以上が必要）",
  },
  drove: "どの{series}が増減の理由か",
  droveEach: "1件ごとの増減の理由（全体とタブごとに出ます）",
  droveWhole: "1件ごとの増減の理由（出るのは全体だけ）",
  goalOnly: "目標（タイムラインだけに出ます）",
  layouts: {
    stage: { tells: "全体をひととおり、グラフを替えながら", touch: "グラフを切り替える、棒を押す" },
    timeline: { tells: "期間の中で、だれが順位を上げ下げしたか", touch: "時間のつまみを動かす", needs: "{steps}{unit}以上と、{things}件以上の項目が必要です" },
    particles: { tells: "全体が何でできているか", touch: "粒を押しのける、分け方を替える" },
    faceoff: { tells: "2つの差が、どこにあるか", touch: "横に払って相手を替える", needs: "比べる項目が2件以上必要です" },
    deck: { tells: "要点を1つずつ、話す順に", touch: "横に払って次へ" },
    mosaic: { tells: "グループごとの構成の違い", touch: "列を押す" },
    splitmap: { tells: "大きいのはどれか、伸びているのはどれか", touch: "円を押すと分かれる", needs: "{least}〜{things}件の項目が必要です" },
    drop: { tells: "大きいものが、どのグループに多いか", touch: "玉をつかんで投げる", needs: "{least}〜{things}件の項目が必要です" },
    magnets: { tells: "似ているのはどれか、何が似ているか", touch: "磁石を動かす", needs: "規模のほかにも違いがある、{least}〜{things}件の項目が必要です" },
    guess: { tells: "後半が、予想とどれだけ違ったか", touch: "続きの線を描く", needs: "{steps}{unit}以上が必要です" },
    zipper: { tells: "差がいつ開き、いつ逆転したか", touch: "つまみを引く", needs: "{steps}{unit}以上と、比べる2件が必要です" },
    cards: { tells: "2つの中身が、どう違うか", touch: "カードを重ねる", needs: "{least}件以上の項目と、中身を分ける切り口が必要です" },
    strings: { tells: "いっしょに動くのはどれか、遅れて動くのはどれか", touch: "弦をはじく", needs: "{steps}{unit}以上、途切れのない項目が{least}件以上必要です" },
    balloons: { tells: "何%伸びれば、1つ上に届くか", touch: "風船を引き上げる", needs: "{least}件以上の項目が必要です" },
    droplets: { tells: "好きな組み合わせで、合わせていくらか", touch: "水滴をくっつける", needs: "{least}〜{things}件の項目が必要です" },
    knockout: { tells: "何に頼っているか。1つ抜くと順位がどうなるか", touch: "段を横に払う", needs: "色分けが{parts}種類以上、項目が{least}件以上必要です" },
    balance: { tells: "小さいものをいくつ足すと、大きいものに並ぶか", touch: "皿に載せる", needs: "{least}件以上の項目が必要です" },
    water: { tells: "ある高さを超えたのは、いくつで、どれか", touch: "水面を動かす", needs: "{steps}{unit}以上か、{least}〜{peaks}件の項目が必要です" },
    jackbox: { tells: "1件の増減は何のせいか。中身の大きさを並べて比べる", touch: "頭を箱に押し込む", needs: "{least}件以上の項目と、色分け、前の期間のデータが必要です" },
    hops: { tells: "1件の増減は何のせいか。前から今まで1歩ずつたどる", touch: "山を抜く", needs: "{least}件以上の項目と、色分け、前の期間のデータが必要です" },
    flow: { tells: "全体がどこから来て、どこへ行くか", touch: "棒を押して流れをせき止める", needs: "色分けと、流れる先になる別の項目が必要です" },
    trail: { tells: "それぞれが、どうやって今の位置まで来たか", touch: "丸を線に沿って引いて時間を動かす", needs: "{least}件以上の項目、{steps}{unit}以上の期間、前の期間のデータが必要です" },
    coil: { tells: "何日ごとに同じ動きがくり返すか", touch: "日々の帯を巻いたり伸ばしたりする", needs: "{steps}{unit}分以上のデータが必要です" },
    dice: { tells: "どの数字とどの数字がいっしょに動くか", touch: "箱を転がして別の数字の面を出す", needs: "{least}件以上の項目と、ばらつきのある数字が3つ必要です" },
    town: { tells: "増減がみんなに共通か、1件の分なのかを、中身ごとに見る", touch: "街を回すと、柱が中身ごと・項目ごとに積み上がる", needs: "{least}件以上の項目と、色分け、前の期間のデータが必要です" },
    curtain: { tells: "どの項目が中身の増減を作っているか。抜いたら何が残るか", touch: "玉の並んだ糸を1本引き抜く", needs: "{least}件以上の項目と、色分け、前の期間のデータが必要です" },
    cloth: { tells: "同じ中身どうしで比べて、全体のペースより良い所・悪い所", touch: "棒にかかった布を引き抜く", needs: "{least}件以上の項目と、色分け、前の期間のデータが必要です" },
  },
}

export const pickText = { en, ja }
