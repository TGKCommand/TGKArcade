# Visual Release Candidate — Validation Report (2026-12-12)

**Status: ready for your review. Not on main, not merged, not deployed.** Nothing changes for players until you say "push to main".
CRASH4 stays **off**. There is no terrain2, no RD2 crown/banking, no AIR2 and no new recovery behavior.

All testing was scripted: desktop Chromium with software rendering (SwiftShader), or Node running the game core. **No phones were used.** Nothing was driven by hand.

## 1. Branch, commit, files

- Repo `TGKCommand/TGKArcade`, branch **`claude/visual-release`**, commit **`0c457f3`**, based on live main `f9f49ff`.
- **Files changed:** `index.html` (+681 / −86 lines) and the new folder `tools/visual-release/` (build scripts, the patches, all test scripts). `staff-demo.html` and `staff-realism.html` are not touched.
- **What `index.html` contains:**
  1. **The realism/world pass** from `claude/realism-pass` (`d05032f`). This is the world, roads, damage, exhausts, stands and menus work you reviewed on the staff demo today. That branch already includes live main with rewarded ads (#40).
  2. **The visual layer, drawing only:**

| Feature | What it does | Turn off to compare |
|---|---|---|
| Wheel seating 1 | The body lean only uses the roll *relative to the ground*, so the wheels no longer hang off sideways slopes | `?leanold` |
| Wheel seating 2 | Tires sit at right angles to sloped ground (r / cos slope), not straight above it | `?seatold` |
| Wheel seating 3 | Off the tarmac, the car stands on the drawn shoulder surface instead of the physics surface 6–10 cm below it | `?seatold` |
| Wheel seating 4 | Seating reads the drawn shoulder panels themselves instead of a two-step estimate | `?seatold` |
| Aftermarket part damage | Roof racks bend per rollover and come off after 3. Wings bend and come off on heavy rear hits. Bumpers and splitters push in and come off on severe hits. Skirts deform on side hits. Lamps go dark. Scuffs and grime. Dropped parts settle on the ground and clear after 25 s, with at most 6 at once. Repair restores everything. | `?pdoff` |
| Road surface | Quiet asphalt variation, a dusty edge band, repair patches, braking wear in the wheel tracks. Vertex color only: no new geometry, no new textures. Applies to Touge-look courses. | `?roadold` |

## 2. Physics, scoring, leaderboards, replays, ranked validation

| Check | Result | Status |
|---|---|---|
| Game cores in the release vs live production | 2 of 3 byte-identical. The current core differs **only** in code that runs when CRASH4 is on (`c4on`). CRASH4's start date is `2099-01-01` in both, so it is off for every player. | Tested |
| My visual patches vs the cores | The build script refuses to write the file if any core changes. All 3 cores match the realism-pass cores exactly. | Tested |
| Node: production core vs release core, Real, Cedar Touge, 12 Dec | 91 input logs (reference lap + 90 scripted lines and paces, 58 of them going near or past the edge). **91/91 identical tick by tick, 91/91 identical server re-drive results** (time, penalties, off-track ticks, valid/invalid). | Tested |
| Same test on **tomorrow's course (13 Dec)** | **91/91 identical traces, 91/91 identical server results.** Reference lap 78.460 s on both. | Tested |
| In-browser: release page vs live page, all modes and looks | Same course, same inputs, the page running normally with all its drawing; every tick's full numeric state compared, drift score fields included. Results are in the table below. | Tested |
| Code that handles submitting, leaderboards, replays, scoring, verification, ghosts and points | All 37 such functions are **byte-identical** to live. The only other changes in the realism pass are two removed menu pop-ups and test helpers. | Tested |
| Physics IDs and labels | Unchanged (`gt3-8e944eb7` for Real; Arcade still `arcade-a-stable.1`, loaded from the server; Drift unchanged). | Tested |
| Server / backend | Not touched. | — |
| Historical replays | They re-run on the same core code paths (CRASH4 off), so they re-simulate identically. Covered by the identical tick-by-tick traces above. | Tested (by trace identity) |

**In-browser release vs live, tick by tick:**

| Mode | Course (look) | Car | Ticks compared | Result | Page errors |
|---|---|---|---|---|---|
| Real | 1 Dec (countryside) | Sentinel | 1700 | Identical | 0 |
| Real | 3 Dec (forest) | Phantom | 1100 | Identical | 0 |
| Real | 6 Dec (Touge) | Bastion | 1100 | Identical | 0 |
| Real | 7 Dec (canyon) | Ember | 1100 | Identical | 0 |
| Real | 11 Dec (circuit) | Drover | 1100 | Identical | 0 |
| Real | 18 Dec (forest) | Corvid | 1100 | Identical | 0 |
| Real | 19 Dec (circuit) | Starter | 1100 | Identical | 0 |
| Arcade | 13 Dec, tomorrow (industrial) | Sentinel | 1700 | Identical | 0 |
| Arcade | 19 Dec (circuit) | Drover | 1100 | Identical | 0 |
| Drift | 13 Dec, tomorrow | Kestrel | 1100 | Identical | 0 |
| Drift | 27 Dec | Bastion | 1100 | Identical | 0 |

That's **11 of 11 identical** (countdown plus racing, driven by the game's own AI driver or a fixed input script). In-browser this covered 6 looks: countryside, forest, Touge, canyon, circuit and industrial. **Mountain, alps, desert and beach were not run in the browser.** For those, the physics is covered by core identity and the Node checks, and the drawing code is the same shared code. Status: partially tested.

