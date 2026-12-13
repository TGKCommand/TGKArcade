# All-in Phase 3: airborne, landing, cliff-fall and recovery validation (2026-12-13)

All results are scripted tests: Node (physics cores) or desktop Chromium + SwiftShader (page). No hands-on driving by me, no phone or real-device testing. Nothing merged, deployed, activated or changed in production. Branch: claude/allin-staff-build.

## 1. Forest retune
Method: revert forest profile fields one at a time to the Touge reference, 96 runs on 12-15 (rolled / stuck / recovery resets / max air s):
| variant | rolled | stuck | resets | max air |
|---|---|---|---|---|
| current (before) | 7 | 7 | 5 | 4.63 |
| plain ground (no Terrain2) | 0 | 0 | 6 | 3.89 |
| revert S / hbK / WI / Df | 7-8 | 6-7 | 5 | 3.6-4.6 |
| revert D0 | 8 | 6 | 5 | 4.97 |
| revert UE only (22->26) | 6 | 5 | 4 | 4.63 |
| revert bmax only (.06->.08) | 7 | 3 | 4 | 5.05 |
| revert UE + bmax together (AFTER) | 4 | 2 | 3 | 3.89 |
| revert everything (= Touge profile) | 4 | 2 | 3 | 3.89 |
Cause: corridor extent UE (22 vs 26 m) and max bank bmax (.06 vs .08) acting together. Retune: forest keeps its own slope (.55), ditch depth (.55), height-bank (.7), ditch width (2.3) and swale (.38) and takes UE 26 and the default bank. Terrain is not flattened (slope fields unchanged). A flatter fill (S .50, hbK .62) gave identical results, so slope was not the cause. The 4 rolls and 2 stuck remaining are inherent to Terrain2's embankments vs plain ground (0/0); they are not fixed. Small sample (96 runs, 48 with recovery): differences of 1-2 are within noise; only the UE+bmax pair is a clear effect. Browser load check of the retuned forest build: loads, Terrain2/RD2/AIR2 on, sim finite (load only).

## 2. Mountain cliff falls
The two spots (12-10 idx 85 right, idx 255 left) are generated valley walls: ground 15 m below the road 3 m past the edge, 42-50 m at the bottom. Terrain2 is deliberately off there (maskCliff) and the ground is identical to plain ground, so production has the same cliffs. They are not corridor gaps from the profile. Cliff runs found by scan (drop > 5 m at 4 m past the edge): 12-10 four runs, 12-12 seven, 12-14 four, 12-17 three; none on forest or desert. Whether they should have guard rails is a design call; I changed nothing.
RECOVER (existing button, scripted): after the 50 m fall at idx 255, one press returned the car to the last checkpoint, on the road centerline (lat < 0.1 m), grounded, upright, no ground penetration, 130 m of course progress lost (it goes backward). The 42 m fall at idx 85 did not actually occur in my scenario (car stayed on the road), so it is untested.
Where recovery places the car (core, unchanged): x,z at lastCkIdx on the centerline, yaw along the track, speed 0, y = ground + 0.1, grounded cleared (it drops), roll/tumble/stuck/ghost flags cleared, recoveries++. It is accepted any time in the racing phase, including mid-air (tested: mid-air press placed the car at the checkpoint). It never places the car ahead of its last checkpoint, so it gives no forward shortcut; the cost is lost progress plus whatever time penalty the game layer applies (not changed or measured here).
Recover cases run (Real core, plain vs Terrain2/RD2/AIR2, identical outcome): short ditch fall, trapped against a canyon bank, upside-down (state forced by script, not reached naturally), mid-air, major fall. All ended valid. Not tested: Arcade and Drift recover, ranked-run recovery accounting.

