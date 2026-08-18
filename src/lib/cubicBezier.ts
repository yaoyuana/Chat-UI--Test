/**
 * CSS cubic-bezier(0.25, 0.1, 0.25, 1) as a unit-bezier solver.
 * Native scroll-behavior:smooth cannot set a custom easing; we drive
 * scrollTop ourselves on rAF so auto-follow and "back to bottom" share
 * the same curve at 60fps.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const ax = 3 * x1 - 3 * x2 + 1
  const bx = 3 * x2 - 6 * x1
  const cx = 3 * x1
  const ay = 3 * y1 - 3 * y2 + 1
  const by = 3 * y2 - 6 * y1
  const cy = 3 * y1

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx

  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 8; i += 1) {
      const xEst = sampleX(t) - x
      const d = sampleDX(t)
      if (Math.abs(xEst) < 1e-6 || Math.abs(d) < 1e-6) break
      t = Math.min(1, Math.max(0, t - xEst / d))
    }
    return sampleY(t)
  }
}

export const chatEase = cubicBezier(0.25, 0.1, 0.25, 1)
