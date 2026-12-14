export function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
export function stream(seed: string, name: string, states: Record<string, number>) {
  const key = 'rng.' + name
  states[key] ??= hash(JSON.stringify([seed, name])) || 1
  function float() {
    let x = states[key]
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    states[key] = x >>> 0
    return states[key] / 4294967296
  }
  const int = (a: number, b: number) => a + Math.floor(float() * (b - a + 1))
  function pick<T>(a: T[]) {
    return a[int(0, a.length - 1)]
  }
  function shuffle<T>(items: T[]) {
    const a = [...items]
    for (let i = a.length - 1; i > 0; i--) {
      const j = int(0, i)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  return { int, float, pick, shuffle }
}
