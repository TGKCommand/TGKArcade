// Rally V1 reference tests: the same car, the same start and the same inputs for any Rally page, so two builds can be compared.
// usage: node reference.cjs page.html [other.html]        one page: its figures. two pages: side by side, and whether they are bit for bit the same.
// Everything runs in memory. Nothing is sent, saved or written.
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto'), G = 9.81, MPH = 2.23694, DEG = 57.29578;
const START = { boost: 0.6, gear: u => u > 36 ? 5 : u > 29 ? 4 : u > 21 ? 3 : u > 13 ? 2 : 1, yaw: 0, yawRate: 0, sideways: 0, springs: 'settled', dt: 1 / 120 };
const SURF = { packed: { mu: 1.00, loose: 0.0, drag: 0.25 }, normal: { mu: 0.96, loose: 0.4, drag: 0.35 }, deep: { mu: 0.96, loose: 1.0, drag: 0.60 } };
function load(file) {
  const h = fs.readFileSync(file, 'utf8'), S = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), a = S.find(x => x.includes('function makeRally(')), b = S.find(x => x.includes('/*TGKMODES-BEGIN*/')), c = S.find(x => x.includes("'Pine Ridge Rally'"));
  const g = { console, Math, Date, JSON, performance }; g.window = g; g.globalThis = g; g.location = { search: '' }; vm.createContext(g); vm.runInContext(a, g); vm.runInContext(b.slice(b.indexOf('/*TGKMODES-BEGIN*/'), b.indexOf('/*TGKMODES-END*/')), g); vm.runInContext(c, g);
  const C = vm.runInContext('TGKCore', g), M = vm.runInContext('TGKModes', g); return { C, I: C.internals, t: M.course(C, 'real', '2026-12-27', 'abcd', 0) };
}
function suite(file, o) {
  const { C, I, t } = load(file), V = o && o.live ? I.DRIFT : I.VEH || I.DRIFT, D = o && o.spec ? Object.assign({}, o.spec(I)) : I.SPEC_RALLY || I.DCAR_RALLY, HAND = D.hand || I.VEH.DRIVER.hand, R = {}, sum = crypto.createHash('sha256'), note = a => sum.update(Buffer.from(new Float64Array(a).buffer));
  // --- on the bench: flat gravel, no stage, no crash model
  function car(mph, surf) { const f = (o && o.surf || SURF)[surf || 'normal'], u = mph / MPH, s = new C.Sim(t); while (s.phase !== 'racing') s.step(0); I.DRIFT.init(s, u); s.dGear = START.gear(u); s.dBst = START.boost; s.dCfg = D; if (o && o.assist) s.assist = I.VEH.ASSIST[o.assist]; s.track = t; s.dMuW = [f.mu, f.mu, f.mu, f.mu]; s.dLs = [f.loose, f.loose, f.loose, f.loose]; s.dDrW = [f.drag, f.drag, f.drag, f.drag]; s.sG = [0, 0, 0, 0]; return { s, u, v: 0, r: 0, yaw: 0, k: 0, st: 0 }; }
  // inputs: steer -1..1 as a key or thumb moves it (through the same hand speed as the game), gas, brake, handbrake
  function go(q, [st, gas, brk, hb]) { const w = (st !== 0 && Math.sign(st) === Math.sign(q.st || st) ? HAND[0] : HAND[1]) * START.dt; q.st += Math.max(-w, Math.min(w, st - q.st)); V.step(q.s, q.u, q.v, q.r, q.st, gas || 0, brk || 0, hb || 0, 1, 0, 0, 0, START.dt, st === 0); q.u = q.s.dU; q.v = q.s.dV; q.r = q.s.dR; q.yaw += q.r * START.dt; q.k++; note([q.u, q.v, q.r, ...q.s.dw, ...q.s.dFz]); return q; }
  const sp = q => Math.hypot(q.u, q.v), beta = q => -Math.atan2(q.v, Math.max(3, Math.abs(q.u))) * DEG, side = q => Math.abs(q.s.dAyNow * q.u - q.s.dAxNow * q.v) / Math.max(1, sp(q)) / G, x = (n, d) => +n.toFixed(d === undefined ? 1 : d);
  // hold(q, seconds, input) -> biggest slide, turned, fastest swing back, end speed
  function hold(q, T, f) { const y0 = q.yaw, B = []; let mx = 0, sw = 0; for (let k = 0; k < T * 120; k++) { go(q, f(k / 120, q)); B.push(beta(q)); mx = Math.max(mx, Math.abs(beta(q))); if (k >= 12) sw = Math.max(sw, Math.abs(B[k - 12]) - Math.abs(B[k])); } return { 'slide deg': x(mx, 0), 'end slide': x(beta(q), 0), 'turned deg': x((q.yaw - y0) * DEG, 0), 'swing deg/s': x(sw * 10, 0), 'end mph': x(sp(q) * MPH, 0) }; }
  for (const f of ['packed', 'normal', 'deep']) {
    let q = car(1, f), a = {}; while (sp(q) * MPH < 90 && q.k < 3000) { go(q, [0, 1]); for (const m of [30, 60, 90]) if (!a[m] && sp(q) * MPH >= m) a[m] = x(q.k / 120, 2); } R['1 accelerate, ' + f] = { '0-30 s': a[30], '0-60 s': a[60], '0-90 s': a[90] };
    q = car(60, f); let d = 0; while (q.u > 1 && q.k < 2400) { go(q, [0, 0, 1]); d += q.u / 120; } R['2 brake from 60, ' + f] = { 's': x(q.k / 120, 2), 'm': x(d, 1) };
    for (const V of [40, 60, 80]) { let best = 0; for (const S of [0.3, 0.45, 0.6, 0.8, 1]) { q = car(V, f); let s = 0; for (let k = 0; k < 360; k++) { go(q, [S, sp(q) * MPH < V ? 1 : 0.15]); if (k >= 180) s += side(q) / 180; } best = Math.max(best, s); } R['3 corner at ' + V + ', ' + f] = { 'most g': x(best, 2) }; } }
  for (const V of [60, 80]) { const S = V > 70 ? 0.7 : 0.85; R['4 brake and turn ' + V] = hold(car(V), 2.4, T => [S, 0, T < 0.8 ? 1 : 0]); R['5 lift and turn ' + V] = hold(car(V), 2.4, T => [S, T < 0.5 ? 0.6 : 0]); }
  for (const V of [30, 60]) { const q = car(V); for (let k = 0; k < 60; k++) go(q, [0.8, 0]); R['6 power out ' + V] = hold(q, 2, T => [T < 0.7 ? 0.5 : 0, 1]); }
  for (const V of [55, 80]) { const q = car(V); for (let k = 0; k < 42; k++) go(q, [-0.7, 0.3]); R['7 flick ' + V] = hold(q, 2.4, T => [T < 1.4 ? 0.9 : 0, T < 0.35 ? 0 : 0.7]); }
  for (const f of ['packed', 'deep']) { const q = car(5, f); let m = 0; for (let k = 0; k < 240; k++) { go(q, [0, 1]); m = Math.max(m, ...q.s.dw.map(w => w * D.wheelR - q.u)); } R['8 full gas from 5, ' + f] = { 'most wheelspin mph': x(m * MPH, 1) }; }
  for (const V of [30, 50]) for (const [n, f] of [['no gas', () => [0, 0]], ['feed gas', T => [0, Math.min(1, T)]], ['full gas, hands off', () => [0, 1]], ['full gas, steer held', () => [1, 1]], ['countersteer', (T, q) => [beta(q) > 8 ? -0.5 : 0, 1]]]) { const q = car(V + 15); for (let k = 0; k < 20; k++) go(q, [1, 0.3]); while (beta(q) < 28 && q.k < 260) go(q, [1, 0, 0, 1]); R['11 handbrake ' + V + ', ' + n] = hold(q, 2.6, f); }
  // --- on the stage: the whole game step, real ground
  function place(i, mph) { const s = new C.Sim(t); while (s.phase !== 'racing') s.step(0); s.x = t.X[i]; s.z = t.Z[i]; s.yaw = Math.atan2(t.TX[i], t.TZ[i]); s.idx = i; s.u = mph / MPH; s.y = s.gy = C.groundAt(t, s.x, s.z, i, {}).gy; s.vy = s.u * (t.Y[i + 1] - t.Y[i]) / 3; s.rGv = s.vy; s.rGs = s.vy; return s; }
  const step = (s, b) => { s.step(b); note([s.x, s.y, s.z, s.yaw, s.u, s.v, s.r]); }, line = (s, k) => { const j = Math.min(t.N - 1, s.idx + 7), e = (t.X[j] - s.x) * Math.cos(s.yaw) - (t.Z[j] - s.z) * Math.sin(s.yaw); return Math.abs(e) > 0.5 && k % 5 < 2 ? (e > 0 ? 8 : 4) : 0; };
  let best = 0, at = 0; for (let i = t.startIdx + 5, n = 0; i < t.finishIdx - 60; i++) { n = Math.abs(t.K[i]) < 0.004 && !t.crests.some(c => Math.abs(c - i) < 20) ? n + 1 : 0; if (n > best) { best = n; at = i - n + 1; } }
  for (const V of [50, 80]) { const s = place(at, V); let lo = 9, hi = 0, off = 0, n = 0; for (let k = 0; k < 200; k++) { step(s, 1 | line(s, k)); if (k > 40 && s.dFz) { const F = s.dFz.reduce((a, b) => a + b, 0) / (D.mass * G); lo = Math.min(lo, F); hi = Math.max(hi, F); off += s.dFz.filter(z => z < 1).length; n += 4; } } R['9 rough straight ' + V] = { 'load low': x(lo, 2), 'load high': x(hi, 2), 'wheels off %': x(100 * off / n, 1) }; }
  for (const V of [60, 80]) for (const [n, b] of [['gas', 1], ['gas and steer', 9]]) { const c = t.crests[0], s = place(c - 9, V); let air = 0, land = 0, hi = 0, re = 0, mx = 0; for (let k = 0; k < 420; k++) { const up = air > 0; step(s, up ? (land && k - land > 40 ? 1 : b) : 1 | line(s, k)); if (!s.grounded || s.rb) { if (!land) air++; else re++; } else if (up && !land) { if (air < 8) air = 0; else land = k; }       /* a skip shorter than a fifteenth of a second is not the jump */
      if (land && k - land < 130) { hi = Math.max(hi, (s.dFz || [0]).reduce((a, b) => a + b, 0) / (D.mass * G)); mx = Math.max(mx, Math.abs(s.dBeta * DEG)); } } R['10 jump ' + V + ', ' + n] = { 'air s': x(air / 120, 2), 'load on landing': x(hi, 2), 'bounces ticks': re, 'slide deg': x(mx, 0) }; }
  // --- cost: one car model step, and one whole game step
  const q = car(45); let w0 = process.hrtime.bigint(); for (let k = 0; k < 30000; k++) { V.step(q.s, q.u, q.v, q.r, Math.sin(k / 90), 0.6, 0, 0, 1, 0, 0, 0, START.dt, false); q.u = Math.max(12, q.s.dU); q.v = q.s.dV; q.r = q.s.dR; } const c1 = Number(process.hrtime.bigint() - w0) / 3e7; const s = place(at, 50); w0 = process.hrtime.bigint(); for (let k = 0; k < 4000; k++) s.step(k % 400 < 300 ? 1 : 2); const c2 = Number(process.hrtime.bigint() - w0) / 4e6;
  return { R, hash: sum.digest('hex'), cost: { 'car model us': x(c1), 'game step us': x(c2) } };
}
if (require.main === module) {
  const F = process.argv.slice(2); if (!F.length) { console.log('usage: node reference.cjs page.html [other.html]'); process.exit(1); } const A = F.map(suite), txt = o => Object.entries(o).map(([k, v]) => k + ' ' + v).join(', ');
  for (const k of Object.keys(A[0].R)) { console.log(k.padEnd(38) + txt(A[0].R[k])); if (A[1] && txt(A[1].R[k]) !== txt(A[0].R[k])) console.log(''.padEnd(32) + 'now   ' + txt(A[1].R[k])); }
  A.forEach((a, i) => console.log(path.basename(F[i]).padEnd(38) + txt(a.cost) + ', motion ' + a.hash.slice(0, 16))); if (A[1]) console.log(A[0].hash === A[1].hash ? 'SAME: every step of every test is bit for bit identical' : 'DIFFERENT motion');
}
module.exports = { suite, START, SURF };
