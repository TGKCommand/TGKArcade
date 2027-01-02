#!/usr/bin/env python3
"""hands.py: with a real steering wheel the drawn wheel turns degree for degree with it (Settings, Wheel rotation), and the driver's hands take turns on the rim once his arms run out of reach. Drawing only.
Without a real wheel nothing changes: 60 degrees each way, both hands fixed (Jon, 2027-01-01: "Clamped until we need to do hand over hand").
  python3 tools/hands/hands.py            -> staff-wheel.html from index.html, staff-wheel-rally.html from rally.html (nothing saved or sent)
  python3 tools/hands/hands.py live       -> into assets/cockpit/gt.js, index.html and rally.html"""
import os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
def rp(s, a, b):
    if s.count(a) != 1: sys.exit('STOP %d: %s' % (s.count(a), a[:110]))
    return s.replace(a, b)
HANDS = r"""    /* HANDS ON THE WHEEL: both are fixed to the rim and turn with it. Only a real steering wheel (A.real) can turn the drawn one further than his arms reach: then the hands take turns. The one that runs out of reach lets go, swings back along its own side and takes hold again while the other holds on. If the wheel spins faster than hands can follow, they open and let it run, and take hold when it slows. Near straight ahead each goes home to its own place */
    var w = d.wa || 0, UP = -1.08, DN = 1.12, j; D.wa = w; if (!d.arms || !(A.real || d.arms[0].off || d.arms[1].off)) return; var wr = function (x) { return x - 6.2831853 * Math.round(x / 6.2831853); };
    D.wv = (D.wv || 0) + ((w - (D.w0 === undefined ? w : D.w0)) / dt - (D.wv || 0)) * Math.min(1, dt * 22); D.w0 = w; var fast = Math.abs(D.wv) > 11;
    for (i = 0; i < 2; i++) { var Ri = d.arms[i], O = d.arms[1 - i], H = Ri.hh || (Ri.hh = { p: -1, a: 0, b: 0, t: 0.2 }), of = Ri.off || 0, no = of, lift = 0, on = Ri.s > 0 && (d.hT || 0) > 0, oOn = O.s > 0 && (d.hT || 0) > 0, at = Ri.s * (w + of), lf = 0;
      if (!A.real) { no = 0; H.p = -1; }
      else if (on) { H.p = -1; if (d.hT > 0.9) no = Ri.s * cl(Ri.s * w, -0.6, 0.6) - w; else if (at < UP || at > DN) no = Ri.s * cl(at, UP, DN) - w; }
      else if (H.p >= 0) { H.p += dt / H.t; if (H.p >= 1) { no = H.home ? 0 : Ri.s * H.b - w; H.p = -1; } else { no = Ri.s * (H.a + ((H.home ? Ri.s * w : H.b) - H.a) * e3(H.p)) - w; lift = Math.sin(Math.PI * H.p); lf = Math.min(1, 1.7 * lift); } }
      else { var need = at < UP || at > DN, free = !(O.hh && O.hh.p >= 0) && !oOn, home = !need && Math.abs(w) < 0.4 && Math.abs(D.wv) < 1.2 && Math.abs(of) > 0.12;
        if ((need && !fast || home) && free) { H.a = cl(at, UP, DN); H.home = home; H.t = cl(0.26 - Math.abs(D.wv) * 0.012, 0.14, 0.26); H.b = at < UP ? 0.30 : -0.80; H.p = 0;
          if (!home) { var th = (Ri.s > 0 ? 2.908 : 0.233) + Ri.s * H.b - w - D.wv * H.t, Z = A.round() && !(window.TGKSet && TGKSet.ready) ? [[0, 0.24], [3.1416, 0.24], [4.7124, 0.28]] : [[0, 0.24], [3.1416, 0.24], [4.7124, 0.85]]; for (j = 0; j < 3; j++) { var q9 = wr(th - Z[j][0]); if (Math.abs(q9) < Z[j][1]) { H.b += Ri.s * ((q9 < 0 ? -1 : 1) * Z[j][1] - q9); break; } } H.b = cl(H.b, UP + 0.1, DN - 0.1); }       /* not onto a spoke, and not onto the flat of a flat rim */
          no = Ri.s * H.a - w; }
        else if (need) { no = Ri.s * cl(at, UP, DN) - w; lift = 0.45; lf = 0.85; } }
      if (Math.abs(no) < 0.002) no = 0; lift += ((H.l || 0) - lift) * Math.exp(-dt * 40); if (lift < 0.004) lift = 0; Ri.lf = lf; if (no !== of || lift !== (H.l || 0)) { Ri.off = no; H.l = lift; setG(Ri, lift); d.dirty = true; } } };
  /** where a hand holds the rim: its first place turned about the hub; l lifts it off, toward the driver and a little outward */
  function setG(R, l) { if (!R.g0) R.g0 = R.gp.clone(); var c = Math.cos(R.off || 0), n = Math.sin(R.off || 0), k = 1 + l * 0.12; R.gp.set((R.g0.x * c - R.g0.y * n) * k, (R.g0.x * n + R.g0.y * c) * k, l * 0.055); }
"""
def cockpit(s):
    a = "    /* HANDS ON THE WHEEL: both are fixed to the rim and turn with it, always."; i = s.index(a); j = s.index("    D.wa = d.wa || 0; };\n", i) + len("    D.wa = d.wa || 0; };\n")
    if s.count(a) != 1: sys.exit('STOP: hands')
    return s[:i] + HANDS + s[j:]
