# Shared world, W0 and W1

Nothing here is loaded by a game. `assets/world-shared/ground.js` is the read-only ground sample, `staff-surface-lab.html` the staff lab.

| Tool | What it answers |
|---|---|
| `w0_runs.mjs record/check FILE` | Do Arcade, Realistic and Drift still drive exactly as they did? 23 fixed runs, one fingerprint of every tick |
| `w0_runs.mjs layer FILE` | The same, while the shared sample reads the course and all four tires at every tick. Also compares the course and the car afterwards with a run without it |
| `w0_runs.mjs rally REF [layer]` | The 41 Rally runs of `claude/rally-integration` (`reference.json`, unzipped) |
| `accuracy.mjs POINTS FILE` | Is the sample the number the driving uses? Points, whole drives, and the names of the ground beside the road. `REF41` = the Rally reference |
| `bake_lab.mjs DIR` | Takes the ground samples of Realistic, Drift and Arcade that the lab shows |
| `shadow.mjs OUT` | A test copy of the game pages with the sample reading along, for before and after numbers. Never for release |
| `lab_page.mjs` | The lab page in a browser: starts, all surfaces, driving, the four games, nothing sent, nothing saved |
| `before_pictures.mjs DIR` | How each of the eleven Rally surfaces looks in the live page, at a fixed place |

`BE` = a copy of the backend repository (the server's own cores are used). The Arcade core stays on the server: it is read from there and never copied here.

# W2: the ground gives way (players' Rally since 2026-12-31; `live_w2.py` joins it to rally.html and renews the file stamps, run it before `staff_w2.py`)

`assets/world-shared/marks.js` keeps every tire's path and presses it into height pictures round the camera. `nearroad.js` draws the road near the car finely, with 3D stones. `rally-ground.js` joins both to Rally without changing Rally's files. `staff-w2.js` is the staff panel. All of it is looks only.

| Tool | What it does |
|---|---|
| `staff_w2.py` | Builds `staff-rally-ground.html` from `rally.html` |
| `preview_w2.py DIR` | The same page on its own, without the race server's address or key |
| `w2_look.mjs OUT shots.json` | Pictures at fixed places |
| `w2_page.mjs` | The page itself: driving, passes, restart, measurements |
| `MARKS=three.min.js w0_runs.mjs rally REF layer` | The 41 Rally runs with the ground giving way under them |
