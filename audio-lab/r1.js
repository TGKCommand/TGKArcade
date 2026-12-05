const D = require('./dsp.js'), W = require('./wav.js'); const sr = 44100, dsp = D(sr);
const base = { intake: 0.35, runner: 0.75, extractor: 0.5, collector: 1.1, muffler: [0.08, 0.12, 0.16, 0.2], mAction: 0.1, tail: 0.5, ign: 0.016, mix: [0.25, 0.5, 1.0], gain: 2 };
const CFG = {
  v8: Object.assign({}, base, { cyl: 8, bank: [0, 1, 1, 0, 1, 0, 0, 1] }),
  i5: Object.assign({}, base, { cyl: 5, runner: 0.55, collector: 0.9 }),
  i4: Object.assign({}, base, { cyl: 4, runner: 0.5, collector: 0.8 }),
  v10: Object.assign({}, base, { cyl: 10, bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], runner: 0.45, extractor: 0.35, collector: 0.7, muffler: [0.06, 0.09, 0.12], tail: 0.35 }),
  i4t: Object.assign({}, base, { cyl: 4, runner: 0.5, collector: 0.8, outLP: 5200, turbo: { size: 0.8, whistle: 1.1, vent: 'atmo' }, box: { style: 'lift' } }),
  i5t: Object.assign({}, base, { gain: 1.5, cyl: 5, runner: 0.55, collector: 0.9, outLP: 5200, turbo: { size: 1.1, vent: 'flutter' }, box: { style: 'lift' } }),
  v8tt: Object.assign({}, base, { cyl: 8, bank: [0, 1, 1, 0, 1, 0, 0, 1], outLP: 4800, turbo: { size: 1.0, whistle: 0.7, rush: 1.3, vent: 'atmo', bov: 0.8 } }),
  turbo_only: Object.assign({}, base, { cyl: 4, mix: [0, 0, 0], flow: 0, turbo: { size: 0.8, vent: 'atmo' } }), flutter_only: Object.assign({}, base, { cyl: 4, mix: [0, 0, 0], flow: 0, turbo: { size: 1.1, vent: 'flutter' } }),
  v8muscle: Object.assign({}, base, { cyl: 8, bank: [0, 1, 1, 0, 1, 0, 0, 1], intake: 0.45, runner: 0.95, extractor: 0.6, collector: 1.5, muffler: [0.1, 0.15, 0.2, 0.26], tail: 0.75, outLP: 3600, blockLP: 140, mix: [0.18, 0.7, 1.0], cyc: 0.2, jit: 0.04, red: 6000, box: { style: 'lift', liftTime: 0.24 } }),       // big cross-plane pushrod V8: long pipes, deep and lumpy
  v8flat: Object.assign({}, base, { cyl: 8, bank: [0, 1, 0, 1, 0, 1, 0, 1], intake: 0.28, runner: 0.42, extractor: 0.3, collector: 0.6, muffler: [0.05, 0.08, 0.11], mAction: 0.06, tail: 0.3, outLP: 7500, intakeLP: 1900, mix: [0.35, 0.4, 1.0], cyc: 0.08, jit: 0.015, red: 8400, box: { cutTime: 0.05 } }),       // flat-plane race V8: short equal pipes, each bank fires evenly, high and hard-edged
  v6: Object.assign({}, base, { cyl: 6, bank: [0, 1, 0, 1, 0, 1], runner: 0.55, extractor: 0.4, collector: 0.85, muffler: [0.07, 0.1, 0.14], tail: 0.4, outLP: 5600, red: 7200 }),
  i6t: Object.assign({}, base, { cyl: 6, runner: 0.5, extractor: 0.4, collector: 1.0, muffler: [0.06, 0.1, 0.14], mAction: 0.07, tail: 0.6, outLP: 5200, red: 7200, turbo: { size: 1.3, whistle: 1.0, vent: 'flutter' }, box: { style: 'lift', liftTime: 0.3 } }),       // straight six, big single turbo
  daza: Object.assign({}, base, { cyl: 5, off: [0, 0.2, 0.8, 0.4, 0.6], runners: [0.44, 0.33, 0.24, 0.35, 0.46], intake: 0.3, extractor: 0.3, collector: 0.95, muffler: [0.06, 0.09, 0.13], mAction: 0.06, tail: 0.45, outLP: 5200, intakeLP: 1700, mix: [0.36, 0.42, 1.0], cyc: 0.07, jit: 0.02, burble: 1.6, popOnShift: 0.95, red: 7000,
    turbo: { size: 1.0, whistle: 0.8, rush: 1.3, vent: 'atmo', bov: 0.45 }, box: { style: 'cut', cutTime: 0.075 } }),       // Audi 2.5 TFSI (DAZA): firing order 1-2-4-5-3, unequal runners into a central turbo, dual-clutch shifts with a crack, recirculating valve (soft)
  v12: Object.assign({}, base, { cyl: 12, bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], runner: 0.5, extractor: 0.4, collector: 0.8 }) };
