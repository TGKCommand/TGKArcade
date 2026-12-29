# New look for the Realistic and Drift biomes (staff review page)
`python3 tools/modes-world/build.py` writes `staff-biomes.html` from `index.html`. Looks only: it runs after the world is built and changes ground materials, trees and plants. Course, ground shape, solids and physics stay as they are.
- `biomes.js`: the table `K` says what each biome is made of. The tree, leaf and plant code is taken from `tools/rally-world/rally_world.js` at build time, so both share one source.
- `head.html`, `panel.html`: own storage, no network, day picker. Practice only.
- Industrial is not in the daily rotation, so it has no day on the page. Arcade is not on the page: its physics is handed out by the server only.
