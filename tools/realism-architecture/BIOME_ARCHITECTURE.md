# Workstream 2: Global biome and environment realism: inventory and architecture proposal

Status: audit complete (2026-12-13 pass added in section 9); proposal only. No code written. Visual only; no physics change. Stops here for approval.

## 1. Inventory (verified in `index.html` at main 96823c0)
- **Looks (`track.look`, 10 over an 80-day sample):** countryside, canyon, forest, mountain, alps, desert, beach, circuit, industrial, touge. The core also carries 6 numbered terrain biomes (`BIOMES` 0 to 5); a day's `track.biome` was one of desert, countryside, industrial, mountain, forest, canyon in the sample, so **look** (appearance) and **biome** (terrain generator) are two different axes. Beach, alps, circuit and touge are looks over the shared terrain biomes. The list was not assumed: it was sampled from `generateTrack` over 80 days.
- **Modes:** Arcade, Real, Drift. Arcade is served its core by the `preview-core` function; Real and Drift use the page core.
- **Vehicles (internal ids, `CAR_IDS` plus the starter):** sentinel, ember, kestrel, drover, corvid, bastion, phantom (shown as Umbra), starter (shown as Vesper). The physics core takes no vehicle id (searched); the server stores `car` only as a label. So handling is the same model for all eight and visual systems are what differ per car.
- **Rendering entry points:** `buildWorld(THREE, track, q)` (scenery, fog, sky from `PALETTE[LK(track)]` and `LOOK2_ATMO`, day/dusk/night mood), `roadMesh`, `kerbMesh2`, `shoulderMesh`, `roadsideWorks`, `roadsideDecor`, `waterMeshes`, `cullScenery`, vegetation (`VEGFX`, `PROP_LOD`, `PROP_HI`), car lighting/shadows, part damage (new), garage renderer.
- **Existing quality system:** `QUALITY = {low, medium, high}` with `scenery` count, `shadows`, pixel ratio, `fogFar`, `maxPix`; default Low on touch screens, Medium otherwise; stored as `tgk.quality`. Low also selects lighter prop models (`PROP_LOD`); only High gets the fullest bushes and grass (`PROP_HI`).
- **Not yet inventoried (stated so it is not assumed):** per-look particle and weather effects, reflections (none seen so far), a per-look cost table, and the garage's own lighting path. These are Phase 2 audit items.

## 2. Principle
The page already has the right seam: **the renderer reads `track` arrays and `q`; the physics reads its own copy of the terrain through `surface()`.** Nothing proposed writes into the core or reads render objects back into the simulation. A new system may read telemetry the sim already exposes (speed, slip, surface kind, damage) and may only draw.

## 3. Shared architecture (adapt, do not duplicate)
One module object, `TGKWorld`, built inside the existing page (single file), with profile-driven parts. Names adapt the suggested list to what exists:
| Component | Replaces / wraps | Role |
|---|---|---|
| `BiomeProfile` table | `PALETTE`, `LOOK2_ATMO`, `ROAD_STYLES`, scattered `LK(track)===` branches | One data record per look: palette, atmosphere, road profile id, shoulder profile id, scenery set, effects list, per-quality overrides |
| `RoadSurfaceSystem` | `roadDraw`, `roadMesh` strips, `kerbMesh2` | Material library plus road geometry presentation (see Workstream 3). The single place where road materials live |
| `TerrainPresentation` | `shoulderMesh`, `roadsideWorks`, `roadsideDecor` | Verge, shoulder and roadside dressing |
| `VehicleContactPresentation` | wheel seating (live), lift to drawn shoulder | Already in production; stays in this layer |
| `VehicleDamagePresentation` | `partdmg.js` / `pdgame.js` (live) | Already in production |
| `EffectsSystem` | dust, sparks, skid, debris | Telemetry-driven, pooled, capped per quality |
| `WeatherPresentation` | none yet (alps snow is dressing only) | Optional, flagged, off by default |
| `QualityManager` | `QUALITY` | Extend the three presets with the new per-feature levels, keep `tgk.quality` and the defaults |
Feature flags: one `?gfx=` parameter list and a `window.TGK_GFX` object, default values from the profile, so each experiment is reversible and URL-testable like the existing `?roadold`, `?pdoff`.

