import { fields } from './fields.ts'
import { treasures } from '../../content/depths.ts'
import { at, here, region, temp, hero, inventory, type Body } from './model.ts'
import type { Context } from './context.ts'
import { damage, ignite, match, transfer, reveal, history } from './effects.ts'
export function react(c: Context, limit = 128, depth = 8) {
  const w = c.w
  const queue: { b: Body; cause?: string; wave: number }[] = []
  for (const b of w.bodies.filter(here)) {
    const lit = ignite(c, b)
    if (b.burn)
      queue.push({
        b,
        cause: lit ?? c.events.findLast((e) => e.kind === 'ignite' && e.subject === b.id)?.id,
        wave: 1,
      })
  }
  const spent = new Set<number>()
  let work = 0
  for (const { b, cause, wave } of queue) {
    if (spent.has(b.id) || !b.burn || b.gone) continue
    if (wave > depth || work >= limit) {
      c.log('budget', 'Reaction budget exhausted at wave ' + wave, b.id)
      break
    }
    c.wave = wave
    spent.add(b.id)
    work++
    const chemical = Math.min(
      b.fuel,
      b.sacred ? 12 : b.blue ? 70 * (match(c, 'flame', b)?.value ?? 1) : 70,
    )
    b.fuel -= chemical
    b.heat += chemical
    const fire = c.emit('burn', b, b.name + ' burns ' + chemical + ' fuel.', cause, true)
    if (b.actor) damage(c, b, 4, 'flames', fire)
    for (const target of region(w, b, 1)) {
      if (target === b || target.burn || !b.heat || target.mat === 'water' || temp(target) >= temp(b))
        continue
      if (++work > limit) {
        c.log('budget', 'Heat contact limit reached', b.id)
        break
      }
      const lit = transfer(c, b, target, b.sacred ? 32 : b.blue ? 82 : 58, fire)
      if (lit) queue.push({ b: target, cause: lit, wave: wave + 1 })
    }
    if (!b.fuel) {
      b.burn = false
      b.blue = false
      b.oil = 0
      if (b.mat === 'oak' || b.mat === 'oil') {
        const id = c.emit('ash', b, b.name + ' collapses into warding ash.', fire)
        w.scars.push(b.y * w.grid[0].length + b.x)
        Object.assign(b, {
          form: 'ash',
          mat: 'ash',
          portable: true,
          movable: true,
          solid: false,
          mass: 1,
          name: 'Warding ash',
          heat: 0,
          payload: 'ash',
          hp: undefined,
          ignites: undefined,
        })
        history(b, 'Reduced by fire')
        for (const n of region(w, b, 1)) if (n.actor === 'undead') damage(c, n, 5, 'a cloud of ash', id)
      } else c.emit('spent', b, b.name + ' runs out of fuel.', fire)
    }
  }
  c.wave = 0
  fields(c)
  for (const b of w.bodies.filter(here)) {
    if (b.wet) b.wet--
    if (!b.burn && b.heat) {
      const cooling = b.wet ? 32 : (match(c, 'retention', b)?.value ?? (b.actor ? 14 : 5))
      b.heat = Math.max(0, b.heat - cooling)
      c.log('cool', 'Remaining heat ' + b.heat, b.id)
    }
    if (b.burn && b.sacred) b.heat = Math.min(b.heat, 480)
    if (b.payload === 'food' && temp(b) >= 25 && !b.history.includes('Roasted')) {
      history(b, 'Roasted')
      b.name = 'Roasted root'
      c.emit('cook', b, 'The root turns golden.')
    }
  }
  reveal(c)
  if (
    w.status === 'playing' &&
    inventory(w).some((i) => i.relic) &&
    at(w, hero(w)).some((b) => b.form === 'stairs')
  ) {
    w.status = 'won'
    c.emit('escape', hero(w), 'You escape with the ' + treasures[w.depth ?? 0] + '.')
  }
}
