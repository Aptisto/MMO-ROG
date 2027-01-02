import type { Game, Building, Point, Placeable, City } from '../sim/model.ts'
import { placement } from '../sim/game.ts'
import { rules } from '../sim/balance.ts'
import { t } from '../text/index.ts'
import { query, terrain, river, townDistance, type Site } from '../world.ts'
import { Camera, project, dx, dy, radius } from './camera.ts'
import { drawStructure, structure, flag, sails, type Sprite } from './architecture.ts'
import { type Brush, type Surface, htmlSurface, line, oval, rect, at, surface, diamond } from './paint.ts'
import { TerrainCache } from './terrain.ts'
import { plant } from './nature.ts'

export type Plan = Point & { kind: Placeable; id?: number }
type Target = { kind: 'building'; value: Building } | { kind: 'site'; value: Site }
type Pick = { p: Point; w: number; up: number; down: number; target: Target }

const buildings = new Map<string, Surface>()
function sprite(kind: Sprite, level = 1) {
  const key = kind + Math.min(3, level)
  if (!buildings.has(key)) buildings.set(key, structure(kind, level))
  return buildings.get(key)!
}
const thumbnails = new Map<string, string>()
export function picture(kind: Sprite) {
  if (!thumbnails.has(kind)) {
    const c = htmlSurface(180, 160)
    drawStructure(c, sprite(kind), kind === 'castle', 90, 110, kind === 'castle' ? 0.5 : 1.04)
    thumbnails.set(kind, c.canvas.toDataURL())
  }
  return thumbnails.get(kind)!
}

function label(c: Brush, p: Point, text: string, progress?: number) {
  c.font = '600 13px system-ui, sans-serif'
  const w = Math.ceil(c.measureText(text).width) + 22
  c.beginPath()
  c.roundRect(p.x - w / 2, p.y - 15, w, 28, 6)
  c.fillStyle = '#13222bef'
  c.fill()
  c.lineWidth = 1.2
  c.strokeStyle = '#e3bd78'
  c.stroke()
  c.textAlign = 'center'
  c.fillStyle = '#fff5d5'
  c.fillText(text, p.x, p.y + 3)
  if (progress !== undefined) rect(c, '#f1bd57', p.x - w / 2 + 4, p.y + 9, (w - 8) * progress, 3)
}
export function visibleBuildings(city: City) {
  return city.buildings
    .concat(city.queue.filter((j) => j.type === 'build').map((j) => j.target))
    .sort((a, b) => a.x + a.y - b.x - b.y)
}
function grid(c: Brush) {
  const n = rules.radius
  for (let i = -n; i <= n; i++) {
    const strong = Math.abs(i) === n
    const color = strong ? '#ffe9a6' : '#fffad868'
    for (const s of [-1, 1])
      line(c, color, strong ? 2.8 : 0.9, s * (i + n) * dx, (i - n) * dy, s * (i - n) * dx, (i + n) * dy)
  }
}
function marker(c: Brush, p: Site, z: number) {
  if (p.type === 'fort' || p.type === 'spire') {
    drawStructure(c, sprite(p.type), false, p.x, p.y, Math.max(1.05, 0.44 / z))
    return
  }
  if (p.type === 'wood') {
    for (let i = -1; i < 2; i++) plant(c, 'fir', p.x + i * 16, p.y + Math.abs(i) * 6, 0.8, i + 1)
  } else {
    plant(c, 'crag', p.x, p.y, 0.9, 2)
  }
  const shade = { wood: '#94c37c', food: '#ffce69', stone: '#cec5b6', iron: '#aacce5', gold: '#ffd54e' }[
    p.type
  ]
  const w = Math.max(14, 11 / z)
  diamond(c, '#463c31', p.x, p.y + 6, w)
  diamond(c, shade, p.x, p.y + 5, w * 0.8)
}
const mapColors = {
  plain: '#a9b264',
  forest: '#5c8148',
  water: '#3989a8',
  desert: '#e5b977',
  mountain: '#9b896b',
  snow: '#dce3da',
}
const localSpan = 4900,
  globalSpan = radius * dx * 4.15
