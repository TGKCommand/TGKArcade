# Cedar Touge road realism pilot (`?road=2`), first version

Branch `claude/road-realism-pilot`, base production main `96823c0`. OFF by default; Cedar Touge only (`look === 'touge'`). Looks only. Nothing merged or deployed.

## What is implemented (all in one `ROAD2 BEGIN/END` block in `index.html` plus 3 read-only hooks)
- **Asphalt**: seeded tileable aggregate map (stone tone, stone height, macro tone, fine sand; 128/256/512 px for Low/Medium/High), sampled at 3 rotated world scales, fading with view distance (no shimmer, no repeating grid). Specular varies with polish, wear, sealant.
- **Detail, all placed from the track seed, never random per load**: longitudinal and transverse cracks, tar-sealed cracks, fatigue (alligator) cracking in wheel tracks (Medium and High), saw-cut patches with sealed rims, round filled repairs, paving seams and cold joints, wheel-track polish, oil drip, braking rubber (uses the existing braking-zone amount), ragged edge erosion, exposed aggregate, gravel drifts, edge cracks.
- **Markings**: separate mesh on the same rows, +1.2 cm and depth offset. Edge lines continuous, centre dashed on open road and solid where the road tightens, painted with wear, chips, ragged edges and gaps. Dash ends are cut at exact metres.
- **Edge construction**: ragged asphalt-to-gravel fringe laid on the drawn shoulder rows, up to 1.5 cm gravel build-up, scattered rockfall (instanced: Low 0, Medium 520, High 1300). The existing gutters, grates and walls from `roadsideWorks` are kept (dependency noted for the architecture).
- **Quality**: Low = 128 px map, 1 long crack per cell, no fatigue cracking, no bump, no rocks. Medium = 256 px, full detail, rocks. High = 512 px, plus visual-only bump from the aggregate height. Materials are built once per world, the aggregate map is cached and shared; nothing is created per frame.

## Physics isolation (non-negotiable) - results
- `static_check.py`: the ROAD2 block has no writes to `track.Y/surf/K/X/Z/TX/TZ/S/N/width/...`, no mutating calls on them, no writes to `TGKCore`, no `Math.random`; every `TGKCore` block is byte-identical to production; every changed line outside the block is an allow-listed read-only hook. **PASS.** Self-test: 4 injected violations (index write, `.fill`, `+=` on surf, `Math.random`) are all caught.
- Presentation-only shader normals (bump) never reach physics. No crown, banking, crossfall, grip or collision change.
- **Tick-by-tick parity, whole-page, pilot `?road=2` vs production, 1,500 ticks each, every sim field hashed per tick, with all rendering running** (desktop Chromium + SwiftShader, not a phone):

| Mode | Course look | Car | Result |
|---|---|---|---|
| Real | touge 06 Dec | sentinel | identical, 0 page errors |
| Real | touge 12 Dec | drover | identical, 0 page errors |
| Arcade | touge 12 Dec | corvid | identical, 0 page errors |
| Arcade | desert 06 Dec | ember | identical (road=2 inactive on this look) |
| Drift | circuit 12 Dec | kestrel | identical (road=2 inactive) |
| Drift | circuit 28 Dec | bastion | identical (road=2 inactive) |

Honest notes: Drift courses are always the Circuit look, so `?road=2` never activates in Drift; the Drift rows prove only that the flag does nothing there. The physics takes no vehicle ID, so the car does not change the simulation; only 6 of the 8 vehicles were in these runs (sentinel, drover, corvid, ember, kestrel, bastion); phantom/Umbra, starter/Vesper were not run through parity because of time. Contact checks (wheel-to-ground gap) show the same median 2 mm in both pages.

## Captures (desktop SwiftShader, not a phone)
Same course seed (Real, 12 Dec, Touge), same car position, same cameras, old = production look, new = `?road=2`: cockpit, chase, low roadside, elevated, distant, plus a macro close-up; day, dusk, night; Medium quality; one spot (a straight). Contact sheets `captures/sheet_day|dusk|night.jpg` (left old, right new). Full-size set in the session workspace. Not captured: the braking-zone spot, Low and High quality images, other biomes (out of scope).

## Measurements (desktop SwiftShader software GL: relative only, NOT phone numbers)
Elevated camera, `renderer.info`: draw calls +2 (Low), +4 (Medium), +5 (High); triangles +15k (Low), +16k (Medium), +17k (High, includes ~1,300 rocks in cells that are in view). Median frame time on software GL is within noise (Low 497 vs 491 ms, Medium 596 vs 602 ms, High 668 vs 688 ms). Course load, same page, ±: 1.3 vs 1.2 s, 1.2 vs 1.0 s, 0.9 vs 1.2 s (noise level). Texture memory (computed from sizes, not measured): new map 0.09 / 0.35 / 1.4 MB; the old Touge road built three 512x512 canvas tiles (about 4 MB with mips) which `?road=2` no longer creates, so net texture memory falls. **No mobile numbers exist; phone cost is unmeasured.**

## Road material inventory (Touge, `?road=2`)
Asphalt (aggregate, binder, macro tone, wheel-track polish, oil, rubber, edge erosion, gravel drift); tar seal; open crack; fatigue crack; patch (fresh dark / aged light) with tar rim; paving seam; cold joint; edge paint (white, worn); centre paint (white, dashed/solid, worn); edge gravel fringe; rockfall. Kept from production (not owned by ROAD2): drawn shoulder, gutters, grates, walls, kerbs. Vertex-colour braking and wheel-track layer of production is still read by the shader.

## Known defects / open decisions
1. The new road reads darker than production, close to flat dark at night and far distance; the base tone (0.20, 0.215, 0.24) wants a Jon decision and probably a lift.
2. Cracks are cell-cut and can look long and bold on the centre line (cockpit shot); needs a density and width pass.
3. Roadside capture shows the concrete wall and gutter unchanged; drainage is not rebuilt, only the fringe added.
4. Edge fringe and rocks were checked visually only in the elevated and distant shots, no close roadside review yet.
5. The test harness car appears mid-air/tilted in some shots in both old and new (a frozen-sim artifact, identical in both).
6. Dusk/night paint has no retro-reflection.
7. Low and High were only measured, not visually reviewed. Real-device and phone testing: none.
8. Dependency: `roadsideWorks` and `shoulderMesh` are separate material owners; the architecture should fold them under one road owner before biome rollout.
