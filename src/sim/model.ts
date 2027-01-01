export type Resource = 'food' | 'wood' | 'stone' | 'iron' | 'gold'
export type Stock = Record<Resource, number>
export type Kind = 'castle' | 'farm' | 'sawmill' | 'quarry' | 'mine' | 'market' | 'warehouse'
export type Placeable = Exclude<Kind, 'castle'>
export type Point = { x: number; y: number }
export type Building = Point & { id: number; kind: Kind; level: number }
export type Job = { type: 'build' | 'upgrade'; target: Building; start: number; end: number }
export type City = {
  name: string
  buildings: Building[]
  queue: Job[]
  stock: Stock
  carry: Stock
}
export type Action =
  | ({ type: 'build'; kind: Placeable } & Point)
  | ({ type: 'move'; id: number } & Point)
  | { type: 'upgrade'; id: number }
  | { type: 'rename'; name: string }
export type Command = { protocol: 1; cityId: 'capital'; seq: number; action: Action }
export type GameEvent = {
  type: 'queued' | 'completed' | 'moved' | 'renamed'
  at: number
  kind: Kind
  level: number
}
export type Game = {
  version: 2
  seed: number
  elapsed: number
  revision: number
  city: City
  events: GameEvent[]
}
export type Failure =
  | 'protocol'
  | 'sequence'
  | 'invalid'
  | 'occupied'
  | 'road'
  | 'outside'
  | 'funds'
  | 'limit'
  | 'fullQueue'
  | 'busy'
  | 'castleRequired'
  | 'mineRequired'
  | 'max'
  | 'invalidName'
export type Result = { ok: true; event: GameEvent } | { ok: false; reason: Failure }
