import Phaser from 'phaser'
import { sprite, tile } from './art.ts'
import { glow, terrain } from './terrain.ts'
import {
  here,
  hero,
  type Point,
  type Body,
  type World,
  type Event,
} from '../../../../packages/core/src/model.ts'
type View = { world: World; selection: Point; target?: Body; path: Point[] }
const width = 504,
  height = 312
export function mount(view: () => View, click: (p: Point) => void, hover: (p: Point | null) => void) {
  let update = (_events: Event[]) => {},
    zoom = () => {}
  class Vault extends Phaser.Scene {
    create() {
      const layer = (key: string) => {
        const t = this.textures.createCanvas(key, width, height)!
        this.add.image(0, 0, key).setOrigin(0)
        return t
      }
      const base = layer('stone'),
        light = layer('light'),
        actors = layer('actors'),
        marks = layer('marks')
      const camera = this.cameras.main
      let seed = '',
        frame = -1,
        mouse: Point | null = null,
        close = false
      const pointer = (p: Phaser.Input.Pointer) => {
        const a = camera.getWorldPoint(p.x, p.y)
        return { x: Math.floor(a.x / tile), y: Math.floor(a.y / tile) }
      }
      this.input.on('pointerdown', (p: Phaser.Input.Pointer) => click(pointer(p)))
      this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
        mouse = pointer(p)
        hover(mouse)
      })
      this.input.on('gameout', () => {
        mouse = null
        hover(null)
      })
      const draw = (events: Event[]) => {
        const { world: w } = view(),
          p = hero(w)
        if (seed !== w.seed + '|' + w.depth || frame === -1) {
          terrain(base.context, w)
          base.refresh()
          seed = w.seed + '|' + w.depth
        }
        const c = actors.context
        c.clearRect(0, 0, width, height)
        const l = light.context
        l.clearRect(0, 0, width, height)
        for (const key of w.scars)
          glow(l, (key % 21) * 24 + 12, Math.floor(key / 21) * 24 + 12, 23, '#110813df')
        const list = w.bodies
          .filter(here)
          .sort((a, b) => Number(a.solid) - Number(b.solid) || Number(!!a.actor) - Number(!!b.actor))
        for (const b of list) {
          const x = b.x * tile,
            y = b.y * tile
          if (b.actor === 'player') glow(l, x + 12, y + 12, 78, '#a66bff5c')
          if (b.relic) glow(l, x + 12, y + 12, 59, '#3efbda66')
          if (b.form === 'idol') glow(l, x + 12, y + 12, 36, '#ab61ec68')
          if (b.mat === 'water')
            glow(
              l,
              x + 12,
              y + 12,
              31,
              b.field === 'storm' ? '#987bff99' : b.field ? '#89eeff88' : '#3aa2ff42',
            )
          if (b.burn) glow(l, x + 12, y + 10, 68, b.blue ? '#348bffc5' : '#ff7b24ba')
          c.fillStyle = '#08051080'
          c.beginPath()
          c.ellipse(x + 12, y + 18, 10, 4, 0, 0, Math.PI * 2)
          c.fill()
          if (!b.latched || b.threshold) sprite(c, b.form, x, y)
          else {
            c.fillStyle = '#d0af6c'
            c.fillRect(x, y + 2, 2, 20)
            c.fillRect(x + 22, y + 2, 2, 20)
          }
          if (b.actor === 'undead' || (b.hp && b.hp < b.max!)) {
            c.fillStyle = '#1d0d1f'
            c.fillRect(x + 4, y + 21, 16, 3)
            c.fillStyle = b.actor === 'player' ? '#80d99b' : '#f36f78'
            c.fillRect(x + 5, y + 22, Math.ceil((14 * b.hp!) / b.max!), 1)
          }
          if (b.armour === 'copper') {
            c.fillStyle = '#ec9853'
            c.fillRect(x + 6, y + 2, 12, 3)
            c.fillRect(x + 8, y + 12, 8, 3)
          }
          if (b.frozen || b.field === 'rime') {
            c.fillStyle = '#9eefff'
            c.fillRect(x + 4, y + 16, 16, 2)
            for (let i = 0; i < 4; i++) c.fillRect(x + 4 + i * 5, y + 12, 1, 5)
          }
          if (b.field === 'storm') {
            c.fillStyle = '#eee185'
            for (let j = 0; j < 9; j++) c.fillRect(x + 12 - (j % 5), y + 6 + j, 3, 1)
          }
          if (b.wet) {
            c.fillStyle = '#60cdff'
            c.fillRect(x + 20, y + 3, 2, 3)
          }
          if (b.latched && b.threshold) {
            c.fillStyle = '#7ceeb8'
            c.fillRect(x + 10, y + 10, 4, 3)
          }
        }
        light.refresh()
        actors.refresh()
        camera.setBounds(0, 0, width, height)
        camera.centerOn(p.x * tile + 12, p.y * tile + 12)
        for (const e of events.filter((e) =>
          ['damage', 'ignite', 'take', 'gate', 'quench'].includes(e.kind),
        )) {
          const b = w.bodies.find((b) => b.id === e.subject)
          if (!b) continue
          const t = this.add
            .text(
              12 + b.x * 24,
              b.y * 24,
              e.kind === 'damage'
                ? '−' + e.text.match(/loses (\d+)/)?.[1]
                : e.kind === 'ignite'
                  ? 'Fire'
                  : e.kind === 'take'
                    ? '+'
                    : e.kind,
              {
                fontFamily: 'monospace',
                fontStyle: 'bold',
                fontSize: '9px',
                color: '#ffe8af',
                stroke: '#1b122a',
                strokeThickness: 3,
              },
            )
            .setOrigin(0.5, 1)
          this.tweens.add({
            targets: t,
            y: t.y - 14,
            alpha: 0,
            duration: 930,
            onComplete: () => t.destroy(),
          })
        }
      }
      update = draw
      draw([])
      zoom = () => {
        close = !close
        camera.setZoom(close ? 1.6 : 1)
        draw([])
      }
      this.events.on('update', (ms: number) => {
        const step = Math.floor(ms / 115)
        if (step === frame) return
        frame = step
        const { world: w, selection, path } = view(),
          p = hero(w)
        const c = marks.context
        c.clearRect(0, 0, width, height)
        const bracket = (q: Point, color: string) => {
          c.fillStyle = color
          for (const i of [0, 1])
            for (const j of [0, 1]) {
              const x = q.x * 24 + 23 * i,
                y = q.y * 24 + 23 * j
              c.fillRect(x - 5 * i, y, 6, 1)
              c.fillRect(x, y - 5 * j, 1, 6)
            }
        }
        bracket(selection, '#f4cd80')
        if (mouse) bracket(mouse, '#ffffff9c')
        for (const q of path) {
          c.fillStyle = '#fff4b2a0'
          c.fillRect(q.x * 24 + 11, q.y * 24 + 11, 2, 2)
        }
        const a = p.x * 24 + 12,
          b = p.y * 24 + (step % 10 < 5 ? -4 : -3)
        c.fillStyle = '#eddaff'
        c.fillRect(a - 3, b, 7, 1)
        c.fillRect(a - 2, b + 1, 5, 1)
        c.fillRect(a - 1, b + 2, 3, 1)
        for (const e of w.bodies.filter(here)) {
          const x = e.x * 24 + 12,
            y = e.y * 24 + 6
          if (e.burn) {
            const k = e.blue ? '#78ceff' : '#ffad2b'
            glow(c, x, y, 12 + (step % 3), k + 'a0')
            for (let i = 0; i < 6; i++) {
              const v = (step + i * 7) % 15
              c.fillStyle = v > 8 ? k : '#fff49b'
              c.fillRect(x - 5 + ((i * 5 + (v % 3)) % 11), y + 3 - v, 1, v < 6 ? 4 : 1)
            }
          }
          if (e.relic) {
            glow(c, x, y, 10 + (step % 6), '#6fffff80')
            c.fillStyle = '#fffee7'
            c.fillRect(x + 7 - (step % 13), y - 5, 1, 1)
          }
          if ((e.bound ?? -1) >= w.turn) {
            c.strokeStyle = '#bb74fc'
            c.strokeRect(x - 10.5, y - 4.5, 21, 21)
          }
        }
        marks.refresh()
      })
    }
  }
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    width,
    height,
    parent: 'map',
    pixelArt: true,
    transparent: true,
    banner: false,
    scene: Vault,
    audio: { noAudio: true },
    fps: { target: 30 },
  })
  return { redraw: (events: Event[] = []) => update(events), zoom: () => zoom(), game }
}
