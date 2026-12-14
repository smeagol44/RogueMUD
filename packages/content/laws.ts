import type { Law, LawKey, Body, World } from '../core/src/model.ts'
import { stream } from '../core/src/random.ts'
const triggers = {
  flame: 'ignition',
  retention: 'cooling',
  kindling: 'threshold',
  spring: 'contact',
  shock: 'transfer',
  oath: 'quench',
} as const
export function validateLaws(laws: Law[]) {
  const seen = new Set<string>()
  for (const l of laws) {
    if (
      seen.has(l.key) ||
      l.trigger !== triggers[l.key] ||
      !Number.isSafeInteger(l.priority) ||
      new Set(l.test.split(' vs ').map((t) => t.trim().toLowerCase().replace(/\.$/, ''))).size !== 2 ||
      !l.clue.trim() ||
      !l.test.includes(' vs ') ||
      !l.use.trim() ||
      !l.explain.trim() ||
      !Number.isInteger(l.value) ||
      l.value < 1
    )
      throw Error('Conflicting or untestable law: ' + l.key)
    seen.add(l.key)
  }
  return laws.sort((a, b) => b.priority - a.priority)
}
export function pack(seed: string, rng: World['rng']) {
  const r = stream(seed, 'laws', rng)
  const storm = r.float() < 0.5
  const biased = () => r.float() < (storm ? 0.8 : 0.2)
  const blue = biased() ? 'oil' : 'oak',
    fast = biased() ? 'oil' : 'oak',
    spring = biased() ? 5 : 2,
    shock = biased() ? 'wet' : 'dry',
    oath = r.pick(['sacred', 'all'] as const)
  return validateLaws([
    {
      key: 'flame',
      trigger: 'ignition',
      priority: 60,
      when: blue,
      value: 2,
      clue: blue === 'oil' ? 'A blue stain floats on the lamp oil.' : 'The scorched grain shines blue.',
      test: 'Burn oak vs oil.',
      use: 'Channel the fierce flame into a neighbor.',
      explain: blue + ' burns blue and releases fuel twice as fast.',
      enabled: true,
    },
    {
      key: 'retention',
      trigger: 'cooling',
      priority: 50,
      when: 'iron',
      value: r.pick([1, 4]),
      clue: 'The smith measured cooling by the bell.',
      test: 'Compare iron vs stone after equal heating.',
      use: 'Bank heat in metal.',
      explain: 'Iron loses a fixed amount of heat each turn.',
      enabled: true,
    },
    {
      key: 'kindling',
      trigger: 'threshold',
      priority: 40,
      when: fast,
      value: 12,
      clue:
        fast === 'oil'
          ? 'Even a faint spark spoils the lamp stores.'
          : 'The old beams smoulder at a touch.',
      test: 'Warm a dry stave vs a slick in small steps.',
      use: 'Ignite with less heat.',
      explain: fast + ' catches twelve degrees earlier.',
      enabled: true,
    },
    {
      key: 'spring',
      trigger: 'contact',
      priority: 30,
      when: 'water',
      value: spring,
      clue: 'The pool leaves a lingering cold.',
      test: 'Step in the pool vs pour from a pail.',
      use: 'Keep out fire.',
      explain: 'Pool wetness lasts ' + spring + ' turns.',
      enabled: true,
    },
    {
      key: 'shock',
      trigger: 'transfer',
      priority: 20,
      when: shock,
      value: r.pick([4, 6]),
      clue:
        shock === 'wet' ? 'Drowned bones split near the furnace.' : 'Brittle bones crack in the kiln.',
      test: 'Transfer 36 heat to wet vs dry undead.',
      use: 'Crack a guardian before it can strike.',
      explain: shock + ' undead fracture on a transfer of at least 36 heat.',
      enabled: true,
    },
    {
      key: 'oath',
      trigger: 'quench',
      priority: 10,
      when: oath,
      value: 3,
      clue:
        oath === 'all' ? 'No flame is too small for the Keeper.' : 'Guard the flame in the holy bowl.',
      test: 'Quench common fire vs sacred fire under oath.',
      use: 'Keep the vow for greater focus.',
      explain: 'Quenching ' + oath + ' fire violates the vow.',
      enabled: true,
    },
  ])
}
export function law(w: World, key: LawKey, b: Body) {
  return w.laws.find(
    (l) =>
      l.enabled &&
      l.key === key &&
      (l.when === 'all' ||
        l.when === b.mat ||
        (l.when === 'sacred' && b.sacred) ||
        (l.when === 'wet' && b.wet) ||
        (l.when === 'dry' && !b.wet) ||
        (l.when === 'oil' && b.oil)),
  )
}
