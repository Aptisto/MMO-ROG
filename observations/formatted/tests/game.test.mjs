import test from 'node:test'
import { fullCity } from './fixtures.mjs'
import assert from 'node:assert/strict'
import { fresh, execute, advance, placement, quote } from '../src/sim/game.ts'
import { rates, capacity, resources, rules } from '../src/sim/balance.ts'
import { encode, decode, loadGame, saveGame } from '../src/storage.ts'

const mine = { type: 'build', kind: 'mine', x: 5, y: -3 }
const send = (s, action, seq = s.revision + 1) => execute(s, { protocol: 1, cityId: 'capital', seq, action })

test('first city produces all five resources, respecting capacity and fractional income', () => {
  const s = fresh(),
    copy = fresh()
  const initial = { ...s.city.stock }
  for (let i = 0; i < 3600; i++) advance(s, 1000)
  advance(copy, 3_600_000)
  assert.deepEqual(s, copy)
  for (const k of resources) {
    assert.ok(rates(s.city)[k] > 0)
    assert.equal(s.city.stock[k], Math.min(capacity(s.city), initial[k] + rates(s.city)[k]))
  }
  advance(s, 1_000_000_000)
  for (const k of resources) assert.equal(s.city.stock[k], capacity(s.city))
})
test('building pays once, reserves footprint and starts production exactly on completion', () => {
  const s = fresh(),
    before = { ...s.city.stock },
    iron = rates(s.city).iron
  assert.ok(send(s, mine).ok)
  for (const k of resources) assert.equal(before[k] - s.city.stock[k], quote('mine', 1).cost[k])
  const snapshot = structuredClone(s)
  assert.equal(send(s, mine, 1).reason, 'sequence')
  assert.equal(send(s, mine).reason, 'occupied')
  assert.deepEqual(s, snapshot)
  advance(s, s.city.queue[0].end - 1)
  assert.equal(rates(s.city).iron, iron)
  advance(s, 1)
  assert.ok(rates(s.city).iron > iron)
  assert.equal(s.city.queue.length, 0)
  assert.equal(s.events.at(-1).type, 'completed')
})
test('queues are serial and the entire offline interval is integrated piece by piece', () => {
  const s = fresh()
  assert.ok(send(s, mine).ok)
  assert.ok(send(s, { ...mine, kind: 'farm', x: 4, y: 4 }).ok)
  assert.equal(s.city.queue[1].start, s.city.queue[0].end)
  const copy = structuredClone(s)
  for (let i = 0; i < 900; i++) advance(copy, 137)
  advance(s, 900 * 137)
  assert.deepEqual(s, copy)
  assert.equal(s.city.queue.length, 0)
})
test('territory, roads, collisions, malformed payloads and insufficient funds are rejected atomically', () => {
  const s = fresh()
  const before = structuredClone(s)
  assert.equal(placement(s.city, -8, 3), 'outside')
  assert.equal(placement(s.city, -4, 0), 'road')
  assert.equal(placement(s.city, -5, 2), 'occupied')
  for (const action of [
    null,
    {},
    { ...mine, kind: 'constructor' },
    { ...mine, kind: 'castle' },
    { ...mine, x: 1.5 },
    { ...mine, y: Infinity },
    { ...mine, kind: 'mine', cost: 0 },
    { type: 'move', id: 1, x: 4, y: 4 },
    { type: 'upgrade', id: 900 },
  ])
    assert.equal(send(s, action).ok, false)
  assert.deepEqual(s, before)
  s.city.stock.wood = 0
  assert.equal(send(s, mine).reason, 'funds')
  assert.equal(s.revision, 0)
})
test('first castle upgrade requires a mine, store upgrade increases capacity', () => {
  const s = fresh(),
    castle = { type: 'upgrade', id: 1 }
  const store = s.city.buildings.find((b) => b.kind === 'warehouse')
  assert.equal(send(s, castle).reason, 'mineRequired')
  assert.ok(send(s, mine).ok)
  advance(s, 3_600_000)
  assert.ok(send(s, castle).ok)
  advance(s, 3_600_000)
  const cap = capacity(s.city)
  assert.ok(send(s, { type: 'upgrade', id: store.id }).ok)
  advance(s, 3_600_000)
  assert.ok(capacity(s.city) > cap)
})
test('stored jobs survive reload, clock rollback and huge offline deltas are bounded', () => {
  const s = fresh()
  send(s, mine)
  const raw = encode(s, 10000)
  assert.deepEqual(decode(raw, 10000).game, s)
  assert.deepEqual(decode(raw, 10).game, s)
  assert.equal(decode(raw, 10000 + 200_000_000).game.elapsed, rules.offlineMs)
  assert.equal(decode(raw, 10000 + 200_000_000).game.city.queue.length, 0)
  assert.throws(() => decode(raw.slice(0, -3), 10001))
  assert.throws(() => decode(raw.replace('mine', 'xxxx'), 10001))
})
test('legacy saves migrate with no free resources and reject invalid state', () => {
  const s = fresh()
  const legacy = {
    version: 1,
    savedAt: 10,
    name: s.city.name,
    stock: s.city.stock,
    buildings: s.city.buildings,
  }
  assert.deepEqual(decode(JSON.stringify(legacy), 10).game.city, s.city)
  legacy.stock.gold = -1
  assert.throws(() => decode(JSON.stringify(legacy), 10))
  assert.throws(() => decode(JSON.stringify({ ...legacy, version: 3 }), 10))
})
test('journal rotates backups, refuses stale writes and recovers a damaged slot', () => {
  const data = new Map()
  const db = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  const s = fresh()
  saveGame(db, s, 10, 0)
  send(s, mine)
  saveGame(db, s, 20, 1)
  assert.equal(data.size, 2)
  assert.throws(() => saveGame(db, fresh(), 30, 1))
  assert.equal(loadGame(db, 20).game.revision, 1)
  const latest = [...data].find(([, v]) => v.includes('mine'))
  data.set(latest[0], 'corrupt')
  const recovered = loadGame(db, 20)
  assert.ok(recovered.recovered)
  assert.equal(recovered.game.revision, 0)
})

