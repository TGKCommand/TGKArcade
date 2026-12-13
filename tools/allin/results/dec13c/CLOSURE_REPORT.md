# Final physics and visual closure report (2026-12-13)

Branch `claude/allin-staff-build`, commit e0f0e86. Review build: `tools/allin/results/dec13c/staff-allin9.html` (not published, not merged). The published staff page is still `staff-allin8.html` (main `bbb86e2`, published on Jon's explicit request before this brief).
All testing: desktop Chromium with software GL (SwiftShader) and Node. **No real phone was used by me.** Automated checks are labelled; I describe screenshots I looked at as "inspected"; nothing here is a hands-on driving-feel judgement.

## 1. Changes in staff-allin9 (on top of allin8)
| Change | Type | Flag to turn off |
|---|---|---|
| Steep-face limit ("wall1") in the AIR2 layer of the Realistic/Drift core and the Arcade core | **physics** | `?walloff` |
| Cliff skirt rebuilt: 5 irregular rows, look's own soil/rock colours with streaks, terrain grain shader | render | `window.__noCliffSkirt` |
| Checkpoint gate posts fitted to real ground (no post over a drop) | render | `window.__noGateFit` |
| Smashed lamp drawn as the lamp's own shape darkened, not a black box | render | `window.__lampBoxOld` restores the box |
| Banner lists `wall1` in the experimental physics id | page | |

## 2. Uphill-wall fix (physics)
**Cause.** Off the road the core lets the car follow the ground at any gradient; the ground's climb rate (horizontal speed x gradient, up to 40 m/s) became vertical speed, and gravity resistance is capped at gradient 1.2. So a car could drive up near-vertical faces and launch off their crests.
**Fix.** Off the road (more than 1 m outside the edge), when the ground's gradient under the car is above 0.9 (about 42 degrees, the same limit the AIR2 layer already uses for going down a face): the part of the car's motion into the face is removed (a removal above 5 m/s counts as a crash, as other impacts do), the part along the face is kept, gravity pulls the car down the face, the car is off the ground, and its vertical speed is reset to what its new motion along the face allows (never upward). No speed caps, no car-specific values; same code for all 8 cars.
**Tests (Node, cores identical to the page's).** Steep faces near the road on 4 days (12-10, 12-12, 12-14, 12-17), approached straight at 12 and 25 m/s, angled 40 degrees at 20 m/s, and from above going down at 15 m/s; Realistic 13 faces, Arcade 20, Drift 2 (Drift has few faces).
| Approach | Max height gained, wall off | Wall on |
|---|---|---|
| Realistic straight 25 m/s | 55.7 m grounded (83 m incl. launch) | 9.3 m |
| Realistic angled 20 m/s | 30.3 m (63.8 m) | 9.6 m |
| Arcade straight 25 m/s | 57.9 m (65.5 m) | 3.7 m (7.3 m) |
| Arcade angled 20 m/s | 31.3 m (44.3 m) | 7.8 m (8.0 m) |
| Arcade from above 15 m/s | 1.2 m (26 m launch) | 1.2 m (2.0 m) |
| Drift straight 25 m/s | 13.6 m | 4.5 m |
The 9.3 m that remains (traced) is the car climbing a 39-degree slope at full throttle, slowing from 12 to 4 m/s, stopping where the slope passes 42 degrees and sliding back slowly: no freeze, no spin, no snap. NaN: 0 in all cases. Large velocity reversals: 1 case, the car sliding backwards down a face it was pointing up (expected).
Cliff falls (same spots as earlier report): the Arcade 12-10 landing that previously climbed 16 m now rises 3.8 m; remaining "airborne after landing" cases are the car rolling over the next lip (traced one), or sliding on a face.
**Normal driving is unchanged:** full scripted races on all 10 days x 3 modes give identical finish times with the wall on and off (30 of 30, `data/race_on.log`, `race_off.log`), because the rule only acts off the road on faces steeper than 42 degrees.
Known limits: while sliding on a steep face the car alternates touching/leaving the ground every other tick (no visible bounce in my traces, but landing sounds/effects may fire repeatedly; to be checked hands-on). The 42-degree threshold is a choice (tyre-grip argument), not measured from data.

**Physics ID and compatibility.** This changes simulation results only off the road on steep faces, but that is enough to change replays, so it needs its own IDs. Proposal: Realistic `gt3-t2air2w.1`, Arcade `arcade-a-t2air2w.1`, Drift `drift-t2air2w.1` (in place of the `t2air2.1` names in the earlier plan). Server cores must include the same `wallpatch.py` change; old days keep old IDs. No backend file was changed. See `../dec13b/BACKEND_PHYSICS_VERSION_PLAN.md`.

## 3. Cliff skirts (render)
Before/after: `shots/skirt_before_after_low.jpg` (left: allin7 flat band; right: allin9), `shots/skirt_low_vs_high.jpg` (Low vs High). Inspected: the skirt now carries the wall's soil/rock colours, streaks and grain and follows an irregular line; no gap under the kerb in the raycast profile. Still visible on close inspection: the skirt's texture is a little smoother than the wall below. Cost: one draw call, about 470 more triangles than allin7 on Cedar Touge.
Found while shooting (not fixed here, in the World Integrity brief's scope): floating rocks in the air on the far side of a cliff in High quality (`shots/skirt_low_vs_high.jpg`, top right of the lower High image).

## 4. Gates and lamp boxes (Jon's mid-task reports)
- Gate hanging over the edge: posts now move in to the outermost point within 0.6 m of road height and reach down to the ground; bar and curtain follow (`shots/gate_before_after.jpg`).
- Black boxes on damage: they were the "smashed lamp" overlay, a black box over the lamp's bounding rectangle. Now the lamp's own triangles on that side are copied dark (`shots/lamp_out_shape.jpg`, triggered directly on the Sentinel; not checked on every car).

## 5. Full scripted races (in the page, staff-allin9)
Each course loaded in the page, then the page's own core simulated a scripted driver from start to finish (no rendering during the drive). This is automated validation of completion and state, not a visual or driving-quality review.
| Mode | Day | Look | Finished | Race time | Recoveries | NaN | Steep-face hits | Terrain2/RD2/AIR2 | JS errors |
|---|---|---|---|---|---|---|---|---|---|
| Realistic | 12-08 | countryside | yes | 1:25.862 | 0 | no | 0 | on | 0 |
| Realistic | 12-09 | desert | yes | 2:03.466 | 0 | no | 0 | on | 0 |
| Realistic | 12-10 | mountain | yes | 1:29.916 | 0 | no | 0 | on | 0 |
| Realistic | 12-11 | circuit | yes | 1:31.397 | 0 | no | 0 | on | 0 |
| Realistic | 12-12 | touge | yes | 1:21.459 | 0 | no | 0 | on | 0 |
| Realistic | 12-13 | industrial | yes | 1:52.941 | 0 | no | 0 | on | 0 |
| Realistic | 12-14 | alps | yes | 1:31.633 | 0 | no | 0 | on | 0 |
| Realistic | 12-15 | forest | yes | 1:58.220 | 0 | no | 0 | on | 0 |
| Realistic | 12-16 | beach | yes | 1:51.890 | 0 | no | 0 | on | 0 |
| Realistic | 12-17 | canyon | yes | 2:21.447 | 0 | no | 0 | on | 0 |
| Arcade | 12-08 | countryside | yes | 1:55.485 | 0 | no | 0 | on | 0 |
| Arcade | 12-09 | desert | yes | 1:30.512 | 0 | no | 0 | on | 0 |
| Arcade | 12-10 | mountain | yes | 1:47.592 | 0 | no | 0 | on | 0 |
| Arcade | 12-11 | circuit | yes | 1:52.238 | 0 | no | 0 | on | 0 |
| Arcade | 12-12 | touge | yes | 1:50.455 | 0 | no | 0 | on | 0 |
| Arcade | 12-13 | industrial | yes | 1:44.598 | 0 | no | 0 | on | 0 |
| Arcade | 12-14 | alps | yes | 1:39.113 | 0 | no | 0 | on | 0 |
| Arcade | 12-15 | forest | yes | 1:21.450 | 0 | no | 0 | on | 0 |
| Arcade | 12-16 | beach | yes | 1:34.454 | 0 | no | 0 | on | 0 |
| Arcade | 12-17 | canyon | yes | 1:52.892 | 0 | no | 0 | on | 0 |
| Drift | 12-08 | countryside | yes | 1:27.965 | 0 | no | 0 | on | 0 |
| Drift | 12-09 | desert | yes | 1:00.694 | 0 | no | 0 | on | 0 |
| Drift | 12-10 | mountain | yes | 1:28.097 | 0 | no | 0 | on | 0 |
| Drift | 12-11 | circuit | yes | 1:27.116 | 0 | no | 0 | on | 0 |
| Drift | 12-12 | touge | yes | 1:11.915 | 0 | no | 0 | on | 0 |
| Drift | 12-13 | industrial | yes | 1:14.806 | 0 | no | 0 | on | 0 |
| Drift | 12-14 | alps | yes | 1:34.004 | 0 | no | 0 | on | 0 |
| Drift | 12-15 | forest | yes | 1:06.634 | 0 | no | 0 | on | 0 |
| Drift | 12-16 | beach | yes | 1:13.894 | 0 | no | 0 | on | 0 |
| Drift | 12-17 | canyon | yes | 1:25.977 | 0 | no | 0 | on | 0 |

30 of 30 finished, 0 NaN, 0 recoveries, 0 JS errors. The scripted driver stays on the road, so jumps, falls and steep faces are covered by the dedicated tests in section 2, not by these races. Drift score was 0 because the driver does not slide; Drift scoring itself was not tested here.
CRASH4: gated as before (`track.c4` on in the staff page only); not activated for normal players.

## 6. All-eight-car equality
The cores contain no vehicle names or ids (searched), `Sim` takes only the track, and the steep-face rule uses no car values. All 8 cars remain competitively identical. Tire seating untouched.

## 7. Performance (software GL, Cedar Touge, relative only)
| Build | Quality | Draw calls | Triangles | Median frame (ms) | p95 (ms) |
|---|---|---|---|---|---|
| Production-like | Low | 127 | 205,378 | 472 | 576 |
| all-in 3 | Low | 135 | 216,760 | 538 | 652 |
| all-in 9 | Low | 137 | 217,686 | 539 | 636 |
| Production-like | High | 176 | 488,858 | 662 | 736 |
| all-in 3 | High | 184 | 509,168 | 732 | 839 |
| all-in 9 | High | 186 | 510,094 | 755 | 842 |
Memory (JS heap, Chromium, 6 consecutive course loads): production-like 87 to 90 MB, all-in 9 72 to 97 MB, no upward trend; scene geometries 487 vs 310 (Terrain2 chunks and road pieces). GPU memory is not measurable here. Software-GL frame times say nothing about a phone GPU.
Opportunities (not done, with trade-offs): merge the Terrain2 near/far chunk LOD pairs per side (fewer calls, more triangles in view); drop the far strip on Low beyond fog distance (risk of seeing the old terrain edge); merge skirt and hazard markers into one vertex-coloured mesh (one call, loses the grain shader on the markers).

## 8. Remaining known issues
- Floating rocks in High quality near cliffs (seen in shots); cones/rocks placement on the road edge (Jon's screenshot); chevron boards have no collision and can be drawn through a car (Jon's screenshot) — all in the World Integrity brief.
- Wall-sliding contact flicker (above).
- Realistic exact server course still not reproducible from here.
- No real-device test.

## 9. How to open and test
1. The review build is a file on the branch: `tools/allin/results/dec13c/staff-allin9.html`. It is not on the website. To test it on a phone it has to be published as a staff page, which needs your OK.
2. Add `?d=YYYY-MM-DD` for a day, `?walloff` to compare without the steep-face limit, `?t2off` for production physics.
3. Things to try: drive off a mountain cliff and try to climb the far face; drive at the cliff-side gates on Cedar Touge; look under the kerbs at cliff edges; crash the front and rear corners into a rock to see the lamp damage; full races in all three modes on Low and High.