## 4. Quality plan (Low / Medium / High; mobile-first)
Per feature, a level chosen by preset: road detail (tile size/variants, normal-like shading via vertex colour only on Low), terrain detail, vegetation (existing `PROP_LOD/HI`), shadows (High only today), particles (cap per preset), weather (off on Low), distance detail (`fogFar`, existing), damage rendering (detached-part cap: today 6; proposal Low 2, Medium 4, High 6; needs Jon's approval because it changes what players see). Presets stay user-selectable and default to Low on touch devices as today.

## 5. Biome compatibility matrix (what each system touches, current state; "R" = already present in some form, "P" = proposed)
| Look | Road material | Shoulder / verge | Debris and decor | Effects | Notes |
|---|---|---|---|---|---|
| countryside | R (style C) | R | R | R dust | grass encroachment P |
| canyon | R | R | R rocks | R | rockfall debris P |
| forest | R | R | R trees | R | leaves, moss edges P |
| mountain | R | R | R cliffs | R | drainage, guardrail P |
| alps | R (dressing) | R | R | none | snow, salt, plow edges P |
| desert | R (style D, sand dust) | R | R | R | eroded shoulders P |
| beach | R | R | R | none | sand and salt P |
| circuit | R (style B2, rubber line) | R kerbs | R grandstands | none | grid and pit markings P |
| industrial | R | R | R containers | none | utility covers, concrete joints P |
| touge | R (new surface layer) | R | R | none | patching, drainage P |
Every row works in all three modes because it is render-only; Arcade's different core and Drift's course do not change the drawing path.

## 6. Performance budget (proposal; to be measured on devices, not assumed)
Targets for Medium on a mid-range phone: no more than +10 percent draw calls over production, +0 per-frame material or texture creation, texture memory for roads under 16 MB total, particle count per the preset caps, GPU frame cost for new systems under 2 ms. Measured numbers are produced by Workstream 4 on real devices. Until then these are targets, not results.

## 7. Phases (each stops for Jon's approval)
1. Finish the audit above (effects, weather, garage, cost table) and freeze `BiomeProfile` fields. 2. Quality manager extension and flags, no visuals change. 3. Road material library (Workstream 3 reference). 4. Terrain presentation per look, one look at a time. 5. Effects and weather. 6. Rollout per look behind flags, then defaults.

## 8. Risks and dependencies
Single-file page growth (size and parse time on low-end phones); canvas-generated textures cost memory at load (budget above); two competing material systems if the road and biome work are not merged into one library (this proposal makes `RoadSurfaceSystem` the only material owner); Arcade core delivered separately means any visual that reads physics state must read only fields both cores expose.


## 9. Audit completion (2026-12-13; read from `index.html` at main 96823c0, nothing run on devices)

**Confirmed structure**
- `track.look` is appearance and is what `LK(track)` returns; `track.biome` is the terrain generator and only picks terrain shape and scenery mix. `BiomeProfile` keys on **look** (10 records) and carries a `terrain` field naming the biome used, not the other way round. Drift courses are always the Circuit look.
- **Road material owner:** `roadMesh` (plus `kerbMesh2`, `shoulderMesh`) is the only road renderer. The Cedar Touge pilot (branch `claude/road-realism-pilot`, `?road=2`) replaces its material from inside `roadMesh` and adds a separate marking mesh and an edge group; there is no second road renderer. The final architecture keeps that: `RoadSurfaceSystem` is `roadMesh`'s material and marking factory; nothing else creates road materials.

**Particles and effects (existing)**
- Tire smoke and dust: one pooled `Smoke2` (Low 520, Medium 1100, High 1800 particles) plus a separate ghost pool (160 / 360 / 600), so a ghost cannot take particles from the player. Colour, amount, size and life come from `SURF_FX`, keyed by **surface kind** (asphalt, concrete, gravel, dirt, grass, sand), not by look. So dust already follows what the ground is, in every look and mode, and a per-look particle table is not needed; new looks only need correct surface kinds.
- Exhaust effects (`TGKFX` Trails/Smoke), crash debris (24 piece cap, pooled, measured earlier), sparks: pooled, capped, quality-independent except the Smoke2 sizes above.
- Paint dust on the car is a shader layer, not particles.

**Weather and atmosphere**
- No rain or snow particle system exists. Alps snow is ground and prop colour only. Fog is `THREE.Fog(pal.fog, fogNear 120, q.fogFar * fogMul)` per look; sky and sun colours come from `PALETTE` and `LOOK2_ATMO`; day, dusk and night are palette moods.
- `WeatherPresentation` stays "none yet"; it is optional, off by default, off on Low.

**Lighting and reflections**
- Race world: one hemisphere light, one sun, one fill; `look2` lowers intensities (0.5/1.0/0.2 vs 0.85/1.25/0.38). `scene.environment = null` (an environment map washed materials white). Only car paint (`carEnv`, `envMapIntensity` per material) and glass (`__glassEnv2`) use an environment map; no planar or screen-space reflections exist anywhere.
- Garage: separate scene (hemisphere + key light + environment texture `envTex`, line ~17116) and its own renderer path; garage lighting is independent of `BiomeProfile`. Any look-specific lighting must therefore not touch the garage scene.
- Proposal: reflections stay car-only (envMap) and are not extended to roads. Wet-look roads, if ever wanted, are a shader gloss term on the road material (no reflection pass).

**Vehicle damage integration:** `partdmg.js`/`pdgame.js` presentation is independent of look; detached-part cap 6 (proposal in section 4 unchanged). Road debris and rockfall must stay out of the damage cap and out of the crash-debris pool (separate pools).

**Existing material ownership map:** road: `roadMesh`; shoulders: `shoulderMesh`; roadside works: `roadsideWorks`; scenery: `buildWorld` vegetation/props with `PROP_LOD`/`PROP_HI`; glass/paint: car builder; FX: `TGKFX` + `Smoke2`; garage: garage scene. Each has one owner; the proposal adds no second owner for any of them.

**Per-look render cost:** NOT measured. What exists: scenery cells kept after culling per look at the combined release (Touge 305, Countryside 396, Desert 355, Mountain 298, Circuit 200, Industrial 186, Alps 301, Forest 307, Beach 232, Canyon 216), which is a count of drawn cells, not a time. Draw calls, triangles and GPU time per look need one scripted pass (desktop, relative) and real devices (Workstream 4, blocked: no devices). This is the one audit item still open.

**Quality behavior (existing):** Low (scenery 160, lighter props, smaller smoke pools, no shadows), Medium (420), High (700, full bushes/grass, shadows). The proposal extends with per-feature levels, defaults unchanged. The road pilot uses `road2Level`: Low 0, Medium 1, High 2.

**Final `BiomeProfile` (frozen for approval):** `{ look, terrainBiome, palette{sky,fog,hemi,sun}, atmosphere{fogNear,fogMul,mood overrides}, road{styleId, base tone, aggregate, crack density, marking set, wear}, shoulder{profileId}, edge{fringe, rock set, per-quality counts}, scenery{set, density}, surfaceKinds[], effects{dust via SURF_FX}, quality{low,medium,high overrides}, flags{gfxKey} }`.

**Dependency map:** BiomeProfile -> (RoadSurfaceSystem, TerrainPresentation, scenery, EffectsSystem tuning) -> QualityManager (reads, never writes). Telemetry in (speed, slip, surface kind, damage) comes from the sim and is read-only. Nothing depends on physics internals; Arcade's separate core exposes the same fields.

**Rollout sequence (unchanged from section 7, with Touge pilot as step 3 for one look):** 1 QualityManager + flags (no visuals), 2 Touge road (pilot exists, awaiting approval), 3 one look at a time: Circuit, Mountain, Alps, then the rest, 4 effects tuning, 5 optional weather.

**Physics separation tests (required for every look):** static check (no writes to physics-owned fields, `tools/road-pilot/static_check.py` pattern), byte-identical `TGKCore` blocks, tick-by-tick sim hash parity vs production per mode on that look's course (done for Touge, Real/Arcade/Drift, 6 of 8 cars).