test('queue capacity, repeated upgrades, moving and renaming obey the same command boundary', () => {
  const s = fresh()
  assert.equal(execute(s, { protocol: 2, cityId: 'capital', seq: 1, action: mine }).reason, 'protocol')
  assert.equal(execute(s, { protocol: 1, cityId: 'elsewhere', seq: 1, action: mine }).reason, 'protocol')
  assert.equal(send(s, { type: 'rename', name: '<script>' }).reason, 'invalidName')
  assert.equal(send(s, { type: 'move', id: 2, x: 3, y: -5 }).reason, 'occupied')
  const before = structuredClone(s.city.stock)
  assert.ok(send(s, { type: 'move', id: 2, x: 6, y: 6 }).ok)
  assert.deepEqual(s.city.stock, before)
  assert.ok(send(s, mine).ok)
  assert.ok(send(s, { ...mine, x: -5, y: 2, kind: 'farm' }).ok)
  assert.ok(send(s, { ...mine, x: 5, y: -5, kind: 'quarry' }).ok)
  assert.equal(send(s, { ...mine, x: -6, y: -6 }).reason, 'fullQueue')
  advance(s, 3_600_000)
  assert.ok(send(s, { type: 'upgrade', id: 1 }).ok)
  assert.equal(send(s, { type: 'upgrade', id: 1 }).reason, 'busy')
  assert.equal(send(s, { type: 'upgrade', id: 2 }).reason, 'castleRequired')
})
test('all configured castle levels can be reached with ordinary production and storage', () => {
  const s = fresh()
  assert.ok(send(s, mine).ok)
  const storage = s.city.buildings.find((o) => o.kind === 'warehouse')
  for (let level = 2; level <= rules.maxLevel; level++) {
    for (const id of [1, storage.id]) {
      advance(s, 7 * 86400_000)
      assert.ok(send(s, { type: 'upgrade', id }).ok, 'reachable upgrade ' + id + ' to ' + level)
      advance(s, s.city.queue[0].end - s.elapsed)
      assert.equal(s.city.buildings.find((o) => o.id === id).level, level)
    }
  }
  assert.equal(send(s, { type: 'upgrade', id: 1 }).reason, 'max')
})
test('a full city of 25 structures fits, round-trips and cannot duplicate or overlap', () => {
  const s = fullCity()
  assert.equal(s.city.buildings.length, 25)
  assert.deepEqual(decode(encode(s, 0), 0).game, s)
  s.city.buildings[2].id = s.city.buildings[1].id
  assert.throws(() => encode(s, 0))
})
test('no changes on invalid time, recoverable write errors or incompatible stored state', () => {
  const s = fresh()
  for (const t of [-1, NaN, Infinity, 0.4]) assert.throws(() => advance(s, t))
  assert.deepEqual(s, fresh())
  const db = {
    getItem: () => null,
    setItem: () => {
      throw Error('quota')
    },
  }
  assert.throws(() => saveGame(db, s, 10, 0), /quota/)
  assert.throws(() => loadGame({ getItem: () => '{}' }, 10), /damaged/)
  assert.deepEqual(s, fresh())
})

test('never overwrite a future version even with a valid backup in the other slot', () => {
  const data = new Map()
  const db = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  saveGame(db, fresh(), 50, 0)
  data.set('medieval.mmo.01.b', '{"version":3}')
  assert.throws(() => loadGame(db, 50), /future/)
  assert.throws(() => saveGame(db, fresh(), 60, 1), /future/)
  assert.equal(data.get('medieval.mmo.01.b'), '{"version":3}')
})
test('input length, queue duration, site overlaps and fake buildings are checked on import', () => {
  assert.throws(() => decode(' '.repeat(131073), 0))
  const s = fresh()
  assert.ok(send(s, mine).ok)
  s.city.queue[0].end = 1
  assert.throws(() => encode(s, 0))
  s.city.queue = []
  s.city.buildings[1].x = s.city.buildings[2].x
  s.city.buildings[1].y = s.city.buildings[2].y
  assert.throws(() => encode(s, 0))
  const another = fresh()
  another.city.buildings[2].kind = 'not-a-building'
  assert.throws(() => encode(another, 0))
})
