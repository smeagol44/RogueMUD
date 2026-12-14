import test from 'node:test'
import assert from 'node:assert/strict'
import { trial } from '../../../tools/scenario.ts'
import { createWorld } from '../../content/vault.ts'
import { stepWorld } from '../src/turn.ts'
for (const route of ['strike', 'plate', 'force', 'push', 'ash', 'vow'])
  test('escape and replay via ' + route, () => {
    for (const seed of ['cinder', 'tide', 'hollow']) assert.equal(trial(seed, route).status, 'won')
  })
test('death and terminal state', () => {
  let w = createWorld()
  w = stepWorld(w, { type: 'move', dx: 0, dy: -1 }).world
  for (let i = 0; i < 25; i++) w = stepWorld(w, { type: 'wait' }).world
  assert.equal(w.status, 'dead')
  assert.ok(stepWorld(w, { type: 'wait' }).rejection)
})
