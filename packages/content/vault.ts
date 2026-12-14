import type { World, Body, Material, Form } from '../core/src/model.ts'
import { stream } from '../core/src/random.ts'
import { pack } from './laws.ts'
const traits: Record<Material, [number, number?, number?]> = {
  oak: [1, 55, 230],
  oil: [1, 36, 300],
  iron: [3],
  granite: [4],
  water: [4],
  ash: [1],
  bone: [2, 90, 90],
  flesh: [2, 95, 80],
  crystal: [2],
}
export function body(
  w: World,
  form: Form,
  name: string,
  mat: Material,
  x: number,
  y: number,
  props: Partial<Body> = {},
) {
  const [capacity, ignites, fuel = 0] = traits[mat]
  const b: Body = {
    id: w.next++,
    name,
    form,
    mat,
    x,
    y,
    capacity,
    ...(ignites ? { ignites } : {}),
    fuel,
    mass: 1,
    heat: 0,
    wet: 0,
    oil: 0,
    burn: false,
    blue: false,
    solid: false,
    movable: false,
    portable: false,
    history: [],
    ...props,
  }
  if (b.hp) b.max = b.hp
  w.bodies.push(b)
  return b
}
export function createWorld(seed = 'cinder'): World {
  const grid = [
    '#####################',
    '###.....#####.....###',
    '##.......###.......##',
    '#.........#.........#',
    '#.........#.........#',
    '#.........#.........#',
    '#...................#',
    '#.........#.........#',
    '#.........#.........#',
    '#.........#.........#',
    '##.......###.......##',
    '###.....#####.....###',
    '#####################',
  ]
  const w: World = {
    version: 1,
    seed,
    grid,
    turn: 0,
    next: 1,
    bodies: [],
    rng: {},
    laws: [],
    book: [],
    focus: 12,
    vow: 'none',
    wrath: 0,
    status: 'playing',
    wards: [],
    scars: [],
  }
  w.laws = pack(seed, w.rng)
  const layout = stream(seed, 'vault', w.rng),
    beasts = stream(seed, 'crypt', w.rng)
  const solid = { solid: true },
    carry = { movable: true, portable: true }
  const p = body(w, 'hero', 'Delver', 'flesh', 4, 6, {
    ...solid,
    movable: true,
    mass: 3,
    hp: 26,
    actor: 'player',
    power: 3,
  })
  body(w, 'stairs', 'Return stair', 'granite', 2, 6)
  body(w, 'brazier', 'Votive brazier', 'iron', 4, 4, {
    ...solid,
    mass: 12,
    heat: 420,
    burn: true,
    fuel: 3600,
    sacred: true,
  })
  body(w, 'crate', 'Oak crate', 'oak', 6, 4, { ...solid, movable: true, mass: 3, hp: 9 })
  body(w, 'oil', 'Lamp oil', 'oil', 7, 4)
  body(w, 'plate', 'Pressure plate', 'iron', 8, 4, { channel: 1, threshold: 3 })
  body(w, 'gate', 'Vault gate', 'oak', 10, 6, { ...solid, mass: 12, hp: 16, channel: 1 })
  body(w, 'basin', 'Spring pool', 'water', 3, 8)
  body(w, 'block', 'Iron weight', 'iron', 8, 7, { ...solid, movable: true, mass: 4 })
  body(w, 'idol', 'Keeper’s altar', 'granite', 5, 9, { ...solid, sacred: true })
  body(w, 'tablet', 'Carved testimony', 'granite', 3, 3)
  body(w, 'barrel', 'Pitch barrel', 'oak', 7, 9, { ...solid, movable: true, hp: 8, mass: 2, oil: 3 })
  body(w, 'blade', 'Iron shortblade', 'iron', 0, 0, { ...carry, held: p.id, edge: 2 })
  body(w, 'bucket', 'Water pail', 'iron', 0, 0, { ...carry, held: p.id, payload: 'water', vessel: true })
  body(w, 'flask', 'Oil flask', 'oil', 0, 0, { ...carry, held: p.id, payload: 'oil' })
  body(w, 'herb', 'Sunroot', 'oak', 0, 0, { ...carry, held: p.id, payload: 'food' })
  body(w, 'relic', 'Heart of Dusk', 'crystal', 17, 6, { ...carry, relic: true })
  body(w, 'brazier', 'Crypt brazier', 'iron', 15, 4, {
    ...solid,
    mass: 12,
    heat: 390,
    burn: true,
    fuel: 3500,
    sacred: true,
  })
  body(w, 'crate', 'Funerary chest', 'oak', 13, 5, { ...solid, movable: true, hp: 9, mass: 3 })
  body(w, 'oil', 'Spilled oil', 'oil', 14, 5)
  body(w, 'basin', 'Seep', 'water', layout.pick([14, 16]), 9)
  body(w, 'shard', 'Vowstone', 'crystal', 6, 9, { ...carry, edge: 4, hidden: 'vow' })
  body(w, 'shard', 'Mist crystal', 'crystal', 4, 8, { ...carry, edge: 5, hidden: 'steam' })
  const posts = layout.pick([2, 3])
  for (const x of [posts, 10 - posts, 10 + posts, 20 - posts])
    for (const y of [2, 10]) {
      if (grid[y][x] === '.' && !w.bodies.some((b) => b.x === x && b.y === y))
        body(w, 'pillar', 'Basalt column', 'granite', x, y, { ...solid, mass: 20 })
    }
  for (const [x, y] of [
    [15, 6],
    [17, layout.pick([3, 9])],
  ]) {
    const small = x === 17 && beasts.float() < 0.75
    body(w, small ? 'hound' : 'sentinel', small ? 'Bone hound' : 'Hollow guard', 'bone', x, y, {
      ...solid,
      movable: true,
      mass: small ? 2 : 4,
      hp: small ? 7 : 11,
      actor: 'undead',
      power: small ? 2 : 3,
    })
  }
  return w
}
