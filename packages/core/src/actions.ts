import { offer, service } from './witnesses.ts'
import {
  add,
  dir,
  dist,
  hero,
  byId,
  blocked,
  inventory,
  here,
  region,
  point,
  sight,
  maxFocus,
  type Intent,
  type Body,
  type World,
  type Verb,
  type Point,
  dirs,
} from './model.ts'
import { contact, damage, history, impulse, shift, soak, transfer } from './effects.ts'
import type { Context } from './context.ts'

export function options(w: World, a: Body, b: Body): Verb[] {
  if (w.status !== 'playing' || !a.actor || !a.hp || b.gone || b.hidden) return []
  if (b.held === a.id) return ['drop']
  if (!here(b)) return []
  const d = dist(a, b),
    verbs: Verb[] = []
  if (d <= 1) {
    if (b.service) {
      verbs.push('talk')
      if (!b.served && offer(w, b).payment) verbs.push('trade')
    }
    if (b.actor !== a.actor && b.hp && b.solid) verbs.push('strike')
    if (d && b.movable) verbs.push('push')
    if (b.portable && !b.burn && inventory(w, a.id).length < 10) verbs.push('take')
    if (b.sacred && b.mat === 'granite') verbs.push('pray')
    if (b.form === 'tablet') verbs.push('read')
    if (b.mat === 'water' && inventory(w, a.id).some((i) => i.vessel && !i.payload)) verbs.push('fill')
    if (!b.burn && b.fuel && region(w, a, 1).some((s) => s.burn)) verbs.push('light')
  }
  if (d <= 3 && sight(w, a, b) && inventory(w, a.id).some((i) => i.payload)) verbs.push('apply')
  return verbs
}
export function applyLabel(i: Body) {
  return i.payload === 'water'
    ? 'Pour water'
    : i.payload === 'oil'
      ? 'Coat in oil'
      : i.payload === 'food'
        ? 'Eat root'
        : 'Cast ash'
}
export function validate(w: World, a: Body, i: Intent): string | undefined {
  if (!i || typeof i !== 'object' || !a.actor || !a.hp || w.status !== 'playing')
    return 'The expedition has ended.'
  if (i.type === 'wait') return
  if (i.type === 'move') {
    if (!Number.isInteger(i.dx) || !Number.isInteger(i.dy) || Math.abs(i.dx) + Math.abs(i.dy) !== 1)
      return 'Move one cardinal step.'
    if ((a.bound ?? 0) > w.turn) return 'You are bound.'
    if (blocked(w, add(a, { x: i.dx, y: i.dy }))) return 'The way is blocked.'
    return
  }
  if (!('target' in i)) return 'Unknown intention.'
  const b = byId(w, i.target)
  if (!b) return 'No such target.'
  if (i.type === 'cast') return
  if (!options(w, a, b).includes(i.type)) return 'Out of reach or unavailable.'
  if (i.type === 'apply') {
    const item = inventory(w, a.id).find((v) => v.id === i.item)
    if (!item?.payload || (item.payload === 'food' && a !== b)) return 'Choose a usable item.'
  }
}
export function mundane(c: Context, a: Body, i: Intent) {
  const { w } = c
  const event = c.emit('action', a, a.name + ' · ' + i.type, undefined, true)
  if (i.type === 'wait') {
    c.emit('wait', a, 'You wait and recover focus.', event, a !== hero(w))
    return
  }
  if (i.type === 'move') {
    shift(c, a, add(a, { x: i.dx, y: i.dy }), event)
    return
  }
  if (!('target' in i)) return
  const b = byId(w, i.target)!,
    bag = inventory(w, a.id)
  switch (i.type) {
    case 'talk':
    case 'trade':
      service(c, b, i.type)
      break
    case 'strike': {
      const weapon = bag.filter((i) => i.edge).sort((x, y) => y.edge! - x.edge!)[0]
      const n = (a.power ?? 1) + (weapon?.edge ?? 0)
      damage(c, b, n, a.name + '’s strike', event)
      w.lastNoise = point(b)
      if (weapon) {
        history(weapon, 'Struck ' + b.mat)
        if (
          weapon.history.includes('Tempered') &&
          b.mat === 'bone' &&
          w.vow === 'sworn' &&
          !weapon.history.includes('Votive')
        ) {
          history(weapon, 'Votive')
          weapon.edge! += 2
          weapon.name = 'Votive blade'
          c.emit('forge', weapon, 'The tempered edge drinks the vow.', event)
        }
      }
      break
    }
    case 'push':
      impulse(c, b, dir(a, b), a.actor === 'player' && w.gifts?.includes('stride') ? 10 : 5, event)
      break
    case 'take':
      b.held = a.id
      history(b, 'Carried by ' + a.name)
      c.emit('take', b, a.name + ' takes ' + b.name + '.', event)
      break
    case 'drop':
      b.held = undefined
      Object.assign(b, point(a))
      c.emit('drop', b, b.name + ' lands on the floor.', event)
      contact(c, b, event)
      break
    case 'fill':
      bag.find((v) => v.vessel && !v.payload)!.payload = 'water'
      c.emit('fill', b, 'The pail fills with spring water.', event)
      break
    case 'light':
      transfer(c, region(w, a, 1).find((s) => s.burn)!, b, 66, event)
      break
    case 'pray': {
      const ash = bag.find((v) => v.mat === 'ash')
      if (w.vow === 'broken' && !ash) {
        c.emit('prayer', b, 'The Keeper asks for ash in atonement.', event)
        break
      }
      if (w.vow === 'broken' && ash) {
        ash.gone = true
        w.wrath = 0
      }
      w.vow = 'sworn'
      w.focus = maxFocus(w)
      const vow = w.laws.find((l) => l.key === 'oath')!
      c.emit('vow', b, 'The Keeper grants four more focus. ' + vow.clue, event)
      c.learn(vow.clue, 'The Keeper')
      break
    }
    case 'read': {
      const clue =
        [
          ...w.laws.map((l) => l.clue),
          'Carry the remains of fire beneath a vow.',
          'A wet pilgrim bearing heat will part the mist.',
        ].find((t) => !w.book.some((e) => e.text === t)) ?? 'Every line is familiar.'
      c.learn(clue, 'Carved testimony', true)
      c.emit('read', b, clue, event)
      break
    }
    case 'apply': {
      const item = bag.find((v) => v.id === i.item)!
      if (item.payload === 'water') {
        soak(c, b, 3, event)
        item.payload = undefined
        break
      }
      if (item.payload === 'oil') {
        b.oil += 3
        b.fuel += item.fuel
        item.fuel = 0
        c.emit('coat', b, b.name + ' takes an oily coating.', event)
      }
      if (item.payload === 'food') {
        const n = item.history.includes('Roasted') ? 12 : 6
        a.hp = Math.min(a.max!, a.hp! + n)
        c.emit('eat', a, 'You eat the root. Health rises to ' + a.hp + '.', event)
      }
      if (item.payload === 'ash') {
        if (b.actor === 'undead') damage(c, b, 10, 'warding ash', event)
        else {
          item.held = undefined
          Object.assign(item, point(b))
          c.emit('ward', b, 'Ash settles on the ground.', event)
          break
        }
      }
      item.gone = true
      break
    }
  }
}

