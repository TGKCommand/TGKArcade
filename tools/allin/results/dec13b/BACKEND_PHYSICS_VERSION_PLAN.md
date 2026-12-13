# Backend and physics version plan (review only, nothing applied)

Status: inspection of `TGKCommand/TGKArcade-backend` (read-only, via GitHub API reads). No backend file was changed, no physics ID or server core was deployed.

## 1. How server validation works today
- `submit-mode` (Realistic and Arcade) re-drives the recorded input log with the server's own copy of the core (`core_real.js`, `core_arcade.js`), using the track the server builds for that day. Drift and the original race go through `submit-run`, which carries its own embedded core.
- The day's physics is pinned per day (`mode_days`): `physicsFor(mode, date)` returns the ID, and a day set up on a different ID is refused ("this day was set up for a different physics version").
- Current IDs: Realistic `gt3-8e944eb7`, Drift `drift-8e944eb7`, Arcade `arcade-a-stable.1` (previous `arcade-a-dec3-exact.1`, kept for days from 2026-12-05).
- Realistic time = re-driven time plus a time penalty for ticks with all four wheels off track. Arcade and Drift have no penalty. Recovery count is not part of the ranked time.
- `physicsFor` today supports a single previous/from pair, Arcade only.

## 2. Everything in staff-allin7 that changes simulation, and so needs a new physics ID and server core
| Change | Realistic | Arcade | Drift |
|---|---|---|---|
| Terrain2 ground height (terrainH, cliff masks) | yes | yes | yes |
| RD2 road (road surface offset `o.ry`, shoulders, berms, ditches) | yes | yes | yes |
| AIR2 airborne physics and removal of the 14 m cliff auto-recover | yes | yes (replaces the 14 m rule) | yes |
| Look-based props and biome for Drift (more props means more collisions off-road) | n/a | n/a | yes |
| CRASH4 for normal players | yes (gated by `track.c4`) | yes (gated) | yes (gated) |
| Any recovery restriction in the air | not added | not added | not added |

Render-only (no new ID needed): kerb/cliff skirt, hazard markers, Drift look visuals, material and chunk changes. Hazard markers and skirts have no collision.

Geometry check for Drift: geometry, checkpoints and drift zones hashed identical on all ten dates, old vs new; only props differ.

## 3. Proposed IDs (names are suggestions)
- Realistic: `gt3-t2air2.1` (from a chosen start day)
- Arcade: `arcade-a-t2air2.1`
- Drift: `drift-t2air2.1`
Historical days keep the old IDs and the old cores. Never edit the old cores.

## 4. Backend changes needed (exact list, to be made by the backend owner after approval)
1. `modes.js`: generalise `physicsFor(mode, date)` to a table of `{from, id}` per mode (Real, Arcade, Drift), newest first, so old dates return old IDs. Mirror into the page's `TGKMODES` block.
2. `submit-mode`: ship the new cores next to the old ones (`core_real_t2.js`, `core_arcade_t2.js`), choose the core by the day's pinned physics ID in `redrive`. Old ID keeps the old file.
3. `submit-run` (Drift and original race): same, add the Terrain2 Drift core and select by the day's physics.
4. Track build on the server must apply `rdEnable/t2Enable/t2Air` for the new IDs exactly as the page does (the page applies them after `generateTrack`; the server must do the same step with the same order, otherwise verification fails).
5. Track cache keys (`date|attempt|salt`) must include the physics ID.
6. SQL: nothing structural. Leaderboards are keyed by `(race_date, mode)` and the day pins its physics, so old and new results never mix. `mode_days.physics` accepts a new value (check there is no CHECK constraint or enum listing IDs; NOT VERIFIED on the hosted database).
7. Admin: the "new course" and day setup must write the new physics ID for new days.
8. CRASH4: `CRASH4.from` gate stays; set it to the same first day as the new IDs if both launch together, otherwise keep CRASH4 off (`2099-01-01`). Turning CRASH4 on for Drift requires the updated `submit-run` core first (14 of 32 runs diverged in the earlier staging check when it was missing).

## 5. Migration sequence (each step needs Jon's approval; none started)
1. Backend branch: add cores, `physicsFor` table, core selection, with the new IDs scheduled for a future date only (default `2099-01-01`), so production behaviour is unchanged.
2. Staging (Supabase staging project): run the hosted validation script for all three modes on the new IDs: game core vs server core must agree on every recorded log (24 of 24 per cell in the earlier method), and replays from old IDs must still re-drive identically.
3. Replay regression: re-drive stored historical logs (Real, Arcade, Drift, original race) against the new server build and confirm identical results for every old day.
4. Game build: page selects the t2/rd2/air2 layer only when the day's physics ID is the new one (today the staff page applies it by flag). Old days stay on the old path.
5. Deploy backend first (new IDs dormant), then game.
6. Set the start date in `physicsFor` (a Chicago date, first track of the day). Previous day's results, boards and ranked points are untouched.
7. Monitor first day: rejection reasons are not stored today (`submission_log` has only player and date), so add temporary logging or watch function logs.
8. Rollback: set the start date back to `2099-01-01`; days already on the new ID stay on the new ID (they are pinned), so rollback only protects future days.

## 6. Risks and blockers
- Production Supabase runtime version, hosted staging validation for these three IDs, and any DB constraint on the physics column are NOT VERIFIED.
- Server CPU: the earlier optimization report measured 0.3 to 1.8 s per verification; Terrain2 adds terrain height lookups on every step, so server CPU must be measured on the new cores before launch (not measured yet).
- All results in this report are desktop Chromium (software GL) and Node. No Android or real-device test was run by me.