def page(s):
    s = cockpit(s)
    # the raw place of a real wheel, as far as it can turn: -1 to 1
    s = rp(s, "    var hbm = hbRead(list); if (hbm !== null) hb = hbm;", "    if (!std && PAD.map) { var svR = p.axes[PAD.map.steer.a]; if (typeof svR === 'number') { PAD.raw = C.clamp(svR - PAD.map.steer.c, -1, 1) * ((PAD.map.steer.half || 1) < 0 ? -1 : 1); PAD.rawAt = performance.now(); } }       /* (tools/hands) for the drawn wheel only */\n    var hbm = hbRead(list); if (hbm !== null) hb = hbm;")
    s = rp(s, "var dTg = state === 'menu' ? 0 : TGKDriverAngle(vis.steer);", "var rW9 = realWheel(), dTg = state === 'menu' ? 0 : rW9 !== null ? rW9 : TGKDriverAngle(vis.steer); if (window.TGKCk) TGKCk.real = rW9 !== null; if (rW9 !== null) { dvr.wa = dTg; dvr.wv = 0; }")
    s = rp(s, "  function driverHands(d, cab, dt) {", """  /** the real steering wheel's own angle in radians while it is the one steering, else null. Drawing only */
  function realWheel() { if (window.__wheelTest !== undefined) return window.__wheelTest; if (!PAD.map || PAD.raw === undefined || state === 'menu' || rv || !window.TGKCk || !TGKCk.on || performance.now() - PAD.rawAt > 500 || !PAD.usedAt || performance.now() - PAD.usedAt > 6000) return null; return PAD.raw * wRange / 2 * Math.PI / 180; }
  function driverHands(d, cab, dt) {""")
    return s
def staff(src, out, label):
    s = page(open(R + '/' + src, encoding='utf8').read()); hd = open(R + '/staff-smooth.html', encoding='utf8').read(); hd = hd[hd.index('<meta name="robots"'):hd.index('</script>') + 9]
    hd = rp(hd, 'STAFF TEST: smooth racing. Nothing is saved', label); ks = set(re.findall(r"tgk\.staff\w+", hd)); assert len(ks) == 1; hd = hd.replace(ks.pop(), 'tgk.staffWheel')
    i = s.index('<head>') + 6; s = s[:i] + hd + s[i:]; open(R + '/' + out, 'w', encoding='utf8').write(s); print(out, len(s))
if 'live' in sys.argv[1:]:
    for f, g in (('assets/cockpit/gt.js', cockpit), ('index.html', page), ('rally.html', page)):
        p = open(R + '/' + f, encoding='utf8', newline='').read(); open(R + '/' + f, 'w', encoding='utf8', newline='').write(g(p)); print(f)
else:
    staff('index.html', 'staff-wheel.html', 'STAFF: real wheel, hand over hand. Nothing is saved')
    staff('rally.html', 'staff-wheel-rally.html', 'STAFF: real wheel, hand over hand. Nothing is saved')
