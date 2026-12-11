# TGK Daily Race: biome and damage overhaul, Phase A and Phase B report (review only)

**Branch:** `claude/biome-damage-audit` (TGKCommand/TGKArcade), rebased on live main `00fdb47` (Vesper).
**Status:** Nothing is merged or deployed. There are no backend, database, replay or leaderboard changes.
**Testing:** All tests are scripted desktop Chromium with SwiftShader software rendering. Nothing was driven by hand or tried on a phone.

## 1. Physics checksums

| What | Result |
|---|---|
| Approved ranked core (`check_ranked_core.py`) | `OK cd3048b1`, unchanged |
| Every simulation module (TGKCore, V26, V27, TGKCores, TGKS6, TGKS6V2, TGKCX, TGKCars, TGKModes), md5 each | identical to live main |
| Runtime core patches (`rpo` lines) | identical |
| Backend (`submit-mode`, `submit-run` simulation) | not touched |

Every code change is in `TGKWorld` (drawing), the crash-extras block and the debris block. None of these are read by the simulation. Damage reads `sim.dents`, `sim.lastImpact` and `sim.damage` and never writes them.

## 2. Replay and regression

- **Fleet physics test** (`fleet_physics_browser.cjs`): PASS on Phase A (12-10 course: x 22.0598, z 113.855, u 38.1163) and again after Phase B (12-11 course: x 2.9382, z 106.4026, u 30.7588). All 7 cars are identical with no page errors. One run made in parallel with a render job failed from CPU contention; the clean rerun passed.
- **Vesper (8th car):** every crash extra fires and it resets clean.
- **Ghost start test** (`ghost_start_browser.cjs`), Arcade, Real and Drift, with and without a ghost:
  - `ghostVsFreshMax` is 0 for every ghost run (the no-ghost runs have no ghost to compare).
  - `drawnVsSimMaxM` is 0 everywhere.
  - `maxTickLagGhostVsPlayer` is 0 everywhere.
- **Course identity, all 10 looks:** the track signature, every prop's position, radius and kind, and the road centreline are the same as on live main.
- **Scenery determinism:** two separate loads of each look give identical instance placement.

## 3. Phase A: visual damage

**Driven by the sim's existing hits only.**

- **Panel identification:**
  - Every triangle of each car's own body is classified once into one of 13 panels: front bumper, hood, fenders L/R, doors L/R, skirts L/R, quarters L/R, trunk, rear bumper and roof.
  - The classification is measured from that car's own wheel arches, glass and lamps.
  - Per-panel damage from 0 to 1 is stored in `carObj.panelDmg`, and each hit side's strength in `carObj.dmgHits`.
- **Deformation by location and direction:**
  - A dent is shallow across the impact and spreads along the struck panel.
  - Nose and tail hits fold in ridges across the car, like a crumple zone.
  - Side hits leave a sharp crease along the door at the height of the hit.
  - A side hit pushes in at most 17 to 22 cm, and stacked hits at most 35 cm.
- **Hood, trunk and skirt:**
  - The hood buckles into a peak on a hard nose hit (0.42 or more), and its back edge springs open on a very hard one.
  - The trunk lid buckles in the same way and its latch end pops up.
  - A hard side hit leaves the side skirt sagging, worst at its back end.
- **Parts, liveries and cabin lining follow the body:**
  - Fitted parts (scoop, splitter, wing and so on), liveries, stickers and the cabin's dark lining are deformed with the same field, in the body's frame.
  - On live main the lining showed through dented doors as dark rectangles. That is now fixed.
  - Trim and parts sit 2.5 to 3 cm deeper in a dent, so coarse meshes never poke through the folds of the painted panel.
