# All-in final integration and release readiness report (2026-12-13)

Review build: `staff-allin7.html` in this folder (not published, not merged). Earlier staff files `staff-allin3.html` (published) and the all-in 2 file are untouched.
Everything below is desktop Chromium with software GL (SwiftShader) or Node. **No Android or real-device test was run by me.**

## 1. 30-combination matrix (staff-allin6, re-run fresh; not reused from earlier builds)
Each row: page loaded with that day, mode started from the staff preview, car driven with a scripted input, Recover pressed, JS errors collected. Rows are in `matrix6/` (JSON and logs). Quality: Low.
What this proves: the page starts, renders, runs and recovers in all 30 combinations, with Terrain2, RD2, AIR2 and the CRASH4 gate active, and the biome/look matches the day's rotation. It does NOT prove a full race to the finish line, a visual review of every course, or driving feel; the drive is a short scripted input (6 to 10 track samples of progress), and a pixel check was unreliable so I did not use it.

| Mode | Day | Biome | Look | Terrain2 | RD2 | AIR2 | CRASH4 gate | Track samples | Drive progress (idx) | Recoveries after test | JS errors | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| real | 12-08 | countryside | countryside | on | on | on | on | 652 | 7 | 1 | 0 | PASS |
| real | 12-09 | desert | desert | on | on | on | on | 779 | 8 | 1 | 0 | PASS |
| real | 12-10 | mountain | mountain | on | on | on | on | 595 | 7 | 1 | 0 | PASS |
| real | 12-11 | countryside | circuit | on | on | on | on | 711 | 8 | 1 | 0 | PASS |
| real | 12-12 | mountain | touge | on | on | on | on | 678 | 8 | 1 | 0 | PASS |
| real | 12-13 | industrial | industrial | on | on | on | on | 737 | 8 | 1 | 0 | PASS |
| real | 12-14 | mountain | alps | on | on | on | on | 717 | 8 | 1 | 0 | PASS |
| real | 12-15 | forest | forest | on | on | on | on | 761 | 8 | 1 | 0 | PASS |
| real | 12-16 | desert | beach | on | on | on | on | 887 | 9 | 1 | 0 | PASS |
| real | 12-17 | canyon | canyon | on | on | on | on | 974 | 6 | 1 | 0 | PASS |
| arcade | 12-08 | countryside | countryside | on | on | on | on | 916 | 8 | 1 | 0 | PASS |
| arcade | 12-09 | desert | desert | on | on | on | on | 612 | 9 | 1 | 0 | PASS |
| arcade | 12-10 | mountain | mountain | on | on | on | on | 702 | 6 | 1 | 0 | PASS |
| arcade | 12-11 | countryside | circuit | on | on | on | on | 755 | 6 | 1 | 0 | PASS |
| arcade | 12-12 | mountain | touge | on | on | on | on | 783 | 7 | 1 | 0 | PASS |
| arcade | 12-13 | industrial | industrial | on | on | on | on | 722 | 7 | 1 | 0 | PASS |
| arcade | 12-14 | mountain | alps | on | on | on | on | 736 | 8 | 1 | 0 | PASS |
| arcade | 12-15 | forest | forest | on | on | on | on | 585 | 10 | 1 | 0 | PASS |
| arcade | 12-16 | desert | beach | on | on | on | on | 696 | 8 | 1 | 0 | PASS |
| arcade | 12-17 | canyon | canyon | on | on | on | on | 886 | 7 | 1 | 0 | PASS |
| drift | 12-08 | countryside | countryside | on | on | on | on | 547 | 9 | 1 | 0 | PASS |
| drift | 12-09 | desert | desert | on | on | on | on | 396 | 8 | 1 | 0 | PASS |
| drift | 12-10 | mountain | mountain | on | on | on | on | 543 | 9 | 1 | 0 | PASS |
| drift | 12-11 | countryside | circuit | on | on | on | on | 512 | 9 | 1 | 0 | PASS |
| drift | 12-12 | mountain | touge | on | on | on | on | 437 | 7 | 1 | 0 | PASS |
| drift | 12-13 | industrial | industrial | on | on | on | on | 442 | 9 | 1 | 0 | PASS |
| drift | 12-14 | mountain | alps | on | on | on | on | 525 | 10 | 1 | 0 | PASS |
| drift | 12-15 | forest | forest | on | on | on | on | 431 | 6 | 1 | 0 | PASS |
| drift | 12-16 | desert | beach | on | on | on | on | 478 | 6 | 1 | 0 | PASS |
| drift | 12-17 | canyon | canyon | on | on | on | on | 522 | 6 | 1 | 0 | PASS |

30 of 30 pass the automated checks, 0 JS errors. Note: allin7 (rock snapping, skirt) was re-run on 6 combinations (Real, Arcade, Drift on 12-10 and 12-14): all started, drove, recovered, 0 errors (`matrix6/mx7a.log`, `mx7b.log`).

