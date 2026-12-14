# RogueMUD

[Play in your browser](https://smeagol44.github.io/RogueMUD/) · [Implementation status](IMPLEMENTATION_STATUS.md) · [Rune language](docs/arcane-language.md)

A turn-based fantasy roguelike about learning the laws of a particular world and writing small programs to exploit them. The Cinder Vault doubles as a laboratory. Two generated floors follow. Everything runs locally in your browser.

## First experiment

1. In a fresh **cinder** run, the oak crate is selected. Press **C**. Check the chronicle for the transfer, ignition and the color of the oil fire.
2. Press **R** and select **#7 Limit**. Change 68 to 30. Equip it. Restart the same seed from Settings and repeat. Inspect the stored heat.
3. Change the seed, keeping the same graph. Read the tablet northwest of your character for clues. Record a prediction with **J**. Check it against what actually burns.

The first objective is the green Heart of Dusk in the eastern room. Take it and return to the white stair. An escape is a win. Choose a gift on the results screen to carry your pack, journal and oath deeper. Settings also lets you start in the Flooded Ossuary without a gift. [Routes and spoilers](docs/vertical-slice.md) are separate.

| Input | Action |
| --- | --- |
| WASD or arrows | Move one tile. Walk into a hostile to strike. |
| Click empty floor | Walk a path, one simulated turn per step. Watch for hazards. |
| Click an object | Inspect and target. Repeat to cycle a stack. |
| E | First available nearby interaction. Use the panel for an explicit choice. |
| Inventory | Click an item to use it on the selected body or drop it. The strongest edge is automatic. |
| Space | Wait and regain up to three focus. Hazards and enemies also act. |
| R / C | Edit a graph / cast the equipped graph. |
| J / ? | Field journal / help. |
| Settings | Seed, export, import, verify replay, run results, spoiler-bearing developer trace. |

Autosave uses browser storage. Export before starting over. The equipped draft and saved fragments stay on that browser, separately from the run. Active seals are part of the run.

## Build and verify

Use Node 24 and npm from the repository root.

```sh
npm ci
npm run validate
npm run dev
```

Validation runs strict TypeScript, the headless suite, then a Vite production build. Serve `apps/game/dist` over HTTP or use `npm run preview`. All public paths are relative. Pages deploys the tested directory from main. No external service or API key is used during play.

- `npm run scenario -- cinder -v` exercises six opening solutions with per-step verification.
- `npm run format` formats the TypeScript, web files and root JSON.
- Optional browser regression after building requires Python, Playwright and Chromium. Use `python -m pip install playwright`, `python -m playwright install chromium`, then `python tools/browser.py`. Set `CHROMIUM` to use a local executable.

## Code map

- [Turn scheduler](packages/core/src/turn.ts), [effects](packages/core/src/effects.ts), [reactions](packages/core/src/reactions.ts) and [fields](packages/core/src/fields.ts) are headless.
- [Arcane](packages/core/src/arcane) contains the typed graph, compiler, VM and world boundary. [Patterns](packages/content/examples.ts) are editable data.
- [Content](packages/content) generates the vault, deeper rooms, creatures and laws.
- [Game](apps/game/src) connects a command adapter to Phaser, a procedural pixel renderer and the HTML/SVG editor.
- [Tests](packages/core/tests) exercise deterministic replays, ordinary mechanics, Arcane composition, discovery and generated campaigns.
- [Pillars](docs/design-pillars.md) · [Turn contract](docs/simulation-contract.md) · [World laws](docs/world-laws.md) · [Decisions](docs/adr/001-slice.md)
