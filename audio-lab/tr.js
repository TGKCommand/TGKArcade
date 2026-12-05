const D = require('./dsp.js'); const sr = 44100, dsp = D(sr);
for (const vent of ['flutter', 'atmo']) { const t = new dsp.Turbo({ size: 1.1, vent }); t.rpm = 6000; t.load = 1; for (let i = 0; i < sr * 2; i++) t.tick(); t.load = 0; const row = []; let rev = 0, last = 1, times = [];
  for (let i = 0; i < sr * 1.6; i++) { t.tick(); if (vent === 'flutter') { if (t.phi < 0 && last >= 0) times.push((i / sr).toFixed(3)); last = t.phi; } if (i % Math.round(sr * 0.05) === 0) row.push(vent === 'flutter' ? t.phi.toFixed(2) + '/' + t.P.toFixed(2) + '/w' + t.w.toFixed(2) : 'p' + t.bp.toFixed(2) + ' x' + t.vx.toFixed(2)); }
  console.log(vent, row.join('  ')); if (times.length) console.log('  flow reversals at', times.join(' ')); }
