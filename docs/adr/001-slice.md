# 001 · One simulation, a reproducible vault and two generated depths

Accepted for the prototype.

- One npm package with TypeScript source boundaries. Node 24 strips types in headless tests. Phaser and DOM code live in apps/game. Single-player intent processing avoids speculative networking code.
- Plain versioned data and a cloned turn state keep replay inspection straightforward. Stable body arrays and monotonic IDs cover the current map sizes. Graph-local rune IDs and turn.sequence event IDs are scoped to their owners.
- The player acts first. AI makes fresh decisions in body order. Reactions and the objective run before previously installed seals. Effects from a late seal can ignite immediately and spread on the next tick. Acyclic compilation plus bounded persistent memory permits multi-turn logic.
- Use a fixed first room pair for controlled trials. Variation in effects is already active here. Later stages introduce more variable paths and ecology. The entire public floor is visible as a tactical board. Actor and rune perception are narrower. Hidden opportunities are omitted until their predicates hold.
- Use generated canvas textures and hand-authored pixel sprites in Phaser. No network calls or external image assets during play. Fonts are bundled locally. The lightweight UI keeps editable graphs apart from committed world data.
- This is a single run with one local autosave. Full JSON exports include the accepted command stream. Import replays and checks the complete resulting state. A 32-bit replay hash detects accidental drift, with no authentication guarantee.
