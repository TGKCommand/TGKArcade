/* RALLY: ITS ANSWERS TO THE SHARED CODE (R3, tools/rally-integration/r3.mjs). The shared code of the game does not know Rally: where a game may have its own way it asks one of these. */
window.TGKGame = {
  /* rules and screens */
  noLimits: function (t) { return t.rally === true; },                                  /* no track limits: the ditch is the penalty */
  ghostSeconds: function (t) { return t.rally ? 240 : 150; },                           /* how long a run can be a ghost */
  coverShown: function (title) { document.getElementById('lsRally').hidden = title !== 'Rally'; document.getElementById('lsTire').textContent = 'Tires: ' + ((window.__rlStage || {}).fit || 'Gravel'); },
  coverFrom: function () { return Math.max(0.04, Math.min(0.45, window.__rlP || 0)); }, /* the bar goes on where the page's own loading left it */
  courseShown: function (t) { document.getElementById('lsRally').hidden = !(t && t.rally); },
  /* the world */
  ownCountry: function (t) { return !!t.rw; },                                          /* road, land and scenery are built by TGKRallyWorld */
  ownWater: function (t, i) { return !!t.water[i].pool; },
  hasSea: function (t) { return !!t.rw.shore; }, seaName: 'rwSeaSheet',
  ownLines: function (t) { return !!t.rally; },                                         /* a rally road has its own bumps and ruts: a flat painted strip pokes through it in gray pieces. The arches mark both lines */
  dress: function (T, world, t, C, qName, scene, renderer, part) {
    if (part === 'look' && t.rally) try { window.__rallyLook = TGKRallyLook(T, world, t, C, qName); } catch (eRl) { window.__rallyErr = String(eRl && eRl.stack || eRl); }
    if (part === 'world' && t.rw && window.TGKRallyWorld) try { TGKRallyWorld.build(T, world, t, C, qName, scene, renderer); window.__rwW = world; } catch (eRw) { window.__rwErr = String(eRw && eRw.stack || eRw); console.error('rally world', eRw); } },
  relief: function (t, C, o, tmp) { return t.rally ? Math.max(0, C.internals.rallyRelief(t, o.s, o.lat, tmp).h) : 0; },       /* ruts and lumps on top of the smooth road */
  worldStep: function (world, camera, sim, dt) { if (world && world._rw) try { TGKRallyWorld.step(world, camera, sim, dt); } catch (eRs) { window.__rwErr = window.__rwErr || String(eRs && eRs.stack || eRs); } },
  /* smoke, dust, tracks and flames */
  dustTint: function () { return window.__rlOn && window.__rlStage ? window.__rlStage.dust.slice(1) : null; },
  dustFilm: function (t) { return t.rally && (window.__rlStage || {}).film; },
  wheelDirt: function (o) { return o.name === 'rallyTire' ? { flat: 0.30, k: 0.62 } : null; },
  /* on a rally stage the game's own smoke, dust and grit take the color of the ground under that very wheel. (Up to stage 5.4 they took the stage's one color, so rubber smoke on asphalt came out brown) */
  groundFx: function (SF, k, s, i) { var g = s && s.dGr && s.dGr[i], d = (window.__rlStage || {}).dust; if (!d || !g || !window.TGKRallyCol) return SF; if (k === 0) return [SF[0], SF[1] * (g.wet > 0.5 ? 0.2 : 0.7), SF[2], SF[3], null, 0]; return [TGKRallyCol(g), SF[1] * Math.min(1, d[0]) * 0.6 * (1 - 0.8 * g.mud), SF[2], SF[3], SF[4] ? TGKRallyCol(g, 1) : null, SF[5]]; },
  ownTracks: function (t) { return !!t.rally; },
  launchFlames: function () { return !!(window.__v11 && window.__v11.start && !window.__zOff); },
  /* (STAGE 3: the tracks and the dust exist before the start, empty) */
  beforeStart: function (T, world, t, C, sim, view, renderer, camera, qName, FX, glowGroundY) { if (t && t.rally) try { TGKRallyDust(T, world, t, sim, view, 0, renderer, camera, qName, FX); TGKRallyTracks(T, world, t, C, sim, view, qName, glowGroundY); } catch (e) { window.__s3Err = String(e && e.stack || e); } },
  wipe: function (t, world) { if (t && t.rally && window.TGKRallyWipe) TGKRallyWipe(world); },
  liveStep: function (T, world, t, C, sim, view, dt, renderer, camera, qName, FX, glowGroundY) { if (t.rally && window.TGKRallyDust) try { TGKRallyDust(T, world, t, sim, view, dt, renderer, camera, qName, FX); TGKRallyTracks(T, world, t, C, sim, view, qName, glowGroundY); TGKRallyPlacesStep(world, t, sim, view, dt); } catch (eRd) { window.__rallyErr = String(eRd && eRd.stack || eRd); } }
};
