# Cedar Touge Realism Development — Report (2026-12-12)

**Status: staff experiments only. Nothing merged, nothing deployed, no live production file changed.**
Production `index.html`, the backend, physics IDs/hashes, ranked validation, replays, Arcade/Real/Drift handling and CRASH4 activation are all untouched.

Status labels used: **Implemented** · **Tested** · **Partially tested** · **Not tested** · **Blocked**.
All testing below is scripted, using desktop headless Chromium (SwiftShader software rendering) or Node running the game core. **No phone or real-device testing has been done**, and no lap was driven by hand.

---

## 1. Files changed

Everything lives under `tools/terrain2-pilot/` on the experiment branch. **No file outside that folder changed** (`git diff --stat c4eafa4..HEAD`: 33 files, +896 lines, all in `tools/terrain2-pilot/`).

| File | What it is |
|---|---|
| `t2core.js` | Terrain2 profile, `t2Pilot` recovery AI, AIR2 (airborne attitude, landing, four-corner landing), RD2 (crown and banking) |
| `t2patch.py` | Injects `t2core.js` into a *copy* of the first TGKCore in the staff build. Wraps groundAt (RD2 + terrain2) and gates the fell rule when AIR2 is on |
| `t2world.js` | Terrain2 corridor strip (chunked, LOD, Low version) |
| `partdmg.js` | **New.** Aftermarket part damage: classify, scuff, bend, crack, detach, repair |
| `pdgame.js` | **New.** In-game hook: rollover counter, damage trigger, falling detached parts, repair reset |
| `build_t2.py` | Staff build script. Patches 6–12 (contact fixes, part damage, RD2 road mesh, road surface tint) |
| `vehicle/*.cjs, an.py` | Test scripts: contact, AIR2, landing, RD2, road raycast, part damage, step cost |
| `results/` | Raw fleet RD2 contact data and the part-damage summary |

## 2. Branch and commits

- Repo `TGKCommand/TGKArcade`, branch **`claude/terrain2-pilot`** (pushed; **not** a PR, not merged)
  - `22c754d` Terrain2 staff pilot
  - `b9451f7` polish (LOD, Low version, recovery AI)
  - `07d650e` contact fixes + AIR2
  - `31db4f5` **this plan:** part damage, road tint, RD2, four-corner landing
  - `715e3da` this report and the test results
