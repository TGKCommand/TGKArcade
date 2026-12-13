# Release candidate: physics IDs, server-core changes and deployment steps

Nothing here has been applied. The backend (`TGKCommand/TGKArcade-backend`) was only read.

## Physics changes in the release candidate (all three modes)
Terrain2 ground, RD2 road surface, AIR2 airborne/landing, wall1 steep-face limit (with the slide-attitude fix), and for Drift the day's look (biome props). CRASH4 code is present but stays gated (`CRASH4.from` far future) for normal players.

## New physics IDs (proposed)
| Mode | Current ID (keeps all historical days) | New ID |
|---|---|---|
| Realistic | `gt3-8e944eb7` | `gt3-t2air2w.1` |
| Arcade | `arcade-a-stable.1` (and `arcade-a-dec3-exact.1` before 2026-12-05) | `arcade-a-t2air2w.1` |
| Drift | `drift-8e944eb7` | `drift-t2air2w.1` |

## Server changes (backend owner, after approval)
1. `submit-mode/modes.js`: `physicsFor(mode, date)` becomes a per-mode table of `{from, id}` (newest first) for Realistic, Arcade and Drift; mirror the same table into the page's `TGKMODES` block. New IDs get a `from` date; until set, `2099-01-01`.
2. `submit-mode`: add `core_real_t2w.js` and `core_arcade_t2w.js` (the page's cores including the t2/rd2/air2/wall1 layer; built by `tools/allin/results/dec13c/scripts/wallpatch.py` + `t2patch`/`mkarc.py`). `redrive` picks the core by the day's pinned physics ID. Old cores are not edited.
3. `submit-run` (Drift): same for the Drift core; the Drift course must be built with the day's look (`lookOfDay`) and `rdEnable/t2Enable/t2Air` applied in the same order as the page.
4. After `generateTrack`, the server applies `rdEnable`, `t2Enable`, `t2Air` for new-ID days exactly as the page does (order matters).
5. Track cache key `date|attempt|salt` gains the physics ID.
6. Check the hosted DB has no constraint listing allowed physics IDs in `mode_days.physics` (NOT VERIFIED).
7. Measure server CPU per verification on the new cores before launch (Node: physics tick cost +5% vs the current core, 123.5 vs 117.5 µs per tick).

## Deployment sequence
1. Jon approves the release candidate after hands-on phone testing.
2. Backend branch with steps 1–5, new IDs dormant (`from` = 2099-01-01). Deploy to staging Supabase; run game-vs-server agreement on recorded inputs for all three modes; re-drive stored historical runs on their old IDs (must be identical).
3. Deploy backend to production (still dormant).
4. Game: copy the release-candidate page to `index.html` with the new IDs in `TGKMODES`, Terrain2 enabled only for days whose pinned physics is a new ID (old days keep the old path), the staff banner removed, CRASH4 still gated.
5. Set the `from` date (a Chicago date; first track of that day) in both server and page tables; push.
6. Watch the first day's submissions (rejections are not stored today: temporary logging needed).
7. Rollback: set `from` back to 2099-01-01 for future days and restore the previous `index.html`; days already played on the new IDs stay on them.
