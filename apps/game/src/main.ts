import { offer } from '../../../packages/core/src/witnesses.ts'
import { places, treasures, gifts, type Gift } from '../../../packages/content/depths.ts'
import '@fontsource/cinzel/latin-700.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import './interface/style.css'
import { mount } from './phaser/map.ts'
import { pathTo, start } from './application/game.ts'
import { svg, btn, key, el, html, on, pic, esc, open, close, toast, modal } from './interface/ui.ts'
import { editor } from './interface/editor.ts'
import {
  hero,
  at,
  byId,
  point,
  dist,
  inventory,
  temp,
  maxFocus,
  add,
  blocked,
  region,
  weight,
  type Point,
  type Intent,
  type Body,
  type Event,
} from '../../../packages/core/src/model.ts'
import { options, applyLabel } from '../../../packages/core/src/actions.ts'
import { canSense } from '../../../packages/core/src/arcane/resolve.ts'
import { examples } from '../../../packages/content/examples.ts'
import type { Graph } from '../../../packages/core/src/arcane/types.ts'
const game = start()
let selected = game.world.turn ? hero(game.world).id : 4,
  hoverPath: Point[] = [],
  walking = 0,
  sound = false,
  zoomed = false
let graph: Graph = structuredClone(examples['Heat conduit']),
  graphName = 'Heat conduit'