function render(name, cfg, secs, f) { const e = new dsp.Engine(cfg), tb = cfg.turbo ? new dsp.Turbo(cfg.turbo) : null, n = Math.floor(secs * sr), out = new Float32Array(n); const t0 = Date.now(); for (let i = 0; i < n; i++) { if (i % 64 === 0) { const s = f(i / sr); e.rpm = s[0]; e.load = s[1]; if (tb) { tb.rpm = s[0]; tb.load = s[1]; } } out[i] = e.tick() + (tb ? tb.tick() : 0); } const ms = Date.now() - t0; let rms = 0; for (const v of out) rms += v * v; console.log(name, 'peak', W.write('/tmp/work/aud/' + name + '.wav', out, sr).toFixed(2), 'rms', Math.sqrt(rms / n).toFixed(3), 'cpu', (ms / (secs * 10)).toFixed(1) + '% of real time'); }
const sweep = (t) => t < 2 ? [900, 0.05] : t < 7 ? [900 + (t - 2) / 5 * 6100, 1] : t < 9 ? [7000 - (t - 7) / 2 * 4500, 0] : [2500, 0.3];
for (const k of (process.argv[2] || 'v8').split(',')) render(k + '_sweep', CFG[k], 10, sweep);
function drive(t) { // idle, launch through four gears, lift and brake with downshifts, back to idle
  if (t < 1.5) return [950, 0.04]; t -= 1.5; const G = [[0, 2.2, 2200, 7000], [2.2, 2.6, 4600, 7000], [4.8, 3.0, 5000, 6900], [7.8, 3.2, 5200, 6600]];
  for (const g of G) { if (t >= g[0] && t < g[0] + g[1]) { const u = (t - g[0]) / g[1]; return [g[2] + (g[3] - g[2]) * Math.pow(u, 0.85), (t - g[0]) < 0.09 ? 0 : 1]; } }
  t -= 11; if (t < 3.6) { const D = [[0, 1.2, 6600, 4300], [1.2, 1.2, 6300, 4000], [2.4, 1.2, 6000, 2600]]; for (const d of D) if (t >= d[0] && t < d[0] + d[1]) { const u = (t - d[0]) / d[1]; return [d[2] + (d[3] - d[2]) * u, (t - d[0]) < 0.12 ? 0.7 : 0]; } }
  return [Math.max(950, 2600 - (t - 3.6) * 1500), 0.04]; }
if (process.argv[3]) for (const k of process.argv[2].split(',')) render(k + '_drive', CFG[k], 17.5, drive);

function lifts(t) { const c = t % 4; return c < 2.2 ? [3000 + c * 1600, 1] : [6500 - (c - 2.2) * 1500, 0]; }
if (process.argv[3] === 'l') for (const k of process.argv[2].split(',')) render(k + '_lifts', CFG[k], 12, lifts);

// a real run: speed decides the revs through the gear ratios; the gearbox model handles each change
function run(name, cfg, secs) { const e = new dsp.Engine(cfg), tb = cfg.turbo ? new dsp.Turbo(cfg.turbo) : null, gb = new dsp.Gearbox(cfg.box || {}, e, tb), n = Math.floor(secs * sr), out = new Float32Array(n), R = [0, 350, 215, 150, 115, 95], log = [];
  let v = 8, gear = 1, thr = 0.05; const cdt = 64 / sr;
  for (let i = 0; i < n; i++) { if (i % 64 === 0) { const t = i / sr; let acc;
      if (t < 1.2) { thr = 0.05; acc = 0; } else if (t < 11) { thr = 1; acc = 13 * (1 - v / 80) / (0.55 + 0.45 * gear); } else if (t < 15.5) { thr = 0; acc = -14; } else { thr = 0.05; acc = 0; }
      v = Math.max(8, v + acc * cdt); let w = v * R[gear];
      if (gb.ph === 0) { if (thr > 0.5 && w > (cfg.red || 6900) && gear < 5) { gear++; log.push(t.toFixed(2) + ' up' + gear); } else if (thr < 0.2 && t >= 11 && w < (cfg.red || 6900) * 0.56 && gear > 1) { gear--; log.push(t.toFixed(2) + ' dn' + gear); } w = v * R[gear]; }
      gb.ctl(cdt, t < 1.2 || t >= 15.5 ? Math.max(950, Math.min(w, 950 + 0 * w)) : w, thr, gear); }
    out[i] = e.tick() + (tb ? tb.tick() : 0) + gb.tick(); }
  let rms = 0; for (const x of out) rms += x * x; console.log(name, 'peak', W.write('/tmp/work/aud/' + name + '.wav', out, sr).toFixed(2), 'rms', Math.sqrt(rms / n).toFixed(3), '|', log.join(' ')); }
if (process.argv[3] === 'run') for (const k of process.argv[2].split(',')) run(k + '_run', CFG[k], 17);
