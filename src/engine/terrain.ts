import { hash, noise, river, terrain, townDistance, waterDistance, type Biome } from '../world.ts'
import { type Brush, random, surface, poly, oval, line, rect } from './paint.ts'
import { plant, type Flora } from './nature.ts'
import { clamp, radius, type Camera } from './camera.ts'

const px = 384
const edge = radius * 84
const colors: Record<Biome, number[]> = {
  plain: [151, 176, 77],
  forest: [79, 119, 63],
  mountain: [135, 132, 107],
  water: [42, 142, 163],
  snow: [213, 230, 221],
  desert: [218, 178, 106],
}
function road(x: number, y: number) {
  const d = townDistance(x, y)
  const bend = 4 * Math.sin(x / 76) + Math.max(0, Math.min(1, (d - 700) / 400)) * 105 * Math.sin(x / 340)
  const axis = Math.abs(Math.abs(x) - Math.abs(y * 2) + bend)
  // Inner loop around the keep and branches into the four quarters.
  const loop = Math.abs(d - 320)
  return Math.min(axis, d < 600 ? loop + 5 : Infinity)
}
function pigment(buffer: Uint8ClampedArray, offset: number, x: number, y: number) {
  const d = townDistance(x, y)
  const coarse = noise(x / 202, y / 111),
    dapple = noise(x / 45, y / 24),
    detail = noise(x / 13, y / 7)
  const grit = hash(Math.floor(x), Math.floor(y)) - 0.5
  const shade = (coarse - 0.5) * 43 + (dapple - 0.5) * 32 + (detail - 0.5) * 15 + grit * 10
  const dist = waterDistance(x, y) + detail * 8 + dapple * 14 - 11
  let r, g, b
  if (d > edge) {
    const t = clamp((d - edge) / 550, 0, 1)
    r = 45 - t * 23 + shade * 0.25
    g = 76 - t * 24 + shade * 0.25
    b = 79 - t * 27 + shade * 0.25
  } else if (dist < 0) {
    const light = clamp(1 + dist / 48, 0, 1)
    const glint = (noise(x / 70, y / 3) - 0.5) * 15 + (dist > -4 ? 45 : 0)
    r = 28 + light * 82 + glint + shade * 0.42
    g = 126 + light * 77 + glint + shade * 0.58
    b = 154 + light * 36 + glint + shade * 0.44
  } else {
    const f = clamp(1.38 - noise(x / 212, y / 138) * 1.6, 0, 1)
    const biome = terrain(x, y)
    const forest = clamp((d + shade * 2 - 624) / 130, 0, 1)
    const base = colors[biome === 'forest' || biome === 'water' ? 'plain' : biome]
    const dark = forest * (biome === 'forest' ? 0.94 : 0.4)
    r = base[0] + shade + (f - 0.5) * 26 - dark * 68
    g = base[1] + shade * 0.76 + (f - 0.5) * 8 - dark * 48
    b = base[2] + shade * 0.42 - (f - 0.5) * 15 - dark * 16
    const path = road(x, y) + grit * 6 + 5 * (detail - 0.5)
    let weight = clamp((29 - path) / 13, 0, 1)
    if (d > 2600) weight *= clamp((3500 - d) / 900, 0, 1)
    if (dist < 15) weight = Math.max(weight, clamp((15 - dist) / 9, 0, 1))
    if (weight > 0) {
      const texture = shade * 0.72 + grit * 18
      r += (207 + texture - r) * weight
      g += (169 + texture - g) * weight
      b += (106 + texture - b) * weight
    }
  }
  buffer[offset] = r
  buffer[offset + 1] = g
  buffer[offset + 2] = b
  buffer[offset + 3] = 255
}
function bridge(c: Brush, side: number) {
  let v = 145
  while (v < 335 && river(side * v) < -2 * v) v++
  c.save()
  c.translate(-2 * v, v * side)
  c.scale(1, -side)
  const wood = '#684b34'
  poly(c, '#222c3296', -66, -19, -39, -41, 91, 24, 66, 50)
  function rail(offset: number) {
    line(
      c,
      wood,
      5,
      -58 + offset,
      -38 - offset * 0.5,
      offset,
      -13 - offset * 0.5,
      58 + offset,
      20 - offset * 0.5
    )
    line(
      c,
      '#edc389',
      1.8,
      -58 + offset,
      -40 - offset * 0.5,
      offset,
      -15 - offset * 0.5,
      58 + offset,
      18 - offset * 0.5
    )
    for (let i = -54; i <= 54; i += 18) {
      const x = i + offset,
        y = i * 0.5 - offset * 0.5 + Math.abs(i) * 0.07
      rect(c, wood, x - 2, y - 17, 5, 21)
      oval(c, '#ffd391', x + 0.5, y - 17, 3, 1.5)
    }
  }
  rail(15)
  for (let i = -63; i <= 63; i += 4) {
    const y = i / 2 + Math.abs(i) * 0.07
    line(c, '#56392a', 6, i - 16, y + 8, i + 16, y - 8)
    line(c, i % 3 ? '#ba8150' : '#a66c3f', 4, i - 16, y + 7, i + 16, y - 9)
    line(c, '#e1aa6c', 1, i - 16, y + 6, i + 16, y - 10)
  }
  rail(-15)
  c.restore()
}
function cover(c: Brush, x0: number, y0: number, size: number, lod: number) {
  const gap = lod === 0 ? 10 : lod === 1 ? 17 : 36
  const rng = random(hash(x0, y0) * 1e9)
  const x1 = x0 + size,
    y1 = y0 + size
  for (let y = y0; y < y1; y += gap * 0.7)
    for (let x = x0; x < x1; x += gap) {
      const a = x + rng() * gap,
        b = y + rng() * gap * 0.7
      if (townDistance(a, b) > edge) continue
      const shore = waterDistance(a, b)
      if (shore < -4) {
        if (rng() < 0.36) line(c, '#d7f6f07a', 0.6 + rng(), a, b, a + 2 + rng() * 12, b - 0.8)
      } else if (shore < 15) {
        if (rng() > 0.57) plant(c, 'crag', a, b, 0.055 + rng() * 0.16, 1)
      } else if (road(a, b) < 21) {
        if (townDistance(a, b) < 2100) {
          oval(c, '#805d413b', a, b, 2 + rng() * 3, 1.7)
          oval(c, '#f8e1ae6b', a, b - 0.8, 2 + rng() * 3, 1.3)
        }
      } else if (lod === 0) {
        const h = rng() * 3 + 1
        const color = rng() < 0.53 ? '#30522f4d' : '#fff79a6b'
        line(c, color, 0.9, a - 1.6, b - h, a, b, a + 2, b - h * 1.25)
        if (rng() < 0.12) {
          const flower = rng() > 0.45 ? '#fff5b4' : '#ffd13c'
          for (let i = 0; i < 3; i++) oval(c, flower, a + rng() * 8, b + rng() * 5, 1.25, 0.84)
        }
      }
    }
}
function grove(c: Brush, x0: number, y0: number, size: number, lod: number) {
  const step = [28, 38, 61][lod]
  const x1 = x0 + size,
    y1 = y0 + size
  for (let j = Math.floor(((y0 - 60) / step) * 2); j <= ((y1 + 190) / step) * 2; j++) {
    for (let i = Math.floor((x0 - 170) / step); i < (x1 + 170) / step; i++) {
      const n = hash(i, j, 7369),
        v = hash(j, i, -38)
      const x = (i + 0.95 * n) * step,
        y = (j + 0.98 * v) * step * 0.5
      const d = townDistance(x, y)
      if (d > edge || d < 610 || waterDistance(x, y) < 14 || (d < 2450 && road(x, y) < 34)) continue
      const biome = terrain(x, y)
      let type: Flora, scale: number
      const f = hash(j + 861, i),
        w = hash(i + 482, j)
      if (biome === 'mountain') {
        if (w < 0.47) continue
        type = 'crag'
        scale = 0.83 + 1.35 * f
      } else if (biome === 'water') continue
      else if (biome === 'desert') {
        if (w > 0.07) continue
        type = 'crag'
        scale = 0.2 + 0.8 * f
      } else {
        const thick = biome === 'forest' || biome === 'snow' ? 0.78 : 0.19
        if (w > thick * (0.43 + 0.85 * noise(x / 70, y / 86))) continue
        type = n < 0.075 ? 'crag' : biome === 'snow' ? 'frost' : v < 0.48 ? 'oak' : 'fir'
        scale = (type === 'crag' ? 0.44 : 0.95) * (0.42 + 0.74 * f)
        if (d < 698) scale *= 0.65
      }
      plant(c, type, x, y, scale * (1 + lod * 0.27), Math.floor(4 * hash(i, j, 184)))
    }
  }
}

