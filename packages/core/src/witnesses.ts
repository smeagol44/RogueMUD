import type { Context } from './context.ts'
import { inventory, hero, maxFocus, here, type Body, type World } from './model.ts'
import { history } from './effects.ts'

const label = {
  smith: 'sharpen your blade',
  cantor: 'restore your focus and forgive wrath',
  scribe: 'share a tested account of the dead',
}
// Only spare residues may be tendered. Never silently take equipment or a quest object.
export function offer(w: World, b: Body) {
  if (!b.service || b.served) return { text: 'No offer.', payment: undefined }
  const stock = w.bodies.filter((o) => here(o) && o.mat === 'ash').length
  const material =
    b.service === 'cantor' && w.vow === 'broken'
      ? 'ash'
      : b.service === 'smith' && stock >= 2
        ? 'bone'
        : undefined
  const payment = inventory(w).find(
    (i) => (material ? i.mat === material : ['bone', 'ash'].includes(i.mat)) && !i.edge && !i.relic,
  )
  const blade = inventory(w).find((i) => i.mat === 'iron' && i.edge)
  if (b.service === 'smith' && !blade)
    return { text: 'Bring an iron blade for sharpening.', payment: undefined }
  const price = payment?.name ?? material ?? 'ash or bone'
  return { text: 'Trade ' + price + ' to ' + label[b.service] + '.', payment }
}
export function service(c: Context, b: Body, verb: 'talk' | 'trade') {
  const w = c.w
  if (!b.service || !b.claim) return
  if (verb === 'talk') {
    const trust = { scribe: 'hearsay', smith: 'craft experience', cantor: 'devotional tradition' }[
      b.service
    ]
    c.learn(b.claim, b.name, true, trust)
    c.emit('rumor', b, b.name + ' · ' + b.claim)
    return
  }
  const { payment } = offer(w, b)
  if (!payment) return
  payment.gone = true
  b.served = true
  const event = c.emit('trade', b, b.name + ' accepts ' + payment.name + '.')
  if (b.service === 'smith') {
    const blade = inventory(w).find((i) => i.edge && i.mat === 'iron')!
    blade.edge!++
    history(blade, 'Honed in the deep')
    c.emit('forge', blade, 'The smith sharpens the blade to ' + blade.edge + '.', event)
  } else if (b.service === 'cantor') {
    w.wrath = 0
    if (w.vow === 'broken') w.vow = 'sworn'
    w.focus = maxFocus(w)
    c.emit('pardon', hero(w), 'The cantor lifts your burden.', event)
  } else {
    const l = w.laws.find((l) => l.key === 'shock')!
    const text = 'I watched ' + l.when + ' bones fracture under a sudden transfer of 36 heat.'
    c.learn(text, b.name, true, 'eyewitness account')
    c.emit('report', b, text, event)
  }
}
