import {
  at,
  hero,
  inventory,
  type Point,
  type World,
  type Body,
  type Form,
  type Material,
} from '../core/src/model.ts'
import { stream } from '../core/src/random.ts'
import { body } from './vault.ts'
export const places = ['The Cinder Vault', 'The Flooded Ossuary', 'The Glass Reliquary']
export const treasures = ['Heart of Dusk', 'Tideglass', 'Star of Vesper']
export const gifts = {
  stride: 'Leverage · double the force of mundane pushes',
  ember: 'Ember skin · halve burn and searing damage',
  mind: 'Deep focus · four extra focus and longer reach',
}
export type Gift = keyof typeof gifts

// Two rows of three rooms, connected by a shuffled spanning tree plus one optional cycle.
// The tree runs along the centers. Permanent blockers go only in off-axis corners.
export function descend(w: World, gift?: Gift) {
  const level = (w.depth ?? 0) + 1
  const p = hero(w)
  const carrying = inventory(w).filter((i) => !i.relic)
  w.depth = level
  w.status = 'playing'
  w.scars = []
  w.wards = []
  w.lastNoise = undefined
  w.bodies = [p, ...carrying]
  p.hp = Math.min(p.max!, p.hp! + 10)
  p.bound = undefined
  p.burn = false
  p.wet = 0
  p.heat = 0
  p.oil = 0
  if (gift) w.gifts = [...(w.gifts ?? []), gift]
  w.focus = 12 + (w.vow === 'sworn' ? 4 : 0) + (w.gifts?.includes('mind') ? 4 : 0)
  const r = stream(w.seed, 'rooms.' + level, w.rng)
  const monsters = stream(w.seed, 'monsters.' + level, w.rng)
  const cells = Array.from({ length: 13 }, () => Array<string>(21).fill('#'))
  const rooms = Array.from({ length: 6 }, (_, i) => {
    const x = 3 + 7 * (i % 3),
      y = i < 3 ? 3 : 9
    const left = x - r.int(1, 2),
      right = x + r.int(1, 2),
      top = y - r.int(1, 2),
      bottom = y + r.int(1, 2)
    const corners: Point[] = [],
      tiles: Point[] = []
    for (let j = top; j <= bottom; j++)
      for (let k = left; k <= right; k++) {
        cells[j][k] = '.'
        tiles.push({ x: k, y: j })
        if (k !== x && j !== y) corners.push({ x: k, y: j })
      }
    return { x, y, corners: r.shuffle(corners), tiles: r.shuffle(tiles) }
  })
  const groups = [0, 1, 2, 3, 4, 5]
  const edges = r.shuffle([
    [0, 1],
    [1, 2],
    [3, 4],
    [4, 5],
    [0, 3],
    [1, 4],
    [2, 5],
  ])
  const spare: number[][] = []
  function corridor(a: number, b: number) {
    const start = rooms[a],
      end = rooms[b]
    for (let x = start.x; x <= end.x; x++) for (let y = start.y; y <= end.y; y++) cells[y][x] = '.'
  }
  for (const [a, b] of edges) {
    const old = groups[b]
    if (groups[a] === old) {
      spare.push([a, b])
      continue
    }
    corridor(a, b)
    for (let i = 0; i < 6; i++) if (groups[i] === old) groups[i] = groups[a]
  }
  if (r.float() < 0.7) {
    const [a, b] = r.pick(spare)
    corridor(a, b)
  }
  w.grid = cells.map((row) => row.join(''))
  const start = r.pick([0, 3]),
    end = start === 0 ? 5 : 2
  p.x = rooms[start].x
  p.y = rooms[start].y
  const stairs = body(w, 'stairs', 'Return stair', 'granite', p.x - 1, p.y)
  body(w, 'relic', treasures[level], 'crystal', rooms[end].x, rooms[end].y, {
    movable: true,
    portable: true,
    relic: true,
  })
  const phase = w.laws.find((l) => l.key === 'spring')!.value === 5
  w.climate = (level === 1) === phase ? 'storm' : 'rime'
  const populate = (
    i: number,
    form: Form,
    name: string,
    mat: Material,
    props: Partial<Body> = {},
    corner = false,
  ) => {
    const room = rooms[i]
    const pos = (corner ? room.corners : room.tiles).find((pt) => !at(w, pt).length)
    if (!pos) throw Error('No room for ' + form)
    return body(w, form, name, mat, pos.x, pos.y, props)
  }
  const other = r.shuffle([0, 1, 2, 3, 4, 5].filter((i) => i !== start && i !== end))
  for (const i of [start, end, other[0], other[1]]) {
    populate(
      i,
      'brazier',
      'Ember bowl',
      'iron',
      { solid: true, sacred: true, heat: 400, fuel: 2400, burn: true, mass: 10 },
      true,
    )
  }
  for (const i of [other[1], other[2], end])
    populate(i, 'crate', 'Cedar coffer', 'oak', { mass: 3, hp: 10, solid: true, movable: true }, true)
  for (const i of [start, other[2], other[3], end]) {
    populate(i, 'basin', w.climate === 'storm' ? 'Storm pool' : 'Rime pool', 'water', {
      field: w.climate,
    })
  }
  populate(start, 'tablet', 'Salt inscription', 'granite')
  populate(start, 'herb', 'Sunroot', 'oak', { payload: 'food', movable: true, portable: true })
  populate(other[2], 'herb', 'Sunroot', 'oak', { payload: 'food', movable: true, portable: true })
  populate(other[3], 'idol', 'Keeper’s altar', 'granite', { sacred: true, solid: true }, true)
  for (const i of [other[0], other[2]]) populate(i, 'oil', 'Spilled oil', 'oil')
  for (const i of [end, ...other.slice(0, level + 1)]) {
    const species = monsters.pick([
      'hound',
      'sentinel',
      w.climate === 'storm' ? 'copper' : 'rimed',
    ] as const)
    const hound = species === 'hound',
      copper = species === 'copper',
      rimed = species === 'rimed'
    const b = populate(
      i,
      hound ? 'hound' : 'sentinel',
      hound ? 'Bone hound' : copper ? 'Copper revenant' : rimed ? 'Rime giant' : 'Hollow guard',
      copper ? 'iron' : 'bone',
      {
        solid: true,
        movable: true,
        mass: hound ? 2 : rimed ? 6 : 4,
        hp: hound ? 6 : rimed ? 14 : 10,
        actor: 'undead',
        power: hound ? 2 : rimed ? 4 : 3,
        armour: rimed ? 'ice' : copper ? 'copper' : undefined,
      },
    )
    if (rimed) b.frozen = 3
  }
  const reports = stream(w.seed, 'witnesses.' + level, w.rng)
  const blue = w.laws.find((l) => l.key === 'flame')!.when
  const accurate = reports.float() < 0.65
  const rumor = accurate ? blue : blue === 'oak' ? 'oil' : 'oak'
  populate(start, 'pilgrim', 'Wandering scribe', 'flesh', {
    hp: 7,
    service: 'scribe',
    claim: 'I heard that ' + rumor + ' burns blue. Try plain wood beside a slick.',
  })
  populate(other[3], 'pilgrim', 'Ash cantor', 'flesh', {
    hp: 7,
    service: 'cantor',
    claim: w.laws.find((l) => l.key === 'oath')!.clue,
  })
  populate(other[0], 'pilgrim', 'Hollow smith', 'flesh', {
    hp: 7,
    service: 'smith',
    claim:
      'A blade quenched above 35 degrees holds an edge. A sworn blow against bone may change it again.',
  })
  w.book.push({
    turn: w.turn,
    text:
      w.climate === 'storm'
        ? 'A copper rod hums beneath each spring.'
        : 'A skin of ice covers the springs.',
    source: places[level],
    confidence: 'witness',
  })
  return stairs
}
