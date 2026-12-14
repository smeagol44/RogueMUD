import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createWorld } from '../../content/vault.ts'
import { examples } from '../../content/examples.ts'
import { validateLaws } from '../../content/laws.ts'
import { stepWorld } from '../src/turn.ts'
import { compile, spliceGraph } from '../src/arcane/compiler.ts'
import { execute } from '../src/arcane/vm.ts'
import { snapshot } from '../src/arcane/resolve.ts'
import { digest, load, replay, save, stable, type Frame } from '../src/save.ts'
import type { Intent } from '../src/model.ts'
const cast: Intent = { type: 'cast', target: 4, graph: examples['Heat conduit'] }
test('core boundary', () => {
  for (const p of readdirSync('packages/core/src', { recursive: true }) as string[])
    if (p.endsWith('.ts'))
      assert.doesNotMatch(
        readFileSync('packages/core/src/' + p, 'utf8'),
        /phaser|document\.|window\.|Math\.random|Date\.now/i,
      )
})
test('100 waits, stable serialization, malformed intention, no mutation', () => {
  const w = createWorld(),
    before = stable(w)
  assert.ok(stepWorld(w, { type: 'bad' } as unknown as Intent).rejection)
  let a = w,
    b = createWorld()
  for (let i = 0; i < 100; i++) {
    const x = stepWorld(a, { type: 'wait' }),
      y = stepWorld(b, { type: 'wait' })
    assert.equal(stable(x), stable(y))
    a = x.world
    b = y.world
  }
  assert.equal(a.turn, 100)
  assert.equal(digest(a), digest(b))
  assert.equal(before, stable(w))
})
test('graphs reject wrong types, dangling ports, cycles, duplicates and missing inputs', () => {
  for (const inputs of [[1, 8, 2], [1, 99, 7], [1, 8], []]) {
    const g = structuredClone(cast.graph)
    g.nodes.at(-1)!.inputs = inputs
    assert.ok(compile(g).errors.length)
    assert.ok(stepWorld(createWorld(), { ...cast, graph: g }).rejection)
  }
  const g = structuredClone(cast.graph)
  g.nodes[6].inputs = [7]
  assert.match(compile(g).errors.join(), /Cycle/)
  g.nodes.push(g.nodes[0])
  assert.match(compile(g).errors.join(), /Duplicate/)
})
test('all examples compile canonically, pure VM with bounded operations', () => {
  for (const g of Object.values(examples)) {
    const prog = compile(g).program!,
      s = { ...snapshot(createWorld(), 4), event: { subject: 4 } },
      before = stable(s)
    assert.deepEqual(compile({ ...g, nodes: [...g.nodes].reverse() }).program, prog)
    assert.equal(execute(prog, s).fault, '')
    assert.ok(execute(prog, s, {}, 1).fault)
    assert.equal(stable(s), before)
  }
})
test('heat conduit → ignition → secondary oil fire → guard damage, with provenance', () => {
  const w = createWorld(),
    guard = w.bodies.find((b) => b.actor === 'undead')!
  Object.assign(guard, { x: 8, y: 4, bound: 4 })
  const r = stepWorld(w, cast)
  let event = r.events.find((e) => e.kind === 'damage' && e.subject === guard.id)
  const path: string[] = []
  while (event) {
    path.push(event.kind)
    const id: string | undefined = event.parent
    event = r.events.find((e) => e.id === id)
  }
  assert.deepEqual(path, [
    'damage',
    'heat',
    'burn',
    'ignite',
    'heat',
    'burn',
    'ignite',
    'heat',
    'accept',
    'cast',
  ])
  assert.equal(r.world.focus, 9)
  assert.equal(r.world.bodies[2].heat, 420 - 68 + 12)
  assert.ok(r.trace.some((t) => t.node === 9 && t.detail.includes('allowed 68')))
})
test('no conjured heat, insufficient focus, poor information, open outputs', () => {
  const w = createWorld()
  w.bodies[2].heat = 7
  let r = stepWorld(w, cast)
  assert.ok(r.events.some((e) => e.text.includes('7 heat')))
  w.focus = 1
  r = stepWorld(w, cast)
  assert.ok(r.events.some((e) => e.kind === 'denied'))
  r = stepWorld(w, { ...cast, target: 17 })
  assert.ok(r.events.some((e) => e.kind === 'fault'))
  const graph = spliceGraph(cast.graph, { version: 1, nodes: [{ id: 1, op: 'Self', inputs: [] }] })
  r = stepWorld(w, { ...cast, graph })
  assert.equal(r.world.bodies[0].hp, 24)
})
test('impulse, alarm, binding, delayed pulse, upkeep and memory', () => {
  const w = createWorld()
  let r = stepWorld(w, { ...cast, graph: examples['Outward force'] })
  assert.equal(r.world.bodies[3].x, 8)
  assert.equal(r.world.bodies[6].solid, false)
  r = stepWorld(w, { ...cast, graph: examples['Thermal bell'] })
  assert.ok(r.events.some((e) => e.kind === 'signal'))
  r = stepWorld(w, { ...cast, graph: examples.Stillness })
  assert.ok(r.world.bodies[3].bound)
  r = stepWorld(w, { ...cast, trigger: 'delay', delay: 2 })
  r = stepWorld(r.world, { type: 'wait' })
  assert.ok(!r.world.bodies[3].burn)
  r = stepWorld(r.world, { type: 'wait' })
  assert.ok(r.world.bodies[3].burn)
  assert.equal(r.world.wards.length, 0)
  r = stepWorld(w, { ...cast, graph: examples['Watch counter'], trigger: 'pulse' })
  r = stepWorld(r.world, { type: 'wait' })
  assert.equal(r.world.wards[0].memory[0].value, 1)
  r.world.focus = 0
  r = stepWorld(r.world, cast)
  assert.equal(r.world.wards.length, 0)
})
test('law variants change the same program, empty notebook, observability validation', () => {
  const a = createWorld()
  assert.equal(a.book.length, 0)
  assert.throws(() => validateLaws([{ ...a.laws[0], test: 'guess' }]))
  assert.throws(() => validateLaws([a.laws[0], a.laws[0]]))
  const colors = new Set<boolean>()
  for (let i = 0; i < 32; i++) {
    const w = createWorld(String(i))
    assert.deepEqual(w.laws, createWorld(String(i)).laws)
    colors.add(stepWorld(w, cast).world.bodies[3].blue)
  }
  assert.equal(colors.size, 2)
})
test('resume and hash-verified replay include hypotheses, judgments, wards and law state', () => {
  let w = createWorld()
  const frames: Frame[] = []
  for (const intent of [
    { type: 'note', idea: 'Oil', prediction: 'Burns blue' },
    { type: 'judge', index: 0, result: 'supported' },
    { ...cast, trigger: 'pulse', graph: examples['Watch counter'] },
    { type: 'wait' },
    { type: 'wait' },
  ] as Intent[]) {
    const r = stepWorld(w, intent)
    assert.ok(!r.rejection)
    w = r.world
    frames.push({ intent, hash: digest(w) })
  }
  const restored = load(save(w, frames))
  assert.equal(stable(w), stable(replay(w.seed, restored.frames)))
  assert.equal(
    stable(stepWorld(restored.world, { type: 'wait' })),
    stable(stepWorld(w, { type: 'wait' })),
  )
  restored.frames[0].hash = 'bad'
  assert.throws(() => replay(w.seed, restored.frames), /Divergence/)
})
