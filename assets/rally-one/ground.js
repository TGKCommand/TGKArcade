/* TGK SHARED WORLD, W1 (2026-12-31): THE GROUND SAMPLE.
   One read-only answer to "what is the ground here?" for pictures, particles, marks and sound, in every game.

   THE RULE: pictures read the driving, the driving never reads pictures. Nothing in this file is called by a driving core, and nothing in it writes to a course or a car.
   Every number that the driving uses is asked from that game's own core, with that core's own functions. No grip number lives here.

   TGKGround.create(core, course, opts) gives the adapter for that game (Rally, Realistic, Drift, Arcade). An adapter has:
     to(tick)                  bring its own copy of the weather to this moment of the race
     at(x, z, hint, out)       the ground at a point
     wheels(sim, out)          what each of the four tires is doing, and the ground under it
   'out' is filled again and again, so nothing is thrown away while driving.

   THE RECORD (see blank()):
     x, z, s, lat, idx, edge   where: metres along, metres from the middle, nearest road sample, metres past the road's edge (minus: on the road)
     y, base                   height of the ground the car drives on, with and without its fine relief (m)
     relief, rut, berm         fine relief (m), how worn into a rut and how heaped up it is (0..1)
     slopeS, slopeT            slope along and across the road (rise per metre)
     made[8]                   shares of stone, soil, sand, mud, grass, pave, snow, ice. They add up to 1
     name                      the core's own name for it, as plain text
     kerb                      1 on a kerb
     water, snow               millimetres.  ice, dust, damp, loose, compact: 0..1.  depth: loose material, m.  temp: degrees C
     pic                       which of these are PICTURE ONLY here (bits, see PIC). Anything not marked is what the driving itself uses
     mu, drag, kind            the core's own grip factor, drag and ground number at this point, to look at. Never to drive with
     offroad                   Arcade only: the core's one number for how far off the road a car is here, 0..1. Arcade has no grip per wheel, so mu stays 1 there */
