// Round bodies that push one another apart: shared by the layouts whose marks have weight.
// Plain numbers, no DOM.

export type Body = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** Under the finger: it goes where the pointer goes, and the others make way. */
  held: boolean
  /** On its way through the air: it touches nothing. */
  ghost: boolean
}

/** One pass that moves overlapping bodies apart, the lighter one (by area) further. `strength`: 1 parts them fully, less lets them slip past one another. */
export function separate(bodies: readonly Body[], gap = 1.5, strength = 1) {
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i]
    if (a.ghost) continue
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j]
      if (b.ghost) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const reach = a.r + b.r + gap
      if (Math.abs(dx) >= reach || Math.abs(dy) >= reach) continue
      const d = Math.hypot(dx, dy) || 0.01
      if (d >= reach) continue
      const push = ((reach - d) / 2 / d) * strength
      const wa = a.held ? 0 : b.held ? 2 : (2 * b.r * b.r) / (a.r * a.r + b.r * b.r)
      const wb = 2 - wa
      a.x -= dx * push * wa
      a.y -= dy * push * wa
      b.x += dx * push * wb
      b.y += dy * push * wb
    }
  }
}

/** The body at a point, or the nearest one within `reach` px of its edge; −1 for none. */
export function bodyAt(bodies: readonly Body[], x: number, y: number, reach = 8): number {
  let best = -1
  let near = reach
  bodies.forEach((b, i) => {
    const d = Math.hypot(b.x - x, b.y - y) - b.r
    if (d < near) {
      near = d
      best = i
    }
  })
  return best
}

/** The largest font size from `max` down to 10 px at which a name fits across a body; 0 when none does. */
export function nameSize(width: (size: number) => number, r: number, max = 15): number {
  for (let size = max; size >= 10; size--) if (width(size) < r * 1.65) return size
  return 0
}

/** A number from 0 to 1 that looks random but is the same every time. */
export const scatterOf = (i: number, salt = 0) => {
  const v = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453
  return v - Math.floor(v)
}
