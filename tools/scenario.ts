import { createWorld } from '../packages/content/vault.ts'
import { examples } from '../packages/content/examples.ts'
import { stepWorld } from '../packages/core/src/turn.ts'
import { hero, at, add, inventory, type Intent } from '../packages/core/src/model.ts'
import { digest, type Frame, replay } from '../packages/core/src/save.ts'
export function trial(seed: string, route: string, verbose = false) {
  let w = createWorld(seed)
  const frames: Frame[] = []
  function act(intent: Intent) {
    const r = stepWorld(w, intent)
    if (r.rejection) throw Error(r.rejection + ' ' + JSON.stringify(intent))
    if (verbose)
      console.log(
        r.world.turn,
        intent.type,
        r.events
          .filter((e) => !e.quiet)
          .map((e) => e.text)
          .join(' '),
      )
    w = r.world
    frames.push({ intent, hash: digest(w) })
  }
  function walk(x: number, y: number) {
    for (let n = 0; n < 40 && w.status === 'playing'; n++) {
      const p = hero(w),
        dx = Math.sign(x - p.x),
        dy = dx ? 0 : Math.sign(y - p.y)
      if (!dx && !dy) return
      const b = at(w, add(p, { x: dx, y: dy })).find((b) => b.solid)
      const ash = inventory(w).find((i) => i.mat === 'ash')
      if (b && b.actor && ash) act({ type: 'apply', target: b.id, item: ash.id })
      else if (b) act({ type: 'strike', target: b.id })
      else act({ type: 'move', dx, dy })
    }
  }
  if (route === 'force') act({ type: 'cast', target: 4, graph: examples['Outward force'] })
  if (route === 'plate') {
    walk(8, 4)
    walk(8, 6)
  }
  if (route === 'push') {
    walk(5, 4)
    act({ type: 'push', target: 4 })
    walk(6, 4)
    act({ type: 'push', target: 4 })
    walk(6, 6)
  }
  if (route === 'ash' || route === 'vow') {
    act({ type: 'cast', target: 4, graph: examples['Heat conduit'] })
    for (let i = 0; i < 5; i++) act({ type: 'wait' })
    walk(6, 5)
    act({ type: 'take', target: 4 })
    walk(6, 6)
    if (route === 'vow') {
      walk(6, 9)
      act({ type: 'pray', target: 10 })
      act({ type: 'take', target: 22 })
      walk(6, 6)
    }
  }
  walk(17, 6)
  if (w.status === 'playing') {
    act({ type: 'take', target: 17 })
    walk(2, 6)
  }
  const check = replay(seed, frames)
  if (digest(w) !== digest(check)) throw Error('Bad replay')
  return { route, seed, status: w.status, hp: hero(w).hp, turn: w.turn, hash: digest(w) }
}
if (process.argv[1]?.endsWith('scenario.ts'))
  for (const route of ['strike', 'plate', 'force', 'push', 'ash', 'vow'])
    console.log(trial(process.argv[2] ?? 'cinder', route, process.argv.includes('-v')))