function danger(w: World, p: Point) {
  return region(w, p, 1).some(
    (b) => (b.burn && !b.sacred) || (b.field && !dist(b, p)) || (b.mat === 'ash' && !dist(b, p)),
  )
}
export function think(w: World, a: Body): Intent {
  const p = hero(w),
    d = dist(a, p)
  if (d <= (a.mass < 3 ? 8 : 6) && sight(w, a, p)) a.goal = point(p)
  else if (w.lastNoise && dist(w.lastNoise, a) < 7) a.goal = w.lastNoise
  const flee = danger(w, a)
  if (!flee && d === 1) return { type: 'strike', target: p.id }
  if (!flee && (!a.goal || !dist(a, a.goal))) return { type: 'wait' }
  const paths = dirs
    .map((step) => ({ pos: add(a, step), step }))
    .filter((n) => !blocked(w, n.pos) && !danger(w, n.pos))
  if (flee) paths.sort((u, v) => dist(v.pos, p) - dist(u.pos, p))
  const visited = new Set([a.y * 100 + a.x])
  for (const n of paths) {
    const key = n.pos.y * 100 + n.pos.x
    if (visited.has(key)) continue
    visited.add(key)
    if (flee || dist(n.pos, a.goal!) <= 1) return { type: 'move', dx: n.step.x, dy: n.step.y }
    for (const step of dirs) {
      const pos = add(n.pos, step)
      if (!visited.has(pos.y * 100 + pos.x) && !blocked(w, pos) && !danger(w, pos))
        paths.push({ pos, step: n.step })
    }
  }
  if (d === 1) return { type: 'strike', target: p.id }
  return { type: 'wait' }
}
