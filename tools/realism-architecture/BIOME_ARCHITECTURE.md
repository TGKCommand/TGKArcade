# Workstream 2: Global biome and environment realism: inventory and architecture proposal

Status: audit and proposal only. No code written. Visual only; no physics change. Stops here for approval.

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
