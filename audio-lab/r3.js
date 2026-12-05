const D = require('./dsp.js'), W = require('./wav.js'); const sr = 44100, dsp = D(sr);
function render(name, secs, f, mk) { const o = mk(), n = Math.floor(secs * sr), out = new Float32Array(n); for (let i = 0; i < n; i++) { if (i % 64 === 0) f(i / sr, o); out[i] = o.tick(); } let rms = 0; for (const v of out) rms += v * v; console.log(name, 'peak', W.write('/tmp/work/aud/' + name + '.wav', out, sr).toFixed(2), 'rms', Math.sqrt(rms / n).toFixed(3)); }
const two = () => { const a = new dsp.Tire(), b = new dsp.Tire({ detune: 0.84 }); return { a, b, tick() { return (a.tick() + b.tick()) * 0.7; } }; };
// power slide: rears light up, spin climbs with the revs, hangs, modulates with the throttle, then grips up
render('tire_spin_drift', 10, (t, o) => { const sp = t < 0.5 ? 0 : t < 2.5 ? (t - 0.5) * 9 : t < 6 ? 18 + 5 * Math.sin(t * 2.2) : t < 7.5 ? 18 - (t - 6) * 12 : 0, lat = t < 0.5 ? 0.2 : t < 7.5 ? 3 + 1.5 * Math.sin(t * 1.3) : Math.max(0.2, 3 - (t - 7.5) * 2.5); o.a.spin = sp; o.b.spin = sp * 0.93; o.a.slip = o.b.slip = lat; o.a.load = o.b.load = 1.05; }, two);
render('ground_gravel', 7, (t, o) => { o.gravel = 1; o.speed = t < 4 ? 6 + t * 7 : 34 - (t - 4) * 9; }, () => new dsp.Ground());
render('ground_sand', 6, (t, o) => { o.sand = 1; o.speed = t < 3.5 ? 6 + t * 7 : 30 - (t - 3.5) * 9; }, () => new dsp.Ground());
render('ground_grass', 6, (t, o) => { o.grass = 1; o.speed = t < 3.5 ? 6 + t * 7 : 30 - (t - 3.5) * 9; }, () => new dsp.Ground());
render('ground_kerbs', 8, (t, o) => { const on = (t > 0.5 && t < 2.2) || (t > 3 && t < 4.6) || (t > 5.4 && t < 7.4); o.kerb = on ? 1 : 0; o.speed = 20 + t * 3; o.kerbHz = t < 2.5 ? 18 : t < 5 ? 40 : 75; }, () => new dsp.Ground());
