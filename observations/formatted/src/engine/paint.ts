export type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
export type Surface = Brush['canvas']
export type Ink = string | CanvasGradient
export function surface(w: number, h: number): Brush {
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h).getContext('2d')!
  return htmlSurface(w, h)
}
export function htmlSurface(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')!
}
export function random(seed: number) {
  let n = seed | 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0
    return (n >>> 0) / 4294967296
  }
}
export function line(c: Brush, color: Ink, width: number, ...xy: number[]) {
  c.beginPath()
  c.moveTo(xy[0], xy[1])
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1])
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
export function poly(c: Brush, color: Ink, ...xy: number[]) {
  c.beginPath()
  c.moveTo(xy[0], xy[1])
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1])
  c.closePath()
  c.fillStyle = color
  c.fill()
}
export function oval(c: Brush, color: Ink, x: number, y: number, w: number, h: number) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}
export function rect(c: Brush, color: Ink, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
export function wash(c: Brush, y: number, end: number, ...colors: string[]) {
  const paint = c.createLinearGradient(0, y, 0, end)
  colors.forEach((v, i) => paint.addColorStop(i / (colors.length - 1), v))
  return paint
}
export function shadow(c: Brush, x: number, y: number, w: number, h: number, ink = '#23261988') {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, ink)
  g.addColorStop(0.58, ink)
  g.addColorStop(1, '#15192700')
  rect(c, g, -1, -1, 2, 2)
  c.restore()
}
export function diamond(c: Brush, color: Ink, x: number, y: number, w: number) {
  poly(c, color, x - w, y, x, y - w / 2, x + w, y, x, y + w / 2)
}
export function at(c: Brush, x: number, y: number, z: number, fn: () => void) {
  c.save()
  c.translate(x, y)
  c.scale(z, z)
  fn()
  c.restore()
}
