import type { Graph, Op, Rune } from '../core/src/arcane/types.ts'
function graph(...spec: [Op, number[]?, number?][]): Graph {
  return {
    version: 1,
    nodes: spec.map(([op, inputs = [], value], i): Rune => ({ id: i + 1, op, inputs, value })),
  }
}
export const examples = {
  'Heat conduit': graph(
    ['Self'],
    ['Region', [1], 7],
    ['Select', [2]],
    ['Filter', [3], 0],
    ['First', [4]],
    ['Read', [5]],
    ['Limit', [6], 68],
    ['Target'],
    ['Transfer', [5, 8, 7]],
  ),
  'Outward force': graph(
    ['Self'],
    ['Target'],
    ['Direction', [1, 2]],
    ['Force', [], 6],
    ['Impulse', [2, 3, 4]],
  ),
  'Thermal bell': graph(
    ['Self'],
    ['Region', [1], 6],
    ['Select', [2]],
    ['Filter', [3], 4],
    ['First', [4]],
    ['Read', [5]],
    ['Compare', [6], 100],
    ['Observe', [7]],
  ),
  Stillness: graph(['Target'], ['Force', [], 8], ['Bind', [1, 2]]),
  'Threshold ward': graph(['Event'], ['Subject', [1]], ['Force', [], 9], ['Bind', [2, 3]]),
  'Recognition bell': graph(
    ['Event'],
    ['Subject', [1]],
    ['Previous', [2], 8],
    ['Same', [2, 3]],
    ['Observe', [4]],
    ['Remember', [2], 8],
  ),
  'Watch counter': graph(
    ['Recall', [], 0],
    ['Count', [1]],
    ['Store', [2], 0],
    ['Target'],
    ['Read', [4]],
    ['Compare', [5], 50],
    ['Changed', [6], 4],
    ['Observe', [7]],
  ),
}
