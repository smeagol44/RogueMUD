import {
  byId,
  dist,
  hero,
  here,
  region,
  sight,
  type World,
  type Body,
  type Ward,
  type Intent,
} from '../model.ts'
import { damage, impulse, transfer } from '../effects.ts'
import type { Context } from '../context.ts'
import type { Snapshot, Cell, Graph } from './types.ts'
import { compile, cost } from './compiler.ts'
import { execute } from './vm.ts'
export function canSense(w: World, b: Body) {
  return here(b) && dist(hero(w), b) <= (w.gifts?.includes('mind') ? 9 : 7) && sight(w, hero(w), b)
}
export function snapshot(w: World, target: number): Snapshot {
  return {
    target,
    self: hero(w).id,
    visible: region(w, hero(w), 9)
      .filter((b) => canSense(w, b))
      .map(({ id, x, y, heat, burn, wet, actor, movable }) => ({
        id,
        x,
        y,
        heat,
        burn,
        wet: wet > 0,
        living: !!actor,
        movable,
      })),
  }
}
function run(c: Context, g: Graph, target: number, memory: Record<string, Cell> = {}, subject?: number) {
  const { w } = c,
    p = hero(w),
    { program } = compile(g)
  if (!program) return memory
  const e = c.emit('cast', p, 'The inscription stirs.', undefined, true)
  const view = snapshot(w, target)
  if (subject && view.visible.some((b) => b.id === subject)) view.event = { subject }
  const r = execute(program, view, memory)
  for (const step of r.trace) c.log('rune', step.detail, target, step.node, e)
  c.log('ledger', r.used + ' / 32 operations · ' + w.focus + ' focus', p.id, undefined, e)
  if (r.fault || program.warnings.length) {
    const why = r.fault || program.warnings[0]
    c.emit('fault', p, why, e)
    if (!r.fault || r.fault.startsWith('Operation')) damage(c, p, 2, 'runic backlash', e)
    return memory
  }
  for (const effect of r.proposals) {
    const price = cost[program.code.find((n) => n.id === effect.node)!.op]!
    const b = 'to' in effect ? byId(w, effect.to) : p
    const src = effect.kind === 'transfer' ? byId(w, effect.from) : p
    c.log('proposal', JSON.stringify(effect), b?.id, effect.node, e)
    if (!b || !src || !canSense(w, b) || !canSense(w, src) || w.focus < price || !p.hp) {
      c.emit('denied', p, w.focus < price ? 'Not enough focus.' : 'Beyond perception.', e)
      continue
    }
    w.focus -= price
    const cause = c.emit('accept', b, 'Rune #' + effect.node + ' spends ' + price + ' focus.', e, true)
    switch (effect.kind) {
      case 'observe':
        c.emit('signal', p, effect.signal ? 'The bell rings.' : 'The bell is silent.', cause)
        break
      case 'impulse':
        impulse(c, b, effect.direction, Math.min(effect.force, 12), cause)
        break
      case 'bind':
        if (b.movable) {
          b.bound = w.turn + Math.min(3, Math.ceil(effect.force / 4))
          c.emit('bind', b, b.name + ' is rooted until turn ' + b.bound + '.', cause)
        } else c.emit('denied', b, 'Already anchored.', cause)
        break
      case 'transfer': {
        const n = Math.min(effect.amount, 120, src.heat)
        c.log(
          'limit',
          'Requested ' + effect.amount + ', available ' + src.heat + ', allowed ' + (src === b ? 0 : n),
          b.id,
          effect.node,
          cause,
        )
        transfer(c, src, b, n, cause)
        break
      }
    }
  }
  return r.next
}
function condition(w: World, ward: Ward) {
  const b = byId(w, ward.target)
  if (ward.trigger === 'enter') return !!b && region(w, b, 2).some((a) => a.actor === 'undead')
  if (ward.trigger === 'change') return !!b?.burn
  return false
}
export function cast(c: Context, i: Extract<Intent, { type: 'cast' }>) {
  const w = c.w,
    p = hero(w)
  if (!i.trigger) {
    run(c, i.graph, i.target)
    return
  }
  w.focus -= 1
  const ward: Ward = {
    id: w.next++,
    owner: p.id,
    target: i.target,
    graph: structuredClone(i.graph),
    trigger: i.trigger,
    due: w.turn + (i.delay ?? 1),
    remaining: 8,
    last: false,
    memory: {},
  }
  ward.last = condition(w, ward)
  w.wards.push(ward)
  c.emit('inscribe', p, 'A seal awakens · ' + i.trigger + ' · 1 focus upkeep per turn.')
}
export function tick(c: Context, previous: number[]) {
  const w = c.w
  for (const ward of w.wards) {
    if (!previous.includes(ward.id) || !hero(w).hp) continue
    if (!w.focus || !byId(w, ward.target)) {
      ward.remaining = 0
      c.emit('fade', hero(w), 'A seal loses its target or upkeep.')
      continue
    }
    w.focus--
    ward.remaining--
    c.log('upkeep', 'Seal ' + ward.id + ' · 1 focus')
    const current = condition(w, ward)
    const ready =
      ward.trigger === 'enter'
        ? current && !ward.last
        : ward.trigger === 'change'
          ? current !== ward.last
          : ward.trigger === 'fire'
            ? c.events.some((e) => e.kind === 'ignite')
            : w.turn >= ward.due
    ward.last = current
    if (ready) {
      const anchor = byId(w, ward.target)!
      const subject =
        ward.trigger === 'fire'
          ? c.events.find((e) => e.kind === 'ignite')?.subject
          : ward.trigger === 'enter'
            ? region(w, anchor, 2).find((a) => a.actor === 'undead')?.id
            : anchor.id
      c.log('trigger', ward.trigger + ' · seal ' + ward.id, subject)
      ward.memory = run(c, ward.graph, ward.target, ward.memory, subject)
      if (ward.trigger === 'delay') ward.remaining = 0
    }
  }
  w.wards = w.wards.filter((q) => q.remaining > 0)
}
