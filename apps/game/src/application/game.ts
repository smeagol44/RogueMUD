import { createWorld } from '../../../../packages/content/vault.ts'
import { stepWorld } from '../../../../packages/core/src/turn.ts'
import { load, save, stable, digest, replay, type Frame } from '../../../../packages/core/src/save.ts'
import {
  hero,
  dist,
  blocked,
  add,
  dirs,
  type World,
  type Intent,
  type Event,
  type Trace,
  type Point,
} from '../../../../packages/core/src/model.ts'
const slot = 'roguemud.v1'
export function start() {
  let world = createWorld(),
    frames: Frame[] = [],
    events: Event[] = [],
    trace: Trace[] = []
  let warning = ''
  try {
    const raw = localStorage.getItem(slot)
    if (raw) {
      const data = load(raw)
      world = data.world
      frames = data.frames
      events = JSON.parse(localStorage.getItem(slot + '.log') || '[]')
    }
  } catch {
    warning = 'Could not read the saved run. Started a fresh vault.'
  }
  function persist() {
    try {
      localStorage.setItem(slot, save(world, frames))
      localStorage.setItem(slot + '.log', JSON.stringify(events))
    } catch {
      warning = 'Local storage full or unavailable. Export your run.'
    }
  }
  function command(intent: Intent) {
    const r = stepWorld(world, intent)
    if (!r.rejection) {
      world = r.world
      frames.push({ intent, hash: digest(world) })
      trace = trace.concat(r.trace).slice(-1800)
      events = events.concat(r.events.filter((e) => !e.quiet)).slice(-180)
      persist()
    }
    return r
  }
  function reset(seed: string) {
    world = createWorld(seed)
    frames = []
    events = []
    trace = []
    persist()
  }
  function verify() {
    const check = digest(replay(world.seed, frames))
    if (check !== digest(world)) throw Error('Current state differs from replay')
    return check
  }
  function restore(raw: string) {
    const data = load(raw)
    if (data.frames.length > 10000) throw Error('Save exceeds the 10,000-command import limit')
    const verified = replay(data.world.seed, data.frames)
    if (stable(verified) !== stable(data.world)) throw Error('Save does not match replay')
    world = verified
    frames = data.frames
    events = []
    trace = []
    persist()
  }
  return {
    get world() {
      return world
    },
    get events() {
      return events
    },
    get trace() {
      return trace
    },
    get warning() {
      const s = warning
      warning = ''
      return s
    },
    command,
    reset,
    verify,
    restore,
    exportRun: () => save(world, frames),
  }
}
export function pathTo(w: World, goal: Point) {
  const queue: { pos: Point; path: Point[] }[] = [{ pos: hero(w), path: [] }]
  const visited = new Set<number>()
  for (const { pos, path } of queue) {
    const index = pos.x + pos.y * w.grid[0].length
    if (visited.has(index)) continue
    visited.add(index)
    if (!dist(pos, goal)) return path
    for (const d of dirs) {
      const n = add(pos, d)
      if (!blocked(w, n)) queue.push({ pos: n, path: [...path, n] })
    }
  }
  return []
}
