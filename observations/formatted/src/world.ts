import { project, unproject, radius } from './engine/camera.ts'
import type { Point, Resource } from './sim/model.ts'
import { resources, rules } from './sim/balance.ts'

export type Biome = 'water' | 'snow' | 'mountain' | 'forest' | 'desert' | 'plain'
export type Site = Point & { type: Resource | 'fort' | 'spire'; tile: Point }

// Stateless coordinate randomness keeps chunk boundaries independent of visit order.
export function hash(x: number, y: number, seed = rules.seed) {
  let n = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801) ^ seed
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y)
  let a = x - i,
    b = y - j
  a *= a * (3 - 2 * a)
  b *= b * (3 - 2 * b)
  return (
    (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) +
    (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
  )
}
export const townDistance = (x: number, y: number) => Math.abs(x) + 2 * Math.abs(y)
export function river(y: number) {
  return (
    -755 +
    Math.min(580, Math.abs(y) * 1.58) +
    36 * Math.sin(y / 58) +
    90 * Math.sin(y / 380) +
    Math.min(1, Math.max(0, (Math.abs(y) - 420) / 720)) * Math.sin(y / 490) * 1420
  )
}
export function waterDistance(x: number, y: number) {
  const stream = Math.abs(x - river(y)) - 56 - 12 * Math.sin(y / 61)
  if (x > 800 && x < 2200 && y < 0 && y > -1200)
    return Math.min(stream, Math.hypot((x - 1440) * 0.62, y + 585) - 270)
  if (x < -980 && x > -2200 && y > 500 && y < 1500)
    return Math.min(stream, Math.hypot((x + 1590) * 0.63, y - 981) - 230)
  return stream
}
export function terrain(x: number, y: number): Biome {
  const d = townDistance(x, y)
  if (d <= 680) return 'plain'
  const f = noise(x / 161, y / 98)
  if (waterDistance(x, y) + f * 16 - 8 < 0) return 'water'
  if (y < -1740 + f * 360) return 'snow'
  if (x > 2500 + f * 400 || y > 1930 + f * 220) return 'desert'
  if (
    (x > 300 && y < -180 && x < 920 && y > -560 && f > 0.3) ||
    (d > 1050 && noise(x / 540 + 8, y / 238) * 0.72 + f * 0.28 > 0.68)
  )
    return 'mountain'
  if (d < 1020 || f > 0.48) return 'forest'
  return 'plain'
}
const size = 768
const bucket = (x: number) => Math.floor(x / size)
const chunks = new Map<string, Site[]>()
export const features: Site[] = []
function add(tile: Point, type: Site['type']) {
  const p = { ...project(tile), tile, type }
  const k = bucket(p.x) + ',' + bucket(p.y)
  if (!chunks.has(k)) chunks.set(k, [])
  chunks.get(k)!.push(p)
  features.push(p)
}
add({ x: -16, y: 7 }, 'fort')
add({ x: 14, y: 16 }, 'spire')
for (let i = -radius + 5; i < radius - 4; i += 9)
  for (let j = -radius + 5; j < radius - 4; j += 9) {
    const tile = { x: i + Math.floor(hash(i, j) * 5), y: j + Math.floor(hash(j, i) * 5) }
    const { x, y } = project(tile)
    if (townDistance(x, y) < 1050 || features.slice(0, 2).some((p) => Math.hypot(p.x - x, p.y - y) < 280))
      continue
    const b = terrain(x, y)
    if (b === 'water') continue
    const r = hash(i + 4, j)
    const type =
      r > 0.93
        ? 'fort'
        : b === 'mountain'
          ? 'stone'
          : b === 'forest'
            ? 'wood'
            : resources[Math.floor(hash(i - 9, j) * 5)]
    add(tile, type)
  }
export function query(left: number, top: number, right: number, bottom: number) {
  const result: Site[] = []
  for (let x = bucket(left); x <= bucket(right); x++)
    for (let y = bucket(top); y <= bucket(bottom); y++) {
      const chunk = chunks.get(x + ',' + y)
      if (chunk)
        for (const p of chunk) if (p.x >= left && p.y >= top && p.x <= right && p.y <= bottom) result.push(p)
    }
  return result
}
export function inside(p: Point) {
  const t = unproject(p)
  return Math.max(Math.abs(t.x), Math.abs(t.y)) <= radius
}
