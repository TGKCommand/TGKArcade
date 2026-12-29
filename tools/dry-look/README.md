# Desert and canyon: dust front, cliffs, boulders, rock hits (29 Dec 2026, Jon: "this doesnt look natural or hyper realistic")
Drawing code only. `patch.py index.html rally.html` was run once. Then `tools/modes-world/build.py` and `build_live.py` (rock beds on steep faces and the rock photo for boulders are in `biomes.js`).
A rebuilt Rally page needs `patch.py rally.html` and `tools/surfaces/kerb_lines.py` (its low-graphics part) again.
`far_walls.py index.html rally.html` (once): the far land chooses rock, ledge and light per pixel, canyon benches from their own height step, and the gorge waterfall lies on the wall. `biomes.js` puts the rock photo on it at cliff size; it also works with a page from before this change.
