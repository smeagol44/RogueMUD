# RogueMUD 0.1.0 · implementation status

[Play the deployed build](https://smeagol44.github.io/RogueMUD/) · [Successful deployment of 872187f](https://github.com/smeagol44/RogueMUD/actions/runs/49210353437)

The Cinder Vault is a repeatable laboratory and a complete retrieval dungeon. After escaping, choose a gift to enter the generated Flooded Ossuary and Glass Reliquary. Settings offers a shortcut into the Ossuary. The same TypeScript simulation drives all three stages and the Node scenarios.

## Reproduce

Linux, Node 24.24.0 and npm 11.21.3. From a clean copy of the tracked files, `npm ci` and `npm run validate` exited 0. Strict type checking, **40 tests passed, zero failed**, and Vite production bundling all succeeded. `npm run dev -- --host 127.0.0.1` served the game. `npm run scenario -- cinder` exited 0 with [six verified wins](docs/vertical-slice.md). GitHub Actions repeated install, validation and publication successfully.

- [Headless suite](packages/core/tests) covers 100 identical WAITs with stable state and traces, malformed graphs, memory, trigger ordering, reaction caps, plate occupancy, ordinary and magical force, oath violations, equipment, journal, save/load and divergent replays.
- The causal test follows a nine-rune transfer into wood, burning oil and damage to an immobilized undead neighbor. The ordinary push test changes exposure without any rune. Six opening routes pass on each of three seeds. One complete three-stage campaign on cinder replays with identical state.
- 500 seeds × two deeper floors passed topology and initial occupancy checks. Six law families × 64 seeds produced distinguishable results against alternative parameters.
- `python tools/browser.py` with Playwright and a local Chromium executable exited 0 on the clean production build. Covered map selection, ignition, journal updates, refresh, graph type failure, construction of a force graph from scratch, opening the gate, winning, descending, export/import, replay verification, death and restart. Width checks at 390, 1024 and 1440 pixels supplement the main 1366 × 768 walkthrough. Chromium smoke tests are local, separate from the Node-only CI suite.
- On the public Pages URL, a fresh C cast reduced focus from 12 to 9, ignited oak, sent 58 heat to the oil and produced blue fire. Reset to turn zero afterwards.

## Roadmap audit

“Met” refers to the prototype acceptance target. Partial rows identify specific missing coverage or scope, including systems with working code.

| Cards | State | Evidence or gap |
| --- | --- | --- |
| 0.1–0.3 | Met | [Pillars](docs/design-pillars.md), [turn contract](docs/simulation-contract.md) and [lab](docs/arcane-laboratory.md) |
| 1.1–1.2, 1.4 | Met | Clean install, architecture test, isolated streams, golden sequence, immutable turn and replay |
| 1.3 | Partial | Stable body, seal, event and graph-local node IDs. No standalone global program or proposal identity. |
| 2.1–2.5 | Met for slice | Plain data, occupancy, shared verbs, bounded fire, pressure, oil, water, ash, charge and frozen impact |
| 3.1–3.5, 4.1–4.2 | Met for kernel | [Signatures, compiler, VM and examples](docs/arcane-language.md). Stored patterns are editor data. |
| 4.3, 5.3 | Partial | Searchable trace with nodes, effects, parents, waves, body differences and map selection. Missing node highlighting and persistent cross-turn causal links. |
| 5.1 | Met | Phaser world, zoom, selection, effects and synchronized turns |
| 5.2 | Partial verification | Editable drag nodes, typed selectors, SVG edges, parameters, diagnostics and clipboard. Automated reconstruction covers force. Clipboard permissions and all drag flows remain unverified. |
| 6.1–6.3 | Met for slice | Focus, heat, operation and sensing bounds, upkeep, failure modes and five bounded triggers |
| 6.4–6.5 | Partial | Scalar, truth and reference cells. Fragments expand at full cost. No pattern cells or encapsulated nested macros with named ports. |
| 7.1–7.3 | Partial | Six authored rule families, typed predicates and paired experiments. Duplicate slots are forbidden. A general conflict engine and automated discovery-path proof are open. |
| 7.4 | Met for template set | [Seeded packs](docs/world-laws.md) influence materials, climate, undead and oath consequences |
| 8.1–8.5 | Met for slice | Multiple routes, AI, testimony, player-rated predictions, save/replay, browser package and live deployment |
| 9.1, 9.5 | Met for first examples | Keeper boon, oath, escalating wrath, two means of atonement and two optional discoveries |
| 9.2–9.4, 9.6–9.9 | Partial | Oil, wetness, roasting, ash, tempering, vow changes, gifts, visible scars, climate fields, three barter roles and four enemy variants. No general smelting or mixing, observer-specific hidden terrain, use-based growth, full history economy, spreading hybrid biomes or modular ecology generator. |

## Limitations and next change

- Public terrain and ordinary bodies are visible across a floor. AI and spell sight are narrower. The pressure plate can be activated by walking on it. The game deliberately allows a simple route around magic.
- The node editor is easier on a desktop. Narrow screens require scrolling. No physical phone or Firefox run was verified. Concurrent floating labels can overlap. Vite warns about the Phaser-heavy bundle at about 369 kB compressed.
- One local autosave. Exported runs carry active seals, knowledge and commands. Unequipped editor work, saved fragments and the session trace are separate. Imports cap at 8 MB and 10,000 commands. Old prototype saves have no migration promise. Connectivity does not guarantee every seed is survivable.
- Next executable task for cards 4.3 and 5.3 is to give each cast a stable program instance ID, retain an origin ID on burning bodies between turns, and link a later damage row back to its originating rune in a regression test. Then add named macro ports, observer-specific discovery and broader law-pair search.
- Freehand recognition, unrestricted computation, advanced biology, teleportation, multiplayer and the large overworld remain parked.
