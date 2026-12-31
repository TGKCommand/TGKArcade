// usage: node tools/drift-judge/test_stage1.mjs <path to a core .mjs/.js exporting generateTrack and Sim>
// Stage 1 checks for the drift judge. Nothing here touches the game, the server or any score.
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs';
const require = createRequire(import.meta.url);
const DJ = require(path.resolve(path.dirname(new URL(import.meta.url).pathname), 'dj_stage1.js'));
const C = (await import(path.resolve(process.argv[2]))).default;
let fail = 0, pass = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
const R2D = 180 / Math.PI;

// geometric inside test: a point P on the road's lateral line at sample i is on the inside if the road turns toward it
const insideGeom = (t, i, lat) => { const j = Math.min(t.N - 1, i + 4), k = Math.max(0, i - 4); const dTx = t.TX[j] - t.TX[k], dTz = t.TZ[j] - t.TZ[k]; const Lx = lat * t.TZ[i], Lz = -lat * t.TX[i]; return Lx * dTx + Lz * dTz > 0; };
function checkPlan(t, tag) {
  const P = DJ.plan(t); let ic = 0, oz = 0, tg = 0, init = 0;
  P.targets.forEach(x => {
    if (x.type === 'init') { init++; return; }
    const mid = x.type === 'ic' ? x.i : Math.round((x.i0 + x.i1) / 2), sec = P.secs[x.sec];
    if (x.type === 'ic') { ic++; ok(insideGeom(t, mid, x.lat), tag + ' ' + x.label + ' is on the inside'); ok(x.side === sec.c, tag + ' ' + x.label + ' side = section direction'); }
    else { if (x.type === 'oz') oz++; else tg++; ok(!insideGeom(t, mid, x.side * P.half), tag + ' ' + x.label + ' is on the outside'); ok(x.side === -sec.c, tag + ' ' + x.label + ' side = -section direction'); }
  });
  const scored = P.targets.filter(x => x.type !== 'init');
  ok(scored.length <= 10, tag + ' at most 10 targets'); for (let k = 1; k < scored.length; k++) ok(t.S[scored[k].type === 'ic' ? scored[k].i : scored[k].i0] - t.S[scored[k - 1].type === 'ic' ? scored[k - 1].i : scored[k - 1].i1] >= 0, tag + ' targets in course order');
  return { P, ic, oz, tg, init };
}
function mirror(t0) { const t = Object.assign({}, t0); t.X = t0.X.map(v => -v); t.TX = t0.TX.map(v => -v); t.K = t0.K.map(v => -v); delete t._dj; return t; }
function reverse(t0) { const N = t0.N, r = a => a.slice().reverse(); const t = Object.assign({}, t0); t.X = r(t0.X); t.Z = r(t0.Z); t.Y = r(t0.Y); t.TX = r(t0.TX).map(v => -v); t.TZ = r(t0.TZ).map(v => -v); t.K = r(t0.K).map(v => -v); const L = t0.S[N - 1]; t.S = r(t0.S).map(v => L - v); t.startIdx = N - 1 - t0.finishIdx; t.finishIdx = N - 1 - t0.startIdx; delete t._dj; return t; }

// 1) placement on the last 30 real Drift courses, plus mirrored and reversed versions
const tally = [];
for (let d = 1; d <= 30; d++) { const day = '2026-12-' + String(d).padStart(2, '0'); const t = C.generateTrack(day, { drift: 1 });
  const a = checkPlan(t, day), m = checkPlan(mirror(t), day + ' mirrored'), r = checkPlan(reverse(t), day + ' reversed');
  ok(a.P.targets.length === m.P.targets.length && a.P.targets.every((x, k) => x.type === m.P.targets[k].type && (x.i ?? x.i0) === (m.P.targets[k].i ?? m.P.targets[k].i0) && (x.side === undefined ? m.P.targets[k].side === undefined : x.side === -m.P.targets[k].side)), day + ' mirror gives the same targets on the mirrored side');
  tally.push(day + '  sections ' + a.P.secs.length + '  transitions ' + a.P.trans.length + '  OZ ' + a.oz + '  IC ' + a.ic + '  TG ' + a.tg + '  init ' + a.init + '   (reversed: OZ ' + r.oz + ' IC ' + r.ic + ' TG ' + r.tg + ')'); }

