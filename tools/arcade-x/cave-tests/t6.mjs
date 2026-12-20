import { open } from './base.mjs';
const { br, page } = await open();
const res = await page.evaluate(() => {
  const A = window.__axv, S = A.state, out = [];
  function mk() { const hs = []; for (const [x, z] of [[0.8, 1.4], [-0.8, 1.4], [0.8, -1.4], [-0.8, -1.4]]) hs.push({ position: { x, y: 0, z }, userData: { susOff: 0 } }); return { holders: hs, body: { rotation: { x: 0, y: 0, z: 0 }, position: { y: 0 } } }; }
  function run(name, dt, frames, f) {
    const car = mk(), sim = { y: 0.3, u: 30, lean: 0, grounded: true, rolled: false, phase: 'racing', ax: 0, boosting: false, idx: 5 };
    S.hv = S.hvV = S.ph = S.phV = S.ro = S.roV = 0; S.air = 0; S.yP = null; for (let i = 0; i < 4; i++) { S.lift[i] = S.liftV[i] = S.lp[i] = S.hp[i] = 0; }
    let mL = 0, mV = 0, mH = 0, mP = 0, mR = 0, bad = 0, mOff = 0;
    for (let k = 0; k < frames; k++) {
      f(k, sim, car); car.body.rotation.x = 0; car.body.rotation.z = 0.15 * Math.max(-1, Math.min(1, sim.lean / 0.6)); car.body.position.y = 0; car.holders.forEach(h => h.position.y = 0); A.body(car, sim, dt, 0, true); A.wheels(car, sim, dt, true);
      for (let i = 0; i < 4; i++) { const l = S.lift[i], v = S.liftV[i]; if (!isFinite(l) || !isFinite(v)) bad++; mL = Math.max(mL, Math.abs(l)); mV = Math.max(mV, Math.abs(v)); mOff = Math.max(mOff, Math.abs(car.holders[i].userData.axOff || 0)); }
      for (const q of [S.hv, S.ph, S.ro]) if (!isFinite(q)) bad++; mH = Math.max(mH, Math.abs(S.hv)); mP = Math.max(mP, Math.abs(S.ph)); mR = Math.max(mR, Math.abs(S.ro));
    }
    const calm = mk(); sim.lean = 0; sim.u = 30; sim.grounded = true; sim.y = 0.3; for (let k = 0; k < Math.ceil(3 / dt); k++) { car.body.rotation.x = 0; car.body.rotation.z = 0; car.body.position.y = 0; car.holders.forEach(h => h.position.y = 0); A.body(car, sim, dt, 0, true); A.wheels(car, sim, dt, true); }
    const rest = Math.max(...S.lift.map(Math.abs), Math.abs(S.hv), Math.abs(S.ph), Math.abs(S.ro));
    out.push({ name, dt, maxLift: +mL.toFixed(4), maxLiftV: +mV.toFixed(3), maxDrawnOff: +mOff.toFixed(3), hv: +mH.toFixed(3), ph: +mP.toFixed(3), ro: +mR.toFixed(3), nonFinite: bad, restAfter3s: +rest.toFixed(5) });
  }
  const DTS = [1 / 60, 1 / 30, 1 / 15, 0.1, 0.3];
  for (const dt of DTS) {
    const n = Math.round(6 / Math.min(dt, 0.033));
    run('hard corner while stopped', dt, n, (k, s) => { s.u = 0.5; s.lean = 0.9; });
    run('hard corner at speed', dt, n, (k, s) => { s.u = 40; s.lean = 0.9 * (k % 200 < 100 ? 1 : -1); });
    run('rapid direction changes', dt, n, (k, s) => { s.u = 35; s.lean = 0.9 * (k % 6 < 3 ? 1 : -1); });
    run('repeated off-road transitions', dt, n, (k, s, c) => { s.u = 25; const off = k % 40 < 20; s.lean = off ? 0.6 * (k % 10 < 5 ? 1 : -1) : 0; c.holders.forEach((h, i) => h.userData.susOff = off ? 0.08 * Math.sin(k * 0.9 + i * 1.7) : 0); });
    run('airborne then landing', dt, n, (k, s, c) => { const ph = k % 120; s.grounded = ph < 50 || ph > 80; s.y = s.grounded ? 0.3 : 0.3 + 2 * Math.sin((ph - 50) / 30 * Math.PI); s.lean = ph > 40 && ph < 95 ? 0.8 : 0.2; s.u = 40; c.holders.forEach(h => h.userData.susOff = ph === 81 ? -0.1 : 0); });
    run('return to normal driving', dt, n, (k, s) => { s.u = 30; s.lean = k < n / 3 ? 0.9 : 0; });
  }
  return out;
});
for (const r of res) console.log(JSON.stringify(r));
const worst = res.reduce((a, r) => ({ L: Math.max(a.L, r.maxLift), O: Math.max(a.O, r.maxDrawnOff), nf: a.nf + r.nonFinite, rest: Math.max(a.rest, r.restAfter3s) }), { L: 0, O: 0, nf: 0, rest: 0 });
console.log('WORST', JSON.stringify(worst), 'runs', res.length);
await br.close();
