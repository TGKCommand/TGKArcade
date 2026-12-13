# TGK all-in: December 13 consolidated completion report

Branch `claude/allin-staff-build`. Review build: `tools/allin/results/dec13/staff-allin3.html` (kerb fix 13f4e53 + forest retune; md5 2e38ba9a...). NOT published: a staff preview URL needs a main push (proposed `https://race.tgkmotorsport.com/staff-allin3.html`), which waits for Jon's approval. Nothing merged or deployed. All tests are scripted: Node cores and desktop Chromium on SwiftShader (software GL). No Android or hands-on testing.

## 1. Forest correction
Profile `{S:.55, UE:26, D0:.55, hbK:.7, WI:2.3, Df:.38}` with default max bank 0.08 (slope/ditch/swale values kept). Dec 15, 96 runs/condition: before rolled 7 / stuck 7; after rolled 4 / stuck 2; plain ground 0/0. Terrain is not flattened (slope, ditch, swale unchanged). Included in staff-allin3.

## 2. Mountain valley walls (12-10; the walls are generated terrain, identical on plain ground)
- idx ~76, right side, straight road, 18 m drop 4 m past the edge: recommend KEEP as hazard plus a visual-only warning (post line / reflective markers; no collision, no physics change). A straight has no cue.
- idx ~248, left side, about 53 deg bend, 23 m drop: recommend KEEP as hazard plus visual chevrons on the bend. Course-geometry changes would shift the daily course and its par/checkpoints.
- Physical guard rails: not added. They would need new collision physics = new physics ID, replay/ranked incompatibility with existing runs, and a re-validated par. Other cliff courses: 12-12, 12-14, 12-17.

## 3. Recovery (fallmodes.cjs: 8 cliff spots Real, 8 Arcade; Drift has none)
Cases: (A) fall then press at rest; (B) press mid-air; (C) forced upside-down then press.
- Real: A 8/8 placed at last checkpoint, upright, never ahead, falls up to 55 m (41 m fall on 12-12 is the closest to the "42 m" case; the original idx-85 scenario never fell); B 8/8 upright and grounded (6/8 exactly at the checkpoint index, 2/8 one index behind, never ahead); C 8/8.
- Arcade: same results, 8/8 each; falls only up to 15 m. In 4 of 8 falls the Arcade run had two recoveries (it recovers automatically as well; it is one extra recovery count).
- Drift: courses are circuits with no cliffs, so no fall test is possible. Normal, upside-down and short off-road recovery tested in Phase 4 (placed at checkpoint, centerline). Browser: RECOVER button worked in all 30 combos.
- Ranked accounting: the client only counts recoveries (shown in results); no time penalty exists, the clock keeps running, so a recovery costs the progress since the checkpoint. Server-side validation not inspected (backend out of scope).
- Mid-air recommendation: keep available in all modes (no stuck-in-air trap); it gives no advantage because it returns the car to the last checkpoint and loses progress. If a mid-air restriction is wanted it is a rule change (new physics ID).

## 4. CRASH4 (Real core with AIR2/Terrain2; Arcade core)
Confirmed: CRASH4 is in both cores, gated by `track.c4`; the staff build sets it on. Real runs it with AIR2/Terrain2 (96 runs/course earlier: no crashes or NaN). c4more.cjs (Real, dates 12-10/15/17, 10 trees each at 26 m/s, c4 off vs on): all finite; recovery after impact 10/10 on checkpoint, upright, never ahead (all six condition rows); mean rest distance from the tree drops from 54/63/27 m to 25/28/13 m (the car is stopped near the tree). Stopped dead: off 2/0/6, on 0/2/5 per 10, so no consistent increase here; the earlier forest-run figure (5 to 18 of 42) comes from an earlier fixture. Airborne collision with trees (launched 4 m up), 10/10 landed afterward with no NaN, but the hit counter never fired, so airborne tree contact and multi-impact counts are NOT measured, and rock impacts are not tested here. Arcade production vs CRASH4: drops never roll.

## 5. 10 x 3 matrix (browser, Low quality, staff-allin3; each: start to GO, 4.5 s of driving, RECOVER button; errors = JS page errors)
All 30 combinations: started, rendered (contact sheets `matrix/sheet_*.jpg`), drove with finite state, RECOVER returned the car to checkpoint 5, zero page errors.
- Realistic (10/10): Terrain2 + RD2 + AIR2 on, looks countryside, desert, mountain, circuit, touge, industrial, alps, forest, beach, canyon, each distinct.
- Arcade (10/10): same looks and biomes; Arcade has no Terrain2/RD2/AIR2 by design (separate core).
- Drift (10/10 start/drive/recover): defect/finding: Drift always loads the same countryside "circuit" look on all 10 dates, so Drift has 1 look, not 10. Needs a design decision.
Not covered by the matrix: airborne/cliff behavior per look in the browser (covered by the Node tests above), results screen and menu navigation beyond the preview entry, full-length races. Driving distance in the browser is short (software GL runs the game slowly), so handling was only checked for sane acceleration and finite state.

## 6. Vehicle equality
`Sim` takes only the track (`new Sim(t)` / `new C.Sim(track)` across the page); neither core mentions a car or body id; the page never writes per-car values into the sim. So all 8 cars share identical competitive physics by construction. Contact audit: tires within 8 mm of visual radius on all wheels (Sentinel, Bastion, Kestrel measured). I did not run a per-car driving comparison in the browser; the deterministic core cannot differ by car.

## 7. Performance (desktop SwiftShader only; real-GPU frame times unknown)
Touge 12-12, camera shot, calls / triangles / median frame ms:
- Low: production-like 127 / 205,378 / 490; allin2 135 / 216,760 / 536; allin3 135 / 216,760 / 556.
- High: production-like 176 / 488,858 / 658; allin2 184 / 509,168 / 714; allin3 184 / 509,168 / 734.
Added cost: +8 draw calls and +5.5% triangles (Low), +4.1% (High). Frame times are software-rendered, only useful as relative numbers (about +13% Low, +12% High; includes noise). Vehicle render cost and terrain chunking were not separately profiled.

## 8. Remaining blockers / required testing
Android and hands-on testing of every mode; real-GPU frame times; Drift look variety decision; airborne tree/multi-impact and rock measurement; mountain safety markers (visual) not built; server-side ranked handling of recoveries. Changes needing a new physics ID: the whole Terrain2/RD2/AIR2 stack, any surface-dependent landing (core_p4 air3 experiment, off), guard rails, mid-air recovery restriction, Terrain2 in Arcade/Drift. The kerb draw fix and forest profile are experiment-stack changes (the stack already has no approved ID).

## Commits
Kerb fix publish 13f4e53 (main, staff-allin2); branch 0763ae4 (Phase 3), a0ef8af (CRASH4 correction), eb69700 (contact audit); this report's commit is below in the chat.