(function (root, make) { var m = make(); if (typeof module !== 'undefined' && module.exports) module.exports = m; else root.TGKGround = m; })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var MADE = ['stone', 'soil', 'sand', 'mud', 'grass', 'pave', 'snow', 'ice'], ST = 0, SO = 1, SA = 2, MU = 3, GR = 4, PA = 5, SN = 6, IC = 7, VERSION = 'ground.1';
  var PIC = { water: 1, snow: 2, ice: 4, dust: 8, damp: 16, loose: 32, compact: 64, temp: 128, made: 256, load: 512, patch: 1024 };
  /* what lies beyond the road in the games whose core gives it a name only: the core's own two short lists, which it does not hand out. tools/world/accuracy.mjs compares them with the core at every run */
  var RUN = ['grass', 'gravel', 'sand', 'concrete'], LOOK = { desert: 'sand', beach: 'sand', canyon: 'dirt', mountain: 'dirt', touge: 'dirt', gorge: 'dirt', forest: 'dirt', industrial: 'gravel', alps: 'grass', countryside: 'grass', circuit: 'grass' };
  /* how loose, and how deep in loose material (m), each of those grounds LOOKS. Picture only: the core has no such numbers for them */
  var LAY = { grass: [GR, 0.15, 0.010], dirt: [SO, 0.40, 0.012], gravel: [ST, 0.90, 0.050], sand: [SA, 0.90, 0.060], rock: [ST, 0.10, 0.002], concrete: [PA, 0, 0], asphalt: [PA, 0, 0] };
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function blank() { return { x: 0, z: 0, s: 0, lat: 0, idx: 0, edge: 0, y: 0, base: 0, relief: 0, rut: 0, berm: 0, slopeS: 0, slopeT: 0, made: new Float64Array(8), name: '', kerb: 0, water: 0, snow: 0, ice: 0, dust: 0, damp: 0, loose: 0, compact: 0, depth: 0, temp: 15, pic: 0, mu: 1, drag: 0, kind: 0, offroad: 0 }; }
  function wheel() { return { i: 0, x: 0, y: 0, z: 0, on: false, load: 0, roll: 0, spin: 0, across: 0, slide: 0, v: 0, hx: 0, hz: 1, width: 0.25, long: 0.15, sink: 0, push: 0, side: 0, smear: 0, use: 0, was: false, px: 0, pz: 0, py: 0, step: 0, pic: 0, g: blank() }; }
  function zero(m) { for (var i = 0; i < 8; i++) m[i] = 0; }

  /** the weather's water, snow, ice and dust on one sample. real: the driving feels it (Realistic), else it is picture only */
  var _eo = {}, _ao = {};
  function addSky(E, tick, g, real) { var b = !real; if (!E) { g.temp = 15; g.pic |= PIC.temp; return g; } E.wheel(g.s, g.lat, _eo); var dry = 1 - g.made[SN] - g.made[IC];
    if (_eo.water > 0) { g.water = Math.max(g.water, _eo.water); if (b) g.pic |= PIC.water; } if (_eo.snow > 0) { g.snow = Math.max(g.snow, _eo.snow); if (b) g.pic |= PIC.snow; } if (_eo.ice > 0) { g.ice = Math.max(g.ice, _eo.ice); if (b) g.pic |= PIC.ice; }
    g.dust = _eo.dust || 0; g.pic |= PIC.dust; if (E.airAt) { E.airAt(g.s, Math.max(0, tick), _ao); g.temp = _ao.temp; } if (b) g.pic |= PIC.temp; if (_eo.water > 0.05 && dry > 0) { g.damp = Math.max(g.damp, cl(_eo.water / 0.9, 0, 1)); g.pic |= PIC.damp; } return g; }
  /** the parts every game shares. sf: one reused answer of the core's groundAt */
  function common(C, t, o) {
    var sf = {}, half = t.width / 2, E = o.weather || null, tick = -1;
    return { half: half, sf: sf, env: function () { return E; },
      /** height, place and slopes, all from the core's own functions. idx: the road sample to measure from (the driving measures all four wheels from the car's own), or the nearest one */
      place: function (x, z, hint, g) { C.groundAt(t, x, z, hint, sf); var i = sf.idx, half2 = half; g.x = x; g.z = z; g.idx = i; g.s = sf.s; g.lat = sf.lat; g.edge = Math.abs(sf.lat) - half2; g.base = sf.gy; g.y = sf.gy; g.slopeS = sf.slope;
        g.slopeT = t.rd2 && C.rdDHAt ? (C.rdDHAt(t, i, 0, cl(sf.lat + 0.5, -half2, half2)) - C.rdDHAt(t, i, 0, cl(sf.lat - 0.5, -half2, half2))) / Math.max(0.01, cl(sf.lat + 0.5, -half2, half2) - cl(sf.lat - 0.5, -half2, half2)) : 0; return g; },
      /** water a course is made with (fords, ponds), in mm: the same call the driving makes */
      pool: function (x, z) { return t.water && t.water.length && C.waterDepthAt ? Math.max(0, C.waterDepthAt(t, x, z)) * 1000 : 0; },
      to: function (k) { if (E && k !== tick) { E.to(Math.max(0, k)); tick = k; } },
      /** the weather on top (see addSky). A game may bring its own */
      sky: function (g, real) { addSky(E, tick, g, real); } };
  }
  /** the four wheels of a car that has them in its core: place, load, spin and slide come from the driving */
  function wheels4(C, t, A, D, wd) { return function (s, W) { if (!W) W = [wheel(), wheel(), wheel(), wheel()]; var fx = C.DM ? C.DM.sin(s.yaw) : Math.sin(s.yaw), fz = C.DM ? C.DM.cos(s.yaw) : Math.cos(s.yaw), Q = D(s), W0 = Q.mass * 9.81 / 4, i, have = !!(s.dw && s.dFz && s.dSa);
      for (i = 0; i < 4; i++) { var o = W[i], X = i < 2 ? Q.a1 : -Q.a2, Y = (i % 2 ? -1 : 1) * Q.track / 2, dx = fx * X + fz * Y, dz = fz * X - fx * Y, vx = s.u - s.r * Y, vy = s.v + s.r * X, de = i < 2 ? (have ? s.dDel || 0 : (s.steer || 0) * 0.35) : 0, c = Math.cos(de), q = Math.sin(de), a = vx * c + vy * q, b = -vx * q + vy * c, tr = have ? s.dw[i] * Q.wheelR : a, nx = o.x, nz = o.z, was = o.on; o.py = o.y;
        o.i = i; o.x = s.x + dx; o.z = s.z + dz; A.at(o.x, o.z, s.idx, o.g, s); o.y = o.g.y; o.on = !!s.grounded && !s.rolled && !s.rb && (!have || (s.dFz[i] > 150 && (!s.sC || !!s.sC[i]))); o.load = have ? s.dFz[i] / W0 : o.on ? 1 : 0; o.pic = have ? 0 : PIC.load; o.roll = tr; o.spin = tr - a; o.across = b; o.slide = Math.sqrt(o.spin * o.spin + b * b); o.v = Math.sqrt(a * a + b * b); o.hx = fx * c + fz * q; o.hz = fz * c - fx * q; o.width = wd(s, i); patch(o, s, i, Q, nx, nz, was); }
      return W; }; }
  /** HOW THE TIRE SITS IN THE GROUND (picture only, worked out from what the driving says, never handed back to it).
      long: length of the patch that touches (m), from the load on it and the tire's own size.  sink: how deep it presses into loose or soft ground (m).  smear: 0 rolls clean, 1 slides.  push: m2 of material moved out of its way for every metre driven
      side: which way that goes, -1..1 across the wheel.  use: how much of its grip is in use.  px, py, pz, step: where this tire was at the last reading and how far it has come since, if it was on the ground then (was) */
  function patch(o, s, i, Q, nx, nz, was) { var g = o.g, m = g.made, soft = 1 - m[PA] - m[IC], L = cl(o.load, 0, 3), R = Q.wheelR || 0.33;
    o.long = o.on ? cl(0.62 * Math.sqrt(L * R * 0.10), 0.04, 0.34) : 0; o.smear = o.on ? cl(o.slide / Math.max(2.5, 0.22 * o.v + 1.6), 0, 1) : 0; o.use = s.dUse ? s.dUse[i] : 0;
    var bed = g.depth * (0.35 + 0.65 * g.loose) + 0.018 * m[MU] + 0.006 * m[SO] * (0.3 + 0.7 * g.damp) + 0.008 * m[GR] + Math.min(0.09, g.snow / 1000), dig = 0.55 * Math.min(1.5, Math.sqrt(L)) + 0.75 * o.smear; o.sink = o.on && soft + g.snow > 0 ? Math.min(0.12, bed * dig) : 0;
    o.push = o.sink * (o.width + 0.5 * o.long * Math.min(1, Math.abs(o.across) / Math.max(1, o.v))); o.side = o.on ? cl(-o.across / 4, -1, 1) : 0; o.was = was && o.on; o.px = nx; o.pz = nz; o.step = o.was ? Math.sqrt((o.x - nx) * (o.x - nx) + (o.z - nz) * (o.z - nz)) : 0; if (o.step > 3) { o.was = false; o.step = 0; } o.pic |= PIC.patch; }

  /* ---------------- RALLY: the core knows the ground best of all. Everything but the falling weather is a driving value ---------------- */
  function rally(C, t, o) { var I = C.internals, K = common(C, t, o), q = {}, R = {}, rq = {}, NM = { gravel: 'gravel', wet: 'wet gravel', snow: 'snow', dry: 'dry hardpack', sandy: 'sandy gravel', dirt: 'dirt', asphalt: 'asphalt', wetAsphalt: 'wet asphalt', ice: 'ice', cleared: 'cleared road', thaw: 'thawing road' }, A = { game: 'rally', to: K.to };
    A.at = function (x, z, hint, g) { g = g || blank(); K.place(x, z, hint, g); g.pic = 0; var i = hint === undefined ? g.idx : cl(hint, 0, t.N - 1), ax = x - t.X[i], az = z - t.Z[i], lat = ax * t.TZ[i] - az * t.TX[i], s = t.S[i] + ax * t.TX[i] + az * t.TZ[i];       /* (measured the way the driving measures a wheel) */
      q.spd = undefined; I.surfAt(t, i, lat, s, q); I.rallyRelief(t, s, lat, R); var G = q.g, m = g.made, l = 1, k, v;
      m[PA] = G.pave; m[SN] = G.snow; m[IC] = G.ice; m[MU] = G.mud; m[GR] = G.grass; m[SO] = G.soil; m[SA] = G.sand; for (k = 1; k < 8; k++) l -= m[k]; if (l < 0) { v = 1 / (1 - l); for (k = 1; k < 8; k++) m[k] *= v; l = 0; } m[ST] = l;
      g.relief = q.h; g.y = g.base + q.h; g.rut = R.rut; g.berm = R.berm; g.mu = q.mu; g.drag = q.drag; g.kind = q.kind; g.kerb = 0; g.depth = G.depth; g.loose = q.loose; g.compact = cl(1 - q.loose, 0, 1); g.damp = G.wet; g.water = K.pool(x, z); g.snow = 0; g.ice = 0; g.dust = 0;
      if (g.edge > 1.4) g.name = m[GR] > 0.5 ? 'verge' : m[SN] > 0.5 ? 'deep snow' : 'roadside'; else { I.roadAt(t.roads, s, lat, rq); g.name = NM[rq.w > 0.5 ? rq.B : rq.A] || rq.B; }
      if (g.water > 5) g.name = 'standing water'; K.sky(g, false); return g; };
    A.wheels = wheels4(C, t, A, function (s) { return t.vehicle; }, function (s, i) { return (i < 2 ? t.vehicle.tireF : t.vehicle.tireR).width; }); A.env = K.env; return A; }

  /* ---------------- REALISTIC and DRIFT: a paved course with kerbs and run-off. In Realistic the weather is a driving value ---------------- */
  function paved(C, t, o) { var I = C.internals, K = common(C, t, o), q = {}, real = t.wx === true, D0 = I.DRIFT.CAR, A = { game: t.drift === true ? 'drift' : 'real', to: K.to };
    A.at = function (x, z, hint, g) { g = g || blank(); K.place(x, z, hint, g); g.pic = 0; var i = hint === undefined ? g.idx : cl(hint, 0, t.N - 1), ax = x - t.X[i], az = z - t.Z[i], lat = ax * t.TZ[i] - az * t.TX[i], s = t.S[i] + ax * t.TX[i] + az * t.TZ[i], m = g.made; zero(m);
      q.spd = undefined; I.surfAt(t, i, lat, s, q); g.relief = q.h; g.y = g.base + q.h; g.rut = 0; g.berm = 0; g.mu = q.mu; g.drag = q.drag; g.kind = q.kind; g.kerb = q.kind >= 1 && q.kind <= 4 ? 1 : 0; g.water = K.pool(x, z); g.snow = 0; g.ice = 0; g.damp = 0; g.dust = 0;
      if (q.kind < 10) { m[PA] = 1; g.loose = 0; g.compact = 1; g.depth = 0; g.name = g.kerb ? 'kerb' : 'asphalt'; }
      else { var n = off(t, C, i, lat, K.sf.onRamp), L = LAY[n], kw = I.KERB[(lat > 0 ? t.surf.kL : t.surf.kR)[i]], b = cl((Math.abs(lat) - K.half - (kw ? kw.w : 0)) / 0.6, 0, 1); m[L[0]] += b; m[PA] += 1 - b; g.name = n; g.loose = L[1] * b; g.compact = 1 - g.loose; g.depth = L[2] * b; g.pic |= PIC.loose | PIC.compact; }
      if (g.water > 5) g.name = 'standing water'; K.sky(g, real); return g; };
    A.wheels = wheels4(C, t, A, function (s) { return s.dCfg || D0; }, function () { return 0.28; }); A.env = K.env; return A; }
  /** the name of the ground beyond the road, as the core decides it */
  function off(t, C, i, lat, ramp) { if (ramp) return 'rock'; var out = Math.abs(lat) - t.width / 2; if (out <= 0.2) return 'asphalt'; if (t.surf && t.surf.roL && out < 9.5) { var k = (lat > 0 ? t.surf.roL : t.surf.roR)[i]; if (k) return RUN[k] || 'grass'; } return LOOK[t.theme] || LOOK[t.look] || LOOK[t.biome] || 'grass'; }

  /* ---------------- ARCADE: a simpler car. The driving knows the height, and one number for how far off the road the whole car is. What the ground is made of is therefore picture only ---------------- */
  function arcade(C, t, o) { var K = common(C, t, o), D0 = (C.internals.DRIFT && C.internals.DRIFT.CAR) || { mass: 1400, a1: 1.34, a2: 1.57, track: 1.62, wheelR: 0.34 }, A = { game: 'arcade', to: K.to };
    A.at = function (x, z, hint, g) { g = g || blank(); K.place(x, z, hint, g); g.pic = PIC.made | PIC.loose | PIC.compact; var m = g.made, cut = false; zero(m); g.relief = 0; g.rut = 0; g.berm = 0; g.kerb = 0; g.water = K.pool(x, z); g.snow = 0; g.ice = 0; g.damp = 0; g.dust = 0; g.drag = 0;
      if (g.edge > 0 && t.cuts && t.cuts.length && C.cutDist && C.cutDist(t, x, z) < t.cuts[0].w / 2) cut = true;
      var b = ss(-0.1, 0.6, g.edge), n = cut ? 'dirt' : off(t, C, g.idx, g.lat, K.sf.onRamp), L = LAY[n]; m[L[0]] += b; m[PA] += 1 - b; g.name = g.edge <= 0.2 ? 'asphalt' : cut ? 'trail' : n; g.loose = L[1] * b; g.compact = 1 - g.loose; g.depth = L[2] * b; g.kind = g.edge <= 0.2 ? 0 : cut ? 14 : 10; g.mu = 1;
      var f = C.smoothstep(0, 6, Math.max(0, Math.abs(g.lat) - K.half)); if (f > 0 && t.cuts && t.cuts.length) f *= C.smoothstep(t.cuts[0].w / 2 - 0.5, t.cuts[0].w / 2 + 3.5, C.cutDist(t, x, z)); g.offroad = f; K.sky(g, false); return g; };
    A.wheels = wheels4(C, t, A, function () { return D0; }, function () { return 0.26; }); A.env = K.env; return A; }

  /** opts.weather: a weather object of the caller's own (core.WX.create(...).fork() or core.wxFor(course).fork()). Left out: Realistic makes its own copy, the others have none */
  function create(C, t, opts) { var o = {}; if (opts) for (var k in opts) o[k] = opts[k]; if (!C || !t || !C.groundAt) throw new Error('TGKGround needs a core and a course'); var game = o.game || (t.rally === true ? 'rally' : t.drift === true ? 'drift' : t.gt3 === true || t.real === true ? 'real' : 'arcade'); if (!o.weather && t.wx === true && C.wxFor) o.weather = C.wxFor(t).fork();
    var A = game === 'rally' ? rally(C, t, o) : game === 'arcade' ? arcade(C, t, o) : paved(C, t, o); A.course = t; A.version = VERSION; return A; }
  return { VERSION: VERSION, MADE: MADE, PIC: PIC, blank: blank, wheel: wheel, create: create, offName: off, addSky: addSky };
});
