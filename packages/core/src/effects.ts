import { law } from '../../content/laws.ts'
import {
  add,
  at,
  blocked,
  hero,
  inventory,
  maxFocus,
  point,
  temp,
  weight,
  type Body,
  type Point,
  type LawKey,
} from './model.ts'
import type { Context } from './context.ts'
export function match(c: Context, k: LawKey, b: Body) {
  const l = law(c.w, k, b)
  if (l) c.log('law', k + ' · ' + l.explain + ' (' + l.value + ')', b.id)
  return l
}
export function history(b: Body, s: string) {
  if (b.history.includes(s)) return
  // Material changes must survive compression so repeated quenching cannot stack.
  if (b.history.length >= 6) {
    const oldest = b.history.findIndex((v) => v !== 'Tempered' && v !== 'Votive')
    b.history.splice(oldest, 1)
  }
  b.history.push(s)
}
export function damage(c: Context, b: Body, n: number, why: string, cause?: string) {
  if (!b.hp || n < 1) return
  if (b.actor === 'player' && c.w.gifts?.includes('ember') && ['flames', 'searing heat'].includes(why))
    n = Math.ceil(n / 2)
  if (b.frozen && (why === 'impact' || why.includes('strike'))) {
    n += 6
    b.frozen = 0
    cause = c.emit('shatter', b, 'Frozen ' + b.name + ' shatters under impact.', cause)
  }
  b.hp = Math.max(0, b.hp - n)
  const hit = c.emit('damage', b, b.name + ' loses ' + n + ' HP to ' + why + '.', cause)
  if (!b.hp) {
    c.emit('fall', b, b.name + ' falls.', hit)
    b.solid = false
    if (b.actor === 'player') {
      c.w.status = 'dead'
      c.w.wards = []
      return
    }
    if (b.service) {
      b.service = undefined
      b.gone = true
    } else if (b.actor) {
      b.actor = undefined
      b.form = 'bones'
      b.name = b.mat === 'iron' ? 'Iron scraps' : 'Bone fragments'
      b.portable = true
      b.mass = 1
      b.movable = true
    } else if (!b.burn) {
      b.gone = true
    }
  }
}
export function shift(c: Context, b: Body, p: Point, cause?: string) {
  if (blocked(c.w, p) || !b.movable || (b.bound ?? -1) >= c.w.turn) return false
  Object.assign(b, point(p))
  const e = c.emit('move', b, b.name + ' moves to ' + p.x + ', ' + p.y + '.', cause, true)
  contact(c, b, e)
  return true
}
export function impulse(c: Context, b: Body, d: Point, force: number, cause?: string) {
  const m = weight(c.w, b)
  if (!b.movable || Math.abs(d.x) + Math.abs(d.y) !== 1 || force < m || (b.bound ?? -1) >= c.w.turn) {
    c.emit('resist', b, b.name + ' resists the impulse.', cause)
    return
  }
  const push = c.emit('impulse', b, b.name + ' is driven back.', cause)
  for (let i = 0; i < Math.min(3, Math.floor(force / m)); i++) {
    const dest = add(b, d)
    if (blocked(c.w, dest)) {
      const other = at(c.w, dest).find((e) => e.solid)
      damage(c, b, 2, 'impact', push)
      if (other) damage(c, other, 2, 'impact', push)
      c.emit('impact', b, b.name + ' collides with ' + (other?.name ?? 'stone') + '.', push)
      break
    }
    if (!shift(c, b, dest, push) || b.hp === 0) break
  }
}
export function quench(c: Context, b: Body, cause?: string) {
  if (!b.burn) return
  b.burn = false
  b.blue = false
  const event = c.emit('quench', b, b.name + ' goes dark.', cause)
  const w = c.w
  if (w.vow !== 'none') {
    const oath = match(c, 'oath', b)
    if (oath) {
      w.vow = 'broken'
      w.wrath++
      w.focus = Math.min(w.focus, maxFocus(w))
      c.learn('The Keeper answered the loss of ' + b.name + '.')
      damage(c, hero(w), oath.value * w.wrath, 'the Keeper’s wrath', event)
    }
  }
}
export function soak(c: Context, b: Body, n: number, cause?: string) {
  const hot = temp(b) >= 35
  b.wet = Math.max(n, b.wet)
  b.heat = Math.max(0, b.heat - 180)
  b.oil = Math.max(0, b.oil - 1)
  const e = c.emit('water', b, b.name + (hot ? ' hisses in a cloud of steam.' : ' is soaked.'), cause)
  quench(c, b, e)
  if (hot) {
    history(b, 'Quenched while hot')
    if (b.edge && b.mat === 'iron' && !b.history.includes('Tempered')) {
      b.edge += 2
      history(b, 'Tempered')
      c.emit('forge', b, 'Rapid cooling hardens the edge.', e)
    }
  }
}
export function contact(c: Context, b: Body, cause?: string) {
  for (const tile of at(c.w, b)) {
    if (tile === b) continue
    if (
      tile.threshold &&
      !tile.latched &&
      at(c.w, tile).reduce((m, x) => m + (x === tile ? 0 : weight(c.w, x)), 0) >= tile.threshold
    ) {
      tile.latched = true
      const click = c.emit('plate', tile, 'Weight trips the plate. A latch clicks.', cause)
      for (const gate of c.w.bodies.filter((g) => g.channel === tile.channel && g.solid)) {
        gate.solid = false
        gate.latched = true
        c.emit('gate', gate, 'The vault gate opens.', click)
      }
    }
    if (tile.mat === 'water' && !b.wet) soak(c, b, match(c, 'spring', tile)?.value ?? 2, cause)
    if (tile.mat === 'ash' && b.actor === 'undead') {
      tile.gone = true
      damage(c, b, 9, 'warding ash', cause)
    }
    if (tile.mat === 'oil' && tile.fuel && !tile.portable && !b.oil) {
      b.oil = 2
      const n = Math.min(tile.fuel, 60)
      tile.fuel -= n
      b.fuel += n
      c.emit('coat', b, b.name + ' is streaked with oil.', cause)
    }
  }
}
export function ignite(c: Context, b: Body, cause?: string) {
  if (b.burn || !b.fuel || b.wet || b.gone) return
  const threshold = b.oil ? 36 : (b.ignites ?? (b.sacred && b.mat === 'iron' ? 48 : Infinity))
  if (temp(b) < threshold - (match(c, 'kindling', b)?.value ?? 0)) return
  b.burn = true
  b.blue = !!match(c, 'flame', b)
  const id = c.emit('ignite', b, b.name + ' catches ' + (b.blue ? 'blue ' : '') + 'fire.', cause)
  c.learn(
    b.name +
      ' ignited at ' +
      temp(b) +
      '° above ambient' +
      (b.oil ? ' with oil' : '') +
      (b.blue ? ' · blue flame.' : '.'),
  )
  return id
}
export function transfer(c: Context, from: Body, to: Body, request: number, cause?: string) {
  if (from === to || from.gone || to.gone || request <= 0 || from.heat <= 0) {
    c.emit('refused', to, 'No transferable heat.', cause)
    return
  }
  const amount = Math.min(request, from.heat)
  from.heat -= amount
  to.heat += amount
  const e = c.emit(
    'heat',
    to,
    from.name +
      ' → ' +
      to.name +
      ' · ' +
      amount +
      ' heat' +
      (amount < request ? ' (limited from ' + request + ')' : '') +
      '.',
    cause,
  )
  if (from.heat === 0 && from.burn) quench(c, from, e)
  const beforeWet = to.wet
  if (to.wet) {
    to.heat -= Math.min(to.heat, 40)
    to.wet--
    c.emit('steam', to, 'Moisture absorbs heat.', e)
  }
  if (to.actor === 'undead' && amount >= 36) {
    const shock = match(c, 'shock', { ...to, wet: beforeWet })
    if (shock) {
      c.learn('A ' + (beforeWet ? 'wet' : 'dry') + ' guardian fractured under sudden heat.')
      damage(c, to, shock.value, 'thermal shock', e)
    }
  }
  if (to.actor && temp(to) >= 24) damage(c, to, 3, 'searing heat', e)
  return ignite(c, to, e)
}
export function reveal(c: Context) {
  const w = c.w,
    p = hero(w)
  for (const b of w.bodies.filter((b) => b.hidden)) {
    if (
      b.hidden === 'vow'
        ? w.vow === 'sworn' && inventory(w).some((i) => i.mat === 'ash')
        : p.wet > 0 && inventory(w).some((i) => i.heat >= 35)
    ) {
      b.hidden = undefined
      c.emit('secret', b, 'A veil lifts. ' + b.name + ' shines beside the pool.')
      c.learn(
        'A hidden crystal surfaced while ' +
          (b.edge === 4 ? 'sworn and carrying ash.' : 'wet and carrying heat.'),
      )
    }
  }
}
