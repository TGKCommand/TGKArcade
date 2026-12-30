"""The cockpit driver pulls a paddle at every REAL change of gear (Jon, 30 Dec 2026: "how come in rally mode i dont see the driver doing the paddle shifts").
Before, his hands followed a gear guessed from the speed for a road car (35, 66, 96, 124 mph): the rally car changes at about 46, 59, 73 and again and again on the brake, so most of it was never shown.
Now they follow the simulation's own gear (sim.dGear) wherever the car has one. Looks only. Run from the repo root, on index.html and rally.html; safe to run twice."""
A = "g = K.cluster && K.cluster.gearN || 1; if (!P || P.length < 2) return; if (d.gN === undefined || !race) d.gN = g;"
B = "pwG = simPowertrain(), g = pwG ? (pwG.gear === 'R' ? 0 : pwG.n) : K.cluster && K.cluster.gearN || 1; if (!P || P.length < 2) return; if (d.gN === undefined || !race) d.gN = g;       /* (tools/shift-hands) the gear the car is really in; only cars without a gearbox of their own go by the speed */"
A2 = "if (g !== d.gN) { d.pU = g > d.gN; d.pT = 0; d.gN = g; }"
B2 = "if (g !== d.gN) { d.pC = [d.arms[0].st.q[0], d.arms[0].st.q[1], d.arms[1].st.q[0], d.arms[1].st.q[1]]; d.pU = g > d.gN; d.pT = 0; d.gN = g; }       /* pC: a second change before the finger is home starts from where it is */"
A3 = "q2 = my ? pull(0.010, 0.104, 0.050, 0.110) : 0, S = d.arms[i].st"
B3 = "q2 = my ? pull(0.010, 0.104, 0.050, 0.110) : 0, cw = d.pC && off < 0.05 && t < 0.07 ? 1 - e(t / 0.07) : 0; if (cw) { q1 = Math.max(q1, d.pC[i * 2] * cw); q2 = Math.max(q2, d.pC[i * 2 + 1] * cw); } var S = d.arms[i].st"
for f in ('index.html', 'rally.html'):
    s = t = open(f, encoding='utf-8', newline='').read()
    for a, b in ((A, B), (A2, B2), (A3, B3)):
        if b in s: continue
        assert s.count(a) == 1, (f, a); s = s.replace(a, b)
    if s != t: open(f, 'w', encoding='utf-8', newline='').write(s)
    print(f, 'changed' if s != t else 'same')
