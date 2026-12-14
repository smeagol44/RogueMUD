import { at, region, here, type Body } from './model.ts'
import type { Context } from './context.ts'
import { damage } from './effects.ts'
// Water and iron form a conductive network. Propagation attenuates by one each edge.
export function discharge(c: Context, source: Body, energy: number, cause?: string) {
  const todo = [{ b: source, power: energy, parent: cause }]
  const seen = new Set<number>()
  for (const { b, power, parent } of todo) {
    if (!power || seen.has(b.id)) continue
    if (seen.size >= 24) {
      c.log('budget', 'Charge network capped at 24 contacts', b.id)
      break
    }
    seen.add(b.id)
    const event = c.emit('arc', b, 'Charge crosses ' + b.name + '.', parent)
    if (b.actor) damage(c, b, power, 'conducted lightning', event)
    for (const e of region(c.w, b, 1)) {
      if (!seen.has(e.id) && (e.mat === 'water' || e.mat === 'iron' || e.wet > 0))
        todo.push({ b: e, power: power - 1, parent: event })
    }
  }
}
export function fields(c: Context) {
  const w = c.w
  for (const b of w.bodies.filter(here)) {
    if (b.frozen) {
      if (b.heat >= 20) {
        b.heat -= 20
        b.frozen = 0
        c.emit('thaw', b, b.name + ' thaws.')
      } else if (b.armour !== 'ice') b.frozen--
    }
    if (!b.field) continue
    const occupants = at(w, b).filter((o) => o !== b && o.movable)
    if (b.field === 'rime') {
      for (const o of occupants)
        if (o.wet && o.heat === 0 && !o.frozen) {
          o.frozen = 3
          c.emit('freeze', o, 'Frost makes ' + o.name + ' brittle.')
          c.learn('A wet body freezes on a rime pool. Impact breaks ice.')
        }
    } else if ((w.turn % 4 === 0 && occupants.length) || b.heat >= 30) {
      if (b.heat >= 30) b.heat -= 30
      discharge(c, b, 5)
      c.learn('Storm water conducts through wet bodies and iron.')
    }
  }
}
