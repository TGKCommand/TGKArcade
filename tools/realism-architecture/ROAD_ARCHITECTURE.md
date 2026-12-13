# Workstream 3: Road surface realism: audit, shared material architecture and Cedar Touge reference proposal

Status: audit and proposal only for the global system. No rollout. The shipped Touge road-surface layer (vertex colour only) is the starting point.

## 1. Road rendering audit (main 96823c0)
- **Geometry:** `roadMesh` lays the road as a ribbon of `N` rows by **6 strips** across (columns at 0, .2, .42, .58, .8, 1 of the width), height `track.Y + 0.03`. UV runs 0..1 across and `S/10` along, so the tile repeats once per 10 m of road (tile pixel size is measured in Phase 1).
- **Material:** a canvas-2D generated tile (`roadDraw`) from four styles in `ROAD_STYLES`: **B** (fresh asphalt, edge and centre lines), **B2** (circuit: no centre line), **C** (country, pale, cracks, patches, dust), **D** (dusty rally, scuffs, sand). `roadPair` picks two styles per day and `roadMixAt` blends them along the road by noise. Ten looks therefore share four tile styles.
- **Per-vertex layer:** rubbered line on the circuit, braking zones, section wear (3 sections of 140 m), and the Touge surface layer added in the live release (edge wear, patch tint, wheel tracks), all as vertex colour.
- **Kerbs, shoulders, roadside works, decor:** `kerbMesh2`, `shoulderMesh`, `roadsideWorks`, `roadsideDecor` (dressing, drawn from the same track arrays).
- **Physics surface** is separate: `surface(t,x,z)` in the core returns grip and kind. Nothing in the drawing path writes to it.
- **Known limits of today's road:** flat ribbon (no visible crown or edge profile); the tile repeats every 10 m (visible repetition on long straights is possible; to be judged in the captures) and is drawn with `Math.random()` at load, so its detail differs between page loads (looks only); no normal or roughness response, so close-range grain depends on the tile's pixels; markings are painted into the tile, so they cannot wear independently or follow a banked edge differently from the asphalt; shoulders are separate meshes whose drawn height sits 6 to 10 cm above the physics ground (known, handled in the contact layer).

## 2. Material and geometry inventory (to complete in Phase 1 with measured sizes)
Tile canvas sizes and counts per quality, texture memory per look, vertex counts per road (N x 6 x ...), draw calls for road, kerbs, shoulders, markings per look. These are measured, not estimated, and are scheduled as the first task of the reference implementation.

## 3. Proposed shared road material architecture (one library, coordinated with Workstream 2)
- **`RoadMaterialLibrary`** inside `RoadSurfaceSystem`: a small number of shared materials, built once per page and reused across days: asphalt (several wear grades), concrete, dirt, gravel, snow/plowed. Each is a pair of tileable textures (aggregate albedo and a macro-variation texture at a different scale and rotation, to break repetition) plus constants for gloss, drawn with one `ShaderMaterial` or a patched `MeshStandardMaterial` (decide by measurement).
- **Detail by distance:** fine aggregate sampled in the fragment shader only near the camera, fading to the albedo at range; Low uses vertex colour plus the base tile only.
- **Markings as a separate layer:** drawn as thin decal strips following the same row data (one draw per marking type), so they follow elevation and corners exactly (they use the same `X, Z, Y, TX, TZ` arrays) and can wear independently (paint-loss mask).
- **Wear and repairs as data:** a per-day, seeded `RoadWearPlan` (cracks, patches, joints, repaired cracks, rubber, edge breakup) generated from `track.seedStr`, so it is deterministic per day and shared by all players, drawn into a vertex-colour and mask channel (no per-frame work).
- **Edge profile as presentation only:** the visible edge row can drop a few centimetres below the driven surface into the shoulder; the driven surface (`surface()`) and its normals are untouched. Anything that cannot be drawn without changing the surface (true crown, crossfall, banking) is **left out** and recorded in the limits list.
- **Transitions:** asphalt to gravel, dirt, grass, sand or snow via a blend strip on the shoulder mesh with scattered debris instances (one instanced mesh per debris type), no change to collision.
- **Budget rules:** no per-frame material creation; one transparent overlay at most for markings; instancing for debris; LOD by distance; all textures created once per page at a size set by the quality level.

