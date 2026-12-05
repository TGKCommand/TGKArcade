const D = require('./dsp.js'), W = require('./wav.js'); const sr = 44100, dsp = D(sr);
const t = new dsp.Turbo({ size: 1.1, vent: 'flutter' }), n = sr * 9, out = new Float32Array(n); let pk = 0, starts = [], lastPh = 0;
for (let i = 0; i < n; i++) { const c = (i / sr) % 3; t.rpm = c < 1.8 ? 3500 + c * 1700 : 6000 - (c - 1.8) * 1500; t.load = c < 1.8 ? 1 : 0; out[i] = t.tick() * 1.6; if (i < sr * 3 && t.surge && t.sPh < lastPh) starts.push((i / sr - 1.8).toFixed(3)); lastPh = t.surge ? t.sPh : 0; }
console.log('flutter peak', W.write('/tmp/work/aud/flutter5.wav', out, sr).toFixed(2), 'chops start at (s after lift):', starts.join(' '));
