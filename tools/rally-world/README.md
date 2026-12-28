# Rally world: how a rebuilt stage is made

Staff only. Page: `staff-rally-forest.html`, built by `tools/rally-world/build.py` from the newest approved Rally page (`IN` at the top of the script). Nothing here edits the Rally page's own files or the car.

| Part | File | What it does | Reused by other biomes |
|---|---|---|---|
| Ground law | `world_core.js` (`rwG`) | One height for every point: road crown, verge, ditch, cut bank, built-up side, rolling land. Wheels and picture both use it | Yes: add a row to `RW_LAND` |
| Grip edge | `rwEdge` | Where gravel ends and growth begins, for the wheels and the picture | Yes |
| Solid things | `rwProps` | Trunks, boulders, stumps, fallen trees, timber, poles, pipes, fence posts. The same list is drawn and hit | Yes: change the mix |
| Ground picture | `rally_world.js` (`groundMat`) | Seven scanned grounds blended by what lies there. One material for road, verge, bank and forest, so there is no seam | Yes: swap the scans |
| Forest | `rally_world.js` | Trees near the car are built branch by branch; the rest are single pictures that also throw the shadows | Yes: other trees through `bake/` |
| Undergrowth | `rally_world.js` | Strips of real grass, fern, nettle and shrub | Yes |
| Roadside | `rally_side.js` | Fence, power line, drain pipes, timber stacks, boards | Yes |
| Baking | `bake/`, `pack.py` | Turns CC0 scans from Poly Haven into light pictures and shapes (`assets/rally-world/`, about 5.5 MB) | Yes |

A stage uses all this when its entry in `TGKRallyStages` has `world: 'forest'`. Without it, nothing changes.

Checks: `node check.cjs same <page A> <page B>` (older stages tick for tick) and `node check.cjs off <page> forest` (480 runs off the road).

## Countries (Dec 28)
`countries.js` says what each country is made of (grounds, trees, plants, light); `RW_LAND` in `world_core.js` says how its land lies. Stages with `world:` get the rebuilt land: forest, rain2, farm2, alps2, desert2, coast2. The older stages stay untouched beside them for comparison. `pack2.py` makes the pictures and `data2.js`. Coast: `rwShore` makes a cape, the sea sheet is `rwSeaSheet`.
