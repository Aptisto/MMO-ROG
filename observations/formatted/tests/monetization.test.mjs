import assert from 'node:assert/strict'
import test from 'node:test'
import { audit } from '../tools/audit.mjs'
import { execute, fresh } from '../src/sim/game.ts'

const dye = { id: 'dye-jade', kind: 'banner', asset: 'jade', price: 100, currency: 'RUB' }
test('only explicit cosmetic metadata can pass a pre-release product audit', () => {
  assert.deepEqual(audit([]), [])
  assert.deepEqual(audit([dye]), [])
  for (const item of [
    { ...dye, attack: 1 },
    { ...dye, production: 1 },
    { ...dye, speed: 1 },
    { ...dye, kind: 'chest' },
    { ...dye, kind: 'city-slot' },
    { ...dye, kind: 'timer' },
    { ...dye, price: NaN },
    { ...dye, asset: '../bad' },
  ])
    assert.equal(audit([item]).length, 1)
  assert.equal(audit([dye, dye]).length, 1)
})
test('paid and cosmetic actions cannot change game state', () => {
  const game = fresh()
  for (const type of ['buy', 'pay', 'grant', 'speedup', 'cosmetic', 'redeem']) {
    assert.equal(
      execute(game, { protocol: 1, cityId: 'capital', seq: 1, action: { type, ...dye } }).ok,
      false
    )
  }
  assert.deepEqual(game, fresh())
})
