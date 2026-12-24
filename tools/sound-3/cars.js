/* one engine per car, from the published data of the engine the car is modelled on: firing angles, cylinder banks and red line. (engines 3, 2026-12-24)
   ir: the exhaust response: how much of each measured response (a open, b muffled, c short and sharp) and how far it is stretched (a longer, bigger system speaks lower) */
TGKDSP.CARS = (function () {
  var even = function (n) { var a = [], i; for (i = 0; i < n; i++) a.push(i / n); return a; }, X = function (b, o) { var r = {}, k; for (k in b) r[k] = b[k]; for (k in o) r[k] = o[k]; return r; };
  /* Audi 4.0 TFSI: 90 degree V8, cross-plane, fires every 90 degrees in the order 1-3-7-2-6-5-4-8, cylinders 1-4 one bank and 5-8 the other, so each bank's beat is uneven: the burble. Twin turbos soften the front of every pulse. */
  var v8t = { fire: even(8), bank: [0, 0, 1, 0, 1, 1, 0, 1], red: 6800, rise: 0.00042, blow: 0.0021, turb: 0.66, cyc: 0.038, jit: 0.0011, uneven: 0.16, edge: 0.58, lpOn: 6600, lpOff: 1500, pipe: 1.55, refl: 0.42, intake: [240, 2.2, 0.5], mech: 0.03, burble: 1.5, gain: 1, ir: { m: [0.62, 0.8, 0], s: 1.04 }, turbo: { size: 1.0, whistle: 0.55, rush: 1.3, vent: 'atmo', bov: 0.8 }, box: { cutTime: 0.07 } };
  /* Audi 2.5 TFSI: straight five, fires every 144 degrees in the order 1-2-4-5-3: neighbours, then cylinders far apart, so the unequal runners give the off-beat warble. Single turbo, dual-clutch. */
  var i5 = { fire: even(5), red: 7000, rise: 0.00034, blow: 0.0018, turb: 0.66, cyc: 0.034, jit: 0.0013, uneven: 0.42, edge: 0.62, lpOn: 6400, lpOff: 1800, pipe: 1.15, refl: 0.46, intake: [330, 2.4, 0.7], mech: 0.035, burble: 1.6, popOnShift: 0.95, gain: 1, ir: { m: [1, 0.35, 0.15], s: 0.96 }, turbo: { size: 1.0, whistle: 0.7, rush: 1.3, vent: 'atmo', bov: 0.45 }, box: { style: 'cut', cutTime: 0.07 } };
  /* Audi 2.9 TFSI: 90 degree V6 with split crank pins, so it fires evenly every 120 degrees in the order 1-4-3-6-2-5, one bank then the other. One turbo per bank. */
  var v6t = { fire: even(6), bank: [0, 1, 0, 1, 0, 1], red: 6800, rise: 0.00038, blow: 0.0019, turb: 0.66, cyc: 0.034, jit: 0.0011, uneven: 0.24, edge: 0.60, lpOn: 7000, lpOff: 1600, pipe: 1.3, refl: 0.44, intake: [280, 2.2, 0.6], mech: 0.03, burble: 1.4, gain: 1, ir: { m: [0.85, 0.6, 0], s: 1.0 }, turbo: { size: 0.9, whistle: 0.75, rush: 1.2, vent: 'atmo', bov: 0.7 }, box: { style: 'cut', cutTime: 0.065 } };
  /* Audi 5.2 FSI: 90 degree V10 with a common-pin crank, so it does NOT fire evenly: 54 degrees, then 90, over and over (1-6-5-10-2-7-3-8-4-9). Each bank on its own is a five-cylinder. No turbo: steep pulses, loud intake. */
  var v10 = { fire: [0, 0.075, 0.2, 0.275, 0.4, 0.475, 0.6, 0.675, 0.8, 0.875], bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], red: 8700, rise: 0.00020, blow: 0.0012, turb: 0.59, cyc: 0.029, jit: 0.0010, uneven: 0.20, edge: 0.64, lpOn: 8200, lpOff: 2400, pipe: 0.85, refl: 0.45, intake: [420, 2.0, 1.1], mech: 0.04, burble: 1.0, gain: 1, ir: { m: [1, 0, 0.45], s: 0.86 }, box: { cutTime: 0.05 } };
  return {
    sentinel: X(v8t, {}),                                                                       /* RS7 */
    drover: X(v8t, { uneven: 0.18, lpOn: 6000, pipe: 1.75, ir: { m: [0.55, 0.9, 0], s: 1.10 }, turbo: { size: 1.1, whistle: 0.55, rush: 1.3, vent: 'atmo', bov: 0.8 } }),       /* RS6 Avant: the same engine through a longer system */
    bastion: X(v8t, { uneven: 0.22, cyc: 0.043, lpOn: 5400, pipe: 1.95, ir: { m: [0.45, 1, 0], s: 1.18 }, turbo: { size: 1.2, whistle: 0.6, vent: 'flutter' }, box: { style: 'lift', liftTime: 0.2 } }),       /* RSQ8: the same engine, the deepest voice */
    kestrel: X(i5, {}),                                                                         /* TT RS */
    starter: X(i5, { uneven: 0.38, lpOn: 6000, pipe: 1.25, ir: { m: [0.9, 0.5, 0.1], s: 1.0 } }),       /* Vesper, RS3: the same five in a longer car */
    outrider: X(i5, { red: 7200, uneven: 0.50, cyc: 0.046, jit: 0.0016, turb: 0.79, edge: 0.68, lpOn: 7400, lpOff: 2200, pipe: 1.0, burble: 2.0, ir: { m: [1, 0.1, 0.4], s: 0.93 }, turbo: { size: 1.25, whistle: 0.9, rush: 1.4, vent: 'flutter' }, box: { style: 'lift', liftTime: 0.16 } }),       /* the rally quattro's 20-valve five: one big turbo, hardly any silencer, a manual box */
    corvid: X(v6t, {}),                                                                         /* RS5 */
    ember: X(v6t, { uneven: 0.28, lpOn: 6400, pipe: 1.45, ir: { m: [0.75, 0.75, 0], s: 1.06 }, burble: 1.6 }),       /* RSQ5: the same six in a taller car */
    ronin: X(v8t, { red: 8250, rise: 0.00022, blow: 0.0013, turb: 0.59, cyc: 0.029, jit: 0.0010, uneven: 0.18, edge: 0.70, lpOn: 7800, lpOff: 2200, pipe: 1.0, intake: [360, 2.0, 1.0], mech: 0.04, burble: 1.2, ir: { m: [1, 0.15, 0.3], s: 0.93 }, turbo: undefined, box: { cutTime: 0.06 } }),       /* RS4, 4.2 FSI: the cross-plane V8 without turbos, to 8250 rpm (1-5-4-8-6-3-7-2: the same uneven beat per bank) */
    phantom: X(v10, {}),                                                                        /* Umbra */
    vanta: X(v10, { rise: 0.00017, uneven: 0.24, turb: 0.66, lpOn: 9600, pipe: 0.75, ir: { m: [1, 0, 0.65], s: 0.82 }, burble: 1.3 }),       /* R8 with a freer exhaust */
    /* sound packs that are not any car's own engine */
    four: X(i5, { fire: even(4), red: 7200, uneven: 0.16, pipe: 1.05, ir: { m: [1, 0.2, 0.2], s: 0.94 }, turbo: { size: 0.8, whistle: 1.0, vent: 'atmo' }, box: { style: 'lift' } }),
    v12: X(v10, { fire: even(12), bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], red: 8500, uneven: 0.10, cyc: 0.023, lpOn: 8600, pipe: 0.8, ir: { m: [1, 0.1, 0.35], s: 0.9 }, box: { cutTime: 0.055 } }),
    rotary: X(i5, { fire: even(4), red: 9000, rise: 0.00016, blow: 0.0010, turb: 0.75, uneven: 0.08, edge: 0.75, lpOn: 9200, pipe: 0.7, ir: { m: [0.8, 0, 0.9], s: 0.8 }, turbo: { size: 0.75, whistle: 0.4, vent: 'atmo', bov: 0.5 }, box: { style: 'lift', liftTime: 0.16 } })
  };
})();