## 3. Compatibility across biomes and tracks

- **Looks in the game:** countryside, canyon, forest, mountain, alps, desert, beach, circuit, industrial and Touge.
- **Wheel seating and part damage:** global, for every look, car and mode. The seating reads the same drawn shoulder rows that every look builds; on Circuit, gravel traps and aprons keep their own rule.
- **Road surface:** only on Touge-look courses. It's keyed by look, not by a specific track, so other looks can get their own settings later without a separate system. Roads on all other looks are unchanged.
- **Page errors:** none, on every look and mode tested in the browser (6 of 10 looks).
- **The pieces are modular.** Each feature is a separate patch with its own off switch in the address, built by one script (`tools/visual-release/build_rc.py`). That's the start of the shared system the global realism plan asks for. No per-track code was added.

## 4. Vehicle results (all 8 cars)

**Wheel seating** (tire bottom minus drawn ground, Cedar Touge sections):

| Section | Before | After |
|---|---|---|
| 8 on-road sections (flat, up, down, tight corners, crest, dip, kerb) | +0.0 to +0.2 cm | +0.1 to +0.2 cm, 0% floating or sinking |
| Shoulder, cut side | median −1.8 cm; range −3.3 to +2.6 cm | median −0.8 cm; range −1.0 to −0.5 cm |
| Shoulder, right | median −2.9 cm; range −8.0 cm, 99% sinking | median +0.1 cm; 4% sinking |
| Shoulder, left | +0.0 cm | +0.1 cm |

The shoulder results above come from Sentinel, Bastion and Starter. All 8 cars passed with no errors on the on-road sections. The before-sink on shoulders exists in the live game too.

**Part damage, all 8 cars**, every category each car supports (Sentinel, Kestrel, Phantom, Bastion, Ember, Drover, Corvid, Starter):
- Front heavy hit (0.99): the splitter comes off. Bastion and Ember have extra front parts; 4 come off.
- Rear heavy hit (0.95): the wing comes off. Bastion's high wing counts as a roof part and comes off after 3 rollovers.
- 3 rollovers: the roof rack comes off, and its lamps went dark on every car.
- Side hits: only the skirt on the side that was hit is damaged.
- Starter's lamp parts go dark on rear hits.
- Damage stays where the hit was: a front hit leaves rear parts at 0.
- Dropped parts rest within 0.2–1.3 cm of the drawn ground (one Drover piece at 4.3 cm into the ground).
- The 6-part limit held. Cleanup at 25 s worked. Repair restored every part exactly on 7 of 8 cars.
- **Bastion:** its wing stays hidden after the scripted repair. With part damage switched off it does the same (the game's own tear-off wing returns at the next start), so part damage isn't the cause.
- **Memory:** scene objects and materials were unchanged after 12 crash-and-repair cycles; JS heap changed by +0.2 to +0.3 MB. No errors.

Two bugs were found and fixed during testing:
- A full-length trim piece was being pushed as if one corner had been hit.
- Part damage could re-hide, or drop a second copy of, a wing the game had already torn off.

## 5. Road visuals

- Vertex color only: no new draw calls, textures or geometry.
- On Touge-look courses only.
- **Not reviewed in screenshots in this pass**, and not checked at dusk, at night or on phones. Your hands-on look on the staff demo is the visual check.

## 6. Performance

| Item | Effect |
|---|---|
| Physics step | Unchanged (same core) |
| Wheel seating | About 13 extra ground lookups per frame |
| Part damage | Material copies only for damaged parts, released on repair. At most 6 dropped parts. |
| Road surface | Zero added cost while racing |

Frame time on real phones: **not tested**.

## 7. Not in this release, and outstanding items

- CRASH4 (tomorrow: prepare the server physics versions, start dates, hashes, deploy procedure and staging re-drive parity, all before activation), terrain2, RD2 and AIR2.
- The AIR2 experiment (separate) has two existing problems, documented and not fixed:
  - A car that comes to rest on its roof below the road is never reset automatically (13 of 280 falls).
  - Landing on a rock throws the car about 6.6 m up in one tick. This happens with AIR2 off too, so it comes from the existing crash code.
  Trees in a car's fall path are knocked down correctly.
- Dusk/night and phone readability of the road surface. Device performance.

## 8. To go live

Reply **"push to main"**. I will then:
1. merge `claude/visual-release` into main,
2. watch the Pages deploy finish,
3. check the live page loads.

To roll back, revert that one commit on main.
