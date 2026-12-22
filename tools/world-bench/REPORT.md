# World and physics realism: inventory, stage 1-2 results and plan (2026-12-22)

Branch `claude/world-realism` (TGKArcade), built on main 42d6d4c. Review only: not merged, not deployed. Looks only. `?surf3=0` shows the previous look on the same build.

## Inventory (checked in the code on main, 2026-12-22)
| Area | Live today | Not done |
|---|---|---|
| Biomes | 11 looks in rotation; desert and canyon rebuilds, Pikes Peak look, Gorge, caves are all merged | Alps, beach, industrial, countryside have had no layout-level rebuild |
| Terrain | Terrain2 road corridor, cliff skirts, cave mounds | Far terrain is a coarse grid; a dark fold in a Touge hillside (terrain mesh, already live) |
| Road | Road2 shader, RD2 crown and banking (up to about 8%) | No bump or roughness in physics, only in looks |
| Kerbs | Four kerb types with real height per wheel | Softer kerb height is a physics change (needs new id) |
| Suspension and tires | Realistic `gt3-r5.1`: per-wheel springs, tire temperature, camber, suspension geometry. Drift `drift-d6.1`. Arcade X `arcade-x-proto.2` | Surface roughness input to the tire |
| Crash | CRASH4 in all three games, part damage, felled trees | Tuning only |
| Air | AIR2 attitude, four-corner landing, WALL1 | Tuning only |
| Aero | Realistic: downforce depends on ride height and pitch, drag follows it | Slipstream: does not exist |

Slipstream note: races are timed alone against ghosts. If a ghost gave a tow, a time would depend on which ghost was picked, and the server could not check it without that ghost. It needs a design decision before any code.

## Done (stages 1 and 2)
- Asphalt per biome (color, rubber, shine, dust). Before, one dark grey was used everywhere.
- Ground relief, olive grass instead of bright green, layered rock on steep ground, distance haze tinted by the sun.
- Trees, palms, birches, poplars, bushes, ferns, grass and far groves rebuilt as leaf cards from one painted picture (`atlas3`).
- Grey rocks rebuilt from the sandstone forms in each biome's stone; new skin for all rocks and mesas (`rockSkin3`), with moss, snow or dust on top.
- Building skins: ribs, boards, seams, rain streaks, rust (`builtSkin3`).
- Kerbs: cast one-meter blocks, rubber on the inside, solid paint kept. Deep skirts are concrete, not striped.
- Colliders, positions, tree numbers and random streams unchanged.

## Measured
- 55 fixed views (11 looks x 5), High: triangles -22.7% on average (-10% desert to -34% gorge), draw calls +1.2%.
- Software-rendered frame cost, world only: Low about +7%, High about +10 to 13%, with run-to-run noise near 10%. First version was +30% on High and was reworked. A phone GPU will differ; NOT measured.
- Live page, forest: race starts, tree felled by the car, High and Low, no errors.
- All changed lines are inside the world renderer. Physics cores and car builder byte-identical to main.
- Merges cleanly with `claude/rs-final` (vehicle chat) as of 2026-12-22.

## Not tested
Real phone, real GPU, human driving, Watch all with a full field, night on every look.

## Plan
1. Phone check of stage 1-2 with `?perf=1`, Low and High. Gate for everything below.
2. Shared checkpoint with the vehicle branch: world plus RS cars, 20, 40 and 60 cars in Watch all.
3. Terrain: far landscape shape, hillside folds, water edges, tree lines.
4. Road roughness, kerb height and tire response together, in a staff preview with a new physics id. Driven by Jon before any ranked use.
5. Crash, landing and aero tuning, same rules. Slipstream only after the design decision.

Tools: `tools/world-bench/` on the branch.

## Stage 3 (2026-12-22): sky, mountains, water, weather looks, footing and edges

Looks only. No physics, collider, validator or physics id change.

- Floating trees: the distant groves were one flat 18 m clump at one height. On Alps slopes the downhill trees hung up to 28 m up, and 24 of 180 clumps stood past the edge of the land. Each tree now has its own footing. Those with none (too steep, in water, off the land) are not drawn: Alps 829 kept, 164 dropped. The other scattered trees, rocks and buildings use the same check.
- Edges: the roadside strip used the Forest ground recipe in every biome and its texture restarted every section. It now takes the land's own color and the texture runs through. Gravel beds fade out at edge and ends. A thin grit/grass/snow strip crosses the road and kerb edges and kerb ends. Skipped on bridges and drops.
- Loose stones are shaped, in the biome's rock colors, in drifts and on gravel beds. Cliff rock no longer has a woven pattern.
- Sky, water and haze share one set of colors and one sun. Far ridges are real shaded land. Weather looks: dawn, overcast, mist, rain. No race day uses them; rain does not change grip.
- Checks: 11 looks on Low, Medium, High: no shader errors. Live-page Forest race on High and Low: no errors.
- Frame cost against today's live look, software renderer, 2 biomes: High +13.0%, Low +13.8% (measured before the last mountain and cliff texture edits).
- Not tested: real phone, human driving, Watch all with 20/40/60 cars, joint build with the vehicle branch.
- Known: a few solid trees on cliff edges still show a gap on the downhill side of the crown; Gorge bridge has tree tips poking past the deck edge; tree cards look flat if the camera is inside a tree.
