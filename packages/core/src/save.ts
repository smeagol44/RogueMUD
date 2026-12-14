import { hash } from './random.ts'
import { createWorld } from '../../content/vault.ts'
import { stepWorld } from './turn.ts'
import type { World, Intent } from './model.ts'
export function stable(x: unknown): string {
  return JSON.stringify(x, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  )
}
export const digest = (w: World) => hash(stable(w)).toString(16).padStart(8, '0')
export type Frame = { intent: Intent; hash: string }
export function replay(seed: string, frames: Frame[]) {
  let world = createWorld(seed)
  for (const [index, frame] of frames.entries()) {
    const r = stepWorld(world, frame.intent)
    if (r.rejection || digest(r.world) !== frame.hash)
      throw Error('Divergence at command ' + (index + 1))
    world = r.world
  }
  return world
}
export function save(world: World, frames: Frame[]) {
  return JSON.stringify({ schema: 1, world, frames, checksum: digest(world) })
}
export function load(raw: string) {
  const { schema, world, frames, checksum } = JSON.parse(raw) as {
    schema: number
    world: World
    frames: Frame[]
    checksum: string
  }
  if (
    schema !== 1 ||
    world.version !== 1 ||
    !Array.isArray(frames) ||
    digest(world) !== checksum ||
    new Set(world.bodies.map((b) => b.id)).size !== world.bodies.length
  )
    throw Error('Invalid or incompatible save')
  return { world, frames }
}
