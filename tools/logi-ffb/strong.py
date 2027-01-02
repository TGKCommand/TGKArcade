#!/usr/bin/env python3
"""G920 force feedback with real weight (Jon, 2027-01-01 19:00, everything at maximum: "i feel like its not a lot"). Safe to run twice: python3 -B tools/logi-ffb/strong.py
One spring of the wheel only reaches its limit after a lot of turning. Now up to 6 springs share the chosen limit: the total limit is still Strength, but the pull builds 6 times faster. Motor gain always full, a little steady friction, weight follows the load on the front tires, stronger road feel, full weight from 40 mph."""
import hashlib, re
def rp(s, a, b, n=1):
    if b in s: return s
    assert s.count(a) == n, (s.count(a), a[:90]); return s.replace(a, b)
p = 'assets/rig/logi.js'; s = open(p).read()
s = rp(s, "gen = 0, closed = false;", "gen = 0, closed = false, NS = 1, dead = {};")
s = rp(s, "W.last = String(e && e.message || e); W.err++; delete was[q]; })", "if (g !== gen) return; W.last = String(e && e.message || e); delete was[q]; if (!/said no/.test(W.last) || q === 'spring0') { W.err++; return; } dead[q] = 1; delete next[q]; var sn = /^spring([1-9])$/.exec(q); if (sn) { NS = Math.min(NS, +sn[1]); was = {}; for (var x in next) if (/^spring[1-9]/.test(x) && +x.slice(6) >= NS) delete next[x]; } })")       # no room in the wheel for one of the extras: go on without it
s = rp(s, "else { W.ok = false; W.last = 'stopped: ' + W.last; }", "else { W.off(); W.ok = false; W.last = 'stopped: ' + W.last; }")       # never leave the wheel holding a force
s = rp(s, "function put(k, p) { var h", "function put(k, p) { if (dead[k]) return; var h")
s = rp(s, "put('spring', condition(6, f.sat, f.coef, f.center)); put('damper', condition(7, f.damp > 0 ? 1 : 0, f.damp, 0)); if (f.hum > 0 || slot.hum) put('hum', hum(f.hum, f.hz));", "var S = function (i) { put('spring' + i, condition(6, f.sat / NS, f.coef, f.center)); }; S(0); put('damper', condition(7, f.damp > 0 ? 1 : 0, f.damp, 0)); put('hum', hum(f.hum, f.hum > 0 ? f.hz : 25)); put('grip', condition(8, f.fric > 0 ? f.fric : 0, f.fric > 0 ? 1 : 0, 0)); for (var i = 1; i < NS; i++) S(i);       /* the springs share the limit */")
s = rp(s, "W.slots = r[0];", "W.slots = r[0]; NS = 6; W.springs = function () { return NS; };")
s = rp(s, "if (W.gain < 0x8000) return cmd", "if (W.gain < 0xffff) return cmd")
open(p, 'w').write(s); V = hashlib.sha256(s.encode()).hexdigest()[:8]
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    s = rp(s, "damp: str > 0 ? FFB.d / 15 * 0.6 : 0, hum: 0,", "damp: str > 0 ? FFB.d / 15 : 0, fric: str * 0.12, hum: 0,")
    s = rp(s, "{ f.sat = f.damp = 0; return f; }", "{ f.sat = f.damp = f.fric = 0; return f; }")
    s = rp(s, "    f.sat *= ffbScale();\n", "    var racing = sim && (state === 'racing' || state === 'finishing'), air = racing && (!sim.grounded || sim.rolled); f.sat *= !FFB.spd ? 1 : air ? 0.2 : racing ? 0.5 + 0.5 * C.clamp(Math.abs(sim.u) / 18, 0, 1) : 0.4;       /* (strong) full weight from 40 mph */\n")
    s = rp(s, "      var hm = n - LGF.roadAt < 200 ? LGF.road : 0;", "      if (sim.dFz && !track.ax) { var fz = (sim.dFz[0] || 0) + (sim.dFz[1] || 0); if (fz > 0) { LGF.fz = LGF.fz > 0 ? LGF.fz + (fz - LGF.fz) * Math.min(1, dt / 3) : fz; f.sat *= C.clamp(0.35 + 0.65 * fz / LGF.fz, 0.45, 1.3); } } f.sat = Math.min(f.sat, str);       /* the front tires' load: light over a crest and on the gas, heavy in a dip and on the brakes; never above Strength */\n      var hm = n - LGF.roadAt < 200 ? Math.pow(C.clamp(LGF.road, 0, 1), 0.6) : 0;")
    s = rp(s, "+ ', strength now '", "+ ', ' + (LGF.w.springs ? LGF.w.springs() : 1) + ' springs, motor gain ' + Math.round(LGF.w.gain / 655.35) + '% before, strength now '")
    s = rp(s, "if (FFB.lgNew && lgSeen()) { FFB.str = 40;", "if (FFB.lgNew && lgSeen()) { FFB.str = 60;")
    s = rp(s, "(how hard the wheel can push back; start at 15)", "(how hard the wheel can push back; G920: start at 60, Fanatec: 15)")
    s = re.sub(r'assets/rig/logi\.js\?v=\w+', 'assets/rig/logi.js?v=' + V, s); open(p, 'w', encoding='utf8', newline='').write(s); print(p, V)
