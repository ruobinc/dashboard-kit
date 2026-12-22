// A still of the chart that a same-origin frame shows, without its texts and panels: what a small card can hold.

const WIDTH = 320
const HEIGHT = 200

const STYLES = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "opacity", "font-size", "font-weight", "text-anchor", "display", "visibility", "transform", "transform-origin", "transform-box"]

/** An SVG as an image: outside its page it has no classes, so every element takes its computed styles along. */
async function svgImage(svg: SVGSVGElement, view: Window): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const from = [svg, ...svg.querySelectorAll("*")]
  const to = [copy, ...copy.querySelectorAll("*")]
  from.forEach((el, i) => {
    const css = view.getComputedStyle(el)
    to[i].setAttribute("style", STYLES.map((s) => `${s}:${css.getPropertyValue(s)}`).join(";") + ";font-family:sans-serif")
  })
  const { width, height } = svg.getBoundingClientRect()
  copy.setAttribute("width", String(width))
  copy.setAttribute("height", String(height))
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`
  await image.decode()
  return image
}

/** The chart of the frame as a data URL; null while nothing is drawn. */
export async function snapshot(frame: HTMLIFrameElement): Promise<string | null> {
  const view = frame.contentWindow
  const stage = frame.contentDocument?.querySelector<HTMLElement>("[data-look]")
  const plot = stage?.querySelector("[data-plot]")?.getBoundingClientRect()
  if (!view || !stage || !plot || plot.height < 10) return null
  const drawings = [...stage.querySelectorAll<HTMLCanvasElement | SVGSVGElement>("canvas, svg")].filter((el) => el.getBoundingClientRect().width > 300)
  if (drawings.length === 0) return null
  const out = document.createElement("canvas")
  out.width = WIDTH * 2
  out.height = HEIGHT * 2
  const g = out.getContext("2d")!
  g.fillStyle = view.getComputedStyle(stage).backgroundColor
  g.fillRect(0, 0, out.width, out.height)
  const scale = Math.min(out.width / plot.width, out.height / plot.height)
  g.translate((out.width - plot.width * scale) / 2, (out.height - plot.height * scale) / 2)
  g.scale(scale, scale)
  g.translate(-plot.left, -plot.top)
  for (const el of drawings) {
    const box = el.getBoundingClientRect()
    g.drawImage(el instanceof view.window.SVGSVGElement ? await svgImage(el as SVGSVGElement, view) : (el as HTMLCanvasElement), box.left, box.top, box.width, box.height)
  }
  return out.toDataURL("image/png")
}
