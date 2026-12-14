import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, body } from '../../content/vault.ts'
import { context } from '../src/context.ts'
import { transfer, soak, impulse, contact } from '../src/effects.ts'
import { hero, at, dist, blocked, region } from '../src/model.ts'
import { react } from '../src/reactions.ts'
import { validate, mundane, think } from '../src/actions.ts'
import { stream } from '../src/random.ts'
test('independent named streams, resume and shuffle', () => {
  const r = {},
    a = stream('s', 'a', r),
    b = stream('s', 'b', r)
  const first = a.float()
  b.float()
  assert.equal(first, stream('s', 'a', {}).float())
  const resume = stream('s', 'a', structuredClone(r))
  assert.deepEqual(a.shuffle([1, 2, 3, 4]), resume.shuffle([1, 2, 3, 4]))
})
test('generic heating, stone, soaking, oil and mass', () => {
  const w = createWorld(),
    c = context(w),
    fire = w.bodies[2]
  for (const name of ['plank', 'new specimen']) {
    const b = body(w, 'block', name, 'oak', 3, 5)
    transfer(c, fire, b, 60)
    assert.ok(b.burn)
    soak(c, b, 3)
    assert.equal(b.burn, false)
    assert.equal(b.heat, 0)
  }
  const stone = body(w, 'crate', 'solid', 'granite', 2, 5, { mass: 6, movable: true })
  transfer(c, fire, stone, 160)
  assert.ok(!stone.burn)
  impulse(c, stone, { x: 1, y: 0 }, 5)
  assert.equal(stone.x, 2)
  mundane(c, hero(w), {
    type: 'apply',
    target: stone.id,
    item: w.bodies.find((b) => b.payload === 'oil')!.id,
  })
  react(c)
  assert.ok(stone.burn)
})
test('grid, movement, mass plate and gate', () => {
  const w = createWorld(),
    p = hero(w),
    c = context(w)
  assert.ok(blocked(w, { x: 0, y: 1 }))
  assert.ok(validate(w, p, { type: 'move', dx: 2, dy: 0 }))
  assert.deepEqual(region(w, p, 1), [p])
  assert.equal(dist(p, w.bodies[2]), 2)
  const b = w.bodies[3]
  impulse(c, b, { x: 1, y: 0 }, 6)
  assert.equal(at(w, b).length, 2)
  assert.equal(w.bodies[6].solid, false)
})
test('pushing changes exposure, fire yields useful residue', () => {
  const w = createWorld(),
    c = context(w),
    b = w.bodies[3]
  impulse(c, b, { x: -1, y: 0 }, 3)
  react(c)
  assert.ok(b.heat)
  for (let i = 0; i < 6; i++) react(context(w))
  assert.equal(b.mat, 'ash')
  const u = w.bodies.find((b) => b.actor === 'undead')!
  u.x = b.x
  u.y = b.y
  contact(c, u)
  assert.ok(u.hp! < u.max!)
})
test('reaction caps are traced and hazards affect either actor', () => {
  for (const who of ['player', 'undead']) {
    const w = createWorld(),
      c = context(w),
      a = w.bodies.find((b) => b.actor === who)!
    a.x = 5
    a.y = 4
    react(c, 0)
    assert.ok(c.trace.some((t) => t.stage === 'budget'))
    react(c)
    react(c)
    assert.ok(a.hp! < a.max!)
  }
})
test('enemy sees, investigates noise, avoids ash and attacks', () => {
  const w = createWorld(),
    p = hero(w),
    u = w.bodies.find((b) => b.actor === 'undead')!
  assert.equal(think(w, u).type, 'wait')
  w.lastNoise = { x: 12, y: 6 }
  assert.equal(think(w, u).type, 'move')
  p.x = 14
  assert.deepEqual(think(w, u), { type: 'strike', target: p.id })
  body(w, 'ash', 'ash', 'ash', u.x, u.y)
  assert.equal(think(w, u).type, 'move')
})
