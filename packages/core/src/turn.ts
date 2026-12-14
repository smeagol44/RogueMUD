import { descend, gifts, places } from '../../content/depths.ts'
import { context } from './context.ts'
import { validate, mundane, think } from './actions.ts'
import { react } from './reactions.ts'
import { compile } from './arcane/compiler.ts'
import { cast, tick } from './arcane/resolve.ts'
import { hero, maxFocus, type Intent, type World, type Result } from './model.ts'

export function stepWorld(input: World, i: Intent): Result {
  const w = structuredClone(input),
    c = context(w),
    p = hero(w)
  const result = { world: w, events: c.events, trace: c.trace }
  const reject = (rejection: string) => ({ ...result, world: input, rejection })
  if (
    i?.type === 'note' &&
    typeof i.idea === 'string' &&
    typeof i.prediction === 'string' &&
    i.idea.trim()
  ) {
    w.book.push({
      turn: w.turn,
      source: 'Hypothesis',
      text: i.idea.slice(0, 160),
      prediction: i.prediction.slice(0, 160),
      confidence: 'untested',
    })
    if (w.book.length > 100) w.book.shift()
    return result
  }
  if (
    i?.type === 'judge' &&
    w.book[i.index]?.source === 'Hypothesis' &&
    ['supported', 'disputed'].includes(i.result)
  ) {
    w.book[i.index].confidence = i.result
    return result
  }
  if (i?.type === 'descend') {
    const reward = w.status === 'won'
    if ((!reward && w.turn !== 0) || (w.depth ?? 0) >= 2)
      return reject('Finish this vault before descending.')
    if (i.gift && (!reward || !Object.hasOwn(gifts, i.gift) || w.gifts?.includes(i.gift)))
      return reject('Choose an unclaimed gift.')
    w.turn++
    descend(w, i.gift)
    c.emit('descend', p, 'You enter ' + places[w.depth!] + '. ' + w.book.at(-1)!.text)
    return result
  }
  const reason = validate(w, p, i)
  if (reason) return reject(reason)
  if (i.type === 'cast') {
    const { errors } = compile(i.graph)
    if (errors.length) return reject(errors.join(' · '))
    if (
      i.trigger &&
      (!['delay', 'enter', 'fire', 'pulse', 'change'].includes(i.trigger) ||
        w.wards.length >= 3 ||
        !w.focus)
    )
      return reject('Seal unavailable · three slots and one focus required.')
    if (i.delay !== undefined && (!Number.isInteger(i.delay) || i.delay < 1 || i.delay > 8))
      return reject('Delay must be 1–8.')
  }
  w.turn++
  const old = w.wards.map((q) => q.id)
  if (i.type === 'cast') cast(c, i)
  else {
    w.focus = Math.min(maxFocus(w), w.focus + (i.type === 'wait' ? 3 : 1))
    mundane(c, p, i)
  }
  for (const a of w.bodies) {
    if (a.actor !== 'undead' || !p.hp) continue
    const action = think(w, a),
      reason = validate(w, a, action)
    if (!reason) mundane(c, a, action)
    else c.log('blocked', reason, a.id)
  }
  w.lastNoise = undefined
  react(c)
  if (w.status === 'playing') tick(c, old)
  // Include changes with no player-facing event (cooling, AI memory, expiring bindings).
  for (const [index, b] of w.bodies.entries()) {
    const before = input.bodies[index]
    const keys = Object.keys({ ...before, ...b }) as (keyof typeof b)[]
    const changes = keys.filter((k) => JSON.stringify(before[k]) !== JSON.stringify(b[k]))
    if (changes.length)
      c.log(
        'diff',
        changes
          .map((k) => k + ' ' + JSON.stringify(before[k]) + ' → ' + JSON.stringify(b[k]))
          .join(', '),
        b.id,
      )
  }
  if (w.focus !== input.focus) c.log('focus', input.focus + ' → ' + w.focus, p.id)
  return result
}
