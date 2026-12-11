# TGK Daily Race — Biome realism and crash/damage overhaul: audit (2026-12-10)

**Status:** audit only. Review branch `claude/biome-damage-audit` was cut from live main (`985949b`) and has no code changes. Nothing is merged or deployed, and no database was touched.

**How this was gathered:** reading the code in `TGKCommand/TGKArcade` (`index.html`, about 2.9 MB) and `TGKCommand/TGKArcade-backend` (`supabase/functions/submit-mode`, `tools/env-physics`). Each claim below is marked **[C] confirmed in code** or **[A] assumption / not yet verified**.

---

## 0. The constraint that shapes the whole plan

- **[C] The server re-drives every ranked run.**
  - `submit-mode/handler.ts` re-simulates every Arcade and Real run with its own copies of the physics (`core_arcade.js` and `core_real.js`). Each race day is pinned to a physics version (`physics: 'arcade-a-stable.1'`, `'gt3-8e944eb7'`, `'drift-8e944eb7'`).
  - A day "never changes physics under results already posted" (handler line 131).
- **[C] Collision is part of that simulation.**
  - Trees and rocks are solved inside `Sim.prototype.collide`, so they change speed, position and spin.
  - Damage changes the car's path: a crumpled corner pulls the car sideways (`dmgSide`, core line about 2977) on cores that don't have the `c2on` model.
- **[C] The approved physics is frozen and guarded.**
  - `tools/env-physics/README.md` and `approved/core_approved_2026-12-06_d28ab240.js` hold the frozen build.
  - `check_ranked_core.py` and `regress.js` prove that ranked code is byte-identical.
- **What that means:** any change to *what you can hit, how hard, or what a hit does to the car* is a ranked physics change. It needs:
  1. a new physics version id per mode;
  2. a dated switch-over (the existing `{ from: 'YYYY-MM-DD' }` pattern) so past days still replay bit-for-bit;
  3. matching server cores;
  4. a pass of the replay and regression guards.

  Purely visual work (deformation, glass, lamps, debris, biome art) does **not** touch ranked physics and can ship on its own.

---

## 1. Existing biome and environment architecture

**Biomes and looks:**
- **[C]** Seven biome palettes in `PALETTE`: forest, desert, mountain, canyon, countryside, industrial, touge, plus alps (about line 7967).
- **[C]** Ten daily "looks" (`LOOKS10`): forest, desert, beach, mountain, touge, alps, canyon, countryside, circuit, industrial.
- **[C]** The looks are chosen by a date-seeded shuffled bag (`EVEN_LOOKS`, from 2026-12-08). The game and the server agree on it.

**How the world is built:**
- **[C]** `buildWorld(THREE, track, q)` (about line 9599) builds terrain, road, kerbs and scenery from the course seed.
- **[C]** Scenery is split into distance cells and culled by distance only (`cullScenery`). There is no frustum culling.
- **[C]** Per-biome dressing tables (about line 9095) set bush and tuft colors, tree type, fence and wire flags, and density.

**What the car can hit:**
- **[C]** Collidable props live in `t.props`, generated in the core (about line 2617). Each prop is a circle: `x`, `z`, `r`, `h`, `kind` (0 = tree, 1 = rock), on a spatial grid.
- **[C]** Industrial container stacks are treated as boxes on the test model only.
- **[C]** Cliffs, water, ramps and trails are core terrain features.

**Knock-over posts:**
- **[C]** Roadside posts can be knocked over (`knockDecor`, `world.knock`) when the car is within 1.3 m.
- **[C]** This is **visual only**: it runs in the render loop, not in the sim, and doesn't slow the car.

**Solid buildings and fences:**
- **[C]** Solid buildings and chain-link fences already exist as the staff-only "Environment preview" (ENV-S1). Their sim code is `tools/env-physics/next/env1_solids.js` and `env1_collide.js`; the server hands staff a separate core (`TGKCoreEnv1`, `preview-core` function).
- **[C]** These are boxes (centre, half-sizes, rotation, height), and the drawing is made from the same numbers the physics uses. They are blocked from ranked submission (line about 18144).

**Not present anywhere [C]:** guardrails, walls, tire walls, barriers or cones. A string search of the world code finds none.

**Not audited by eye yet [A]:** visual quality per biome (repetition, floating objects, transitions, texture scale). I haven't rendered all ten looks side by side for this audit. That's the first step of Phase 1.

---

## 2. Existing collision and destructible systems

