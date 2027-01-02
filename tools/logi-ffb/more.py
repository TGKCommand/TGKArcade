#!/usr/bin/env python3
"""more.py (2027-01-02, Jon: "force feedback needs more strength and centering still"): index.html, rally.html, assets/rig/logi.js. Logitech only, feel only. After strong.py, raceonly.py, center.py. Safe to run again.
   Up to 20 springs (was 10): the pull is full at about 22 degrees at 100% strength (was 45). What changes all the time (speed, load, slide) goes through the motor's own gain, ONE command, instead of one for every spring.
   The center leaves the middle only when the car really slides, no longer in every tight corner. Damping gives way once the car rolls. Strength is at the slider's value in normal driving, not below it."""
import os, re, hashlib
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
def edit(f, L, mark):
    p = R + '/' + f; s = open(p, encoding='utf8').read()
    if mark in s: print(f, 'already in'); return
    for a, b in L:
        assert s.count(a) == 1, (f, s.count(a), a[:90]); s = s.replace(a, b)
    open(p, 'w', encoding='utf8').write(s); print(f)
edit('assets/rig/logi.js', [
 ("busy = true; var g = gen;\n      cmd(feat, 2, p).then(", "busy = true; var g = gen;\n      (q === 'gain' ? cmd(feat, 8, p.slice(1)) : cmd(feat, 2, p)).then("),
 ("if (r[0] > 0) slot[q] = r[0];", "if (q !== 'gain' && r[0] > 0) slot[q] = r[0];"),
 ("W.set = function (f) { if (!W.ok) return;", "W.set = function (f) { if (!W.ok) return; var g9 = f.g === undefined ? 1 : cl(f.g, 0, 1); put('gain', [0].concat(u16(Math.round(g9 * 25) / 25 * 0xffff), [0, 0]));       /* (more) what changes all the time is one command: the motor's own gain. The springs stay as they are */"),
 ("NS = 10; W.springs", "NS = 20; W.springs"),
 ("var sn = /^spring([1-9])$/.exec(q);", "var sn = /^spring([1-9]\\d?)$/.exec(q);"),       # two digits: else a wheel with less room shares the limit over springs it does not have
 ("try { dev.sendReport(LONG, B).catch(function () { }); } catch (e) { } };", "var G = new Uint8Array(z[LONG]); G[0] = 0xff; G[1] = feat; G[2] = (8 << 4) | SW; G[3] = G[4] = 0xff; try { dev.sendReport(LONG, B).catch(function () { }); dev.sendReport(LONG, G).catch(function () { }); } catch (e) { } };       /* (the gain goes back to full, for other games) */"),
], "q === 'gain'")
v = hashlib.sha1(open(R + '/assets/rig/logi.js', 'rb').read()).hexdigest()[:8]
L = [
 ("FFB.str = 60; FFB.k = 15; FFB.d = 4;", "FFB.str = 80; FFB.k = 15; FFB.d = 3;"),
 ("f = { sat: str, coef:", "f = { sat: str, g: 1, coef:"),
 ("f.sat *= !FFB.spd ? 1 : air ? 0.2 : racing ? 0.6 + 0.4 * C.clamp(Math.abs(sim.u) / 9, 0, 1) : 0.4;", "f.g = 1.25 * (!FFB.spd ? 1 : air ? 0.2 : racing ? 0.6 + 0.4 * C.clamp(Math.abs(sim.u) / 9, 0, 1) : 0.4);       /* (more) */"),
 ("f.damp *= 1 - 0.5 * go9; f.coef *= 0.18 + 0.82 * go9; f.coef = Math.round(f.coef * 20) / 20;", "f.damp *= 1 - 0.75 * go9; f.damp = Math.max(f.damp, str * 0.12); f.coef *= 0.15 + 0.85 * go9; f.coef = Math.max(0.05, Math.round(f.coef * 6) / 6);"),
 ("if (racing) { f.sat *= LGF.in; f.damp *= LGF.in; f.fric *= LGF.in; } }", "if (racing) f.g *= LGF.in; }"),
 ("tgt = C.clamp(rl / lock, -1, 1) * sp * (dir", "tgt = C.clamp(rl / lock, -1, 1) * C.smoothstep(0.07, 0.16, Math.abs(Math.atan2(sim.v, Math.max(3, sim.u)))) * sp * (dir"),
 ("f.sat *= 1 - 0.18 * C.clamp((slip - 0.14) / 0.25, 0, 1) * sp;", "f.g *= 1 - 0.18 * C.clamp((slip - 0.14) / 0.25, 0, 1) * sp;"),
 ("f.sat *= C.clamp(0.35 + 0.65 * fz / LGF.fz, 0.45, 1.3); } } f.sat = Math.min(f.sat, str);", "f.g *= C.clamp(0.35 + 0.65 * fz / LGF.fz, 0.45, 1.3); } } f.g = Math.min(f.g, 1);"),
 ("if (driftMode && FFB.slide) f.sat *=", "if (driftMode && FFB.slide) f.g *="),
 ("if (driftMode && track.hold22 === true && sim.dUse) f.sat *=", "if (driftMode && track.hold22 === true && sim.dUse) f.g *="),
 ("f.hum = C.clamp(hm, 0, 1) * str * FFB.road / 100; }", "f.hum = C.clamp(C.clamp(hm, 0, 1) * str * FFB.road / 100 / Math.max(0.3, f.g), 0, 1); }\n    f.g = C.clamp(f.g, 0, 1);"),
 ("strength now ' + Math.round(f.sat * 100)", "strength now ' + Math.round(f.sat * (f.g === undefined ? 1 : f.g) * 100)"),
]
for f in ('index.html', 'rally.html'):
    edit(f, [x for x in L if f == 'index.html' or 'driftMode' not in x[0]], "f = { sat: str, g: 1, coef:")
    p = R + '/' + f; s = open(p, encoding='utf8').read(); s, n = re.subn(r'assets/rig/logi\.js(\?v=[0-9a-f]+)?"', 'assets/rig/logi.js?v=' + v + '"', s); assert n >= 1, (f, n); open(p, 'w', encoding='utf8').write(s)