- **Hanging, detached and broken parts** (the player's own car; put right at the next start):

  | Part | What happens |
  |---|---|
  | Door mirror | Knocked off: a fitted mirror comes off whole and the factory mirror is folded into the door, with a piece thrown off |
  | Side window | Blown out on that side, falling as glass pieces |
  | Windshield | Shatters into a crazed web centred on the hit side (cracks first, shatter at hit 18 or more) |
  | Side skirt | Torn loose and hanging from its front end, with a dark sill behind it |
  | Existing extras | Bumper half off, splitter off, lamp out, wing off and the windshield crack all kept |

- **Debris:**
  - Fixed pool with a hard cap of 24 pieces (14 on phones). When the pool is full, the oldest piece that has come to rest is reused first.
  - Pieces fly from the impact point, thrown back out of the dent.
  - Once down, they skid and stop, then shrink away at the end of their life.
  - Glass pieces have been added.
  - The road is cleared at the next start.
- **All seven cars:**
  - Every extra fired on every car: crack, shatter, both lamps, both bumpers, splitter, both mirrors, side glass and skirt.
  - Reset tests on all seven: 0 vertices left moved, 0 crash-extras groups left, empty panel damage.
  - The test API gained `dmgInfo()` and `debrisClear()`.

**Performance** (desktop SwiftShader, one hit, 10 dents stacked):

| | Live main | This branch |
|---|---|---|
| Body deform in the frame of the hit | 13 to 26 ms | 13 to 28 ms (the same) |
| Parts, stickers and lining, one frame later | n/a | about 20 to 30 ms |
| Debris peak | 28 (old cap) | 24 (hard cap); a full pool reuses resting pieces |

Phones will be slower; this has not been measured on a phone.

Renders: `Damage before and after all 7 cars.jpg` (each car takes the same three hits).

## 4. Phase B: biome visual pass

**Rendered all ten looks before any change.** The renders are four views per look: chase, roadside, wide and across the road.

| Check | Finding |
|---|---|
| Floating or sunk props | None. Every collidable tree and rock sits on the terrain within 0.25 m |
| Ground and road | Shoulders, cliffs, kerbs and road surfaces are unchanged |
| Biggest identity problem | Forest, Mountain and Touge woods had every fifth tree drawn as a Mediterranean umbrella pine, which reads as an African acacia |

**Changes (looks only):**

- **Forest and Mountain:** the umbrella pine became a tall, narrow fir.
- **Touge:** it became a dark Japanese cedar, and every seventh tree is a red or orange Japanese maple.
- **Collision is unchanged:** each tree keeps its spot and trunk, so the physics sees nothing different.
- **Switch:** the whole pass sits behind `BIOME_V2`. `?biomev1` shows the old scenery for comparison.

**Not changed (deliberately left for later approval):**

- **Countryside and Circuit:** their broadleaf trees still have flat crowns.
- **Circuit:** it still borrows Countryside's barns. A real circuit look needs grandstands, tire walls and catch fences, which must be solid, so they wait for Phase D. Non-solid look-alikes would let cars drive through things that look solid.
- **Mountain:** it could use nearer rocky slopes.

Renders: `Biomes before and after all 10 looks.jpg`.

## 5. Changed files

`index.html` only. The changed areas are:

- `TGKWorld`: `dmgGeom`, `dmgPanel`, `dmgField`, `dmgParts`, the new `applyDents`, `BIOME_V2` and the prop species.
- Garage mirrors are named `garageMirror`.
- The debris pool.
- The crash extras: `cxMirror`, `cxSideGlass`, `cxShatter`, `cxSkirt` and their triggers.
- The test API.

Commits: `04c67ea`, `6d826c3`, then the Phase B commit.

---

## Proposal C: per-mode collision (ranked physics change). Plan only, not implemented

These are the decisions you approved:

| Mode | Trees | Rocks | Other |
|---|---|---|---|
| Real | Mature trees solid; only saplings (trunk r < 0.46 m, the existing CRASH4 `C4_THIN`) may break | Solid | none |
| Drift | Same as Real | Same as Real | Drift physics and scoring kept |
| Arcade | Small and designated trees break | Large trees and rocks solid | Fences, posts, signs and cones destructible; stays forgiving |

**How to ship it:**

1. **New physics ids:** Real becomes `gt3-<hash>` and Drift becomes `drift-<hash>`, built from today's ids. Arcade becomes `arcade-a-stable.2`.
2. **Dated switch:** a `{ from: 'YYYY-MM-DD' }` gate in the cores (the CRASH3 and EVEN_LOOKS pattern). Every earlier day runs the old code bit for bit, and `day.physics` keeps each day pinned.
3. **Same commit on both sides:**
   - In the game page: the TGKCore `collide` change and the TGKModes ids.
   - In the backend: `submit-mode/core_real.js`, `core_arcade.js` and `modes.js`.
   - `check_ranked_core.py` gets a new approved md5, with your written approval.
4. **Gates before release:**
   - `regress.js` and `replay_check.js` over every stored day must be unchanged.
   - `verify_time.js` must show the server check time is still within budget.
   - `drift_rule_test.js` must pass.
   - Tests must run on all 8 cars.
5. **Release order:** server first (it only accepts the new id from the switch date), then the page, both before the switch date.

## Proposal D: barriers (ranked physics change). Plan only

- **First looks:** Circuit, Touge and Alps.
- **Types:** steel guardrail (W-beam on posts), concrete wall (jersey barrier) and tire walls at corner run-off.
- **Placement:** generated from the course seed along the outside of fast corners and drop-offs, using the existing ENV-S1 approach.
- **Physics shape:** each barrier is a set of oriented boxes or line segments, and the drawing is made from the same numbers.
- **Materials:** each material sets the bounce and the damage it causes.
  - Tire walls absorb the most.
  - Concrete absorbs the least.
- **Server cost:** line segments, not many circles, so the server check stays fast; it is measured with `verify_time.js`.
- **Release:** the same dated-switch, new-id and backend process as C, ideally released with C.

## Proposal E: mechanical damage. Documentation only

Nothing is implemented, and nothing changes steering, suspension, braking, alignment or handling. Every option is a ranked physics change if approved.

| Option | Effect |
|---|---|
| Toe and camber pull | Front-corner damage over 0.6 pulls the car slightly toward the damaged side |
| Bent wheel | A large wheel-height hit makes a small speed-related wobble |
| Brake balance | Heavy front damage takes 5 to 10% off braking |
| Drag | Big body damage adds a little drag |
| Engine | A severe nose hit adds slight overheating, as power capped at 90% |

**Today's state:**

- The only live mechanical effect is a small damage drag pull on cores without the `c2on` model. It is unchanged.
- The visual damage now reports panel and side data (`carObj.panelDmg`, `dmgHits`), but the simulation would need its own deterministic copy of these to use them.

**Recommendation:**

- Arcade: off.
- Real: on, gentle.
- Drift: front toe only.
