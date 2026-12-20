import { open } from './base.mjs';
const { br, page } = await open();
const res = await page.evaluate(() => {
  const A = window.__axv, S = A.state, out = {};
  for (const kf of [1, 0.35]) {
    window.__axKerb = kf;
    const hs = []; for (const [x, z] of [[0.8, 1.4], [-0.8, 1.4], [0.8, -1.4], [-0.8, -1.4]]) hs.push({ position: { x, y: 0, z }, userData: { susOff: 0 } });
    const car = { holders: hs, body: { rotation: { x: 0, y: 0, z: 0 }, position: { y: 0 } } }, sim = { y: 0.3, u: 30, lean: 0, grounded: true, rolled: false, phase: 'racing', ax: 0, boosting: false, idx: 5 };
    S.hv = S.hvV = S.ph = S.phV = S.ro = S.roV = 0; S.air = 0; S.yP = null; for (let i = 0; i < 4; i++) { S.lift[i] = S.liftV[i] = S.lp[i] = S.hp[i] = 0; }
    const dt = 1 / 60, tr = []; let pk = { hv: 0, ph: 0, ro: 0 }, settle = 0;
    for (let k = 0; k < 240; k++) { const t = k * dt;
      // kerb strike: left wheels hit a 0.07 m kerb for 0.12 s (front then rear), right wheels 0.25 s later
      const pulse = (t0) => (t >= t0 && t < t0 + 0.12) ? 0.07 : 0;
      hs[0].userData.susOff = pulse(0.5); hs[2].userData.susOff = pulse(0.5 + 0.09); hs[1].userData.susOff = pulse(0.75); hs[3].userData.susOff = pulse(0.75 + 0.09);
      car.body.rotation.x = 0; car.body.rotation.z = 0; car.body.position.y = 0;
      A.body(car, sim, dt, 0, true); A.wheels(car, sim, dt, true);
      pk.hv = Math.max(pk.hv, Math.abs(S.hv)); pk.ph = Math.max(pk.ph, Math.abs(S.ph)); pk.ro = Math.max(pk.ro, Math.abs(S.ro));
      if (t > 0.5 && (Math.abs(S.hv) > 0.002 || Math.abs(S.ph) > 0.002 || Math.abs(S.ro) > 0.002)) settle = t;
      if (k % 12 === 0) tr.push([+t.toFixed(2), +(S.hv * 100).toFixed(2), +(S.ph * 57.3).toFixed(2), +(S.ro * 57.3).toFixed(2)]);
    }
    out[kf] = { peakHeaveCm: +(pk.hv * 100).toFixed(2), peakPitchDeg: +(pk.ph * 57.3).toFixed(2), peakRollDeg: +(pk.ro * 57.3).toFixed(2), settleS: +(settle - 0.5).toFixed(2), maxLiftCm: +(Math.max(...S.lift.map(Math.abs)) * 100).toFixed(2) };
  }
  window.__axKerb = 1; return out;
});
console.log(JSON.stringify(res, null, 1));
await br.close();
