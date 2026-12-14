# Turn contract v1

A run has one authoritative plain-data World. Each call takes one intention. Reject illegal input before spending time. Work on a private copy. Commit the player proposal, then each eligible creature by ascending numeric ID with fresh perception, then the environment, then prior inscriptions in creation order. Revalidate occupancy and available resources at each commit. Earlier actions win conflicts. Standing in a hazard is consequential even on WAIT. Invalid graphs never reach execution.

Actor and program effects share the same resolvers. A MOVE tests a cardinal destination, commits displacement, then checks contacts. A transfer reads a visible source, limits the request to heat remaining, debits exactly what is credited, and tests the recipient for ignition. Fire spends finite fuel and releases heat to its neighbors. Resolve secondary reactions breadth first, once per fire per turn, with a wave and work limit. Trace saturation and discard remaining work for this tick. Surviving fires are eligible again next tick. Recheck plates, casualties and objective. Finish with a turn number and a deterministic event sequence.

Distances are Manhattan unless specified. Coordinates start at the upper left. All gameplay quantities are integers. Heat is energy above ambient, degrees are floor(heat / capacity). Fuel is chemical energy separate from heat. Wetness is remaining cooling time. Mass sets required impulse and plate weight. Focus pays for imposition and upkeep. It cannot create heat. Generation consumes only named random streams. Ties use array order, IDs or fixed directions. Never use a clock for a simulation decision.

Keep debug traces distinct from witness reports. Client animation, selection, camera, graph drafts and sound are presentation state. Version saves and re-run accepted intentions from seed, comparing per-step hashes. Do not replay DOM gestures.

## Bounds and reproducibility

One call advances at most one turn. Journal writes are recorded without advancing time. Descent is a transition after victory, or an explicit skip from turn zero. The scheduler checks the objective at the end of the environment phase. Existing seals only run during ongoing play.

Fire has eight waves and 128 units of work per turn, counting fire visits and heat contacts. Charge has its own 24-body limit. See the [language reference](arcane-language.md) for seal bounds. The client retains 180 public entries and 1,800 trace entries. The notebook holds 100 normal entries. Debug traces are session-local. Replay uses canonical sorted-key JSON and an FNV-style checksum. Each named RNG stream is a 32-bit xorshift initialized from a hash of seed and stream name.
