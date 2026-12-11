# Phase A/B: final validation and approval package (2026-12-11)

**Branch:** `claude/biome-damage-audit`, review only. Nothing is merged or deployed. Phases C, D and E are untouched.
**Testing:** all tests are scripted desktop Chromium (SwiftShader software rendering) in Anthropic's cloud. **No real phone has been tested.**

## 1. Damage renders: before and after, all vehicles

`Damage before and after 8 cars.pdf` has one page per car: Sentinel, Bastion, Ember, Drover, Corvid, Kestrel, Umbra and Vesper.

| Item | Detail |
|---|---|
| Rows per page | New build undamaged, live today after 3 hits, new build after the same 3 hits, debris in the air, after reset |
| Views per row | 6 (front-left, front-right, both sides, both rear quarters) |
| Hits | front-left, right door, rear; the same in both builds |
| Paint | silver, with liveries hidden so the dents read clearly |
| Parts | all cars carry the Starter factory parts because the test runs in the starter slot; this matches what most players drive |

## 2. Biome comparisons: all ten looks

`Biomes before and after 10 looks.pdf` has one page per look, each showing live and new from four views (chase, roadside, wide, across the road).

| Looks | Result |
|---|---|
| Forest, Mountain, Touge | Changed: tall firs (cedars on Touge) replace the umbrella pines, plus maples on Touge |
| The other seven | Reviewed and left unchanged |

## 3. The extra 20–30 ms damage cost: investigated and reduced

**Measured.** I profiled the work that makes parts, stickers and the cabin lining follow the dents, by component, on all 8 cars:

- The cabin lining was the main cost, at up to 89,000 points per car. Most of those points are seats, cage and dash, which never need to move.
- Liveries and stickers came next, at about 42,000 points.

**Changed.**

- Each part's points are worked out in the body's frame once, in blocks of 256 points with a box around each block. A hit only touches the blocks it can reach; the others stay as built, or are put back if they were dented before.
- Interior cabin blocks are skipped. Only the outer lining beside the doors moves.
- The remaining work is spread over frames: at most about 8 ms per frame on desktop and 4 ms on phones.

**Result, desktop.**

| Work | Before this pass | After |
|---|---|---|
| Parts, stickers and lining after a hit | 20–30 ms in one frame | 10–12 ms total, spread over 2–3 frames, worst single frame about 8–10 ms |
| Body dent, in the frame of the hit | 13–29 ms | 13–29 ms (the same as live today) |

## 4. Mobile performance: not verified

- **No real device was available.** Mobile performance is **not** verified.
- **CPU-throttled emulation** (desktop Chromium slowed 4x), as an indicator only:

  | Work | Result |
  |---|---|
  | Body dent at the hit (unchanged from live) | 64–89 ms |
  | Parts work | 41–66 ms in total, spread over 5–6 frames, worst frame 12–21 ms |
  | Frame-time hitch test, live vs. this branch | within noise; software rendering dominates every frame at 200–300 ms, so this is not a usable phone proxy |

- **New staff tool, `?dmgprof`:** an on-device profiler you can open on your own phone. It shows, for each crash, the body time, the parts time, how many frames it was spread over and the worst frame. It saves and sends nothing.
  - It only works on a deployed build. The honest way to verify phones is to run it on your phone once this is live, or to put it on a staff-only preview first.
  - Phones already get lighter crash effects: debris capped at 14, no hanging bumper or skirt, and a 4 ms per frame budget.

## 5. Damage resets between races: confirmed

This ran through the game's own restart button, not a test shortcut.

**Coverage.** All 8 cars, each tested twice (stock, then with a wing, splitter, skirts, race mirrors and a scoop): 16 runs.

**Each run:**

1. Restart.
2. Snapshot every body vertex and the stored originals.
3. Make 4 hits, which fired every effect: crack, shatter, both mirrors, side glass, skirt, both bumpers, splitter and lamps.
4. Restart again.
5. Compare against the snapshot.

**Checked after the second restart:**

- Body positions and stored originals
- Part, sticker and lining geometry back to the original
- Hidden mirrors visible again
- No crash-extras groups left
- Wing restored
- Sim dents and damage zero
- Panel damage empty
- Scuff marks gone
- No debris on the road

**Result:** 16 of 16 PASS, with nothing different after the restart and 0 page errors.

## 6. Ranked physics checksums: identical to live main

Compared against live main `00fdb47`: all 11 hashes are identical.

| Hash | Value |
|---|---|
| Approved TGKCore (`check_ranked_core.py`) | `OK cd3048b1` |
| All simulation cores and modes (file start to TGKWorld) | `5e2d9427` |
| TGKCoreV26 / V27 | `2c38828b` / `6d08cf94` |
| TGKCores | `37b882e4` |
| TGKS6 / TGKS6V2 | `583c5e5d` / `5eb0c308` |
| TGKCX | `1467130e` |
| TGKCars | `1df8f2a0` |
| TGKModes | `dc5386de` |
| Runtime core patches | `52720fe9` |

## 7. No replay, scoring, player-data or saved-configuration regressions

| Check | Result |
|---|---|
| Fleet physics (now all 8 cars, including Vesper) | **ALL 8 VEHICLES IDENTICAL PHYSICS, NO PAGE ERRORS** (600 ticks: x 2.9382, z 106.4026, u 30.7588) |
| Ghost and replay, tick for tick (Arcade, Real, Drift; with and without ghost) | ghost vs fresh 0, drawn vs sim 0 m, tick lag 0 (run on the Phase A build; nothing since touches the simulation) |
| Courses, all 10 looks | track signature, every prop (position, radius, kind) and the centerline identical to live |
| Scenery | identical across two loads of every look |

**Code audit.** The diff touches no storage, network, submission, scoring, leaderboard, replay recording, shop, purchase or saved-garage code. The only change on the test-API line adds two read-only helpers (`dmgInfo`, `debrisClear`). Damage reads the sim's dents and never writes them.

**Changed files:**

- `index.html`: drawing and crash-effect code only.
- `tools/integration-tests/fleet_physics_browser.cjs`: Vesper added.
- `docs/`: the reports.

## Vesper: test coverage and fleet status

**In the fleet now.** Vesper is live and on sale (2,400 coins) as the eighth car. I'm treating it as part of the supported fleet. It now appears in:

- the fleet physics test, which passes;
- the reset test, which passes on stock and with parts;
- the damage renders;
- the profiling.

**Not yet covered:**

- its own entries in the older per-car fit tables (hood vents and parts layout), where it uses the defaults that render correctly;
- the garage parts-fitment audit that the other seven went through.

I recommend a Vesper fitment pass before its parts are promoted heavily. Its tail lamps and rear diffuser are on a separate review branch (`claude/vesper-rear`).

## Approval

Approving this package covers Phase A (visual damage) and Phase B (biome visuals) only, and only for deployment when you say so. Phases C, D and E stay as proposals.
