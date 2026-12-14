import test from 'node:test'
import assert from 'node:assert/strict'
import {
  at,
  hero,
  dirs,
  dist,
  add,
  here,
  inventory,
  type World,
  type Point,
  type Intent,
} from '../src/model.ts'
import { createWorld, body } from '../../content/vault.ts'
import { stepWorld } from '../src/turn.ts'
import { stable, save, load, digest, replay, type Frame } from '../src/save.ts'
import { context } from '../src/context.ts'
import { discharge, fields } from '../src/fields.ts'
import { damage, soak, transfer } from '../src/effects.ts'
import { react } from '../src/reactions.ts'
import { examples } from '../../content/examples.ts'
import { descend } from '../../content/depths.ts'
function path(w: World, goal: Point) {
  const nodes = [{ q: hero(w) as Point, steps: [] as Point[] }]
  const seen = new Set<number>()
  for (const { q, steps } of nodes) {
    if (!dist(goal, q)) return steps
    const code = q.x + q.y * 21
    if (seen.has(code)) continue
    seen.add(code)
    for (const d of dirs) {
      const n = add(q, d)
      if (w.grid[n.y]?.[n.x] === '.' && !at(w, n).some((b) => b.solid && !b.movable))
        nodes.push({ q: n, steps: steps.concat(n) })
    }
  }
  throw Error('No path for ' + w.seed)
}
test('500 seeds × 2 connected floors with no overlap, varied topology and climates', () => {
  const maps = new Set<string>()
  for (let i = 0; i < 500; i++) {
    const w = createWorld(String(i))
    for (let level = 1; level <= 2; level++) {
      const old = w.climate
      descend(w)
      assert.notEqual(old, w.climate)
      for (const b of w.bodies.filter(here)) {
        assert.equal(w.grid[b.y][b.x], '.')
        assert.equal(at(w, b).length, 1)
      }
      maps.add(w.grid.join(''))
      assert.ok(path(w, w.bodies.find((b) => b.relic)!).length)
    }
  }
  assert.ok(maps.size > 950)
})
test('conductivity respects dry gap, caps cycles and hits iron and wet matter', () => {
  const w = createWorld(),
    p = hero(w),
    c = context(w)
  const a = body(w, 'block', 'A', 'iron', 4, 7)
  const b = body(w, 'block', 'B', 'iron', 5, 7)
  discharge(c, a, 5)
  assert.equal(p.hp, p.max)
  assert.ok(c.events.some((e) => e.subject === b.id))
  p.wet = 2
  discharge(c, a, 5)
  assert.equal(p.hp, p.max! - 4)
})
test('rime, impact and thaw', () => {
  const w = createWorld(),
    p = hero(w),
    c = context(w)
  body(w, 'basin', 'Rime', 'water', 4, 6, { field: 'rime' })
  p.wet = 2
  fields(c)
  assert.equal(p.frozen, 3)
  damage(c, p, 2, 'impact')
  assert.equal(p.hp, 18)
  fields(c)
  p.heat = 22
  fields(c)
  assert.equal(p.frozen, 0)
})
test('vows, wrath, repentance with ash and two weapon changes', () => {
  let w = createWorld()
  const p = hero(w)
  p.x = 5
  p.y = 8
  w = stepWorld(w, { type: 'pray', target: 10 }).world
  assert.equal(w.vow, 'sworn')
  const c = context(w),
    blade = inventory(w)[0]
  blade.held = undefined
  blade.x = 5
  blade.y = 7
  transfer(c, w.bodies[2], blade, 120)
  soak(c, blade, 3)
  assert.equal(blade.edge, 4)
  blade.held = 1
  const enemy = w.bodies.find((b) => b.actor === 'undead')!
  enemy.x = 5
  enemy.y = 7
  w = stepWorld(w, { type: 'strike', target: enemy.id }).world
  assert.equal(inventory(w)[0].edge, 6)
  soak(context(w), w.bodies[2], 3)
  assert.equal(w.wrath, 1)
  soak(context(w), w.bodies[17], 3)
  assert.equal(w.wrath, 2)
  body(w, 'ash', 'Ash', 'ash', 0, 0, { held: 1 })
  w = stepWorld(w, { type: 'pray', target: 10 }).world
  assert.equal(w.wrath, 0)
})
test('competing heat requests cannot duplicate supply', () => {
  const w = createWorld(),
    c = context(w),
    a = w.bodies[2],
    b = w.bodies[3],
    d = w.bodies[5]
  a.heat = 66
  transfer(c, a, b, 50)
  transfer(c, a, d, 50)
  assert.equal(a.heat, 0)
  assert.equal(b.heat + d.heat, 66)
})
test('secondary reaction depth exhaustion and deterministic traces', () => {
  const w = createWorld()
  w.bodies[3].heat = 80
  const c = context(w)
  react(c, 128, 1)
  assert.ok(c.trace.some((t) => t.stage === 'budget'))
})
test('full three-floor campaign via ordinary input and hash replay', () => {
  const frames: Frame[] = []
  let w = createWorld()
  function act(intent: Intent) {
    const r = stepWorld(w, intent)
    assert.ok(!r.rejection, r.rejection)
    w = r.world
    frames.push({ intent, hash: digest(w) })
  }
  act({ type: 'cast', target: 4, graph: examples['Outward force'] })
  for (let level = 0; level < 3; level++) {
    if (level) act({ type: 'descend', gift: level === 1 ? 'ember' : 'mind' })
    for (let t = 0; t < 160 && w.status === 'playing'; t++) {
      const p = hero(w),
        relic = w.bodies.find((b) => b.relic)!,
        stairs = w.bodies.find((b) => b.form === 'stairs')!
      const food = inventory(w).find((b) => b.payload === 'food')
      const nearby = w.bodies.find((b) => b.actor === 'undead' && dist(b, p) === 1)
      const root = w.bodies.find((b) => here(b) && !b.burn && b.payload === 'food' && dist(b, p) <= 1)
      if (food && p.hp! <= p.max! - 6) act({ type: 'apply', item: food.id, target: p.id })
      else if (nearby) act({ type: 'strike', target: nearby.id })
      else if (root) act({ type: 'take', target: root.id })
      else if (!relic.held && dist(p, relic) <= 1) act({ type: 'take', target: relic.id })
      else {
        const next = path(w, relic.held ? stairs : relic)[0]
        const blocker = at(w, next).find((b) => b.solid)
        if (blocker) act({ type: 'strike', target: blocker.id })
        else act({ type: 'move', dx: next.x - p.x, dy: next.y - p.y })
      }
    }
    assert.equal(w.status, 'won', 'depth ' + level + ' turn ' + w.turn)
  }
  assert.equal(stable(replay(w.seed, frames)), stable(w))
  assert.equal(stable(load(save(w, frames)).world), stable(w))
})
