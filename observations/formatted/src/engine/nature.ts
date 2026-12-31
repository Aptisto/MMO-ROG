import { type Brush, type Surface, poly, rect, line, oval, shadow, surface, random } from './paint.ts'

function fir(c: Brush, n: number, snow: boolean) {
  const r = random(311 + n * 517)
  const p = snow
    ? ['#1f393d', '#335154', '#638388', '#b6cfd1', '#fffdf4']
    : n % 2
      ? ['#122f2b', '#204937', '#38633c', '#63823e', '#9ba749']
      : ['#12332e', '#1c4c3b', '#2d6549', '#538651', '#8fb458']
  rect(c, '#493724', -2, -38, 4, 40)
  for (let i = 0; i < 8; i++) {
    const y = -14 - i * 8,
      w = (9 - i) * 2.1
    poly(c, p[0], -w, y + 3, -2, y - 22, w, y + 4, 0, y + 8)
    for (let j = 0; j < 21; j++) {
      const t = r() * 2 - 1,
        x = t * w,
        h = y + r() * 5 - Math.abs(t) * 4
      const k = t + r() * 0.55
      const shade = k < -0.35 ? 3 : k < 0.25 ? 2 : 1
      poly(c, p[shade], x - 5, h - 3, x * 0.52, y - 16, x + 4, h - 1, x + 1, h - 2, x + t * 4, h + 2)
      if (r() > 0.65 || snow)
        poly(c, p[t < 0 ? 4 : shade + 1], x * 0.68 - 3, h - 6, x * 0.4, y - 15, x * 0.68 + 1, h - 6)
    }
  }
  poly(c, p[3], -5, -68, 0, -88, 3, -68, 0, -74)
}
function oak(c: Brush, n: number) {
  const r = random(1926 + n * 2009)
  const p =
    n === 3
      ? ['#453723', '#70452a', '#a95322', '#cf6d21', '#e99921', '#f8c439', '#ffe274']
      : n % 2
        ? ['#253d25', '#395327', '#557326', '#7c962d', '#98ad31', '#b8c83c', '#e2df63']
        : ['#19372c', '#274f30', '#377039', '#558d3e', '#7caa3c', '#a5c046', '#cdd955']
  line(c, '#533822', 6, 1, 1, -1, -21, 3, -38)
  line(c, '#76522d', 2, -1, -2, -2, -16, -15, -31)
  oval(c, p[0], 1, -32, 23, 19)
  for (let i = 0; i < 34; i++) {
    const a = 2.4 * i,
      x = Math.cos(a) * r() * 22,
      y = -24 - i * 0.93 + r() * 5
    const w = 4 + Math.min(i, 8, 35 - i) * 0.54 + r() * 4
    const shade = Math.round(Math.max(0, Math.min(3, 1.3 - x * 0.064 + (i - 17) * 0.055 + r())))
    oval(c, p[shade], x, y, w, w * 0.85)
    for (let j = 0; j < 18; j++) {
      const t = r() * 6.28,
        u = x + Math.sin(t) * w * 0.78,
        v = y + Math.cos(t) * w * 0.7
      const k = shade + (u + v < x + y ? 2 : 1)
      oval(c, p[k], u, v, 1 + r() * 3, 1 + r() * 3)
      if (r() > 0.56) oval(c, p[k + 1], u - 1, v - 1, 1.7, 1)
    }
  }
}
function rock(c: Brush, n: number, snow: boolean) {
  const rand = random(1398 + n)
  const base = snow
    ? ['#485569', '#6c8191', '#a5bcc6', '#dce9e7', '#fffffc']
    : ['#484748', '#655f55', '#89816d', '#b3ac8f', '#e3d8b8']
  for (let i = 0; i < 9; i++) {
    const x = (rand() - 0.5) * 68,
      y = i * 3 - 28
    const w = 13 + rand() * 19,
      h = w * (0.4 + rand() * 0.84)
    poly(
      c,
      base[0],
      x - w,
      y,
      x - w * 0.62,
      y - h * 0.82,
      x + w * 0.17,
      y - h,
      x + w * 0.76,
      y - h * 0.7,
      x + w,
      y,
      x,
      y + w * 0.3
    )
    poly(
      c,
      base[1],
      x - w,
      y,
      x - w * 0.62,
      y - h * 0.82,
      x + w * 0.17,
      y - h,
      x + w * 0.44,
      y - h * 0.5,
      x + w * 0.22,
      y + 3,
      x,
      y + 5
    )
    poly(c, base[2], x - w, y, x - w * 0.62, y - h * 0.82, x + w * 0.17, y - h, x - w * 0.23, y - h * 0.18)
    poly(c, base[3], x - w, y, x - w * 0.62, y - h * 0.82, x + w * 0.17, y - h, x - w * 0.4, y - h * 0.6)
    poly(
      c,
      base[4],
      x - w * 0.72,
      y - h * 0.6,
      x - w * 0.62,
      y - h * 0.82,
      x + w * 0.17,
      y - h,
      x + w * 0.48,
      y - h * 0.85,
      x - w * 0.5,
      y - h * 0.69
    )
    for (let j = 0; j < 7; j++) {
      const a = x + rand() * w - w * 0.58,
        b = y - rand() * h * 0.55
      line(c, rand() > 0.5 ? '#f6deb340' : '#3e2d2860', 0.85, a, b, a - 2, b + rand() * 6)
    }
  }
}
export type Flora = 'fir' | 'oak' | 'frost' | 'crag' | 'ice'
const stamps = new Map<string, Surface>()
export function plant(c: Brush, type: Flora, x: number, y: number, z: number, n: number) {
  const key = type + n
  let stamp = stamps.get(key)
  if (!stamp) {
    const s = surface(276, 224)
    s.scale(2, 2)
    s.translate(67, 94)
    if (type === 'crag' || type === 'ice') {
      shadow(s, 6, -5, 65, 21)
      rock(s, n, type === 'ice')
    } else {
      shadow(s, 7, 0, 29, 10)
      s.save()
      s.rotate(0.27)
      shadow(s, 20, -2, 32, 8, '#1b2c2240')
      s.restore()
      if (type === 'oak') oak(s, n)
      else fir(s, n, type === 'frost')
    }
    stamp = s.canvas
    stamps.set(key, stamp)
  }
  c.drawImage(stamp, x - 67 * z, y - 94 * z, 138 * z, 112 * z)
}
