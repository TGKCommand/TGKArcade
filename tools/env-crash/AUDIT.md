# Environmental crash physics: phase 1 audit (2026-12-22)

Branch `claude/env-crash`, from main. Measurement tools only. No game file, physics, physics id or checksum is changed.

Method: `measure.mjs` puts a car into set situations on real daily courses and steps the current physics (Arcade `arcade-x-proto.2`, Realistic `gt3-r5.1`, Drift `drift-d6.1`), up to 3 samples each. `ghosts.mjs` counts solid-looking objects that have no collision body. Scripted, not driven by a person. The private Arcade file is read from the server repo and is not copied here.

## What already works: keep
- CRASH4: contact at the point of the body that touched; corner hits turn the car; separate bounce and friction for tree, rock and container.
- Thin trees (under 0.46 m) snap, thick ones stand (Realistic, Drift). In Arcade even thick trees fell from 30 mph, by design (Arcade tree snapping).
- WALL1 stops cars climbing faces over about 42 degrees. AIR2 carries rotation into the air; no self-leveling seen.
- Falls of 38 to 59 m play out without a mid-air reset. The car is put back on the road at the end.
- Gorge bridge rails held at 10, 30, 60 and 85 degrees, up to 100 mph.
- Water slows cars progressively; long stays end in a reset.

## What needs work, in priority order
1. **BUG, live in all three modes, Gorge days.** A car off the road beside where a tunnel or approach wall starts is pulled through the wall onto the road in one step. Measured at 40 mph, 4 to 12 m off the road: jumps of 2 to 20 m. Cause: `gorgeRailStep` pushes back any car past the wall line, however far outside it already is. Fix: act only on a car that was inside on the previous step. The same rule is in the server physics, so both sides must change together under new physics ids for a future race day. Arcade's next Gorge day by the current rotation is 2026-12-23, Realistic's is 2026-12-26.
2. **Damage does not follow the hit.** Realistic, thick tree square on: 0.5 at 30, 60 and 100 mph (one hit is capped at 0.45). Arcade boulder: 0.4 at 30, 0.5 at 100.
3. **Objects you can drive through.** 197 large boulders (rockBig groups) stand within 20 m of the road on the 11 sample courses with no collision body: Mountain 58, Touge 51, Countryside 28, Forest 17, Beach 12, Alps 11, Canyon 11, Desert 5, Gorge 2, Industrial 2, Circuit 0. Also 52 Gorge spruces, all cliff-dressing rocks and all marker posts (posts do fall over, visually).
4. **Nothing small is loose.** Rocks are either solid and fixed or not there. None scatter.
5. **Loose ground is too kind.** Coasting from 67 mph for one second loses: Realistic gravel 9 mph, sand 11, grass 5. Arcade 11 to 13 on every surface, so its surfaces barely differ. A deep gravel bed should stop a car much harder.
6. **Landing angle hardly matters.** From 4 m at 56 mph, a landing 34 degrees nose-down scored the same as a flat one ("firm", no damage) in all three modes. No underbody contact; no per-wheel damage.
7. **Structures.** Containers are one box shape. Distant buildings are kept beyond reach. Guardrails and parapets are solid only on Gorge days; Pikes Peak rails are solid only in a staff preview. Billboards and signs have no breakaway behavior.
8. **Barrier model is simple.** The Gorge rail uses one fixed bounce, no friction by material, and no turning of the car.

## Plan (each step isolated, staff preview, new physics id, server parity test before any ranked use)
- A, looks only: spray and dust by surface, scattering small stones, sign, post and billboard rebuild, scrape marks.
- B, physics: wall-side fix, damage by impact energy, landing by attitude with underbody contact.
- C, physics: ground drag by material and depth; boulders within reach made solid or moved out of reach.
- D, physics: one barrier model (rail, concrete, rock face, wood) with friction and turning; breakaway signs.
- Proving ground: the 12 requested scenarios as a staff page with replay, before and after.

## Limits
Few samples per case (rail and landing cases one each). Rolling end positions, videos, frame times, phone and human driving not covered yet. Server checksums were located, not re-run.
