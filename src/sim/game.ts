import type { City, Game, Building, Command, Result, Failure, Action, GameEvent, Kind } from './model.ts'
import { resources, rules, stock, catalog, rates, capacity, initialBuildings, quote } from './balance.ts'
export { quote } from './balance.ts'

export function fresh(): Game {
  return {
    version: 2,
    seed: rules.seed,
    elapsed: 0,
    revision: 0,
    events: [],
    city: {
      name: 'Велиград',
      stock: { ...rules.initial },
      carry: stock(),
      buildings: initialBuildings.map((b) => ({ ...b })),
      queue: [],
    },
  }
}
function record(s: Game, type: GameEvent['type'], b: Building): GameEvent {
  const event = { type, at: s.elapsed, kind: b.kind, level: b.level }
  s.events.push(event)
  if (s.events.length > rules.maxEvents) s.events.shift()
  return event
}

// Amounts are integral. carry is the remainder in units × milliseconds.
function produce(city: City, ms: number) {
  const income = rates(city),
    cap = capacity(city)
  for (const k of resources) {
    const n = city.carry[k] + income[k] * ms
    city.stock[k] = Math.min(cap, city.stock[k] + Math.floor(n / 3600_000))
    city.carry[k] = city.stock[k] === cap ? 0 : n % 3600_000
  }
}
export function advance(s: Game, ms: number) {
  if (!Number.isSafeInteger(ms) || ms < 0 || !Number.isSafeInteger(s.elapsed + ms)) throw RangeError('time')
  const until = s.elapsed + ms
  const city = s.city
  while (s.elapsed < until) {
    const job = city.queue[0]
    const next = Math.min(until, job?.end ?? Infinity, s.elapsed + 86400_000)
    produce(city, next - s.elapsed)
    s.elapsed = next
    if (job?.end === next) {
      if (job.type === 'build') city.buildings.push(job.target)
      else city.buildings.find((b) => b.id === job.target.id)!.level = job.target.level
      city.queue.shift()
      record(s, 'completed', job.target)
    }
  }
}

export function placement(city: City, x: number, y: number, ignoreId?: number): Failure | undefined {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return 'invalid'
  if (Math.max(Math.abs(x), Math.abs(y)) >= rules.radius) return 'outside'
  if (Math.abs(x) < 2 || Math.abs(y) < 2) return 'road'
  function intersects(b: Building) {
    const span = b.kind === 'castle' ? 3 : 2
    return b.id !== ignoreId && Math.abs(b.x - x) < span && Math.abs(b.y - y) < span
  }
  if (city.buildings.some(intersects) || city.queue.some((j) => intersects(j.target))) return 'occupied'
}

export function count(city: City, kind: Kind) {
  return (
    city.buildings.filter((b) => b.kind === kind).length +
    city.queue.filter((j) => j.type === 'build' && j.target.kind === kind).length
  )
}
export function requirement(city: City, kind: Kind, level: number): Failure | undefined {
  if (level > rules.maxLevel) return 'max'
  if (kind === 'castle' && !city.buildings.some((b) => b.kind === 'mine')) return 'mineRequired'
  if (kind !== 'castle' && level > city.buildings[0].level) return 'castleRequired'
  if (level === 1 && count(city, kind) >= rules.limit) return 'limit'
  if (city.queue.length >= rules.queue) return 'fullQueue'
  const { cost } = quote(kind, level)
  if (resources.some((k) => cost[k] > city.stock[k])) return 'funds'
}
export function validName(name: unknown): name is string {
  return typeof name === 'string' && /^[\p{L}\p{N}][\p{L}\p{N} .-]{1,19}$/u.test(name) && name === name.trim()
}
function shape(obj: unknown, keys: string): boolean {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    !Array.isArray(obj) &&
    Object.keys(obj).sort().join(',') === keys
  )
}
function validAction(a: Action): boolean {
  if (!a) return false
  switch (a.type) {
    case 'rename':
      return shape(a, 'name,type')
    case 'build':
      return shape(a, 'kind,type,x,y') && catalog.includes(a.kind)
    case 'move':
      return shape(a, 'id,type,x,y') && Number.isSafeInteger(a.id)
    case 'upgrade':
      return shape(a, 'id,type') && Number.isSafeInteger(a.id)
    default:
      return false
  }
}

// No client prices, timers or output amounts cross this boundary.
export function execute(s: Game, cmd: Command): Result {
  const reject = (reason: Failure): Result => ({ ok: false, reason })
  if (!shape(cmd, 'action,cityId,protocol,seq') || cmd.protocol !== 1 || cmd.cityId !== 'capital')
    return reject('protocol')
  if (cmd.seq !== s.revision + 1 || !Number.isSafeInteger(cmd.seq + 100)) return reject('sequence')
  const a = cmd.action,
    city = s.city
  if (!validAction(a)) return reject('invalid')
  function accept(type: GameEvent['type'], b: Building): Result {
    s.revision = cmd.seq
    return { ok: true, event: record(s, type, b) }
  }
  if (a.type === 'rename') {
    if (!validName(a.name)) return reject('invalidName')
    city.name = a.name
    return accept('renamed', city.buildings[0])
  }
  let target: Building
  if (a.type === 'build') {
    const reason = placement(city, a.x, a.y)
    if (reason) return reject(reason)
    target = { id: 100 + cmd.seq, kind: a.kind, x: a.x, y: a.y, level: 1 }
  } else {
    const old = city.buildings.find((b) => b.id === a.id)
    if (!old) return reject('invalid')
    if (city.queue.some((j) => j.target.id === old.id)) return reject('busy')
    if (a.type === 'move') {
      if (old.kind === 'castle') return reject('invalid')
      const reason = placement(city, a.x, a.y, old.id)
      if (reason) return reject(reason)
      old.x = a.x
      old.y = a.y
      return accept('moved', old)
    }
    target = { ...old, level: old.level + 1 }
  }
  const reason = requirement(city, target.kind, target.level)
  if (reason) return reject(reason)
  const { cost, duration } = quote(target.kind, target.level)
  const start = city.queue.at(-1)?.end ?? s.elapsed
  for (const k of resources) city.stock[k] -= cost[k]
  city.queue.push({ type: a.type, target, start, end: start + duration })
  return accept('queued', target)
}