try {
  const draft = localStorage.getItem('vault.graph')
  if (draft) {
    const d = JSON.parse(draft)
    graph = d.graph
    graphName = d.name
  }
} catch {}
let ctx: AudioContext | undefined
function tone(freq = 340) {
  if (!sound) return
  ctx ??= new AudioContext()
  const a = ctx.createOscillator(),
    g = ctx.createGain()
  a.type = 'triangle'
  a.frequency.value = freq
  g.gain.value = 0.08
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18)
  a.connect(g).connect(ctx.destination)
  a.start()
  a.stop(ctx.currentTime + 0.19)
}
function target() {
  return byId(game.world, selected) ?? hero(game.world)
}
const pos = () => (target().held ? point(hero(game.world)) : point(target()))
function choose(b: Body) {
  selected = b.id
  hoverPath = []
  tone(430)
  render()
}
function stop() {
  clearTimeout(walking)
  hoverPath = []
}
function move(dx: number, dy: number) {
  const w = game.world,
    p = hero(w),
    dest = add(p, { x: dx, y: dy }),
    b = at(w, dest).find((b) => b.solid)
  if (b) {
    choose(b)
    if (b.actor === 'undead') dispatch({ type: 'strike', target: b.id })
    else toast(b.name + ' selected · choose an action')
    return
  }
  dispatch({ type: 'move', dx, dy })
}
function walk(dest: Point, keep?: number) {
  stop()
  const step = () => {
    const w = game.world,
      p = hero(w),
      path = pathTo(w, dest)
    if (!path.length || w.status !== 'playing') return
    const { x, y } = path[0]
    if (at(w, path[0]).some((b) => b.burn)) {
      toast('Auto-walk stopped at fire.')
      return
    }
    const result = dispatch({ type: 'move', dx: x - p.x, dy: y - p.y })
    if (keep) {
      selected = keep
      render()
    }
    if (
      !result.rejection &&
      !result.events.some((e) => e.kind === 'damage' || e.kind === 'ignite') &&
      !region(game.world, hero(game.world), 5).some((b) => b.actor === 'undead')
    )
      walking = window.setTimeout(step, 105)
  }
  step()
}
function click(q: Point) {
  stop()
  const w = game.world,
    list = at(w, q)
  if (list.length) {
    choose(list[(list.findIndex((b) => b.id === selected) + 1) % list.length])
    return
  }
  if (!blocked(w, q)) walk(q)
}
function hover(q: Point | null) {
  const w = game.world,
    t = el('tooltip'),
    b = q ? at(w, q).at(-1) : undefined
  t.style.display = b ? 'block' : 'none'
  if (b && q) {
    t.textContent = b.name
    t.style.left = Math.min(86, Math.max(14, ((q.x + 0.5) / 21) * 100)) + '%'
    t.style.top = (q.y / 13) * 100 + '%'
    if (zoomed) {
      t.style.left = '50%'
      t.style.top = '12%'
    }
  }
  hoverPath = q && !b && !blocked(w, q) ? pathTo(w, q) : []
}
const map = mount(
  () => ({ world: game.world, target: target(), selection: pos(), path: hoverPath }),
  click,
  hover,
)
function dispatch(i: Intent) {
  const r = game.command(i)
  if (r.rejection) {
    toast(r.rejection)
    return r
  }
  tone(r.events.some((e) => e.kind === 'damage') ? 105 : i.type === 'cast' ? 610 : 205)
  const w = game.world,
    p = hero(w)
  if (i.type === 'descend') selected = p.id
  if (i.type === 'move') {
    const near =
      at(w, p).find((b) => b !== p && b.portable) ?? region(w, p, 1).find((b) => b.actor === 'undead')
    selected = near?.id ?? p.id
  }
  if (!byId(w, selected)) selected = p.id
  hoverPath = []
  hover(null)
  render(r.events)
  if (game.warning) toast('Unable to save automatically. Export your run.')
  if (w.status !== 'playing' && i.type !== 'note' && i.type !== 'judge') finish()
  return r
}
function nav() {
  html(
    'nav',
    btn('runes', 'Arcane ' + key('R'), 'Orbit', 'arc') +
      btn('journal', 'Journal ' + key('J'), 'BookOpen') +
      '<span class="divider"></span>' +
      btn('audio', '', sound ? 'Volume2' : 'VolumeX', 'plain', sound ? 'Mute' : 'Enable sound') +
      btn('guide', '', 'HelpCircle', 'plain', 'How to play') +
      btn('settings', '', 'Settings', 'plain', 'Run settings'),
  )
  on('audio', () => {
    sound = !sound
    tone()
    nav()
  })
  on('settings', settings)
  on('guide', guide)
  on('journal', journal)
  on('runes', arcane)
}
function stats() {
  const w = game.world,
    p = hero(w),
    has = inventory(w).some((b) => b.relic)
  html(
    'stats',
    `<div class="player"><div class="portrait">${pic('hero')}</div><div class="meters"><div class="row"><h2>Delver</h2><span class="condition">${p.burn ? 'Burning' : p.wet ? 'Wet' : p.frozen ? 'Brittle' : w.vow === 'sworn' ? 'Sworn' : w.wrath ? 'Forsaken' : p.hp! < 9 ? 'Wounded' : 'Steady'}</span></div>${(
      [
        ['Heart', 'Health', p.hp!, p.max!],
        ['Sparkles', 'Focus', w.focus, maxFocus(w)],
      ] as const
    )
      .map(
        ([sym, label, n, max]) =>
          `<div class="meter ${sym}">${svg(sym)}<div class="rail"><i style="width:${(n / max) * 100}%"></i></div><span aria-label="${label}">${n}<em> / ${max}</em></span></div>`,
      )
      .join('')}</div></div>
 <div class="mission">${svg('Diamond')}<div><h4>Objective</h4>${has ? 'Return to the white stair.' : 'Recover the <strong>' + treasures[w.depth ?? 0] + '</strong> and escape through the ' + (w.depth ? 'white' : 'western') + ' stair.'}</div></div>`,
  )
}
function pack() {
  const w = game.world,
    items = inventory(w)
  html(
    'pack',
    `<div class="row"><h3>${svg('Backpack')}Inventory</h3><span class="count">${items.length} / 10</span></div>
 <div class="slots">${items.map((i) => `<button title="${i.name}" aria-label="${i.name}" class="slot ${i === target() ? 'chosen' : ''}" id="item${i.id}">${pic(i.form)}</button>`).join('')}${'<div class="slot vacant"></div>'.repeat(Math.max(0, 5 - items.length))}</div>`,
  )
  items.forEach((i) => on('item' + i.id, () => itemView(i)))
}
function itemView(i: Body) {
  const w = game.world,
    b = target(),
    p = hero(w)
  const recipient = i.payload === 'food' ? p : b
  const can = options(w, p, recipient).includes('apply')
  open(
    i.name,
    `<div class="itemdesc">${pic(i.form)}<div>${properties(i)}<p>${i.edge ? 'Best edge automatically adds ' + i.edge + ' damage on strike.' : i.vessel && !i.payload ? 'Empty · refill beside a spring.' : i.payload === 'food' ? 'Eat for vitality or drop it and try roasting it.' : i.relic ? 'Carry this to the return stair.' : i.payload === 'ash' ? 'Scatters a ward against the dead.' : 'Select a target on the map before using this.'}</p></div></div>
 <p>${i.history.join(' · ')}</p><div class="buttons">${i.payload && can ? btn('use', applyLabel(i) + ' · ' + recipient.name, 'Hand', 'primary') : ''}${btn('drop', 'Drop', 'ArrowDownToLine')}</div>`,
  )
  on('drop', () => {
    close()
    selected = i.id
    dispatch({ type: 'drop', target: i.id })
  })
  if (el('use'))
    on('use', () => {
      close()
      dispatch({ type: 'apply', target: recipient.id, item: i.id })
    })
}
function properties(b: Body) {
  return `<div class="tags"><span>${b.mat}</span><span>Mass ${b.mass}</span><span>${temp(b)}° · ${b.heat} heat</span>${b.frozen ? '<span>Frozen</span>' : ''}${b.oil ? '<span>Oiled</span>' : ''}${b.wet ? '<span>Wet ' + b.wet + '</span>' : ''}${b.burn ? '<span>Burning</span>' : ''}</div>`
}
function inspect() {
  const b = target(),
    w = game.world,
    p = hero(w),
    d = dist(b, p),
    opts = options(w, p, b)
  const labels = {
    talk: 'Talk',
    trade: 'Barter',
    take: 'Take',
    push: 'Push',
    strike: 'Strike',
    read: 'Read',
    fill: 'Refill',
    pray: 'Pray',
    light: 'Kindle',
    drop: 'Drop',
    apply: 'Use item',
  }
  const tip = b.service
    ? b.served
      ? 'Trade completed.'
      : offer(w, b).text
    : b === p
      ? 'Select an object to inspect it or choose a target for your runes.'
      : b.field === 'storm'
        ? 'Conducts through wet bodies and iron on every fourth occupied turn or at 30 heat.'
        : b.field === 'rime'
          ? 'Wet bodies freeze here. Impact shatters ice.'
          : b.threshold
            ? 'Load ' + b.threshold + ' mass to lift the gate.'
            : b.latched
              ? 'The latch is open.'
              : b.burn
                ? 'Burning · ' + b.fuel + ' fuel left.'
                : b.actor
                  ? 'Undead · ' + b.hp + ' / ' + b.max + ' HP · ' + b.power + ' power'
                  : b.relic
                    ? 'Take the relic back to the white stair.'
                    : b.channel
                      ? 'A plate controls this oak gate.'
                      : b.form === 'tablet'
                        ? 'Read nearby to collect clues.'
                        : b.sacred
                          ? 'Pray for focus. Quenching fire risks wrath.'
                          : b.mat === 'water'
                            ? 'Step in to cool down. Refill an empty pail here.'
                            : b.form === 'stairs'
                              ? 'Leave with the relic.'
                              : b.fuel
                                ? 'Fuel ' + b.fuel + ' · combustible.'
                                : b.movable
                                  ? 'An impulse can shift this.'
                                  : 'Fixed in place.'
  html(
    'inspect',
    `<div class="row"><h3>${svg('ScanEye')}Inspect</h3><span class="count">${b.x}, ${b.y}</span></div>
 <div class="subject">${pic(b.form)}<div><b>${b.name}</b>${properties(b)}</div></div>
 <p>${tip}</p>
 <div class="buttons">${opts
   .filter((v) => v !== 'apply')
   .map((v) => btn(v, labels[v], v === 'strike' ? 'Swords' : 'Hand'))
   .join(
     '',
   )}${b !== p && d > 1 ? btn('approach', 'Approach', 'Footprints') : ''}${b === p ? btn('wait', 'Wait ' + key('Space'), 'Hourglass') + btn('look', 'Details', 'Eye') : btn('look', 'Details', 'Eye')}</div>`,
  )
  opts.filter((v) => v !== 'apply').forEach((v) => on(v, () => dispatch({ type: v, target: b.id })))
  if (el('wait')) on('wait', () => dispatch({ type: 'wait' }))
  if (el('approach'))
    on('approach', () => {
      const paths = Object.values([
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 },
      ])
        .map((q) => pathTo(w, add(b, q)))
        .filter((path) => path.length)
        .sort((a, b) => a.length - b.length)
      if (!paths.length) {
        toast('No open route.')
        return
      }
      walk(paths[0].at(-1)!, b.id)
    })
  on('look', () =>
    open(
      b.name,
      `<div class="itemdesc">${pic(b.form)}<div>${properties(b)}<p>${tip}</p></div></div><p>Mass with contents ${weight(w, b)} · Thermal capacity ${b.capacity} · Fuel ${b.fuel}</p><p>${b.hp ? 'Health ' + b.hp + ' / ' + b.max + ' · ' : ''}${b.movable ? 'Movable' : 'Anchored'} · ${canSense(w, b) ? 'Within rune sight' : 'Outside rune sight'}</p><p>${b.history.join(' · ')}</p>`,
    ),
  )
}
function magic() {
  const w = game.world,
    b = target()
  html(
    'magic',
    `<div class="row"><h3>${svg('Orbit')}Inscription</h3>${btn('edit', 'Edit', 'Feather', 'text')}</div>
 <div class="spell">${svg('Hexagon')}<div><b>${esc(graphName)}</b><small>${graph.nodes.length} runes · ${w.wards.length} active seals</small></div></div>
 ${btn('cast', 'Cast on ' + b.name + ' ' + key('C'), 'Sparkles', 'primary')}`,
  )
  on('cast', quick)
  on('edit', arcane)
}
function log(full = false) {
  const events = game.events
  const rows = events.map((e) => [e.turn, e.text, e.kind] as const)
  if (!game.world.depth && events.length < 180)
    rows.unshift(
      [0, 'You descend into the Cinder Vault.', 'entry'],
      [0, 'Two braziers burn. A locked gate divides the ruin.', 'hint'],
    )
  return (full ? rows : rows.slice(-4))
    .map(
      ([turn, text, kind]) =>
        `<div class="entry ${kind}"><time>${String(turn).padStart(3, '0')}</time><i></i><span>${esc(text)}</span></div>`,
    )
    .join('')
}
function render(events: Event[] = []) {
  const w = game.world
  html('location', svg('Castle') + places[w.depth ?? 0])
  html(
    'top',
    `<span class="turn">${svg('Hourglass')}Turn ${String(w.turn).padStart(3, '0')}</span>` +
      btn('zoom', '', zoomed ? 'ZoomOut' : 'ZoomIn', 'plain', 'Toggle zoom'),
  )
  on('zoom', () => {
    map.zoom()
    zoomed = !zoomed
    render()
  })
  html(
    'keys',
    `<span>${key('W A S D')} Move</span><span>${svg('MousePointer2')} Walk / inspect</span><span>${key('E')} Interact</span><span>${key('Space')} Wait</span>`,
  )
  html(
    'touch',
    btn('west', '', 'ChevronLeft', '', 'Move west') +
      btn('north', '', 'ChevronUp', '', 'Move north') +
      btn('south', '', 'ChevronDown', '', 'Move south') +
      btn('east', '', 'ChevronRight', '', 'Move east') +
      btn('act', 'Act') +
      btn('pass', 'Wait'),
  )
  on('west', () => move(-1, 0))
  on('east', () => move(1, 0))
  on('north', () => move(0, -1))
  on('south', () => move(0, 1))
  on('act', interact)
  on('pass', () => dispatch({ type: 'wait' }))
  html('chronTitle', svg('ScrollText') + 'Chronicle')
  html('expand', svg('Maximize2'))
  on('expand', () => {
    open('Chronicle', log(true))
    el('body').scrollTop = el('body').scrollHeight
  })
  html('log', log())
  el('log').scrollTop = el('log').scrollHeight
  stats()
  pack()
  inspect()
  magic()
  map.redraw(events)
}
function quick() {
  if (graph.nodes.some((n) => n.op === 'Event')) {
    arcane()
    return
  }
  if (target() === hero(game.world) && graph.nodes.some((n) => n.op === 'Transfer')) {
    open(
      'Heat yourself?',
      '<p>Transferring heat to yourself can cause injury. Choose another target on the map to redirect it.</p>' +
        btn('confirm', 'Cast anyway', 'Flame'),
    )
    on('confirm', () => {
      close()
      dispatch({ type: 'cast', target: target().id, graph })
    })
    return
  }
  dispatch({ type: 'cast', target: target().id, graph })
}
function arcane() {
  stop()
  editor(
    graph,
    graphName,
    game.world,
    target().id,
    (g, name) => {
      graph = g
      graphName = name
      try {
        localStorage.setItem('vault.graph', JSON.stringify({ graph, name }))
      } catch {}
      magic()
    },
    (target, trigger, delay) => {
      selected = target
      dispatch({ type: 'cast', target, graph, trigger, delay })
    },
  )
}
function journal() {
  stop()
  const w = game.world
  open(
    'Field journal',
    `<p>${w.book.length ? 'Evidence and predictions in this run.' : 'No evidence yet. Read the carved tablet northwest of the stair or try lighting a material.'}</p>
 <form id="note"><input maxlength="160" required id="idea" placeholder="My hypothesis"><input maxlength="160" required id="prediction" placeholder="What I expect to happen"><button class="primary">Record</button></form>
 ${w.book
   .map(
     (e, i) =>
       `<article><small>Turn ${e.turn} · ${esc(e.source)} · ${e.confidence}${e.reliability ? ' · ' + esc(e.reliability) : ''}</small><p>${esc(e.text)}</p>${e.prediction ? `<p>Prediction · ${esc(e.prediction)}</p><div class="buttons">${btn('yes' + i, 'Supported', 'Check')}${btn('no' + i, 'Disputed', 'X')}</div>` : ''}</article>`,
   )
   .reverse()
   .join('')}`,
  )
  el('note').onsubmit = (e) => {
    e.preventDefault()
    dispatch({
      type: 'note',
      idea: (el('idea') as HTMLInputElement).value,
      prediction: (el('prediction') as HTMLInputElement).value,
    })
    journal()
  }
  w.book.forEach((_, index) => {
    if (el('yes' + index))
      for (const result of ['supported', 'disputed'] as const)
        on((result === 'supported' ? 'yes' : 'no') + index, () => {
          dispatch({ type: 'judge', index, result })
          journal()
        })
  })
}
function guide() {
  open(
    'How to play',
    `<h3>Escape the vault</h3>
 <p>Take the green jewel in the eastern crypt and return to the white stair in the west. Death ends your run. Each move, strike or cast gives the dead a turn. After escaping, choose a gift to carry into two deeper, procedurally generated dungeons.</p>
 <p>Use WASD or arrows. Click empty ground to walk. Click an object to inspect it, then choose an action. Click again to cycle a stack. Approach stops if danger is near. Press E for an adjacent action, Space to wait and regain focus. Walk into enemies to strike.</p>
 <p>On the deeper floors, speak to travelers. They trade for spare bone or ash. Check their claims against your observations. Yellow bolts mark conductive pools. Pale ice marks rime pools.</p>
 <h3>Try an experiment</h3><p>Select the oak crate above you. Press C with Heat conduit equipped. Watch the oil and check the chronicle. Later, take ash and use it against the dead by selecting a guard and clicking the ash in your inventory.</p>
 <p>The brass plate responds to weight. Gates can also be broken or burned. Pails refill beside water. A blade adds damage automatically. Drop items to make them available to runes.</p>
 <h3>Arcane · R</h3><p>Connect typed runes using their numbered inputs. Heat conduit selects the nearest visible fire within seven steps, reads its heat and sends up to 68 to the target. No fire means no heat. A broken connection blocks casting. An unused output can hurt you.</p>
 <p>Try Threshold ward on a doorway. Choose the entry trigger to bind the first undead crossing into a two-step radius. Read carvings for clues. Try different seeds in Settings. Record predictions in your journal with J. Your run and current inscription save locally.</p>`,
  )
}
function reset(seed: string, deep = false) {
  stop()
  game.reset(seed.trim().slice(0, 48) || 'cinder')
  selected = 4
  close()
  if (deep) dispatch({ type: 'descend' })
  else render()
}
function finish() {
  const w = game.world
  open(
    w.status === 'won' ? 'You escaped' : 'The vault claims you',
    `<p>${w.status === 'won' ? (w.depth === 2 ? 'You recovered the final relic.' : 'The ' + treasures[w.depth ?? 0] + ' is yours.') : 'Your last moments are written in the chronicle.'} Turn ${w.turn} · ${esc(w.seed)}</p>${log()}${
      w.status === 'won' && (w.depth ?? 0) < 2
        ? `<article><h3>Descend to ${places[(w.depth ?? 0) + 1]}</h3><p>Keep your pack and journal. Regain 10 health and take a gift. Bound seals stay behind.</p><div class="buttons">${(
            Object.keys(gifts) as Gift[]
          )
            .filter((g) => !w.gifts?.includes(g))
            .map((g) => btn('gift' + g, gifts[g], 'Sparkles', 'arc'))
            .join('')}</div></article>`
        : ''
    }<article class="buttons">${btn('retry', 'Restart run', 'RefreshCw', 'primary')}${btn('new', 'New world', 'Compass')}${btn('review', 'Review', 'Eye')}</article>`,
  )
  for (const gift of Object.keys(gifts) as Gift[])
    if (el('gift' + gift))
      on('gift' + gift, () => {
        close()
        dispatch({ type: 'descend', gift })
      })
  on('retry', () => reset(w.seed))
  on('new', settings)
  on('review', close)
}
function settings() {
  stop()
  open(
    'Expedition',
    `<h3>World seed</h3><p>Starting again replaces the current autosave. Export it first to keep it.</p><div class="buttons"><input id="seed" maxlength="48" value="${esc(game.world.seed)}">${btn('restart', 'Start vault', 'RefreshCw', 'primary')}</div>
 <p>Start in the laboratory or skip to a seeded dungeon without a gift.</p><div class="buttons">${btn('delve', 'Start in Ossuary', 'Castle')}${game.world.status !== 'playing' ? btn('end', 'Run results') : ''}</div>
 <article><h3>Save & replay</h3><p>Your run saves automatically on this device.</p>
 <div class="buttons">${btn('export', 'Export', 'Download')}${btn('import', 'Import', 'Upload')}${btn('verify', 'Verify replay', 'Check')}</div><input hidden type="file" id="file" accept=".json"><p id="report"></p></article>
 <article><h3>Developer view</h3><p>Reveals hidden laws and raw state for this seed.</p>${btn('trace', 'Inspect trace', 'ScanEye')}</article>`,
  )
  if (el('end')) on('end', finish)
  on('delve', () => reset((el('seed') as HTMLInputElement).value, true))
  on('restart', () => reset((el('seed') as HTMLInputElement).value))
  on('verify', () => {
    try {
      el('report').textContent = 'Replay matches · ' + game.verify()
    } catch (e) {
      el('report').textContent = String(e)
    }
  })
  on('export', () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([game.exportRun()], { type: 'application/json' }))
    a.download = 'RogueMUD-turn-' + game.world.turn + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 500)
  })
  on('import', () => el('file').click())
  el('file').onchange = async () => {
    try {
      const f = (el('file') as HTMLInputElement).files?.[0]
      if (!f) return
      if (f.size > 8e6) throw Error('File exceeds 8 MB')
      game.restore(await f.text())
      selected = 1
      close()
      render()
    } catch (e) {
      el('report').textContent = String(e)
    }
  }
  on('trace', trace)
}
function trace() {
  open(
    'Developer trace',
    `<details><summary>Law pack</summary><pre>${esc(JSON.stringify(game.world.laws, null, 2))}</pre></details><details><summary>Selected body · ${target().name}</summary><pre>${esc(JSON.stringify(target(), null, 2))}</pre></details><details><summary>Active seals</summary><pre>${esc(JSON.stringify(game.world.wards, null, 2))}</pre></details><input id="filter" placeholder="Filter turn, entity, rule or node"><div id="entries"></div>`,
    'wide',
  )
  const update = () => {
    const query = (el('filter') as HTMLInputElement).value.toLowerCase()
    html(
      'entries',
      game.trace
        .map((t, i) => {
          const label = `T${t.turn} ${t.stage} ${t.subject ? 'entity ' + t.subject : ''} ${t.node ? 'node ' + t.node : ''} ${t.cause ? '← ' + t.cause : ''}`
          return (label + ' ' + t.detail).toLowerCase().includes(query)
            ? `<div class="trace" data-i="${i}"><strong>${label}</strong> ${esc(t.detail)}</div>`
            : ''
        })
        .join('') || 'No matching events in this session.',
    )
  }
  el('filter').oninput = update
  el('entries').onclick = (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.trace')
    if (!row) return
    const t = game.trace[Number(row.dataset.i)]
    if (t.subject && byId(game.world, t.subject)) {
      selected = t.subject
      close()
      render()
    }
  }
  update()
}
function interact() {
  const w = game.world,
    p = hero(w)
  for (const b of [target(), ...at(w, p), ...region(w, p, 1)]) {
    const v = options(w, p, b).find((v) => !['apply', 'light'].includes(v))
    if (v) {
      selected = b.id
      dispatch({ type: v, target: b.id })
      return
    }
  }
  toast('Nothing within reach.')
}
document.addEventListener('keydown', (e) => {
  if (modal.open || e.ctrlKey || e.metaKey || e.altKey) return
  const k = e.key.toLowerCase()
  if (e.repeat && !['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k))
    return
  const bindings: Record<string, () => void> = {
    w: () => move(0, -1),
    s: () => move(0, 1),
    a: () => move(-1, 0),
    d: () => move(1, 0),
    ' ': () => dispatch({ type: 'wait' }),
    r: arcane,
    c: quick,
    j: journal,
    e: interact,
    escape: () => choose(hero(game.world)),
    '?': guide,
  }
  const f =
    bindings[
      ({ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' } as Record<string, string>)[k] ??
        k
    ]
  if (f) {
    e.preventDefault()
    stop()
    f()
  }
})
document.addEventListener('pointerdown', stop, true)
nav()
render()
const warning = game.warning
if (warning) toast(warning)
if (game.world.status !== 'playing') finish()
