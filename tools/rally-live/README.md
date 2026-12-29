# Rally in the live game

- `rally.html` and `core_rally.js` are built by `build_rally_page.py` from the approved staff page (`staff-rally-v1-420hp.html`, the 5.9 car at 420 hp with switches b, d, n, w). Do not edit them by hand. The car is fixed in the code; nothing in the address changes it.
- Copy `core_rally.js` to the backend: `supabase/functions/submit-mode/core_rally.js`. The server drives every run again with it. Page and server must be the same build: a new car means a new physics name in `stages.js` (now `rally-r2`), new pars and a new schedule.
- `stages.js`: the seven kinds of stage and how a day's road is made. `hill.js`: the switchbacks, and building a road without shortcuts.
- `pool.mjs` drives roads and writes their par; `roads.txt` is the result for `rally-r2`. `schedule.mjs` makes the day by day plan and the SQL for the migration, keeping Rally out of the biomes the other three games have that day. The plan covers 400 days from 2026-12-28; after that it starts over, so plan more before 2028-02.
- `index.html` shows the Rally card when `rally_state()` says it is open, and always to TGK staff.
- `rally.html?test=1&stage=climb` (staff): a sample road, nothing posted. `?rr=ID&kind=watch|ghost&d=DATE`: a run from the board.
- The country is the rebuilt one from `tools/rally-world` (forest, rain, farm, Alps, desert, coast): `build_rally_page.py` runs that folder's own `build.py` on the 420 hp page, and `stages.js` puts the rebuilt stages under the names the schedule uses. The switchbacks (`climb`) still have the older country. The page needs `assets/rally-world/`. A change in `world_core.js` moves the ground, so it needs new pars, a new schedule and a new physics name once Rally is live.
- `rally-r1` (28 Dec 2026, one evening, staff only): same car, the first look of rain, farm, Alps, desert and coast. `rally-r2`: all six stages in the rebuilt country, same car, same day by day plan.
