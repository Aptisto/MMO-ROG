import assert from 'node:assert/strict'
import { rules, catalog } from '../src/sim/balance.ts'
import { fresh, placement, execute, advance } from '../src/sim/game.ts'

// Use only ordinary production and legal build commands, including for stress runs.
export function fullCity() {
  const s = fresh()
  for (const kind of catalog) {
    while (s.city.buildings.filter((b) => b.kind === kind).length < rules.limit) {
      let spot
      for (let x = -7; x <= 7 && !spot; x += 2)
        for (let y = -7; y <= 7; y += 2)
          if (!placement(s.city, x, y)) {
            spot = { x, y }
            break
          }
      assert.ok(spot)
      advance(s, 86400_000)
      const action = { type: 'build', kind, ...spot }
      assert.ok(execute(s, { protocol: 1, cityId: 'capital', seq: s.revision + 1, action }).ok)
      advance(s, 100000)
    }
  }
  return s
}
