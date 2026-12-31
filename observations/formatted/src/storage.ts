import type { Game, Building, Stock } from './sim/model.ts'
import { advance, fresh, placement, validName } from './sim/game.ts'
import { capacity, catalog, quote, resources, rules } from './sim/balance.ts'

export const slots = ['medieval.mmo.01.a', 'medieval.mmo.01.b']
type DB = Pick<Storage, 'getItem' | 'setItem'>
type Snapshot = { game: Game; generation: number; offline: number; savedAt: number }
const int = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= min && n <= max
function ensure(ok: unknown): asserts ok {
  if (!ok) throw Error('damaged')
}
function goods(b: Stock, limit: number) {
  ensure(b && Object.keys(b).length === resources.length && resources.every((k) => int(b[k], 0, limit)))
}
const kindOK = (b: Building) => b.kind === 'castle' || catalog.includes(b.kind)
export function validate(g: Game) {
  ensure(g.version === 2 && int(g.elapsed, 0, 1e14) && g.seed === rules.seed && int(g.revision, 0, 1e12))
  const c = g.city
  ensure(validName(c.name) && Array.isArray(c.buildings) && Array.isArray(c.queue))
  ensure(c.buildings.length <= 1 + rules.limit * catalog.length && c.queue.length <= rules.queue)
  const keep = c.buildings[0]
  ensure(keep.id === 1 && keep.kind === 'castle' && keep.x === 0 && keep.y === 0)
  const ids = new Set<number>(),
    quantities = new Map<string, number>()
  function checkSite(b: Building) {
    ensure(int(b.id, 1, 100 + g.revision) && !ids.has(b.id) && kindOK(b) && int(b.level, 1, rules.maxLevel))
    ids.add(b.id)
    if (b.id !== 1) {
      ensure(b.kind !== 'castle' && b.level <= keep.level && !placement(c, b.x, b.y, b.id))
      const q = 1 + (quantities.get(b.kind) ?? 0)
      ensure(q <= rules.limit)
      quantities.set(b.kind, q)
    }
  }
  c.buildings.forEach(checkSite)
  const active = new Set<number>()
  let last = 0
  for (const j of c.queue) {
    const b = j.target
    ensure(!active.has(b.id) && int(j.start) && int(j.end) && j.end > g.elapsed)
    ensure(last ? j.start === last : j.start <= g.elapsed)
    ensure(j.end - j.start === quote(b.kind, b.level).duration)
    active.add(b.id)
    if (j.type === 'build') {
      ensure(b.level === 1 && b.id > 100)
      checkSite(b)
    } else {
      const old = c.buildings.find((o) => o.id === b.id)
      ensure(
        j.type === 'upgrade' &&
          old &&
          old.kind === b.kind &&
          b.level === old.level + 1 &&
          b.level <= (b.kind === 'castle' ? rules.maxLevel : keep.level) &&
          old.x === b.x &&
          old.y === b.y
      )
    }
    last = j.end
  }
  goods(c.stock, capacity(c))
  goods(c.carry, 3599999)
  ensure(Array.isArray(g.events) && g.events.length <= rules.maxEvents)
  for (const e of g.events)
    ensure(
      ['renamed', 'completed', 'queued', 'moved'].includes(e.type) &&
        (e.kind === 'castle' || catalog.includes(e.kind)) &&
        int(e.at, 0, g.elapsed) &&
        int(e.level, 1, rules.maxLevel)
    )
}

// Detects accidental corruption only. A local owner can always rewrite a save.
function checksum(text: string) {
  let n = 2166136261
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619)
  return (n >>> 0).toString(16)
}
export function encode(game: Game, savedAt: number, generation = 1) {
  validate(game)
  const payload = JSON.stringify({ game, savedAt, generation })
  return JSON.stringify({ payload, check: checksum(payload) })
}
export function decode(raw: string, now: number): Snapshot {
  ensure(raw.length <= 131072 && int(now))
  const data = JSON.parse(raw)
  let game: Game, savedAt: number, generation: number
  if (Number.isSafeInteger(data.version) && data.version > 2) throw Error('future')
  if (data.version === 1) {
    game = fresh()
    Object.assign(game.city, { name: data.name, stock: data.stock, buildings: data.buildings })
    savedAt = data.savedAt
    generation = 1
  } else {
    ensure(typeof data.payload === 'string' && data.check === checksum(data.payload))
    const record = JSON.parse(data.payload)
    if (record.game?.version > 2) throw Error('future')
    game = record.game
    savedAt = record.savedAt
    generation = record.generation
  }
  validate(game)
  ensure(int(savedAt) && int(generation, 1, 1e12))
  const offline = Math.max(0, Math.min(rules.offlineMs, now - savedAt))
  advance(game, offline)
  return { game, generation, offline, savedAt }
}
function records(db: DB, now: number) {
  let damaged = 0
  const valid: (Snapshot & { slot: string })[] = []
  for (const slot of slots) {
    const raw = db.getItem(slot)
    if (raw === null) continue
    try {
      valid.push({ ...decode(raw, now), slot })
    } catch (error) {
      if (error instanceof Error && error.message === 'future') throw error
      damaged++
    }
  }
  valid.sort((a, b) => b.generation - a.generation)
  if (damaged && !valid.length) throw Error('damaged')
  return { latest: valid[0], recovered: damaged > 0 }
}
export function loadGame(db: DB, now: number) {
  const { latest, recovered } = records(db, now)
  return { ...(latest ?? { game: fresh(), generation: 0, offline: 0, savedAt: now }), recovered }
}
export function saveGame(db: DB, game: Game, now: number, expected: number) {
  const { latest } = records(db, now)
  if ((latest?.generation ?? 0) !== expected) throw Error('stale')
  const generation = expected + 1
  const target = latest?.slot === slots[0] ? slots[1] : slots[0]
  const raw = encode(game, Math.max(now, latest?.savedAt ?? 0), generation)
  db.setItem(target, raw)
  if (db.getItem(target) !== raw) throw Error('storage')
  return generation
}