## 3-5. Airborne and landing fixtures (320 + 160 runs, 10 looks, flat and sloped spot, 0 and 22 m/s)
Fixtures drop the car into AIR2 with a set attitude; repeat runs were identical (480/480 deterministic).
- four-wheel (1 m): clean on all 10 looks. Impact speed 4.2-4.5 m/s.
- front-first (-0.30 rad pitch): clean (one hard, 14.7 m/s, on mountain slope). rear-first (+0.30): clean. side +/-0.6 rad: clean. nose-down -0.95 rad from 2.5 m: clean or firm.
- 12 m drop: 'hard' on every look, impact 15.0-15.7 m/s, damage 0.31, no roll.
- side-steep 0.95 rad: tumble 20/20; nose-in -1.15 rad: nose-in flip 20/20; both end rolled at rest (they need RECOVER; the car does not self-right). tail-first +0.9: firm, never flips (rear-first can never tumble in this model).
- Sloped spot (8-11% grade): same outcomes except mountain 12-10 (6 of 8 rolled), possibly a steeper local grade or a fixture pose error (pose is set in world angles). Not investigated.
- Landing outcome is identical on every look: impact speed and result do not depend on the surface (sand, gravel, asphalt, grass land the same). Landing absorption by surface is not modelled; adding it needs a new physics ID.
- Suspension: peaks and first-corner order are recorded (aLast.peak / first) in the fixture rows but I did not analyse rebound or tire contact quality. Not validated.
- Flat looks (circuit, industrial, beach): covered by fixtures only (no natural jumps; their normal profiles are unchanged).
I did not run hands-on or visual landing checks and did not tune airborne rotation: no evidence of snapping or freezing appeared in these outputs, but the rotation was not inspected frame by frame.

## 6. Vehicles and eight-car
- The physics has one car model: Sim takes no vehicle argument, so all eight fleet cars share identical physics (gt3 id). Per-car differences are visual only. There is no car-to-car contact in the core (no opponents or traffic; ghosts are drawn only), so air-to-air and post-landing vehicle contact cannot happen and were not tested. Eight cars falling together is therefore eight independent single-car runs; nothing to test beyond single-car.
- Visual, per car (desktop Chromium, kerb pose test after the kerb fix, Arcade Touge): all 8 cars sit within 0.07 rad pitch and 0.031 rad roll on kerb kinds 2, 3 and 4; no page errors. Starter, sentinel, ember, kestrel, drover, corvid, bastion, phantom.
- Determinism: physics fixtures and drive runs repeat exactly.

## 7. CRASH4
Arcade core only (production vs CRASH4 preview, 8 courses, same seeds): drops of 1 to 12 m (with lean up to 0.9) never rolled in either; damage identical within 0.02 (12 m: 0.16-0.18; mountain 0.57-0.59). 24 tree/rock approach runs per course: no rolls in either; cars stopped dead more often with CRASH4 on some courses (12-12: 2 vs 13, 12-15: 2 vs 7, 12-11: 2 vs 4) and less on mountain (13 vs 10). Repeats were identical.
CORRECTION (2026-12-13): the original text here said CRASH4 exists only in the Arcade core. That was wrong. CRASH4 exists in both the Arcade and Real cores (enabled by track.c4). AIR2/Terrain2/RD2 exist only in the Real core, so in Real mode CRASH4 and AIR2 do interact; Arcade has CRASH4 without AIR2/Terrain2. Real-core CRASH4 + AIR2 + Terrain2 results are in the Phase 4/Dec 13 findings. Multi-collision falls were not tested. CRASH4 remained off for normal play; nothing activated.

## 9. Not done
Performance was not re-measured (the earlier desktop road-polish numbers stand: about 4-8 percent more triangles than production, under 1 percent more than the previous pilot; SwiftShader only; the all-in Terrain2/RD2 cost has never been measured; Phase 2/3 changes are profile values and tests). No Android. Ranked/replay interaction not tested. Hands-on driving not done.

## 10. Changes needing new physics IDs / replay work
Everything experimental already does: Terrain2, RD2, AIR2 and the biome profiles (including this forest retune) change ground and driving; the all-in label is gt3-8e944eb7+terrain2+rd2+air2 with no registered server hash. Surface-dependent landing, adding Terrain2/AIR2 to Arcade/Drift, a mid-air RECOVER restriction, and any cliff guard rail with collision would each need a new ID and replay-compatibility work. The kerb draw-height fix is render only (no ID).