| Thing | Behavior today | Where it's decided | Ranked? |
|---|---|---|---|
| Trees | Solid, but since 2026-12-04 (`CRASH3`) a tree **snaps** when hit fast enough. The threshold rises with trunk radius: 9 m/s plus 40 × (r − 0.38). In Arcade (`t.stx`) the threshold is ×0.4, so much easier. A snapped tree stays down for the rest of the run (`felled[]`, `fellSync` draws it fallen). | core `collide` (about line 3200), patched by `rpo` at about line 14067 | yes |
| Rocks | Always solid. Bounce, scrape and spin; a glancing fast rock hit can launch the car (`ROCK_POP`). | core | yes |
| Industrial containers | Box collision, test model only | core (CRASH4) | not live |
| Posts | Fall over when touched, no effect on the car | render loop | no |
| Buildings and fences | Solid boxes | ENV-S1 preview core | staff only |

- **[C] Real can still drive through trees.** Real (`gt3`) uses the full snap threshold, so a hard enough hit fells any tree. That contradicts the brief's "no driving through solid objects" for Real.
- **[C] A stricter collision model is already written but switched off.** `CRASH4` (`from: '2099-01-01'`) has contact at the body point that touches, rigid-body impulse with spin, crumple energy loss, and only trunks thinner than 0.46 m snapping.
- **[C] Arcade runs its own core, so it can differ from Real.** Arcade (`arcade-a-stable.1`) is built by `build_arcade_a.py` and has its own rules such as shortcuts and off-road.

---

## 3. Existing vehicle damage capabilities

**What the simulation tracks [C]:**
- `damage` (0 to 1), `dents[]` (up to 10, each with a local hit point, normal and size), `crashes`, `dmgSide`, and `lastImpact` (point, normal, size, rock or tree).
- Damage builds as `(hit − 3)/22` per crash, capped at 0.45 per hit, and from hard landings.
- Damage feeds back into handling: `dmgSide` pulls the car to one side on cores without the `c2on` model.

**What the player sees [C]:**
- **`applyDents`** (about line 10606): moves the vertices of each car's own body geometry (`dentTargets`) near each dent. This follows the car's real shape, so each of the seven looks different. Paint takes a scuff map.
- **`crashExtras`** (about line 16933), cosmetic only and put right at the next start:
  - cracked windshield (`cxCrack`);
  - the headlamp or taillamp on the struck side goes dark (`cxLampOut`);
  - a fitted front splitter torn off;
  - a bumper torn half off and left hanging, cut out of the shell (`cxBumper`).
- **Wing:** a fitted wing comes off above 0.55 damage (`wingOff`).
- **Debris:** a small pool (`DEB`) with gravity, bounce and rest (`debrisUpdate`).
- **HUD:** a damage bar.
- **Reset:** everything is put right at the next start or countdown.

**Missing [C]:**
- doors, hood or trunk opening or coming off;
- side skirts coming off;
- glass shattering, as opposed to a crack overlay;
- wheel or suspension visuals that follow damage (camber, toe, a bent wheel);
- per-panel damage state.

Damage is one number plus a list of dents. It isn't tracked per component.

---

## 4. Shared systems that can be reused

- **Dent deformation** (`dentTargets` and `applyDents`): already geometry-true for all seven cars. Per-panel damage can be built on it by tagging vertices with a panel id when the body is built. The body builder already tags faces body, trim, glass, head, tail, hbez, tbez.
- **Crash extras framework** (`CX`): reset, per-side lamp out, cut-out bumper pieces, crack overlay. It extends naturally to the hood, doors, skirts and glass.
- **Debris pool** (`DEB`): already pooled; it needs a hard cap and reuse policy per mode.
- **Fallen trees** (`felled`, `fellSync`): already deterministic and shown correctly in replays.
- **Mode switches:** the `t.stx` / `t.gt3` / `t.drift` flags in the core, plus the dated `{from:}` switches, are the right place for per-mode collision rules.
- **Solid environment pieces** (ENV-S1): the box solids, their placement rules and the "draw from the physics numbers" mesh are the base for guardrails, walls and tire barriers.
- **Ghost, replay and regression tests:** `fleet_physics_browser.cjs`, `ghost_start_browser.cjs`, `drift_replay_browser.cjs`, and the backend `regress.js` / `replay_check.js` / `verify_time.js`.

---

## 5. Missing functionality, measured against the brief

1. Per-mode collision rules:
   - **Real:** never fell trees (or only saplings), so trees are solid.
   - **Drift:** same as Real, and drift scoring must be re-checked.
   - **Arcade:** designated destructibles: small trees, fences, posts, cones, signs.
