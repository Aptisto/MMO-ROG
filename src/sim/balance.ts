import type { City, Kind, Stock, Resource, Placeable, Building } from './model.ts'

export const resources: Resource[] = ['food', 'wood', 'stone', 'iron', 'gold']
export const catalog: Placeable[] = ['farm', 'sawmill', 'quarry', 'mine', 'market', 'warehouse']

export function stock(food = 0, wood = 0, stone = 0, iron = 0, gold = 0): Stock {
  return { food, wood, stone, iron, gold }
}

export const rules = {
  maxLevel: 25,
  queue: 3,
  limit: 4,
  radius: 8,
  maxEvents: 24,
  offlineMs: 12 * 3600_000,
  baseCapacity: 1800,
  storagePerLevel: 1800,
  costGrowth: 1.16,
  timeGrowth: 1.46,
  maxSeconds: 43200,
  initial: stock(1280, 1450, 1120, 480, 620),
  seed: 1387,
}
export const initialBuildings: Building[] = [
  { id: 1, kind: 'castle', level: 1, x: 0, y: 0 },
  { id: 2, kind: 'farm', level: 1, x: -5, y: 2 },
  { id: 3, kind: 'sawmill', level: 1, x: 2, y: -5 },
  { id: 4, kind: 'quarry', level: 1, x: -2, y: -6 },
  { id: 5, kind: 'warehouse', level: 1, x: -2, y: 5 },
  { id: 6, kind: 'market', level: 1, x: 4, y: 2 },
]
type Spec = { price: Stock; seconds: number; income: Stock }
export const specs: Record<Kind, Spec> = {
  castle: { price: stock(280, 480, 420, 120, 100), seconds: 26, income: stock(120, 120, 90, 36, 24) },
  farm: { price: stock(0, 120, 60, 10, 20), seconds: 10, income: stock(480) },
  sawmill: { price: stock(90, 60, 80, 10, 20), seconds: 12, income: stock(0, 420) },
  quarry: { price: stock(100, 150, 0, 20, 20), seconds: 14, income: stock(0, 0, 360) },
  mine: { price: stock(140, 180, 120, 0, 30), seconds: 15, income: stock(0, 0, 0, 240) },
  market: { price: stock(120, 180, 160, 40, 0), seconds: 18, income: stock(0, 0, 0, 0, 180) },
  warehouse: { price: stock(100, 180, 120, 40, 20), seconds: 16, income: stock() },
}
export function production(kind: Kind, level: number): Stock {
  const values = stock()
  for (const k of resources) values[k] = specs[kind].income[k] * level
  return values
}
export function rates(city: City): Stock {
  const total = stock()
  for (const b of city.buildings) {
    for (const k of resources) total[k] += specs[b.kind].income[k] * b.level
  }
  return total
}
export function capacity(city: City) {
  return city.buildings.reduce(
    (n, b) => n + (b.kind === 'warehouse' ? b.level * rules.storagePerLevel : 0),
    rules.baseCapacity
  )
}
export function quote(kind: Kind, level: number) {
  const spec = specs[kind],
    cost = stock()
  const step = Math.max(0, level - (kind === 'castle' ? 2 : 1))
  for (const k of resources) cost[k] = Math.round(spec.price[k] * rules.costGrowth ** step)
  return {
    cost,
    duration: 1000 * Math.min(rules.maxSeconds, Math.round(spec.seconds * rules.timeGrowth ** step)),
  }
}
