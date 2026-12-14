import type { Cell, Snapshot, Proposal, Sense } from './types.ts'
import type { Program } from './compiler.ts'
import { dir, dist, type Point } from '../model.ts'
type Area = { center: Sense; radius: number }
type Value = { subject: number } | Sense | Area | Sense[] | number | boolean | Point | null
export function execute(program: Program, s: Snapshot, memory: Record<string, Cell> = {}, budget = 32) {
  const proposals: Proposal[] = [],
    outputs: Record<number, Value> = {},
    trace: { node: number; detail: string }[] = []
  const next = { ...memory }
  let used = 0,
    fault = ''
  for (const n of program.code) {
    if (used >= budget) {
      fault = 'Operation limit exhausted'
      break
    }
    used++
    const [a, b, d] = n.inputs.map((i) => outputs[i]),
      v = n.value ?? 0
    const id = (a as Sense)?.id
    let result: Value = null
    switch (n.op) {
      case 'Event':
        result = s.event ?? null
        break
      case 'Subject':
        result = s.visible.find((e) => e.id === (a as { subject: number }).subject) ?? null
        break
      case 'Previous':
        result = memory[v] ? (s.visible.find((e) => e.id === memory[v].value) ?? null) : a
        break
      case 'Remember':
        next[v] = { type: 'Entity', value: id }
        result = true
        break
      case 'Same':
        result = id === (b as Sense).id
        break
      case 'Self':
      case 'Target':
        result = s.visible.find((e) => e.id === (n.op === 'Self' ? s.self : s.target)) ?? null
        break
      case 'Region':
        result = { center: a as Sense, radius: v }
        break
      case 'Select': {
        const { center, radius } = a as Area
        result = s.visible
          .filter((e) => dist(center, e) <= radius)
          .sort((u, t) => dist(u, center) - dist(t, center) || u.id - t.id)
          .slice(0, 16)
        break
      }
      case 'Filter':
        result = (a as Sense[]).filter((e) => [e.burn, e.living, e.wet, e.movable, e.heat > 0][v])
        break
      case 'First':
        result = (a as Sense[])[0] ?? null
        break
      case 'Merge':
        result = [...new Set([...(a as Sense[]), ...(b as Sense[])])].slice(0, 16)
        break
      case 'Read':
        result = (a as Sense).heat
        break
      case 'Limit':
        result = Math.min(a as number, v)
        break
      case 'Split':
        result = Math.floor((a as number) / v)
        break
      case 'Compare':
        result = (a as number) >= v
        break
      case 'Gate':
        result = a ? b : 0
        break
      case 'Direction':
        result = dir(a as Sense, b as Sense)
        break
      case 'Force':
        result = v
        break
      case 'Transfer':
        proposals.push({
          node: n.id,
          kind: 'transfer',
          from: id,
          to: (b as Sense).id,
          amount: d as number,
        })
        result = true
        break
      case 'Impulse':
        proposals.push({
          node: n.id,
          kind: 'impulse',
          to: id,
          direction: b as Point,
          force: d as number,
        })
        result = true
        break
      case 'Observe':
        proposals.push({ node: n.id, kind: 'observe', signal: a as boolean })
        result = a
        break
      case 'Bind':
        proposals.push({ node: n.id, kind: 'bind', to: id, force: b as number })
        result = true
        break
      case 'Recall':
        result = Number(memory[v]?.value ?? 0)
        break
      case 'Count':
        result = Math.min(999, Number(a) + 1)
        break
      case 'Store':
        next[v] = { type: 'Scalar', value: a as number }
        result = true
        break
      case 'Changed':
        result = memory[v]?.value !== a
        next[v] = { type: 'Truth', value: a as boolean }
        break
    }
    outputs[n.id] = result
    trace.push({ node: n.id, detail: n.op + ' → ' + JSON.stringify(result) })
    if (result === null) {
      fault = 'No observable reference at #' + n.id
      break
    }
  }
  return { outputs, proposals: fault ? [] : proposals, trace, used, fault, next: fault ? memory : next }
}
