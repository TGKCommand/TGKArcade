# World feel: how the car meets the ground and the scenery (staff review pages)
Built into `staff-biomes.html` (Realistic, Drift) and `staff-rally-forest.html` (Rally) by their own build scripts. Nothing here runs in the public game.
- `feel_core.js`, `apply.py`: injected into the simulation core at build time. Everything sits behind `track.feel`, set by `TGKCore.feelOn(track)`. With it off, every tick is the same as the live page.
- Realistic and Drift: the body rides on four springs and dampers with real travel, instead of being held to the ground. Ground texture per biome, landings, a floor that grounds out, bushes that drag and fold, posts and boards that break, trees that break or stand by trunk size and speed.
- Rally: 5.9 is the default and unchanged. The switch (`?feel=new`) adds only the trees, bushes and posts. Suspension, tires, brakes and engine stay 5.9.
- Switches: `?feel=old` on the biomes page, `?feel=new` on the Rally page, or the buttons in each menu.
## Checks
`node tools/world-feel/lab.cjs` (bumps, drops, trees, bushes) and `node tools/world-feel/rough.cjs real|drift` (rough driving in every biome, old against new; looks for bad numbers, jumps in position, a car under the ground, rollovers).
Before the public game can use it: the ranked replay check on the server needs the same code, and old replays must keep the old feel.
