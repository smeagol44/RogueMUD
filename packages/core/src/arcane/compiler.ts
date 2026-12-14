import { signature, type Graph, type Rune, type Op } from './types.ts'
export const parameters: Partial<Record<Op, [number, number, number]>> = {
  Region: [1, 7, 6],
  Filter: [0, 4, 0],
  Limit: [1, 200, 65],
  Split: [2, 10, 2],
  Compare: [0, 999, 40],
  Force: [1, 12, 6],
  Recall: [0, 3, 0],
  Store: [0, 3, 0],
  Changed: [4, 7, 4],
  Remember: [8, 11, 8],
  Previous: [8, 11, 8],
}
export const filters = ['Burning', 'Living', 'Wet', 'Movable', 'Hot']
export type Program = { code: Rune[]; ops: number; capacity: number; warnings: string[] }
export function compile(g: Graph): { program?: Program; errors: string[] } {
  const errors: string[] = [],
    warnings: string[] = []
  if (!g || g.version !== 1 || !Array.isArray(g.nodes) || !g.nodes.length || g.nodes.length > 48)
    return { errors: ['Use 1–48 runes in language v1.'] }
  const map = new Map<number, Rune>()
  for (const n of g.nodes) {
    if (
      !n ||
      !Number.isSafeInteger(n.id) ||
      n.id < 1 ||
      typeof n.op !== 'string' ||
      !Object.hasOwn(signature, n.op) ||
      !Array.isArray(n.inputs) ||
      n.inputs.length > 3
    )
      return { errors: ['Bad rune or ports.'] }
    if (map.has(n.id)) errors.push('Duplicate rune ' + n.id)
    const range = parameters[n.op]
    if (n.inputs.some((i) => !Number.isSafeInteger(i))) errors.push('Bad connection at #' + n.id)
    if (n.value !== undefined && !Number.isInteger(n.value)) errors.push('Bad parameter')
    if (range && (!Number.isInteger(n.value) || n.value! < range[0] || n.value! > range[1]))
      errors.push(n.op + ' #' + n.id + ' needs ' + range[0] + '–' + range[1])
    map.set(n.id, n)
  }
  const code: Rune[] = [],
    seen = new Set<number>(),
    visiting = new Set<number>()
  function visit(n: Rune) {
    if (seen.has(n.id)) return
    if (visiting.has(n.id)) {
      errors.push('Cycle at #' + n.id)
      return
    }
    visiting.add(n.id)
    const [ports, out] = signature[n.op]
    if (ports.length !== n.inputs.length) errors.push('Wrong port count at #' + n.id)
    ports.forEach((type, index) => {
      const src = map.get(n.inputs[index])
      if (!src) errors.push('#' + n.id + ' needs ' + type + ' on port ' + (index + 1))
      else {
        if (signature[src.op][1] !== type)
          errors.push('#' + n.id + ' expects ' + type + ', got ' + signature[src.op][1])
        visit(src)
      }
    })
    if (out !== 'Signal' && !g.nodes.some((o) => o.inputs.includes(n.id)))
      warnings.push('Open output #' + n.id + ' · backlash')
    visiting.delete(n.id)
    seen.add(n.id)
    code.push({ id: n.id, op: n.op, inputs: [...n.inputs], value: n.value })
  }
  for (const n of [...map.values()].sort((a, b) => a.id - b.id)) visit(n)
  const writes = new Set<number>()
  for (const n of code.filter((n) => ['Remember', 'Store', 'Changed'].includes(n.op))) {
    if (writes.has(n.value!)) errors.push('Two writes to cell ' + n.value)
    writes.add(n.value!)
  }
  const capacity = code.reduce((s, n) => s + (cost[n.op] ?? 0), 0)
  return errors.length ? { errors } : { errors, program: { code, ops: code.length, capacity, warnings } }
}
export const cost: Partial<Record<Op, number>> = { Transfer: 3, Impulse: 3, Bind: 2, Observe: 1 }
export function spliceGraph(base: Graph, fragment: Graph): Graph {
  if (fragment.version !== 1 || base.version !== 1 || base.nodes.length + fragment.nodes.length > 48)
    throw Error('Version or expansion limit')
  const offset = Math.max(0, ...base.nodes.map((n) => n.id))
  return {
    version: 1,
    nodes: base.nodes.concat(
      fragment.nodes.map((n) => ({
        ...n,
        id: n.id + offset,
        inputs: n.inputs.map((i) => (i ? i + offset : 0)),
      })),
    ),
  }
}
