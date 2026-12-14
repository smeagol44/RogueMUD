import type { Graph, Cell, Trigger } from './arcane/types.ts'
export type Point = { x: number; y: number }
export type Material =
  | 'oak'
  | 'iron'
  | 'granite'
  | 'bone'
  | 'flesh'
  | 'water'
  | 'oil'
  | 'ash'
  | 'crystal'
export type Form =
  | 'hero'
  | 'sentinel'
  | 'hound'
  | 'brazier'
  | 'plate'
  | 'gate'
  | 'crate'
  | 'barrel'
  | 'basin'
  | 'bucket'
  | 'flask'
  | 'oil'
  | 'idol'
  | 'relic'
  | 'stairs'
  | 'block'
  | 'blade'
  | 'ash'
  | 'pillar'
  | 'shard'
  | 'bones'
  | 'herb'
  | 'tablet'
  | 'pilgrim'
export type Body = Point & {
  service?: 'smith' | 'cantor' | 'scribe'
  claim?: string
  served?: boolean
  frozen?: number
  field?: 'rime' | 'storm'
  armour?: 'ice' | 'copper'
  id: number
  name: string
  form: Form
  mat: Material
  mass: number
  capacity: number
  heat: number
  wet: number
  oil: number
  fuel: number
  burn: boolean
  blue: boolean
  solid: boolean
  movable: boolean
  portable: boolean
  held?: number
  gone?: boolean
  hp?: number
  max?: number
  power?: number
  actor?: 'player' | 'undead'
  goal?: Point
  bound?: number
  ignites?: number
  sacred?: boolean
  channel?: number
  threshold?: number
  latched?: boolean
  payload?: 'water' | 'oil' | 'ash' | 'food'
  vessel?: boolean
  edge?: number
  history: string[]
  relic?: boolean
  hidden?: 'vow' | 'steam'
}
export type LawKey = 'flame' | 'retention' | 'kindling' | 'spring' | 'shock' | 'oath'
export type Law = {
  key: LawKey
  trigger: 'ignition' | 'cooling' | 'threshold' | 'contact' | 'transfer' | 'quench'
  priority: number
  when: Material | 'wet' | 'dry' | 'sacred' | 'all'
  value: number
  clue: string
  test: string
  use: string
  explain: string
  enabled: boolean
}
export type Entry = {
  turn: number
  source: string
  text: string
  confidence: 'witness' | 'rumor' | 'supported' | 'disputed' | 'untested'
  prediction?: string
  reliability?: string
}
export type Ward = {
  id: number
  owner: number
  target: number
  graph: Graph
  memory: Record<string, Cell>
  trigger: Trigger
  due: number
  remaining: number
  last: boolean
}
export type World = {
  version: 1
  depth?: number
  gifts?: import('../../content/depths.ts').Gift[]
  climate?: 'storm' | 'rime'
  seed: string
  turn: number
  grid: string[]
  bodies: Body[]
  rng: Record<string, number>
  laws: Law[]
  focus: number
  vow: 'none' | 'sworn' | 'broken'
  wrath: number
  status: 'playing' | 'won' | 'dead'
  wards: Ward[]
  book: Entry[]
  next: number
  scars: number[]
  lastNoise?: Point
}
export type Verb =
  | 'strike'
  | 'push'
  | 'take'
  | 'drop'
  | 'fill'
  | 'apply'
  | 'pray'
  | 'read'
  | 'light'
  | 'talk'
  | 'trade'
export type Intent =
  | { type: 'descend'; gift?: import('../../content/depths.ts').Gift }
  | { type: 'move'; dx: number; dy: number }
  | { type: 'wait' }
  | { type: Verb; target: number; item?: number }
  | { type: 'cast'; target: number; graph: Graph; trigger?: Trigger; delay?: number }
  | { type: 'note'; idea: string; prediction: string }
  | { type: 'judge'; index: number; result: 'supported' | 'disputed' }
export type Event = {
  id: string
  turn: number
  kind: string
  text: string
  subject: number
  parent?: string
  wave: number
  quiet: boolean
}
export type Trace = {
  turn: number
  stage: string
  detail: string
  subject?: number
  node?: number
  cause?: string
}
export type Result = { world: World; events: Event[]; trace: Trace[]; rejection?: string }
export const dist = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
export const point = ({ x, y }: Point) => ({ x, y })
export const dirs = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
]
export function dir(a: Point, b: Point) {
  return Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)
    ? { x: Math.sign(b.x - a.x), y: 0 }
    : { x: 0, y: Math.sign(b.y - a.y) }
}
export const add = (a: Point, b: Point) => ({ x: a.x + b.x, y: a.y + b.y })
export const hero = (w: World) => w.bodies[0]
export const here = (b: Body) => !b.held && !b.gone && !b.hidden
export const at = (w: World, p: Point) => w.bodies.filter((b) => here(b) && !dist(b, p))
export const region = (w: World, p: Point, r: number) =>
  w.bodies.filter((b) => here(b) && dist(b, p) <= r)
export const blocked = (w: World, p: Point) =>
  w.grid[p.y]?.[p.x] !== '.' || at(w, p).some((b) => b.solid)
export const byId = (w: World, id: number) => w.bodies.find((b) => !b.gone && !b.hidden && b.id === id)
export const inventory = (w: World, id = hero(w).id) => w.bodies.filter((b) => !b.gone && b.held === id)
export const temp = (b: Body) => Math.floor(b.heat / b.capacity)
export const maxFocus = (w: World) => (w.vow === 'sworn' ? 16 : 12) + (w.gifts?.includes('mind') ? 4 : 0)
export const weight = (w: World, b: Body) =>
  b.mass + inventory(w, b.id).reduce((sum, item) => sum + item.mass, 0)
export function sight(w: World, a: Point, b: Point) {
  const d = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
  for (let i = 1; i < d; i++) {
    const p = { x: Math.round(a.x + ((b.x - a.x) * i) / d), y: Math.round(a.y + ((b.y - a.y) * i) / d) }
    if (w.grid[p.y]?.[p.x] !== '.' || at(w, p).some((e) => e.channel && e.solid)) return false
  }
  return true
}