// 2) drift direction from vehicle state, on known geometry (no physics needed): car on the center line of a corner,
//    velocity along the road, nose rotated toward the inside by alpha -> correct; toward the outside -> wrong
const t = C.generateTrack('2026-12-30', { drift: 1 }), P = DJ.plan(t);
const S = P.secs.find(s => s.corner && s.theta > 120), i = Math.round((S.a + S.b) / 2);
const stateAt = (alphaDeg, speed, towardInside, fwdFrac = 1) => { const Tx = t.TX[i], Tz = t.TZ[i], c = S.c * (towardInside ? 1 : -1), Lx = c * Tz, Lz = -c * Tx, a = alphaDeg / R2D;
  const hx = Math.cos(a) * Tx + Math.sin(a) * Lx, hz = Math.cos(a) * Tz + Math.sin(a) * Lz, yaw = Math.atan2(hx, hz); const Vx = Tx * speed * fwdFrac, Vz = Tz * speed * fwdFrac;
  const u = Vx * Math.sin(yaw) + Vz * Math.cos(yaw), v = Vx * Math.cos(yaw) - Vz * Math.sin(yaw); return { x: t.X[i], z: t.Z[i], y: t.Y[i], yaw, u, v, r: 0, idx: i, s: t.S[i], lat: 0, grounded: true, phase: 'racing', rolled: false, crashes: 0, recoveries: 0, raceTick: 1 }; };
const run = (st, n = 60) => { const O = DJ.makeObserver(t); O.furthest = st.s - 1; for (let k = 0; k < n; k++) O.observe(Object.assign({}, st)); return O.cur; };
for (const a of [15, 30, 45, 60, 75, 85, 90]) { const c = run(stateAt(a, 18, true)); ok(c.correct && !c.wrong, 'nose ' + a + ' deg toward the inside reads as a correct drift'); ok(Math.sign(c.beta) === S.c, 'sign of beta = corner direction at ' + a + ' deg'); ok(Math.abs(Math.abs(c.beta) - a) < 0.5, 'measured angle ' + a + ' deg'); }
for (const a of [20, 45, 85]) { const c = run(stateAt(a, 18, false)); ok(c.wrong, 'nose ' + a + ' deg toward the outside reads as opposite drift'); }
{ const c = run(stateAt(85, 18, true)); ok(c.controlled && c.q >= 0.95, '85 deg sliding along the road at 40 mph: controlled, credit ' + c.q.toFixed(2)); }
{ const c = run(stateAt(90, 18, true)); ok(c.controlled && c.q >= 0.95, '90 deg sliding along the road: controlled, credit ' + c.q.toFixed(2)); }
{ const c = run(stateAt(88, 2.5, true)); ok(c.beta === null && c.q === 0, '88 deg at 2.5 m/s (rotating on the spot): no angle, no credit'); }
{ const c = run(stateAt(88, 5, true)); ok(!c.controlled && c.q < 0.6, '88 deg at 5 m/s along the road: not controlled (no real progress), credit ' + c.q.toFixed(2)); }
// angle curve points (v2.1)
const prof = { a90: 45, aFull: 45 }; const AQ = a => DJ.angleQuality(a, prof);
ok(AQ(9) === 0 && Math.abs(AQ(20) - 0.5) < 1e-9 && AQ(45) >= 0.9 && AQ(55) === 1 && AQ(80) === 1 && Math.abs(AQ(90) - 0.95) < 1e-9 && AQ(110) === 0, 'angle curve: 0 below 10, .5 at 20, full 45-80, .95 at 90, 0 past 105');

// 3) inputs: the observer only ever sees the vehicle fields. A proxy throws if it touches anything else.
{ const st = stateAt(40, 18, true), allowed = new Set(DJ.VEHICLE_FIELDS); const guard = new Proxy(st, { get(o, k) { if (typeof k === 'string' && !allowed.has(k)) throw new Error('observer read ' + k); return o[k]; } });
  let err = null; try { const O = DJ.makeObserver(t); for (let k = 0; k < 30; k++) O.observe(guard); } catch (e) { err = e.message; } ok(err === null, 'observer reads only vehicle fields' + (err ? ' (' + err + ')' : '')); }
{ const sim = new C.Sim(t); sim.reset(); for (let k = 0; k < C.COUNTDOWN_TICKS + 200; k++) sim.step(k > C.COUNTDOWN_TICKS ? (C.BITS.THR | C.BITS.LEFT) : 0); const seen = new Set(); const px = new Proxy(sim, { get(o, k) { seen.add(k); return o[k]; } }); DJ.copyVehicle(px);
  const bad = [...seen].filter(k => !DJ.VEHICLE_FIELDS.includes(k)); ok(bad.length === 0, 'copyVehicle reads only vehicle fields' + (bad.length ? ' (read ' + bad.join(',') + ')' : ''));
  const forbidden = ['steer', 'dThr', 'dHb', 'dBrk', 'prevBits', 'thr', 'brk', 'hb', 'clutch', 'bits'].filter(k => DJ.VEHICLE_FIELDS.includes(k)); ok(forbidden.length === 0, 'no control field is on the allow list'); }
{ const src = fs.readFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), 'dj_stage1.js'), 'utf8'); const body = src.slice(src.indexOf('function makeObserver'), src.indexOf('/* ---------- browser part'));
  const hits = ['dThr', 'dHb', 'dBrk', 'prevBits', '.steer', 'BITS', 'bits'].filter(w => body.includes(w)); ok(hits.length === 0, 'observer source names no control input' + (hits.length ? ' (' + hits.join(',') + ')' : '')); }

