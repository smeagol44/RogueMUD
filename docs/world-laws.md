# World variation

The seed initializes independent named streams for rules, layout, inhabitants and accounts. A hidden theme biases related choices. Each generated pack fills six slots. Duplicate slots and mismatched triggers are rejected. Priority controls the ordered pack. Each phase consults its own key. This is a closed family of templates.

| Trigger | Rule | Experiment | Use |
| --- | --- | --- | --- |
| Ignition | Oil or wood burns blue | Compare plain oak with a slick | Double fuel release for a shorter, stronger fire |
| Cooling | Iron sheds one or four heat per turn | Heat a weight and a column, then wait | Bank heat |
| Ignition threshold | Oil or oak catches 12 degrees earlier | Transfer 28 heat into oil or 48 into oak | Ignite on a lower budget |
| Spring contact | Water supplies two or five ticks of wetness | Compare a spring to a pail | Delay ignition |
| Heat transfer | Wet or dry undead fracture at 36 heat | Repeat with moisture as the only change | Damage without a melee exchange |
| Quenching | Sworn protection extends to sacred or all flames | Quench ordinary fire under oath | Keep a focus bonus or risk escalating wrath |

Use the tablet, inspection, NPC testimony and journal. Direct evidence records visible events. The player judges predictions. Hearsay can contradict actual ignition behavior. The developer trace exposes internal rules and should be treated as spoilers.

The schema validator checks metadata and compatibility. [Paired tests](../packages/core/tests/laws.test.ts) run actual resolvers against counterfactual law parameters. They cover the shipped templates, with no claim to prove that future arbitrary packs are distinguishable.

Deeper floors alternate storm and rime, with order coupled to the spring law. At 30 stored heat or on each fourth occupied turn a storm pool discharges through wet or iron neighbors, attenuating one per hop and capping at 24 bodies. A rime pool makes wet matter brittle. Impact consumes brittleness for six extra damage. Heat can thaw a body. Charged and icy pools have distinct markers.
