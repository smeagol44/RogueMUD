# Arcane v1

The initial v0 roadmap kernel ships as graph schema 1. The signature table in [types.ts](../packages/core/src/arcane/types.ts) is authoritative. The compiler and VM have no seed argument. Laws resolve after proposals enter the world.

A graph has a version and an array of runes. Each rune has a positive ID, operation, ordered input IDs, optional integer parameter, and optional editor coordinates. Every rune produces one output. Reuse an ID to fan out. Zero in a draft disconnects a port. Reject duplicate IDs, missing or excess inputs, unknown operations, incompatible types, cyclic dependencies and duplicate writes to a cell.

```json
{"version":1,"nodes":[
  {"id":1,"op":"Target","inputs":[]},
  {"id":2,"op":"Read","inputs":[1]},
  {"id":3,"op":"Compare","inputs":[2],"value":55},
  {"id":4,"op":"Observe","inputs":[3]}
]}
```

This tests for 55 stored heat, independent of heat capacity. A body with capacity 3 and 60 heat has 20 degrees above ambient. Connecting Read directly to Observe fails because Heat and Truth are distinct. Scalar and Heat cannot substitute for each other.

| Family | Semantics |
| --- | --- |
| Self, Target, Event, Subject | Resolve the caster, chosen reference or current seal event and its visible subject. |
| Region, Select, Filter, Merge, First | Construct a Manhattan region, select at most 16 visible bodies by distance then ID, filter by properties, combine unique references or choose the first. |
| Read, Limit, Split, Compare, Gate | Read heat, cap it, take an integer share, compare a threshold or pass heat on Truth. These compute values. Reading a source twice grants no extra energy. |
| Direction, Force | Cardinal direction along the dominant axis, horizontal on ties. Strength ranges from 1 to 12. |
| Transfer, Impulse, Bind, Observe | Propose heat between two references, request movement, root a movable body or report a boolean. Outputs are terminal signals. |
| Recall, Count, Store | Scalar cells 0–3 start at zero. Increment saturates at 999. |
| Changed | Truth cells 4–7 report first sample or changed value. |
| Previous, Remember, Same | Entity cells 8–11 store IDs. Previous uses its fallback only on first read. References must still be visible. Compare identities. |

## Execution

Compile by visiting nodes in ascending ID order, recursively resolving inputs in port order. Positions never enter the instruction sequence. A 48-node compile ceiling and 32-instruction execution ceiling distinguish invalid graphs from hazardous ones. Unused nonterminal outputs and operation exhaustion cause two damage and discard the slice. Missing information fizzles. No partial VM writes on failure.

A caster sees along an unobstructed line up to seven steps, nine with Deep focus. The default region still reaches seven at most. Physical proposals recheck range, line, availability and capacity at commit. Transfer costs three focus and moves at most 120 energy. Impulse costs three and moves up to three squares by mass. Bind costs two for one to three turns. Observe costs one. Rejected range or focus costs nothing. A valid imposition can still fail against resistance or a depleted source.

## Programs and persistence

Load a pattern to examine it, or Clear and add runes. Select each node to edit its ports. Drag to rearrange. The × marker flags incompatible providers. A saved fragment expands with fresh IDs and full cost. It can contain disconnected ports for later wiring. Graph clipboard import requires a valid graph.

- Heat conduit selects nearby burning matter, reads its store, limits it and requests a transfer to Target.
- Outward force derives direction from Self and Target. Replace their order to reverse it.
- Thermal bell senses a hot body and signals above its threshold.
- Threshold ward uses Event → Subject and Force → Bind. Choose the entry trigger with a doorway or body as anchor.
- Recognition bell compares an event subject with the previous subject and updates memory after evaluation.

Three caster-owned seals can coexist for up to eight turns. Inscription costs one, then one upkeep per following turn plus effect costs. A delay fires once. Pulse fires each eligible turn. Other triggers detect entry into a radius of two, the first ignition this turn or a change in the anchor's burning state. Entry detects a transition from empty to occupied. Simultaneous entrants use stable body order. Cells read the old slice and commit together on successful evaluation. The world can still deny individual proposals. Death, descent, missing target or unpaid upkeep ends the seal. No recursive trigger execution.