- Built on game commit `d05032f` (main as of today, including rewarded ads #40).
- Staff build output: a local file only. **The staff demo was not republished for this plan.** The live staff-demo.html is still `8c4ea2c` from earlier today, which does not contain these Phase 1–3 changes.

---

## 3. Phase 1 — Contact fixes, aftermarket damage, road surface

| Item | Status | Result |
|---|---|---|
| Keep earlier contact fixes (lean pivot, corridor seating) | Implemented · Tested | 8 cars × 9 sections. On-road tire gap 0.0–0.4 cm. Terrain2 shoulder improved from 10.2–10.5 cm floating to 0.4–0.5 cm |
| Roof racks bend per rollover, detach after 3 rolls | Implemented · Tested | All 8 cars: bent, then detached after 3 rolls, then 3 falling pieces settle on the ground; repair restores everything |
| Spoilers / wings bend; detach on heavy rear hit (sev > 0.85) | Implemented · Tested | 7 of 8 cars detach the wing on a 0.95 rear hit. Bastion's test setup had no spoiler fitted. Drover's 0.45 hit bends the spoiler but it stays on |
| Bumpers / splitters push in, scuff, detach on severe hit (> 0.95) | Implemented · Tested | Front parts reach sev ~0.7, pushed in and scuffed, all 8 cars. Severe-hit detach was only exercised on the rear |
| Lights cracked / dead | Implemented · Partially tested | Only the Starter's test kit has aftermarket lamps; they go dark when hit. Not checked on the other cars' lamps |
| Side skirts | Implemented · Partially tested | Earlier Drover run: side parts sev 0.6. In today's fleet run no side skirts were fitted, so no other car exercised them |
| Scratches / dirt on parts | Implemented · Tested (scripted) | Per-part material clone gets darker grime and rougher finish with severity; reset on repair. Checked in screenshots only, never on a phone |
| Detached parts fall and settle | Implemented · Tested | Max 6 pieces, cleared after 25 s, no errors |
| Turn off for comparison | Implemented | `?pdoff` |
| Road edge darkening and repair patches (vertex color) | Implemented · Partially tested | Checked on screenshots. Adds no draw calls. `?roadold` gives the old look. Readability on a phone not checked |

**Part damage, all 8 cars** (scripted hits + 3 rollovers + repair; full output in `results/fleet_rd2_and_partdamage_summary.txt`):

| Car | Parts tracked | Kinds | Off after hits | Off after 3 rolls | Repair restores | Errors |
|---|---|---|---|---|---|---|
| Sentinel | 6 | front, roof, spoiler | 2 | 3 | Yes | 0 |
| Kestrel | 6 | front, roof, spoiler | 2 | 3 | Yes | 0 |
| Phantom | 6 | front, roof, spoiler | 2 | 3 | Yes | 0 |
| Bastion | 11 | front, roof | 0 | 3 | Yes | 0 |
| Ember | 11 | front, roof, spoiler | 2 | 3 | Yes | 0 |
| Drover | 6 | front, roof, spoiler | 2 | 3 | Yes | 0 |
| Corvid | 6 | front, roof, spoiler | 2 | 3 | Yes | 0 |
| Starter | 7 | front, lamp, roof, spoiler | 2 | 3 | Yes | 0 |

How to read it: "Off" counts parts detached so far. The rolls column also includes any wing already detached by a hit.

Part damage is **visual only**. It does not change physics or lap times, and it never reaches ranked data.

## 4. Phase 2 — Road physics experiment (RD2: crown and banking)

Staff only, opt-in with `?rd2`. **Off by default even on the staff build.**

| Item | Status | Result |
|---|---|---|
| 2% crown / crossfall | Implemented · Tested | Crowned straight: tire gap +0.2 cm, all 8 cars |
| Banking 3–8% by corner radius (R < 260 m), inside low | Implemented · Tested | 378 of 678 samples banked. Max 7.7% at sample 343 (R 47 m). Max edge raise 0.49 m. Crossfall changes by at most 0.34%/m along the road (smooth) |
| Drawn road = physics road | Implemented · Tested | Same function (`rdDHAt`) drives both. Raycast check: drawn road vs physics is p99 4.6 mm / max 6.4 mm with RD2, vs 2.3 / 3.2 mm flat |
| Wheels sit on the banked road | Tested | Banked corner −0.3 to +0.4 cm; kerb entry −0.4 to +0.2 cm; 0% floating or sinking. All 8 cars, 0 errors |
| Lap time effect | Tested | Reference lap 58.365 s with RD2 vs 59.152 s flat (banking helps cornering) |
| Physics cost | Tested | Step cost about the same (~22 µs) |
| Road triangles | Tested | 6,770 → 8,124 (+20%) |

**Physics identity:** RD2 changes the driving surface. A flat-road lap replayed on RD2 does **not** finish. That means RD2 **cannot ship under the current physics ID**. It would need a new physics ID, a new ranked validation path and a new leaderboard season. See section 9.

**RD2 fleet contact** (min to max tire-to-surface gap over 8 cars):

| Section | Median | Range | Floating > 1.5 cm | Sinking > 1.5 cm |
|---|---|---|---|---|
| Banked corner (7.7%) | 0.0 cm | −0.3 … +0.4 | 0% | 0% |
| Crowned straight | +0.2 | 0.0 … +0.2 | 0% | 0% |
| Kerb entry | 0.0 | −0.4 … +0.2 | 0% | 0% |
| Terrain2 shoulder | +0.4 … +0.5 | −2.1 … +0.8 | 0% | ~50% of one wheel's samples |

The shoulder result is a **known defect that RD2 did not introduce**. The same ~2 cm sink on one wheel shows up without RD2. See section 10.

## 5. Phase 3 — AIR2 development

Staff build only. On by default there; `?air2off` turns it off.

| Item | Status | Result |
|---|---|---|
| Airborne attitude carries (pitch/roll), drawn on the car | Implemented · Tested | Rotation rate falls with speed: −1.37 / −0.65 / −0.39 rad/s at 8 / 18 / 30 m/s |
| Cliff falls without the mid-air reset | Implemented · Tested | Falls of 30–44 m complete; 25 of 29 runs had no reset |
| **Four-corner landing:** contact order follows attitude | Implemented · Tested | Nose-down: FL > FR > RL > RR. Rear-first: RL > RR > FL > FR. Sideways: FR first |
| Suspension compression / rebound on landing | Implemented · Tested | Front-first: front corners peak at 0.09; rear-first: rear peaks at 0.09; no hops after landing |
| Landing outcomes (clean / firm / hard / nose-in flip / tumble) | Implemented · Tested | Large nose-down → flip; side-down → tumble; 8 m flat drop → firm |
| Speed loss and damage on landing | Implemented · Tested | Speed loss scales with hardness; nose-down landing cuts an extra 12% × hardness |
| Recovery rules | Implemented · Tested | Reset after 300 ticks at rest below the road, or 720 ticks airborne |
| Obstacles (trees/rocks) while falling | **Not tested** | No obstacle collision runs during falls. Trees use the existing felled-tree logic. AIR2 does not add new collision |
| Clean lap unchanged | Tested | 59.152 s with and without AIR2 when the car never leaves the road |
| Physics cost | Tested | 16 → 21 µs per step |

Limitation: landing is built on the existing point-mass and suspension model, not a true rigid body. Small differences between landing cases are mostly visual. Lap results only differ when the outcome class changes (clean/firm/hard/flip/tumble).

## 6. Vehicle-by-vehicle regression (all 8 cars)

| Car | Contact (on-road) | Terrain2 shoulder | RD2 sections | Part damage | Errors |
|---|---|---|---|---|---|
| Sentinel | Pass | Known defect: one wheel sinks 2.0 cm | Pass | Pass | 0 |
| Kestrel | Pass | Same | Pass | Pass | 0 |
| Phantom | Pass | Same | Pass | Pass | 0 |
| Bastion | Pass | Same (2.1 cm) | Pass | Pass (no spoiler in kit) | 0 |
| Ember | Pass | Same (2.1 cm) | Pass | Pass | 0 |
| Drover | Pass | Same | Pass | Pass | 0 |
| Corvid | Pass | Same | Pass | Pass | 0 |
| Starter | Pass | Same | Pass | Pass, includes lamps | 0 |

Lap-time regression against the frozen baseline: **Partially tested**. Reference laps were run with GT3 physics only (59.152 s flat / 58.365 s RD2). No per-car lap time per mode.
Checksums: the staff core is a patched **copy**. The production core and its hash are unchanged. With terrain2 off and a flat road, the earlier pilot pass found the staff core matched the production core (same.cjs check).
Landing outcomes per car: **Not tested** (landing tests used one car).

## 7. Track section tests

| Section | Status |
|---|---|
| Downhill straight (sample 32) | Tested (contact, 8 cars) |
| Banked hairpin (sample 340, 7.7%) | Tested (RD2, 8 cars) |
| Crowned straight (sample 549) | Tested (RD2, 8 cars) |
| Kerb entry (sample 169) | Tested (8 cars) |
| Terrain2 shoulder / ditch (sample 40) | Tested (8 cars); known 2 cm sink |
| Cliff sections 95–158 and 503–556 | Tested (AIR2 falls) |
| Full course with RD2, all cars | Partially tested (one reference lap, GT3) |

## 8. Performance

| Item | Status | Result |
|---|---|---|
| Physics step | Tested | Base 16 µs → 21 µs with AIR2; RD2 adds ~0 |
| Terrain2 strip | Tested (earlier pass) | +9.7k triangles High / +3k Low per view; +3 draw calls |
| RD2 road mesh | Tested | +1,354 road triangles |
| Part damage rendering | Partially tested | Cloned materials per damaged part only (≤ ~11 per car) plus up to 6 falling pieces. Frame time not measured with real GPU |
| Frame rate on real devices | **Not tested** | Software renderer only |

## 9. Physics identity safety (Phase 5)

| Change | Changes driving results? | Needs a new physics ID if shipped? |
|---|---|---|
| Contact fixes (visual seating) | No | No |
| Part damage | No (visual only) | No |
| Road surface tint | No | No |
| Terrain2 shoulder/ditch | Yes, off-road only | **Yes** |
| AIR2 incl. four-corner landing | Yes, only once airborne/off-road | **Yes** |
| RD2 crown and banking | Yes, every lap (faster) | **Yes**. A flat-road replay does not finish on it |

**Decision needed, not taken:** shipping any of the last three means a new physics ID, a new ranked validation path and a fresh leaderboard. Options:
- **A.** Release them as a new "Touge v2" physics ID with its own boards.
- **B.** Release the visual-only items first (contact, part damage, road tint); keep the physics items staff-only.
- **C.** Keep everything staff-only for now.

I'd suggest B, but that's your call.

## 10. Device evidence

**Not tested.** No phone, tablet or real-GPU testing. All results come from desktop headless Chromium (SwiftShader) or Node. Nothing in this report claims mobile performance or feel.

## 11. Known limitations and defects

1. **Terrain2 shoulder: one wheel sinks ~2 cm** for about half the samples, on every car. RD2 did not cause it; it also shows up flat. Visible, but small. Needs a wheel-seating tweak on steep shoulders.
2. Obstacle hits while falling: not tested.
3. Severe-hit detach was only exercised on the rear (wing). Front bumper detach logic is in place but never triggered in tests.
4. Side skirts and lamps were only exercised on one car each.
5. Landing tests use one car. No per-car landing table.
6. RD2 is opt-in (`?rd2`) even on the staff build, and is not compatible with existing replays.
7. Landing realism is limited by the point-mass/suspension model (no full rigid body).

## 12. Recommended next steps

1. Your review of this report. Tell me if you want these Phase 1–3 changes put on the staff demo for hands-on review. **I won't publish it until you say so.**
2. Fix the shoulder wheel sink (known defect 1).
3. Add obstacle-during-fall tests and a front-bumper detach test. Fit skirts and lamps on all 8 cars for the next damage run.
4. Real-phone check of frame rate and readability once it's on staff.
5. Decide A/B/C in section 9 before anything with physics changes goes near production.
