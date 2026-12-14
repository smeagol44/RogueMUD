import {
  compile,
  filters,
  parameters,
  spliceGraph,
} from '../../../../packages/core/src/arcane/compiler.ts'
import {
  signature,
  type Graph,
  type Op,
  type Trigger,
} from '../../../../packages/core/src/arcane/types.ts'
import { examples } from '../../../../packages/content/examples.ts'
import { canSense } from '../../../../packages/core/src/arcane/resolve.ts'
import type { World } from '../../../../packages/core/src/model.ts'
import { el, btn, esc, html, on, open, close } from './ui.ts'
import './editor.css'
const explanations: Record<Op, string> = {
  Event: 'The signal that woke this seal. Requires a trigger.',
  Subject: 'The visible body that caused the event.',
  Remember: 'Write a body reference after this pulse.',
  Previous: 'Read a stored reference, using the input on the first pulse.',
  Same: 'Test whether both references are the same body.',
  Self: 'The caster.',
  Target: 'The chosen body within seven steps and line of sight.',
  Region: 'A diamond around an entity. Set its radius in tiles.',
  Select: 'Up to 16 visible bodies, nearest first.',
  Filter: 'Keep matching bodies.',
  First: 'Take the first match. An empty set fizzles.',
  Merge: 'Combine two sets without duplicates.',
  Read: 'Stored heat above ambient.',
  Limit: 'Cap the heat request.',
  Split: 'Divide heat into equal shares, rounding down.',
  Compare: 'True at or above the threshold.',
  Gate: 'Pass heat only if the first input is true.',
  Direction: 'Cardinal direction from the first body to the second.',
  Force: 'Choose a strength from 1 to 12.',
  Transfer: 'Source, destination and heat. Up to 120 per transfer.',
  Impulse: 'Move a body along a direction if force overcomes mass.',
  Observe: 'Ring if true. Report silence otherwise.',
  Bind: 'Root the target for up to three turns.',
  Recall: 'Read a scalar cell from the last pulse.',
  Count: 'Add one, capped at 999.',
  Store: 'Store a scalar in a cell after the pulse.',
  Changed: 'Report a change since the previous pulse. Uses a truth cell.',
}
const value = (id: string) => (el(id) as HTMLSelectElement).value
export function editor(
  draft: Graph,
  name: string,
  w: World,
  target: number,
  save: (g: Graph, n: string) => void,
  cast: (id: number, t?: Trigger, delay?: number) => void,
) {
  let graph = structuredClone(draft),
    active = graph.nodes.at(-1)?.id ?? 0
  const library: Record<string, Graph> = JSON.parse(localStorage.getItem('vault.macros') || '{}')
  const targets = w.bodies.filter((b) => canSense(w, b))
  open(
    'Arcane workshop',
    `<div class="tools buttons"><select aria-label="Pattern" id="patterns"><option value="">Load pattern…</option>${Object.keys(
      examples,
    )
      .map((k) => '<option>' + k + '</option>')
      .join('')}</select>${btn('blank', 'Clear')}<select aria-label="Operation" id="op">${Object.keys(
      signature,
    )
      .map((k) => '<option>' + k + '</option>')
      .join(
        '',
      )}</select>${btn('add', 'Rune', 'Plus')}${btn('arrange', 'Arrange', 'Move')}${btn('copy', 'Copy')}${btn('paste', 'Paste')}</div>
 <div class="work"><div id="scroll"><div id="board"><svg id="wires"></svg><div id="nodes"></div></div></div><div id="properties"></div></div>
 <div class="buttons tools"><input id="name" aria-label="Inscription name" maxlength="32" value="${esc(name)}">${btn('keep', 'Equip', 'Check')}${btn('macro', 'Save fragment')}<select id="fragments" aria-label="Insert fragment"></select></div>
 <div id="diagnostic" role="status"></div>
 <div class="buttons"><select id="target" aria-label="Cast target">${targets.map((b) => `<option value="${b.id}" ${b.id === target ? 'selected' : ''}>${b.name} (${b.x}, ${b.y})</option>`).join('')}</select>
 <select id="trigger" aria-label="Trigger"><option value="">Cast now</option><option value="pulse">Each turn</option><option value="delay">After delay</option><option value="enter">Undead enters radius 2</option><option value="fire">On ignition</option><option value="change">Burn state changes</option></select>
 <input hidden id="delay" title="Delay" type="number" min="1" max="8" value="2">
 ${btn('run', 'Execute', 'Play', 'primary')}</div><small id="hint"></small>`,
    'workshop',
  )
  const feedback = (s: string) => {
    el('diagnostic').textContent = s
  }
  function check() {
    const { program, errors } = compile(graph)
    const needsEvent = graph.nodes.some((n) => n.op === 'Event') && !value('trigger')
    feedback(
      needsEvent
        ? 'Event needs a seal trigger. Choose one below.'
        : program
          ? `Valid · ${program.ops} / 32 operations · ${program.capacity} focus · ${program.warnings.join(' · ') || 'outputs connected'}`
          : errors.join(' · '),
    )
    ;(el('run') as HTMLButtonElement).disabled = !program || needsEvent
    ;(el('keep') as HTMLButtonElement).disabled = !program
  }
  function layout() {
    graph.nodes.forEach((n, i) => {
      const r = Math.floor(i / 3)
      n.x = 22 + (r % 2 ? 2 - (i % 3) : i % 3) * 210
      n.y = 25 + r * 122
    })
  }
  function wires() {
    const paths: string[] = []
    for (const n of graph.nodes)
      n.inputs.forEach((id, i) => {
        const s = graph.nodes.find((o) => o.id === id)
        if (!s) return
        const x = s.x! + 78,
          y = s.y! + 75,
          X = n.x! + (156 * (i + 1)) / (n.inputs.length + 1),
          Y = n.y!
        const color =
          signature[s.op][1] !== signature[n.op][0][i]
            ? '#fc887a'
            : n.id === active || s.id === active
              ? '#d6b1ff'
              : '#8670ab'
        const route =
          Y > y
            ? `C${x} ${y + 34},${X} ${Y - 34},${X} ${Y}`
            : `V${y + 14 + i * 3} H${(x + X) / 2} V${Y - 12 - i * 3} H${X} V${Y}`
        paths.push(
          `<path d="M${x} ${y} ${route}" fill="none" stroke="${color}" stroke-width="2"/><circle cx="${X}" cy="${Y}" r="4" fill="${color}"/>`,
        )
      })
    html('wires', paths.join(''))
  }
  function draw() {
    if (graph.nodes.some((n) => !Number.isFinite(n.x) || !Number.isFinite(n.y))) layout()
    const board = el('board')
    board.style.width = Math.max(632, ...graph.nodes.map((n) => n.x! + 186)) + 'px'
    board.style.height = Math.max(370, ...graph.nodes.map((n) => n.y! + 100)) + 'px'
    html(
      'nodes',
      graph.nodes
        .map(
          (n) =>
            `<button class="node ${active === n.id ? 'active' : ''}" id="node${n.id}" style="left:${n.x}px;top:${n.y}px"><small>${n.inputs.map((i) => (i ? '#' + i : '?')).join(' · ') || 'Origin'}</small><b>${n.id} · ${n.op} ${n.value === undefined ? '' : n.op === 'Filter' ? '' : n.value}</b><small>${signature[n.op][1]} ${n.op === 'Filter' ? filters[n.value!] : ''}</small></button>`,
        )
        .join(''),
    )
    for (const n of graph.nodes) {
      const node = el('node' + n.id)
      node.onpointerdown = (e) => {
        node.setPointerCapture(e.pointerId)
        const dx = n.x! - e.clientX,
          dy = n.y! - e.clientY
        node.onpointermove = (p) => {
          n.x = Math.max(12, Math.min(3000, p.clientX + dx))
          n.y = Math.max(15, Math.min(3200, p.clientY + dy))
          node.style.left = n.x + 'px'
          node.style.top = n.y + 'px'
          wires()
        }
        node.onpointerup = () => {
          node.onpointermove = null
          active = n.id
          draw()
        }
      }
      node.onclick = (e) => {
        if (e.detail === 0) {
          active = n.id
          draw()
        }
      }
    }
    wires()
    properties()
    check()
  }
  function properties() {
    const n = graph.nodes.find((o) => o.id === active)
    if (!n) {
      html('properties', 'Add a rune, then select its inputs here.')
      return
    }
    const [ports, out] = signature[n.op],
      range = parameters[n.op]
    html(
      'properties',
      `<h3>#${n.id} ${n.op}</h3><p>${explanations[n.op]}</p>
 ${ports
   .map(
     (p, i) =>
       `<label>${i + 1} · ${p}<select id="port${i}"><option value="0">Disconnect</option>${graph.nodes
         .filter((o) => o.id !== n.id)
         .map(
           (o) =>
             `<option value="${o.id}" ${n.inputs[i] === o.id ? 'selected' : ''}>${signature[o.op][1] === p ? '' : '× '}#${o.id} ${o.op}</option>`,
         )
         .join('')}</select></label>`,
   )
   .join('')}
 ${range ? `<label>Parameter ${n.op === 'Filter' ? '<select id="param">' + filters.map((s, i) => `<option value="${i}" ${n.value === i ? 'selected' : ''}>${s}</option>`).join('') + '</select>' : `<input type="number" id="param" min="${range[0]}" max="${range[1]}" value="${n.value}">`}</label>` : ''}
 <p>Output · ${out}</p>${btn('remove', 'Delete rune', 'Trash2')}`,
    )
    ports.forEach((_, i) => {
      el('port' + i).onchange = () => {
        n.inputs[i] = Number(value('port' + i))
        draw()
      }
    })
    if (range)
      el('param').onchange = () => {
        n.value = Number(value('param'))
        draw()
      }
    on('remove', () => {
      graph.nodes = graph.nodes.filter((o) => o !== n)
      graph.nodes.forEach((o) => (o.inputs = o.inputs.map((i) => (i === n.id ? 0 : i))))
      active = graph.nodes.at(-1)?.id ?? 0
      draw()
    })
  }
  function fragments() {
    html(
      'fragments',
      '<option value="">Insert fragment…</option>' +
        Object.keys(library)
          .map((k) => '<option>' + esc(k) + '</option>')
          .join(''),
    )
  }
  function update() {
    save(structuredClone(graph), value('name').trim() || 'Untitled')
  }
  on('keep', () => {
    update()
    close()
  })
  on('run', () => {
    const t = value('trigger') as Trigger | ''
    update()
    close()
    cast(Number(value('target')), t || undefined, Number(value('delay')))
  })
  el('trigger').onchange = () => {
    check()
    el('delay').hidden = value('trigger') !== 'delay'
    el('hint').textContent = value('trigger')
      ? 'Seals last up to eight turns. One focus to set, one upkeep per turn plus effects.'
      : ''
  }
  on('add', () => {
    if (graph.nodes.length >= 48) {
      feedback('Rune limit reached')
      return
    }
    const op = value('op') as Op
    active = Math.max(0, ...graph.nodes.map((n) => n.id)) + 1
    graph.nodes.push({
      id: active,
      op,
      inputs: signature[op][0].map(() => 0),
      value: parameters[op]?.[2],
    })
    draw()
    el('node' + active).scrollIntoView({ block: 'nearest' })
  })
  on('arrange', () => {
    layout()
    draw()
  })
  on('blank', () => {
    graph = { version: 1, nodes: [] }
    ;(el('name') as HTMLInputElement).value = 'Untitled'
    draw()
  })
  el('patterns').onchange = () => {
    const k = value('patterns') as keyof typeof examples
    if (!k) return
    graph = structuredClone(examples[k])
    ;(el('trigger') as HTMLSelectElement).value = graph.nodes.some((n) => n.op === 'Event')
      ? 'enter'
      : ''
    el('trigger').dispatchEvent(new Event('change'))
    active = graph.nodes.at(-1)!.id
    ;(el('name') as HTMLInputElement).value = k
    draw()
    ;(el('patterns') as HTMLSelectElement).value = ''
  }
  on('macro', () => {
    const key = value('name').trim()
    if (!key || key === '__proto__' || !graph.nodes.length) return feedback('Name a non-empty fragment.')
    library[key] = structuredClone(graph)
    try {
      localStorage.setItem('vault.macros', JSON.stringify(library))
      fragments()
      feedback('Saved. Insertion expands every rune at full cost.')
    } catch {
      feedback('Local storage unavailable.')
    }
  })
  el('fragments').onchange = () => {
    const g = library[value('fragments')]
    if (!g) return
    try {
      graph = spliceGraph(graph, g)
      layout()
      draw()
      fragments()
    } catch {
      feedback('Expansion exceeds 48 runes.')
    }
  }
  el('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(graph))
      feedback('Copied graph.')
    } catch {
      window.prompt('Copy this inscription', JSON.stringify(graph))
    }
  }
  el('paste').onclick = async () => {
    let text: string
    try {
      text = await navigator.clipboard.readText()
    } catch {
      text = window.prompt('Paste a graph') || ''
    }
    try {
      const g = JSON.parse(text)
      if (!compile(g).program) throw Error()
      graph = g
      active = graph.nodes[0].id
      layout()
      draw()
    } catch {
      feedback('Paste a valid v1 graph.')
    }
  }
  fragments()
  draw()
}
