import { rect } from './art.ts'
import type { World } from '../../../../packages/core/src/model.ts'
import { hash } from '../../../../packages/core/src/random.ts'
type Pen = CanvasRenderingContext2D
export function glow(c: Pen, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 1, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function terrain(c: Pen, w: World) {
  let v = hash(w.seed)
  const rng = (max: number) => {
    v = (Math.imul(v, 1664525) + 1013904223) >>> 0
    return Math.floor((v / 4294967296) * max)
  }
  const floor = (x: number, y: number) => w.grid[y]?.[x] === '.'
  const box = (x: number, y: number, l: number, h: number, k: string) => rect(c, x, y, l, h, '#' + k)
  box(0, 0, 504, 312, '0c0b14')
  for (let y = 0; y < 13; y++)
    for (let x = 0; x < 21; x++) {
      c.save()
      c.translate(x * 24, y * 24)
      if (floor(x, y)) {
        box(0, 0, 24, 24, '24212f')
        const base = ['393443', '3b3748', '353242', '383543', '41394a', '363445'][rng(6)]
        box(1, 1, 23, 23, base)
        box(2, 1, 20, 1, '534e5b88')
        box(1, 2, 1, 19, '574e6177')
        box(1, 23, 23, 1, '27233799')
        for (let i = 0; i < 28; i++)
          box(1 + rng(22), 1 + rng(22), rng(3) + 1, 1 + rng(2), rng(2) ? '18132226' : 'a4aac212')
        if (rng(5) === 0) {
          let n = rng(14) + 6
          for (let i = 0; i < 6 + rng(8); i++) {
            box(n, i, 2, 1, '292534')
            box(n + 2, i, 1, 1, '494459')
            n += rng(3) - 1
          }
        }
        if (rng(8) === 0) {
          for (let i = 0; i < 8; i++) {
            const a = 4 + rng(14),
              b = 5 + rng(13)
            box(a, b, 3, 2, '282333')
            box(a, b, 2, 1, '62596a')
          }
        }
        if (!floor(x, y - 1)) {
          box(0, 0, 24, 8, '0d081945')
          box(0, 0, 24, 4, '0c071b77')
        }
        if (!floor(x - 1, y)) box(0, 0, 5, 24, '0f0b1c42')
        if (!floor(x + 1, y)) box(20, 0, 4, 24, '0f0b1c42')
      } else {
        const below = floor(x, y + 1),
          beside = floor(x + 1, y) || floor(x - 1, y),
          above = floor(x, y - 1)
        if (
          below ||
          beside ||
          above ||
          floor(x + 1, y + 1) ||
          floor(x - 1, y + 1) ||
          floor(x + 1, y - 1) ||
          floor(x - 1, y - 1)
        ) {
          box(0, 0, 24, 24, '110e1b')
          const brick = (xx: number, yy: number, ww: number, hh: number, lit: boolean) => {
            const tone = lit
              ? ['595369', '615a70', '514e66', '544e63'][rng(4)]
              : ['342f46', '3d364c', '302a3e', '413951'][rng(4)]
            box(xx + 1, yy + 1, ww - 1, hh - 2, tone)
            box(xx + 2, yy + 1, ww - 3, 1, lit ? '888096' : '62596e')
            box(xx + 1, yy + 2, 1, hh - 4, lit ? '756d83' : '4d455a')
            box(xx + 2, yy + hh - 2, ww - 3, 1, '21192d88')
            for (let i = 0; i < 6; i++) box(xx + 2 + rng(ww - 3), yy + 2 + rng(hh - 4), 1, 1, '14102655')
          }
          if (below) {
            brick(0, 0, 24, 8, true)
            brick(0, 8, 12, 8, false)
            brick(12, 8, 12, 8, false)
            brick(0, 16, 24, 8, false)
            box(0, 21, 24, 3, '100c1988')
          } else {
            brick(0, 0, 24, 12, true)
            brick(0, 12, 24, 12, true)
            box(0, 0, 24, 24, above ? '100b2222' : '0f09243a')
          }
          if (rng(3) === 0) {
            for (let i = 0; i < 4; i++) {
              const l = rng(16) + 3,
                xx = rng(19) + 2
              box(xx, 1, 1, l, '293631')
              for (let j = 0; j < l; j += 3) {
                box(xx - 1 + rng(2), 1 + j, 3, 2, '304439')
                box(xx, 1 + j, 1, 1, '63835d')
              }
            }
          }
          if (below && [5, 15].includes(x) && y === 0) {
            box(1, 5, 22, 2, 'c59853')
            for (let j = 0; j < 20; j++) {
              const n = Math.max(0, j - 13)
              box(5 + n, 7 + j, 14 - 2 * n, 1, '522762')
              box(6 + n, 7 + j, 12 - 2 * n, 1, '7c438e')
            }
            box(11, 9, 2, 12, 'edbe82')
            box(9, 13, 6, 2, 'edbe82')
          }
        } else for (let i = 0; i < 22; i++) box(rng(24), rng(24), rng(5) + 1, 2, '1c172789')
      }
      c.restore()
    }
  for (const [x, y] of [
    [2, 1],
    [8, 1],
    [12, 1],
    [18, 1],
    [1, 9],
    [9, 9],
    [11, 9],
    [19, 9],
  ]) {
    const xx = 24 * x + 12,
      yy = 24 * y + 15
    if (floor(x, y)) continue
    box(xx - 3, yy, 6, 7, '211727')
    box(xx - 2, yy, 4, 4, '916040')
    box(xx - 2, yy - 5, 4, 6, 'e84d24')
    box(xx - 1, yy - 8, 2, 8, 'ffbe45')
    box(xx, yy - 3, 1, 3, 'fff7bb')
    glow(c, xx, yy - 4, 52, '#ff893878')
    glow(c, xx, yy - 4, 17, '#ff932ebb')
  }
  if (w.climate) box(0, 0, 504, 312, w.climate === 'storm' ? '42279623' : '38738b27')
  const edge = c.createRadialGradient(252, 156, 105, 252, 156, 290)
  edge.addColorStop(0, 'transparent')
  edge.addColorStop(1, '#03020e9e')
  c.fillStyle = edge
  c.fillRect(0, 0, 504, 312)
}
