"""Drift car set up like a professionally built one (Jon, 30 Dec 2026: "in drift mode the car looks like a lowered car on cut springs and extremely bumpy. it should drive like a professionally built drift car. also the wheels/tires are moving in and out too much").
LOOKS ONLY: the drawn body and wheels; nothing the driving, a replay or the server reads. index.html, after tools/ride-all. Safe to run twice.
1. A lowered car stood on its bump stops about 90% of the time: the stops began after a few mm, the gap between tire and fender. A built car keeps its travel however low it sits (min).
2. Drift: coilovers. Stiffer springs and bars, more damping, less lean and squat.
3. Wheels: while driving they stay where the owner set them. The draw-in under the fender no longer follows every bump, and the arms move the wheel a few mm, not 2 cm."""
R = [
 ("    drift:  { k: [50000, 45000], arb: [14000, 8500], c: [4300, 4000], reb: 1.6, h: 0.54, up: 0.085, dn: 0.105, g: 11.5, ax: 1.15 },",
  "    drift:  { k: [68000, 61000], arb: [22000, 13000], c: [6400, 5800], reb: 1.45, h: 0.46, up: 0.060, dn: 0.075, g: 11.5, ax: 0.85, min: 0.055, stop: 0.72, dig: 0.16 },"),
 ("up: 0.060, dn: 0.075, g: 12.8, ax: 1 },", "up: 0.060, dn: 0.075, g: 12.8, ax: 1, min: 0.040 },"),
 ("up: 0.095, dn: 0.110, g: 11.5, ax: 0, own: 1 }", "up: 0.095, dn: 0.110, g: 11.5, ax: 0, own: 1, min: 0.035 }"),
 ("U[i] = Math.max(0.008, Math.min(K.up, rm - 0.004)); }", "U[i] = Math.max(K.min, Math.min(K.up, rm - 0.004)); }       /* (tools/drift-stance) a lowered car keeps its travel: it used to stand on its bump stops nearly all the time */"),
 ("F[i] = K.k[f] * d + K.c[f] * (dv > 0 ? 1 : K.reb) * dv + (d > U[i] * 0.45 ? K.k[f] * 2.2 * (d - U[i] * 0.45)", "var dg = K.dig ? K.dig * Math.tanh(dv / K.dig) + dv * 0.15 : dv, sa = U[i] * (K.stop || 0.45); F[i] = K.k[f] * d + K.c[f] * (dv > 0 ? 1 : K.reb) * dg + (d > sa ? K.k[f] * 2.2 * (d - sa)"),
 ("if (RM && track.ax === true) RM = RM.map(function (v) { return Math.min(v, 0.05); });", "if (RM && track.ax === true) RM = RM.map(function (v) { return Math.min(v, 0.05); }); if (RM && !snap && car === carObj && RIDE.on) RM = RM.map(function (v) { return Math.max(v, 0.055); });       /* (tools/drift-stance) and its body is not pushed up each time a tire comes near the fender */"),
 ("t = Math.min(out9 ? (parked ? 0 : 0.03) : 0.17, t);", "t = Math.min(out9 ? (parked ? 0 : 0.03) : 0.17, t); if (car.wfit && car.wfit.calm && !parked) { var y7 = h.position.y - (h.userData.susOff || 0), t7 = out9 ? 0 : Math.min(0.17, look(a9, y7, 0)), n7 = h.userData.in7; t = t7 + (out9 ? 0 : Math.min(0.012, Math.max(0, look(a9, y7, s9) - t7))); h.userData.in7 = t = n7 === undefined ? t : n7 + (t - n7) * 0.08; }       /* (tools/drift-stance) driving: the wheel stays where the owner set it. Only full steering draws a wheel that stands inside the fender in, by 12 mm at most and slowly */"),
 ("r = [0.08 * Math.tanh(r[0] / 0.08), 0.022 * Math.tanh(r[1] / 0.022)];", "r = [0.020 * Math.tanh(r[0] / 0.05), 0.003 * Math.tanh(r[1] / 0.02)];"),
 ("    var rideOn = false; try {", "    if (carObj.wfit) carObj.wfit.calm = !atRest; var rideOn = false; try {"),
]
f = 'index.html'; s = t = open(f, encoding='utf-8', newline='').read()
for a, b in R:
    if b in s: continue
    assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
if s != t: open(f, 'w', encoding='utf-8', newline='').write(s)
print(f, 'changed' if s != t else 'same')