2. Barriers and walls: guardrails, concrete walls and tire walls along roads where a biome calls for them (circuit, touge, alps, industrial).
3. Material per object (wood, steel, concrete, rock, tire stack), feeding both the bounce and the amount of damage.
4. Per-component damage state with impact location and direction: front, rear, left, right, top, underneath.
5. Detachable parts beyond the wing, splitter and bumper: hood, mirrors, skirts, doors (hanging), glass shattering.
6. Mechanical effects of damage, documented only for now (Phase 4).
7. A visual pass on each biome: placement, repetition, ground transitions, shoulders, atmosphere.

---

## 6. Performance risks

- **[C]** Dents rebuild every dent target's positions from the original geometry (`pos.set(o)`, then re-apply every dent) **at each crash**, not every frame. That's fine at today's dent count, but it would get expensive if run per frame or with many more dents.
- **[C]** Bumper cut-out copies triangles once per event. Fine.
- **[C]** Scenery culling is by distance only. More objects means more draw calls, so new barriers and props must be instanced (most scenery already uses `InstancedMesh`).
- **[A]** Collision cost: each prop check is 4 contact circles × 9 grid cells. Long guardrails should be line segments, not many circles, to keep server verification time flat. Server verification time is measured by `verify_time.js` against a baseline.
- **[A]** Debris: no global cap was found beyond the pool size. Needs a hard limit per mode on mobile.
- **[C]** Nothing has been tested on a real phone. All my measurements so far are desktop Chromium.

---

## 7. Recommended implementation order

Each phase gets your approval and ships on its own.

**A. Visual damage, no physics change (safe, shippable first).**
- Per-panel damage state built *from the existing impact events*: tag panel ids on body vertices, add hood, door, skirt and trunk crumple zones, glass crack to shatter at a threshold, mirror loss, hanging hood.
- Debris caps and pooling.
- All seven cars use their own geometry.
- Because it reads only the existing `lastImpact` / `dents` / `damage`, ranked physics and replays stay byte-identical. That's verifiable with `check_ranked_core.py`.

**B. Biome visual pass (no physics change).**
- Render all ten looks.
- Fix repetition, floating props, shoulders and transitions; per-biome atmosphere.
- Track layouts and racing surfaces untouched.

**C. Per-mode collision rules (ranked physics change, dated).**
- **Real and Drift:** trees solid (snap only below a sapling radius, the `CRASH4` idea), rocks as today, momentum-true impulse from `CRASH4`.
- **Arcade:** designated destructibles keep and extend the forgiving rules.
- Needs:
  - new physics ids;
  - a date switch;
  - backend `core_real.js` and `core_arcade.js` updated in the same release;
  - `regress.js` / `replay_check.js` showing every earlier day unchanged;
  - a Drift scoring re-check.

**D. Barriers and walls (ranked physics change, dated).**
- Promote the ENV-S1 solids approach: guardrail and wall segments as box or line solids placed from the seed, drawn from the same numbers.
- Starts with the circuit, touge and alps looks.

**E. Mechanical consequences (documentation only until you approve).**
- A written proposal for alignment pull, a bent wheel, reduced braking and stability after damage, per mode.
- No physics change until approved.

---

## 8. Exact files and systems to modify

| Phase | Repo / file | What |
|---|---|---|
| A | `TGKArcade/index.html` | `pack()` / `classify` (panel tags), `applyDents`, `CX` / `crashExtras` (new parts), `DEB` (caps), garage reset hooks |
| B | `TGKArcade/index.html` | `buildWorld`, the per-biome dressing tables (about line 9095), `PALETTE`, scenery placement |
| C | `TGKArcade/index.html` core copies (`TGKCore` and the `rpo` patches at about line 14067), `TGKModes` physics ids | `collide`, mode flags, dated switch |
| C | `TGKArcade-backend/supabase/functions/submit-mode/core_real.js`, `core_arcade.js`, `modes.js` | identical core logic and new ids |
| C/D | `TGKArcade-backend/tools/env-physics/*` | build, regression and replay guards; new approved baseline file |
| D | both repos | solids generation (from `env1_solids.js`), solids mesh (`solidsMesh`), collision (from `env1_collide.js`) |
| Tests | `TGKArcade/tools/integration-tests/*` | add crash scenarios per mode, all seven cars, reset |

---

## Open questions for you

1. **Real:** should *every* tree be solid, or should saplings still snap?
2. **Drift:** same rules as Real?
3. **Arcade destructibles:** which objects? Trees of any size, fences, posts, signs, cones?
4. **Barriers:** which looks should get guardrails or walls first? I'd suggest circuit, touge and alps.
5. **Order:** okay to start with Phase A (visual damage, zero physics change) while C and D are planned with the backend?
