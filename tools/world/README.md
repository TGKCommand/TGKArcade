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
