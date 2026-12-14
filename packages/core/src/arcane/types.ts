import type { Point } from '../model.ts'
export type Type =
  | 'Entity'
  | 'Set'
  | 'Region'
  | 'Heat'
  | 'Truth'
  | 'Direction'
  | 'Scalar'
  | 'Signal'
  | 'Event'
export const signature = {
  Event: [[], 'Event'],
  Subject: [['Event'], 'Entity'],
  Remember: [['Entity'], 'Signal'],
  Previous: [['Entity'], 'Entity'],
  Same: [['Entity', 'Entity'], 'Truth'],
  Self: [[], 'Entity'],
  Target: [[], 'Entity'],
  Region: [['Entity'], 'Region'],
  Select: [['Region'], 'Set'],
  Filter: [['Set'], 'Set'],
  First: [['Set'], 'Entity'],
  Merge: [['Set', 'Set'], 'Set'],
  Read: [['Entity'], 'Heat'],
  Limit: [['Heat'], 'Heat'],
  Split: [['Heat'], 'Heat'],
  Compare: [['Heat'], 'Truth'],
  Gate: [['Truth', 'Heat'], 'Heat'],
  Direction: [['Entity', 'Entity'], 'Direction'],
  Force: [[], 'Scalar'],
  Transfer: [['Entity', 'Entity', 'Heat'], 'Signal'],
  Impulse: [['Entity', 'Direction', 'Scalar'], 'Signal'],
  Bind: [['Entity', 'Scalar'], 'Signal'],
  Observe: [['Truth'], 'Signal'],
  Recall: [[], 'Scalar'],
  Count: [['Scalar'], 'Scalar'],
  Store: [['Scalar'], 'Signal'],
  Changed: [['Truth'], 'Truth'],
} as const satisfies Record<string, readonly [readonly Type[], Type]>
export type Op = keyof typeof signature
export type Rune = { id: number; op: Op; inputs: number[]; value?: number; x?: number; y?: number }
export type Graph = { version: 1; nodes: Rune[] }
export type Trigger = 'delay' | 'pulse' | 'enter' | 'fire' | 'change'
export type Cell =
  | { type: 'Entity'; value: number }
  | { type: 'Truth'; value: boolean }
  | { type: 'Scalar'; value: number }
export type Sense = Point & {
  id: number
  heat: number
  burn: boolean
  living: boolean
  wet: boolean
  movable: boolean
}
export type Snapshot = { self: number; target: number; event?: { subject: number }; visible: Sense[] }
export type Proposal = (
  | { kind: 'transfer'; from: number; to: number; amount: number }
  | { kind: 'impulse'; to: number; direction: Point; force: number }
  | { kind: 'observe'; signal: boolean }
  | { kind: 'bind'; to: number; force: number }
) & { node: number }