## 2. Realistic road and kerb investigation
- The normal Realistic daily course comes from the server (`submit-mode` action `course` returns a pinned attempt and salt). The sandbox cannot reach the server, so I cannot rebuild Jon's exact course. Staff preview pages use their own preview salts, so my earlier "looks fine" check was a different course. I did not dismiss the report: I swept many salts and attempts and measured the drawn geometry.
- The debug line `core=arcade c4=true` appears in a Realistic screenshot because the page prints "arcade" whenever the CRASH4 field exists (`s.c4on !== undefined`); the Realistic core now has CRASH4 too. It is a labelling quirk of the debug line, not evidence that Arcade physics ran.
- Reproduced (render defect): where the road runs along a cliff edge, the kerb and road edge sit over a cut-away. Raycasts on the drawn scene at a cliff edge (day 12-10, sample 71): road and kerb at +0.19 m, and 1.2 m further out the nearest surface is 9 m below; nothing is drawn under the kerb. From below the kerb is visibly in the air beyond the wall crest (`shots/`). That matches the "kerb floating over a dark hollow" screenshot. The "road not visible on a steep slope" screenshot is consistent with the car having left the road at such an edge; I did not find a place where terrain is drawn over the road centre (the only raycast "buried" hits were the start gantry and bridges).
- Fix in staff-allin7 (render only, no physics): `cliffSkirts` draws a skirt from the kerb's outer edge (or the road edge where there is no kerb) down to the drawn ground wherever the ground is more than 0.6 m below the kerb. One mesh, one extra draw call. Disable with `window.__noCliffSkirt`.
- Known cosmetic limit: the skirt is flat-shaded brown, not textured like the wall, so a flat band shows on tall faces.
- Floating rocks on the hillsides (Jon's report): rocks in `cliffDress` were placed using the old terrain grid, but Terrain2 reshapes the walls, so they hovered. allin7 snaps them to the drawn surface (`window.__noRockSnap` disables). Before/after: `shots/before_rocks_edge.png`, `shots/after_rocks_edge.png`.
- Not tested: High quality on the sweep; camera angles other than the ones in `shots/`; the sweep over many salts was started but stopped for time (partial rows only), so I do not claim every salted course is free of the issue.

## 3. Vehicle fairness
The cores contain no vehicle ids and `Sim` takes only the track, so all 8 cars have identical competitive physics by construction. Tire seating was not touched (measured within 8 mm of visual radius earlier; floating-tire finding not reopened).

## 4. Performance (software GL, Touge 12-12 Realistic, so relative only)
| Build | Quality | Draw calls | Triangles | Median frame (ms, software) |
|---|---|---|---|---|
| Production-like (main_par) | Low | 127 | 205,378 | 438 |
| all-in 3 | Low | 135 | 216,760 | 498 |
| all-in 7 | Low | 137 | 217,214 | 501 |
| Production-like | High | 176 | 488,858 | 629 |
| all-in 3 | High | 184 | 509,168 | 735 |
| all-in 7 | High | 186 | 509,622 | 711 |
Cost of all-in vs production: about +10 draw calls and +11,800 triangles on Low (+5.6%), +10 and +20,700 on High (+4.2%). Software GL frame times are about 14 to 17% slower; they say nothing about a phone GPU. Memory was NOT measured. Culling/chunking experiments: a larger chunk size on Low saved 3 calls but added about 3% triangles, so it was not adopted. No road quality was reduced.

## 5. Backend and physics version plan
See `BACKEND_PHYSICS_VERSION_PLAN.md`. Summary: Terrain2, RD2, AIR2 (all three modes), Drift look props and CRASH4 for normal players need new physics IDs and new server cores; render-only items do not. Nothing in the backend was changed or deployed.

## 6. CRASH4 and recovery
CRASH4 stays gated (`track.c4`); it exists in both the Real and Arcade cores. Node tests (Real and Arcade, 3 dates, trees, airborne launches, rocks, multiple impacts): all states finite; trees and rocks always register impacts; multi-impact counts higher with CRASH4 on (up to 32 in a dense cluster); airborne tree contact happens in some launches. The old hit counter never fired because `ev.hit` is a dead field; real impact signals are `lastImpact`, `ev.crash` and dents.
Recovery (Node, Real 8 spots / Arcade 8 spots): after cliff falls up to 55 m (Real) and 15 m (Arcade), mid-air recovery presses and upside-down landings, the car is always placed upright on the last checkpoint and never ahead of it. Recovery after impacts always lands on the checkpoint.
Ranked consequence: the server re-drives the recorded inputs. Real adds a time penalty for ticks with all four wheels off track; Arcade and Drift have none. The recovery count is not part of ranked time. A recovery press mid-air is a legal input (bit 32) and is re-driven the same way, so changing recovery rules is a physics change needing a new ID.

## 7. Physics observations from Jon's mid-run reports (NOT changed)
1. Uphill launch after a cliff fall: confirmed. Arcade 12-10 spot: after landing at 10.5 m/s the car stays grounded and climbs a face with slope up to 3.8 (about 75 degrees), gaining about 16 m while grounded. There is a rule that stops a car driving down a face steeper than about 42 degrees, but nothing stops driving up one. Proposed fix (needs a new physics ID): treat faces steeper than about 42 degrees as walls (kill speed along the face, push the car off or into a tumble). Not implemented.
2. Re-airborne after landing (Real 12-12, 12-17; Arcade 12-14): the one case I traced (Real 12-12) was the car rolling over the next lip, which is natural; I did not trace the others.
3. Ditch at full speed: RD2 drainage ditches have a gentle 12-degree inner face over 2.1 m (about 0.45 m deep), so the car following the ground is expected; a launch would need a deeper or steeper ditch. Not measured at speed.
4. Car shadows: real shadows exist only on High quality, in production too. On High they render in this build. If you are on Medium or Low there is no shadow in either version.

## 8. Backlog (not built)
- Persistent car damage that stays until the car is repaired or washed, with a "fix your car" prompt and later a watch-an-ad repair (Jon, 2026-12-13).

## 9. Remaining hands-on tests and release blockers
Hands-on (Android Chrome): High and Low on a real phone; cliff-edge kerbs on a real Realistic daily course; frame rate; memory; touch controls; long full races in all three modes.
Blockers before any release: new physics IDs and server cores (section 5) with hosted staging validation; historical replay regression; the uphill-wall physics decision; server CPU measurement for the new cores; Jon's approval to publish a staff file.
