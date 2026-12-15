# TGK Drift Phase 1: measurement rig and human-limited test driver

MEASUREMENT ONLY. Nothing here is loaded by the game, the server or the admin page. No production physics file is touched
(the core, `index.html`, `admin.html`, `submit-run`, `modes.js` are unchanged; Drift physics id `drift-c4-7a0c0251` and the approved core md5 `f7a04bf4` are untouched).

Core under test: `tools/env-physics/next/core_planc.js` in `TGKCommand/tgkarcade-backend` (path set in `lib.js`; this is the server's Drift re-drive core, md5 prefix `f7a04bf4`).

| file | what it is |
|---|---|
| `lib.js`, `rig.js` | flat pad rig, telemetry sampler (reads the Sim, never writes it) |
| `driver.js` | deterministic human-limited driver: delayed perception, rate-limited wheel and pedals, analog (bit 64) or key output |
| `gains.json`, `tune.js`, `tune2.js` | driver gains and the seeded search that found them |
| `bench.js` | the benchmark suite (cases 01-17); writes `results.json` + `telemetry.json` to an out dir |
| `course.js` | grip driver vs drift driver on 6 real generated drift courses (crown, kerbs, surf patches, collisions ON) |
| `profiles.js` | the 35 degree hold with pro / average / novice limits and keys vs analog |
| `asym.js`, `asym2.js`, `asym3.js`, `asym4.js` | left/right asymmetry isolation |
| `determinism.js` | runs `bench.js` twice in separate processes and compares hashes |
| `results/` | the numbers behind the report |

Run: `node bench.js /tmp/out`, `node course.js /tmp/out`, `node profiles.js`, `node determinism.js`.

## Documented presets (initial conditions only, set once before the run, never during it)
* entry speed (`s.u` and wheel speeds) so a run starts at speed; start offset `s.x` across the 400 m pad so a circling hold stays inside the game's 140 m out-of-bounds limit
* the rig is a flat pad with no road crown (`t.rd2=null`) and a single end gate (`t.checkpoints=[finish]`) so a sideways-travelling drift is not respawned by the original mid-course gates

## What the driver sees (player information only)
speed, slide angle (nose vs direction of travel), yaw rate, gear and rpm readout; on courses also lateral position, the road ahead and its heading. It sees them 0.12 s late (pro), 0.20 s (average) or 0.30 s (novice), and acts through a wheel limited to 4.0 / 2.5 / 1.6 full-lock per second and pedals limited to 8 / 5 / 3 per second, quantized to the Sim's own analog steps (31 steering, 16 pedal). It never forces the car's angle or any state.

## Regression note
`regress.js` (env-physics) was run core vs core and core vs the page core: all 10 runs identical to the last bit. `drift_rule_test.js` compares an old core with a new core to prove a *rule change*; run with two identical cores it reports 6 "FAIL" lines that all mean "the expected change did not happen". That is the correct outcome for an unchanged core, not a regression.

## Phase 2 additions
`CORE=core_drift2.js FLAGS=drift5,dslope5` runs any script on the Phase 2 development core with the new physics switched on for that run (gates are placeholder dates in 2099, so real days never reach them). `GAINS=<file>` picks a gains file. New: `tune3.js` (equal-effort tuning for any core), `slope_test.js`, `perf.js`, `ablate_run.js`, `gains_retuned_baseline.json` (old physics) and `gains_drift5.json` (new physics), `results/phase2/`.