// Projected square chunks have one common raster budget at all three zoom bands.
export function generate(i: number, j: number, lod: number) {
  const scale = 2 ** lod,
    size = px * scale,
    x = i * size,
    y = j * size
  const c = surface(px, px)
  const base = surface(px / 2 + 2, px / 2 + 2)
  const pixels = base.createImageData(base.canvas.width, base.canvas.height)
  let n = 0
  for (let v = -1; v <= px / 2; v++)
    for (let u = -1; u <= px / 2; u++) {
      pigment(pixels.data, n, x + u * 2 * scale, y + v * 2 * scale)
      n += 4
    }
  base.putImageData(pixels, 0, 0)
  c.drawImage(base.canvas, -2, -2, px + 4, px + 4)
  c.scale(1 / scale, 1 / scale)
  c.translate(-x, -y)
  cover(c, x, y, size, lod)
  bridge(c, 1)
  bridge(c, -1)
  grove(c, x, y, size, lod)
  return c.canvas
}
declare const __LANDSCAPE__: string
type Tile = { key: string; params: [number, number, number]; distance: number }
type Raster = HTMLCanvasElement | OffscreenCanvas | ImageBitmap
const key = (x: number, y: number, lod: number) => lod + ':' + x + ',' + y

export class TerrainCache {
  tiles = new Map<string, Raster>()
  pending: Tile[] = []
  worker?: Worker
  active?: Tile
  limit = 84
  lastRegion = ''
  updated = false
  partial = new Set<string>()
  constructor() {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return
    const url = URL.createObjectURL(new Blob([__LANDSCAPE__], { type: 'text/javascript' }))
    try {
      this.worker = new Worker(url)
      this.worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
        const tile = this.active!
        if (this.tiles.has(tile.key)) data.close()
        else this.insert(tile.key, data)
        if (this.partial.has(tile.key)) this.updated = true
        this.active = undefined
        this.next()
      }
      this.worker.onerror = () => {
        this.worker?.terminate()
        this.worker = undefined
        this.updated = true
      }
    } catch {
      /* A restrictive host may forbid blob workers. Visible tiles still render. */
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  next() {
    if (!this.worker || this.active) return
    while (this.pending.length) {
      const job = this.pending.shift()!
      if (this.tiles.has(job.key)) continue
      this.active = job
      this.worker.postMessage(job.params)
      break
    }
  }
  insert(k: string, image: Raster) {
    this.tiles.delete(k)
    this.tiles.set(k, image)
    while (this.tiles.size > this.limit) {
      const oldest = this.tiles.keys().next().value!
      const tile = this.tiles.get(oldest)!
      if ('close' in tile) tile.close()
      this.tiles.delete(oldest)
    }
  }
  // A lower resolution image contains 2×2 or 4×4 more detailed children.
  // Floor division also gives the correct parent west/north of the map origin.
  parent(i: number, j: number, lod: number) {
    for (let level = lod + 1; level <= 2; level++) {
      const factor = 2 ** (level - lod)
      const x = Math.floor(i / factor)
      const y = Math.floor(j / factor)
      const k = key(x, y, level)
      const image = this.tiles.get(k)
      if (!image) continue
      this.insert(k, image)
      const span = px / factor
      return { image, u: (i - x * factor) * span, v: (j - y * factor) * span, span }
    }
  }
  draw(c: Brush, cam: Camera) {
    this.updated = false
    this.partial.clear()
    const { z, center, width, height } = cam
    const lod = z < 0.33 ? 2 : z < 0.7 ? 1 : 0
    const size = px * 2 ** lod
    const left = center.x - width / (2 * z),
      top = center.y - height / (2 * z)
    const xmax = Math.floor((left + width / z) / size),
      ymax = Math.floor((top + height / z) / size)
    const xmin = Math.floor(left / size),
      ymin = Math.floor(top / size)
    const visible = (xmax - xmin + 1) * (ymax - ymin + 1)
    this.limit = Math.max(84, visible + 16)
    const needed: Tile[] = []
    for (let j = ymin; j <= ymax; j++)
      for (let i = xmin; i <= xmax; i++) {
        const k = key(i, j, lod)
        const x = Math.round((i * size - left) * z)
        const y = Math.round((j * size - top) * z)
        const w = Math.round(((i + 1) * size - left) * z) - x
        const h = Math.round(((j + 1) * size - top) * z) - y
        const ready = this.tiles.get(k)
        const low = !ready && this.worker && this.parent(i, j, lod)
        if (low) {
          c.drawImage(low.image, low.u, low.v, low.span, low.span, x, y, w, h)
          this.partial.add(k)
          needed.push({ key: k, params: [i, j, lod], distance: 0 })
        } else {
          const image = ready ?? generate(i, j, lod)
          this.insert(k, image)
          c.drawImage(image, x, y, w, h)
        }
      }
    const region = [xmin, xmax, ymin, ymax, lod].join(',')
    if (!this.worker || (this.lastRegion === region && !needed.length)) return
    this.lastRegion = region
    const jobs: Tile[] = []
    for (let j = ymin - 1; j <= ymax + 1; j++)
      for (let i = xmin - 1; i <= xmax + 1; i++) {
        const k = key(i, j, lod),
          ready = this.tiles.get(k)
        // Protect the warm border during a return flight across LOD bands.
        if (ready) this.insert(k, ready)
        else if (!this.partial.has(k))
          jobs.push({
            key: k,
            params: [i, j, lod],
            distance: Math.hypot((i + 0.5) * size - center.x, (j + 0.5) * size - center.y),
          })
      }
    jobs.sort((a, b) => a.distance - b.distance)
    // Warm both zoom crossings around the home city while the camera is at rest.
    if (Math.hypot(center.x, center.y) < 128)
      for (const level of [1, 2, 0]) {
        if (level === lod) continue
        for (let j = -2; j < 2; j++)
          for (let i = -3; i < 3; i++) {
            const k = key(i, j, level)
            if (!this.tiles.has(k)) jobs.push({ key: k, params: [i, j, level], distance: Infinity })
          }
      }
    const regionSize = (xmax - xmin + 3) * (ymax - ymin + 3)
    this.pending = needed.concat(jobs.slice(0, Math.max(4, this.limit - regionSize - 1)))
    this.next()
  }
}