// 4) the observer changes nothing: a run with the observer attached replays identically to one without it
{ const drive = (n, K) => K.THR | (((n / 120) % 4) < 1.6 ? K.LEFT : ((n / 120) % 4) < 3.2 ? K.RIGHT : 0) | ((n % 480) < 20 ? K.HB : 0);
  const go = (attach) => { const s = new C.Sim(t); s.reset(); let O = null; if (attach) { O = DJ.makeObserver(t); const st0 = s.step; s.step = function (b) { const r = st0.call(this, b); O.observe(DJ.copyVehicle(this)); return r; }; }
    const p = []; for (let n = 1; n <= C.COUNTDOWN_TICKS + 120 * 30; n++) { const tt = n - C.COUNTDOWN_TICKS; s.step(tt > 0 ? drive(tt, C.BITS) : 0); if (n % 60 === 0) p.push(s.x, s.z, s.yaw, s.u, s.v, s.driftScore); } return p; };
  const a = go(false), b = go(true); ok(a.length === b.length && a.every((v, k) => v === b[k]), 'physics and the live score are identical with the observer attached'); }

// 5) the end-of-run summary builds on a real scripted run (sections, targets, transitions, track-limit events)
{ const drive = (n, K) => K.THR | (((n / 120) % 4) < 1.6 ? K.LEFT : ((n / 120) % 4) < 3.2 ? K.RIGHT : 0) | ((n % 480) < 20 ? K.HB : 0);
  const s = new C.Sim(t); s.reset(); const O = DJ.makeObserver(t); const st0 = s.step; s.step = function (b) { const r = st0.call(this, b); O.observe(DJ.copyVehicle(this)); return r; };
  for (let n = 1; n <= C.COUNTDOWN_TICKS + 120 * 30; n++) { const tt = n - C.COUNTDOWN_TICKS; s.step(tt > 0 ? drive(tt, C.BITS) : 0); }
  let sum = null, err = null; try { sum = O.summary(); JSON.stringify(sum); } catch (e) { err = e.message; }
  ok(!err && sum.sections.length === P.secs.length && sum.targets.length === P.targets.filter(x => x.type !== 'init').length, 'summary builds' + (err ? ' (' + err + ')' : ''));
  ok(O.rec.length > 0 && O.rec[0].length === 16, 'telemetry rows recorded at 30 Hz (' + O.rec.length + ' rows)');
  console.log('scripted 30 s run summary: track-limit events ' + sum.trackLimitEvents.length + ', first section correct ' + sum.sections[0].correctS + ' s, wrong outside grace ' + sum.sections[0].wrongOutsideGraceS + ' s'); }
