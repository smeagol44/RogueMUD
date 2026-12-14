import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld } from '../../content/vault.ts'
import { validateLaws } from '../../content/laws.ts'
import type { World, LawKey } from '../src/model.ts'
import { hero } from '../src/model.ts'
import { contact, history, quench, soak, transfer } from '../src/effects.ts'
import { context } from '../src/context.ts'
import { react } from '../src/reactions.ts'

// Measure observable outcomes against a competing hypothesis, using the real resolvers.
function probe(w: World, key: LawKey) {
  const c = context(w)
  const [, , fire, oak, oil, , , spring, iron, stone] = w.bodies
  switch (key) {
    case 'flame':
      transfer(c, fire, oak, 70)
      transfer(c, fire, oil, 70)
      return [oak.blue, oil.blue]
    case 'kindling':
      transfer(c, fire, oak, 48)
      transfer(c, fire, oil, 28)
      return [oak.burn, oil.burn]
    case 'spring': {
      const p = hero(w)
      p.x = spring.x
      p.y = spring.y
      contact(c, p)
      return [p.wet]
    }
    case 'retention':
      transfer(c, fire, iron, 80)
      transfer(c, fire, stone, 80)
      react(c)
      return [iron.heat, stone.heat]
    case 'shock': {
      const [a, b] = w.bodies.filter((e) => e.actor === 'undead')
      soak(c, b, 3)
      transfer(c, fire, a, 36)
      transfer(c, fire, b, 36)
      return [a.max! - a.hp!, b.max! - b.hp!]
    }
    case 'oath':
      w.vow = 'sworn'
      transfer(c, fire, oak, 70)
      quench(c, oak)
      return [w.wrath]
  }
}
test('paired trials distinguish six law families across 64 generated packs', () => {
  for (let i = 0; i < 64; i++) {
    const w = createWorld('probe-' + i)
    for (const l of w.laws) {
      const alternative = structuredClone(w),
        rule = alternative.laws.find((r) => r.key === l.key)!
      switch (l.key) {
        case 'flame':
        case 'kindling':
          rule.when = l.when === 'oil' ? 'oak' : 'oil'
          break
        case 'retention':
          rule.value = l.value === 1 ? 4 : 1
          break
        case 'shock':
          rule.when = l.when === 'wet' ? 'dry' : 'wet'
          break
        case 'spring':
          rule.value = l.value === 2 ? 5 : 2
          break
        case 'oath':
          rule.when = l.when === 'sacred' ? 'all' : 'sacred'
          break
      }
      assert.notDeepEqual(probe(structuredClone(w), l.key), probe(alternative, l.key), l.key)
    }
  }
})
test('disabled laws fall back to base rules, invalid trigger and indistinct comparison rejected', () => {
  const w = createWorld()
  w.laws.forEach((l) => (l.enabled = false))
  assert.deepEqual(probe(w, 'flame'), [false, false])
  assert.throws(() => validateLaws([{ ...w.laws[0], test: 'oil vs oil.' }]))
  assert.throws(() => validateLaws([{ ...w.laws[0], trigger: 'cooling' }]))
})
test('compressed history keeps permanent material changes', () => {
  const w = createWorld(),
    c = context(w),
    blade = w.bodies.find((b) => b.edge)!
  blade.heat = 120
  soak(c, blade, 2)
  for (let i = 0; i < 20; i++) history(blade, 'event ' + i)
  blade.heat = 130
  soak(c, blade, 3)
  assert.equal(blade.edge, 4)
  assert.equal(blade.history.length, 6)
})
