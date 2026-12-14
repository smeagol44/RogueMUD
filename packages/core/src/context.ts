import type { World, Trace, Event, Body } from './model.ts'
export function context(w: World) {
  const events: Event[] = [],
    trace: Trace[] = []
  const ctx = {
    w,
    events,
    trace,
    wave: 0,
    log(stage: string, detail: string, subject?: number, node?: number, cause?: string) {
      trace.push({ turn: w.turn, stage, detail, subject, node, cause })
    },
    emit(kind: string, b: Body, text: string, parent?: string, quiet = false) {
      const id = w.turn + '.' + (events.length + 1)
      events.push({ id, turn: w.turn, kind, text, subject: b.id, parent, wave: ctx.wave, quiet })
      ctx.log(kind, id + (ctx.wave ? ' [wave ' + ctx.wave + '] ' : ' ') + text, b.id, undefined, parent)
      return id
    },
    learn(text: string, source = 'Observation', rumor = false, reliability?: string) {
      if (!w.book.some((e) => e.text === text)) {
        w.book.push({ turn: w.turn, text, source, reliability, confidence: rumor ? 'rumor' : 'witness' })
        if (w.book.length > 100) w.book.shift()
      }
    },
  }
  return ctx
}
export type Context = ReturnType<typeof context>