// 6) tire surfaces: the overlay's classification of each tire equals what the physics itself recorded for that wheel (sKind), tick by tick
{ const cls = k => k === 0 ? 0 : k >= 1 && k <= 4 ? 1 : k === 13 ? 2 : 3; let n = 0, agree = 0, edge = 0; const seen = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const day of ['2026-12-22', '2026-12-28', '2026-12-30']) { const tr = C.generateTrack(day, { drift: 1 }), s = new C.Sim(tr); s.reset();
    const drive = (n, K) => K.THR | (((n / 120) % 3) < 1.1 ? K.LEFT : ((n / 120) % 3) < 2.2 ? K.RIGHT : 0) | ((n % 360) < 18 ? K.HB : 0);
    for (let k = 1; k <= C.COUNTDOWN_TICKS + 120 * 40; k++) { const tt = k - C.COUNTDOWN_TICKS, pre = DJ.copyVehicle(s), wasG = s.grounded && !s.rolled;
      s.step(tt > 0 ? drive(tt, C.BITS) : 0); if (tt <= 0 || !wasG || !s.sKind || s.phase !== 'racing') continue;
      const fx = Math.sin(pre.yaw), fz = Math.cos(pre.yaw), idx = Math.max(0, Math.min(tr.N - 1, pre.idx));
      for (let w = 0; w < 4; w++) { const WX = w < 2 ? DJ.FP.a1 : -DJ.FP.a2, WY = (w % 2 === 0 ? 1 : -1) * DJ.FP.halfTrack, wdx = fx * WX + fz * WY, wdz = fz * WX - fx * WY, latS = pre.lat + wdx * tr.TZ[idx] - wdz * tr.TX[idx];
        const mine = DJ.surfaceAt(tr, idx, latS), phys = s.sKind[w]; if (phys === 14 || phys === 15) continue; n++; seen[cls(phys)]++;
        if (Math.min(mine.state, 3) === cls(phys)) agree++; else if (Math.abs(mine.out) <= 0.06) edge++; } } }
  ok(agree + edge === n, 'tire surface = physics surface on every wheel-tick (' + agree + ' of ' + n + ' exact, ' + edge + ' within 6 cm of the road edge)');
  console.log('wheel-ticks by physics surface: road ' + seen[0] + ', kerb ' + seen[1] + ', apron ' + seen[2] + ', other ground ' + seen[3]); }
// 7) the same check where it matters: the car placed at known spots across both road edges (road, kerb, apron, beyond), one physics step each
{ const cls = k => k === 0 ? 0 : k >= 1 && k <= 4 ? 1 : k === 13 ? 2 : 3; let n = 0, agree = 0, edge = 0; const seen = { 0: 0, 1: 0, 2: 0, 3: 0 }, bad = [];
  for (const day of ['2026-12-22', '2026-12-30']) { const tr = C.generateTrack(day, { drift: 1 }), half = tr.width / 2;
    for (let i = tr.startIdx + 20; i < tr.finishIdx - 20; i += 7) for (const off of [-11, -8, -5, -3.2, -2.3, -1.6, -1.1, -0.6, 0.4, 0.9, 1.4, 1.9, 2.6, 3.4, 5.5, 8.5, 11]) {
      const s = new C.Sim(tr); s.reset(); for (let k = 0; k <= C.COUNTDOWN_TICKS + 1; k++) s.step(0);
      const side = off > 0 ? 1 : -1, lat = side * (half + Math.abs(off) - 1.2), yaw = Math.atan2(tr.TX[i], tr.TZ[i]);
      s.x = tr.X[i] + lat * tr.TZ[i]; s.z = tr.Z[i] - lat * tr.TX[i]; s.idx = i; s.lat = lat; s.yaw = yaw; s.u = 8; s.v = 0; s.r = 0; s.grounded = true; s.rolled = false;
      const pre = DJ.copyVehicle(s); s.step(C.BITS.THR); if (!s.sKind) continue;
      const fx = Math.sin(pre.yaw), fz = Math.cos(pre.yaw);
      for (let w = 0; w < 4; w++) { const WX = w < 2 ? DJ.FP.a1 : -DJ.FP.a2, WY = (w % 2 === 0 ? 1 : -1) * DJ.FP.halfTrack, wdx = fx * WX + fz * WY, wdz = fz * WX - fx * WY, latS = pre.lat + wdx * tr.TZ[i] - wdz * tr.TX[i];
        const mine = DJ.surfaceAt(tr, i, latS), phys = s.sKind[w]; if (phys === 14 || phys === 15) continue; n++; seen[cls(phys)]++;
        if (Math.min(mine.state, 3) === cls(phys)) agree++; else if (Math.abs(mine.out) <= 0.06) edge++; else if (bad.length < 5) bad.push(day + ' i' + i + ' out ' + mine.out.toFixed(2) + ' mine ' + mine.state + ' phys ' + phys); } } }
  ok(agree + edge === n, 'placed tires: overlay surface = physics surface (' + agree + ' of ' + n + ' exact, ' + edge + ' within 6 cm of the edge)' + (bad.length ? ' e.g. ' + bad.join('; ') : ''));
  console.log('placed wheel checks by physics surface: road ' + seen[0] + ', kerb ' + seen[1] + ', apron ' + seen[2] + ', other ground ' + seen[3]); }
console.log(tally.join('\n'));
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