function chart(miniSpan: number) {
  const c = surface(288, 288)
  for (let j = 0; j < 288; j++)
    for (let i = 0; i < 288; i++) {
      const x = (i / 288 - 0.5) * miniSpan,
        y = (j / 288 - 0.5) * miniSpan
      const shade = townDistance(x, y) > radius * dx * 2 ? '#253e49' : mapColors[terrain(x, y)]
      rect(c, shade, i, j, 1, 1)
    }
  for (const p of query(-miniSpan / 2, -miniSpan / 2, miniSpan / 2, miniSpan / 2)) {
    const x = 144 + (288 * p.x) / miniSpan,
      y = 144 + (288 * p.y) / miniSpan
    if (p.type === 'fort' || p.type === 'spire') {
      const size = miniSpan === localSpan ? 9 : 5
      diamond(c, '#442d25', x, y, size)
      diamond(c, '#f3d996', x, y, size * 0.65)
    }
  }
  return c.canvas
}
export class View {
  camera = new Camera()
  terrain = new TerrainCache()
  back: Brush
  front: CanvasRenderingContext2D
  mini: CanvasRenderingContext2D
  map = chart(localSpan)
  atlas?: Surface
  get miniSpan() {
    return this.camera.z < 0.4 || Math.hypot(this.camera.center.x, this.camera.center.y) > 1750
      ? globalSpan
      : localSpan
  }
  ratio = 1
  last = ''
  picks: Pick[] = []
  selected?: number
  hover?: number
  names = false
  reduced = false
  plan?: Plan
  constructor(back: HTMLCanvasElement, front: HTMLCanvasElement, mini: HTMLCanvasElement) {
    this.back = back.getContext('2d', { alpha: false })!
    this.front = front.getContext('2d')!
    this.mini = mini.getContext('2d')!
    this.resize()
  }
  resize() {
    this.ratio = Math.min(2, window.devicePixelRatio || 1)
    this.camera.resize(innerWidth, innerHeight)
    for (const c of [this.back, this.front]) {
      c.canvas.width = Math.round(innerWidth * this.ratio)
      c.canvas.height = Math.round(innerHeight * this.ratio)
      c.scale(this.ratio, this.ratio)
    }
    this.last = ''
  }
  pick(p: Point) {
    return this.picks.find((k) => {
      const u = Math.abs(k.p.x - p.x),
        v = p.y - k.p.y
      return (
        u <= k.w &&
        v >= -k.up &&
        v <= k.down &&
        (v < 0 ? u / k.w - (v / k.up) * 0.55 : u / k.w + (v / k.down) * 0.75) < 1.07
      )
    })?.target
  }
  miniPoint(x: number, y: number) {
    const b = this.mini.canvas.getBoundingClientRect(),
      miniSpan = this.miniSpan
    return { x: ((x - b.left) / b.width - 0.5) * miniSpan, y: ((y - b.top) / b.height - 0.5) * miniSpan }
  }
  drawMap() {
    const c = this.mini,
      cam = this.camera
    const miniSpan = this.miniSpan
    if (miniSpan === globalSpan) this.atlas ??= chart(globalSpan)
    c.drawImage(miniSpan === globalSpan ? this.atlas! : this.map, 0, 0)
    const w = 288 / miniSpan
    const x = 144 + cam.center.x * w,
      y = 144 + cam.center.y * w
    const a = (cam.width * w) / cam.z,
      b = (cam.height * w) / cam.z
    rect(c, '#fffada22', x - a / 2, y - b / 2, a, b)
    c.strokeStyle = '#fff8dc'
    c.lineWidth = 3
    c.strokeRect(x - a / 2, y - b / 2, a, b)
    diamond(c, '#173455', 144, 144, 16)
    diamond(c, '#ffc85e', 144, 144, 9)
    oval(c, 'white', x, y, 3, 3)
  }
  draw(game: Game, seconds: number) {
    const cam = this.camera,
      c = this.front,
      { width, height, z, center } = cam
    const key = [center.x, center.y, z].join(',')
    if (this.last !== key || this.terrain.updated) {
      this.terrain.draw(this.back, cam)
      this.drawMap()
      this.front.canvas.setAttribute('aria-label', t.playing + ' · ' + Math.round(z * 100) + '%')
      this.last = key
    }
    c.clearRect(0, 0, width, height)
    c.save()
    c.translate(width / 2 - center.x * z, height / 2 - center.y * z)
    c.scale(z, z)
    const phase = this.reduced ? 0.8 : seconds
    const spots: Pick[] = []
    const tags: { p: Point; text: string; progress?: number }[] = []
    const a = width / (2 * z),
      b = height / (2 * z)
    for (const f of query(center.x - a - 150, center.y - b - 100, center.x + a + 150, center.y + b + 230)) {
      marker(c, f, z)
      const w = Math.max(21, 62 * z)
      spots.push({ p: cam.screen(f), w, up: 1.45 * w, down: w * 0.54, target: { kind: 'site', value: f } })
    }
    if (!this.reduced && z > 0.5) {
      for (let j = -380; j < 400; j += 28) {
        const y = j + Math.sin(j) * 4 + (seconds % 5) * 2
        const x = river(y) + Math.cos(j * 2.7) * 31
        if (Math.abs(Math.abs(x) - Math.abs(y) * 2) > 53) {
          c.globalAlpha = 0.2 + 0.2 * Math.cos(seconds * 2 + j * 3)
          line(c, '#e7fffc', 1.8, x, y, x + 12 + Math.sin(j) * 5, y + 1)
        }
      }
      c.globalAlpha = 1
    }
    if (this.plan) grid(c)
    const drawings = visibleBuildings(game.city)
    for (const item of drawings) {
      if (this.plan?.id === item.id) continue
      const { x, y } = project(item)
      if (Math.abs(x - center.x) > a + 175 || Math.abs(y - center.y) > b + 240) continue
      const keep = item.kind === 'castle',
        job = game.city.queue.find((j) => j.target.id === item.id)
      const works = job?.type === 'build'
      const p = cam.screen({ x, y })
      const w = Math.max(21, z * (keep ? 112 : 64))
      const up = Math.max(25, z * (keep ? 186 : 71))
      spots.push({ p, w, up, down: w * 0.57, target: { kind: 'building', value: item } })
      const focus = this.selected === item.id || this.hover === item.id
      if (focus || this.plan) {
        const r = keep ? 143 : 82
        diamond(c, focus ? '#fff89a80' : '#59372450', x, y, r)
        line(
          c,
          focus ? '#ffeb8a' : '#ffe6b7b3',
          2 / z,
          x - r,
          y,
          x,
          y - r / 2,
          x + r,
          y,
          x,
          y + r / 2,
          x - r,
          y
        )
      }
      drawStructure(c, sprite(works ? 'works' : item.kind, item.level), keep, x, y)
      if (!works) {
        if (keep) flag(c, x + 1, y - 191, phase * 2)
        if (item.kind === 'farm')
          at(c, x - 23, y - 38, 1, () => {
            c.rotate(phase * 0.66)
            sails(c)
          })
      }
      if (job) {
        const pct = Math.max(0, (game.elapsed - job.start) / (job.end - job.start))
        tags.push({
          p: { x: p.x, y: p.y - up - 14 },
          text: job.start <= game.elapsed ? t.time((job.end - game.elapsed) / 1000) : t.next,
          progress: pct,
        })
      } else if (!this.plan && ((this.names && z > 0.45) || focus)) {
        tags.push({ p: { x: p.x, y: p.y + w * 0.45 }, text: t.buildings[item.kind] + ' · ' + item.level })
      }
    }
    if (this.plan) {
      const plan = this.plan,
        { x, y } = project(plan)
      const reason = placement(game.city, plan.x, plan.y, plan.id)
      diamond(c, reason ? '#e83a37ba' : '#7de976c2', x, y, 84)
      line(c, reason ? '#ff9480' : '#d2ff92', 3 / z, x - 84, y, x, y - 42, x + 84, y, x, y + 42, x - 84, y)
      c.globalAlpha = 0.79
      drawStructure(c, sprite(plan.kind), false, x, y)
      c.globalAlpha = 1
    }
    c.restore()
    if (z < 0.42) {
      const p = cam.screen({ x: 0, y: 0 })
      tags.push({ p: { x: p.x, y: p.y + 26 }, text: game.city.name })
    }
    for (const tag of tags) label(c, tag.p, tag.text, tag.progress)
    this.picks = spots.reverse()
  }
}