## 4. Biome road profiles (data records in `BiomeProfile.road`)
| Look | Base | Wear | Markings | Shoulder transition | Extras |
|---|---|---|---|---|---|
| countryside | pale weathered asphalt | patches, long cracks | faded | gravel, grass creep | repaired sections |
| forest | dark asphalt | leaf litter, moss at edges | worn | grass, roots as visual lumps | organic debris |
| mountain | worn asphalt | patch repairs, rough edge | partial | gravel, rock | drainage channels, rockfall, guardrail |
| alps | wet-dark asphalt | salt staining | partial | snowbanks, plowed edge | winter treatment |
| desert | sun-bleached | dust, sand drift | faded | eroded sand shoulder | sand over edge |
| beach | coastal asphalt | salt stain, sand | faded | sand | sand accumulation |
| canyon | worn asphalt | rough shoulder | partial | gravel, rock | rockfall |
| circuit | racing asphalt | rubber line, braking zones | fresh and crisp | kerbs, run-off | grid, pit lane, repairs |
| industrial | asphalt plus concrete panels | heavy-use wear | worn | concrete | utility covers, drainage, repairs |
| touge | narrow mountain asphalt | patches, worn edge lines | worn edge lines | gravel | drainage, rockfall |
Winter and dirt/gravel road types in the request map to alps (snow) and to dirt or gravel shoulders; there are no dirt-road courses in the present generator, so dirt and gravel road surfaces are **designed into the library but not applied to a course** until Jon decides to add such a look.

## 5. Texture and geometry strategy
Texture sizes per quality (Low 256, Medium 512, High 1024 for the tileable aggregate; macro texture one size lower), mip-mapped, anisotropy set from the existing quality; geometry stays the 6-strip ribbon on Low and Medium, High may add edge-profile rows (the extra rows only for the visible lip). Instanced debris with a per-quality cap.

## 6. Performance budget
Same targets as Workstream 2 section 6, plus: road material memory under 16 MB, road draw calls not more than today's +2 (markings, debris), zero per-frame allocation. All to be verified on real phones (Workstream 4). No mobile claim is made here.

## 7. Cedar Touge reference implementation proposal
Scope: Cedar Touge only, behind a flag (`?road=2`, default off), built on a branch, Real/Arcade/Drift unchanged. Steps: (1) measure today's road cost; (2) add the shared aggregate and macro textures and the distance-fade shader for asphalt; (3) markings as a separate strip layer with paint wear; (4) `RoadWearPlan` for Touge (patches, repaired cracks, joints, rubber in wheel tracks, drainage at the edge); (5) gravel-to-asphalt edge blend with instanced debris and rockfall; (6) Low/Medium/High variants; (7) before/after captures at all camera positions and three times of day, plus frame-time measurements on real devices. Stop for Jon's review before any other look.

## 8. Visual comparison plan
Fixed camera set (cockpit, chase, low roadside, elevated, distant), three times of day, three quality levels, old vs new via `?roadold`-style flag, same seed and car position, a contact sheet per look. Desktop captures are for look only. No mobile claim without devices.

## 9. Physics separation proof (method; run for every future commit)
(a) The build asserts that all `TGKCore` copies equal the base build and that no experiment strings exist; (b) in-browser tick-by-tick state-hash comparison of the new page against the live page across looks and modes (done for the live release: 18/18 identical); (c) Node parity of the core against production (91 logs, identical traces and server re-drive results); (d) a static check that road-system code never assigns to `track.surf`, `track.Y`, `track.K` or any array the core reads (to be added as a test). Features that would need (d) to fail are dropped and listed.
