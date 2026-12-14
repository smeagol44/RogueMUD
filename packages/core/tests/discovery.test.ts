import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, body } from '../../content/vault.ts'
import { descend } from '../../content/depths.ts'
import { examples } from '../../content/examples.ts'
import { hero, inventory, type World } from '../src/model.ts'
import { stepWorld } from '../src/turn.ts'
import { context } from '../src/context.ts'
import { offer, service } from '../src/witnesses.ts'
import { execute } from '../src/arcane/vm.ts'
import { compile, spliceGraph } from '../src/arcane/compiler.ts'
import { snapshot } from '../src/arcane/resolve.ts'
import { reveal } from '../src/effects.ts'
import { load, save } from '../src/save.ts'
import { stream } from '../src/random.ts'
test('entry ward binds event subject, never the anchor', () => {
  let w = createWorld()
  const id = w.bodies.find((e) => e.actor === 'undead')!.id
  const a = w.bodies.find((e) => e.id === id)!
  a.x = 8
  a.y = 6
  w = stepWorld(w, {
    type: 'cast',
    target: 1,
    trigger: 'enter',
    graph: examples['Threshold ward'],
  }).world
  const result = stepWorld(w, { type: 'wait' })
  assert.ok(result.events.some((e) => e.kind === 'bind' && e.subject === id))
  assert.ok(!hero(result.world).bound)
  const after = stepWorld(result.world, { type: 'wait' })
  assert.ok(!after.events.some((e) => e.kind === 'bind'))
  assert.equal(after.world.bodies.find((e) => e.id === id)?.x, 6)
})
test('typed reference memory sees prior subject and loses sight without leaking', () => {
  const prog = compile(examples['Recognition bell']).program!,
    view = snapshot(createWorld(), 4)
  const a = execute(prog, { ...view, event: { subject: 4 } })
  const b = execute(prog, { ...view, event: { subject: 3 } }, a.next)
  assert.deepEqual(a.next[8], { type: 'Entity', value: 4 })
  assert.equal(b.outputs[4], false)
  assert.equal(execute(prog, { ...view, event: { subject: 3 } }, b.next).outputs[4], true)
  assert.ok(execute(prog, { ...view, event: { subject: 900 } }, b.next).fault)
  assert.ok(
    compile(spliceGraph(examples['Recognition bell'], examples['Recognition bell'])).errors.length,
  )
})
test('trigger from ordinary ignition, bounded repeated seals', () => {
  let w = createWorld()
  w = stepWorld(w, { type: 'cast', target: 4, graph: examples['Thermal bell'], trigger: 'fire' }).world
  w.bodies[3].heat = 100
  const result = stepWorld(w, { type: 'wait' })
  assert.ok(result.events.some((e) => e.kind === 'signal'))
  w = result.world
  for (let i = 0; i < 8; i++) w = stepWorld(w, { type: 'wait' }).world
  assert.equal(w.wards.length, 0)
})
test('mist and vow crystals stay hidden without both predicates and survive saves', () => {
  const w = createWorld(),
    c = context(w)
  const hidden = (w: World) => w.bodies.filter((b) => b.hidden).length
  w.vow = 'sworn'
  hero(w).wet = 2
  reveal(c)
  assert.equal(hidden(w), 2)
  inventory(w)[0].heat = 40
  reveal(c)
  assert.equal(hidden(w), 1)
  body(w, 'ash', 'ash', 'ash', 0, 0, { held: 1 })
  reveal(c)
  assert.equal(hidden(load(save(w, [])).world), 0)
})
test('three roles barter once and preserve claims separately from observations', () => {
  for (const role of ['cantor', 'smith', 'scribe']) {
    const w = createWorld()
    descend(w)
    const b = w.bodies.find((o) => o.service === role)!,
      c = context(w)
    assert.equal(offer(w, b).payment, undefined)
    service(c, b, 'talk')
    assert.equal(w.book.at(-1)?.confidence, 'rumor')
    assert.ok(w.book.at(-1)?.reliability)
    w.focus = 0
    const a = body(w, 'ash', 'ash', 'ash', 0, 0, { held: 1 })
    assert.equal(offer(w, b).payment?.id, a.id)
    service(c, b, 'trade')
    assert.ok(b.served && a.gone)
    assert.equal(offer(w, b).payment, undefined)
    if (role === 'smith') assert.equal(inventory(w)[0].edge, 3)
    if (role === 'cantor') assert.equal(w.focus, 12)
    if (role === 'scribe') assert.equal(w.book.at(-1)?.reliability, 'eyewitness account')
  }
})
test('seeded scribe accounts can contradict repeatable direct evidence', () => {
  const outcomes = new Set<boolean>()
  for (let i = 0; i < 50; i++) {
    const w = createWorld('story' + i)
    descend(w)
    const l = w.laws.find((l) => l.key === 'flame')!
    outcomes.add(w.bodies.find((b) => b.service === 'scribe')!.claim!.includes(l.when))
  }
  assert.equal(outcomes.size, 2)
})
test('fragments expand at full cost with distinct node IDs and no recursion', () => {
  const g = examples['Outward force']
  const twice = spliceGraph(g, g)
  assert.equal(compile(twice).program?.capacity, 6)
  assert.equal(new Set(twice.nodes.map((n) => n.id)).size, 10)
  const large = spliceGraph(spliceGraph(twice, twice), spliceGraph(twice, twice))
  assert.throws(() => spliceGraph(large, twice))
  const result = stepWorld(createWorld(), { type: 'cast', target: 4, graph: large })
  assert.ok(result.events.some((e) => e.kind === 'fault' && e.text.includes('Operation')))
  assert.equal(hero(result.world).hp, 24)
})
test('golden stream', () => {
  const r = stream('cinder', 'golden', {})
  assert.deepEqual([r.int(0, 99), r.int(0, 99), r.int(0, 99)], [17, 15, 62])
})
