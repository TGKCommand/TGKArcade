# Phase 2 driving scenarios (Node, Real core, desktop only; no phone testing)

Harness: harness/drive3.cjs. 10 courses (all 10 looks, 12-08..12-17), 6 spots x 2 sides x 2 speeds (15, 30 m/s) x 2 leave angles (10, 25 deg) x 2 modes (brake, scripted recovery pilot) = 96 runs per course.
Baseline = no Terrain2/RD2/AIR2. Profile = Terrain2+RD2+AIR2 with per-biome profiles (core_allin_p.js). Old = same stack with the Touge profile everywhere (5 courses).

| Course | biome/look | rolled base/profile | stuck base/profile | resets base/profile | max air s profile | max roll deg profile |
|---|---|---|---|---|---|---|
| 12-08 | countryside | 0/0 | 0/1 | 0/0 | 0.28 | 31 |
| 12-09 | desert | 0/2 | 4/3 | 6/1 | 1.51 | 103 |
| 12-10 | mountain | 1/26 | 0/14 | 26/15 | 7.31 | 305 |
| 12-11 | countryside+circuit | 0/0 | 0/0 | 0/0 | 0 | 19 |
| 12-12 | mountain+touge | 0/17 | 0/9 | 27/11 | 4.88 | 369 |
| 12-13 | industrial | 0/0 | 0/0 | 0/0 | 0 | 24 |
| 12-14 | mountain+alps | 0/4 | 1/4 | 5/2 | 4.25 | 273 |
| 12-15 | forest | 0/7 | 0/7 | 6/5 | 4.63 | 241 |
| 12-16 | desert+beach | 0/0 | 2/2 | 0/0 | 0 | 15 |
| 12-17 | canyon | 0/15 | 0/9 | 22/12 | 4.10 | 194 |

Old (Touge profile everywhere) vs profile, rolled/stuck: desert 2/6 vs 2/3, mountain 25/14 vs 26/14, forest 4/2 vs 7/7, canyon 16/9 vs 15/9, countryside 0/1 vs 0/1.
Findings: profiles changed little on mountain/canyon, helped desert (fewer stuck), made forest worse (more rolls and stuck; profile needs retuning). Every stuck case on mountain sits 40-50 m below the road at two cliff spots (idx 85, 255): a cliff fall that needs the RECOVER button, not a pilot bug per se. Flat looks (circuit, industrial, beach) never leave the ground: no jump/fall coverage there.
NOT tested: CRASH4 interaction, player-triggered recovery flow, 8-car matrix (scenarios use the default car), landing types, performance, Android.
