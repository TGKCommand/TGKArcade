#!/usr/bin/env python3
"""RALLY V1.1, STAGE 2: DRIVETRAIN (Jon's brief, 2026-12-29 20:35). On top of the exact Stage 1 tire (stage1.py, not edited). Staff pages; rally.html, the server and the older staff pages are not touched.
  staff-rally-v11-stage2.html      drive it: STAGE 2 / STAGE 1 / R4, and the handbrake (LIVE / CLUTCH) as a comparison of its own
  staff-rally-v11-lab2.html        the ten tests and five more, all three versions side by side
window.__v11 = { tire, drive, lever }: tire = the Stage 1 tire, drive = the Stage 2 drivetrain, lever = the staff handbrake with the clutch down. All off is the live car to the bit.
What Stage 2 changes:
  1. Front and rear differentials: plates squeezed by the torque that goes through that differential, by its ramps, and a preload. They know nothing of the pedals, the speed or the slide.
  2. The driveline is solved as one thing: four wheels, two differentials, the locked shaft between them, engine and brakes. In R4 every wheel carried a quarter of the engine's inertia of its own, so one wheel could not speed up or slow down against the other without dragging that along, and the "locked" center needed a difference in speed to carry torque.
  3. Engine: the torque curve goes on to the limiter (420 hp at most; R4 made 468 at 9,000 rpm), and between no gas and full gas the torque runs evenly from engine braking to full pull. The clutch lets go below idle, so locked wheels do not hold the engine.
Not changed: tire, brakes, steering, suspension, weight, gears, boost, center (locked 50:50), and the handbrake unless its own button is pressed."""
import math, pathlib, re, sys
H = pathlib.Path(__file__).resolve().parent; R = H.parents[1]; sys.path.insert(0, str(H)); sys.dont_write_bytecode = True
import stage1 as S1
one = S1.one
# plates by the maker's rule of thumb for this kind of differential: share locked = 48 / tan(ramp) + 17 (%), times the share of the plates fitted
def lock(deg, plates): return round((48 / math.tan(math.radians(deg)) + 17) / 100 * plates, 3)
RAMP = dict(front=dict(power=60, coast=80, plates=2 / 3, pre=60), rear=dict(power=55, coast=65, plates=2 / 3, pre=80))
def ramp(k): r = RAMP[k]; return "{ pre: %d, pwr: %s, cst: %s }" % (r['pre'], lock(r['power'], r['plates']), lock(r['coast'], r['plates']))
TAIL = [[8500, 542], [9000, 478]]       # 401 hp at 8,500 and 372 at 9,000: an engine that breathes through a fixed hole makes no more power however fast it turns, and its friction grows
SOLVE = """  /* (V1.1 STAGE 2) the whole driveline in one go. w: wheel speeds; Tax: engine torque at the shaft (Nm, after the gears); Je: what turns with the shaft (kg m2, as felt at the wheels); hook: most the coupling to the rear axle can carry (Nm), 1e9 when it is locked; bf, br: brake torque a wheel.
     Unknown are the torques through the two differentials, across their plates and at the brakes. They are found by going round them until they agree. A plate or a brake can only hold back, never more than it is squeezed to, and stops pulling once both sides turn alike */
  var V11D = false, V11L = false, D2 = { front: @FRONT@, rear: @REAR@, shaft: 0.6, tail: @TAIL@ };
  function driveline(s, D, Tax, Je, hook, F, bf, br, h) {
    var w = s.dw, Iw = D.wheelI, R = D.wheelR, a = w[0] - h * F[0] * R / Iw, b = w[1] - h * F[1] * R / Iw, c = w[2] - h * F[2] * R / Iw, d = w[3] - h * F[3] * R / Iw, sh = (hook < 1e9 ? (w[0] + w[1]) / 2 : (w[0] + w[1] + w[2] + w[3]) / 4) + h * Tax / Je;
    var K = 1 / (2 * Iw) + 1 / Je, C = 1 / Je, det = K * K - C * C, TF = 0, TR = 0, PF = 0, PR = 0, B = [0, 0, 0, 0], q = h / Iw, n, e1, e2, x, y, m, bl = [bf, bf, br, br], W = [a, b, c, d], j, z;
    for (n = 0; n < 24; n++) {
      e1 = (sh - (W[0] + W[1]) / 2) / h; e2 = (sh - (W[2] + W[3]) / 2) / h;       /* the shaft and both differentials turn together */
      if (hook >= 1e9) { x = (K * e1 - C * e2) / det; y = (K * e2 - C * e1) / det; } else { x = e1 / K; y = 0; }
      TF += x; W[0] += x / 2 * q; W[1] += x / 2 * q; sh -= x * h / Je;
      if (hook < 1e9) { e2 = (sh - (W[2] + W[3]) / 2) / h; y = clamp(TR + e2 / K, -hook, hook) - TR; }
      TR += y; W[2] += y / 2 * q; W[3] += y / 2 * q; sh -= y * h / Je;
      m = ramps(D2.front, TF) / 2; x = clamp(PF + (W[1] - W[0]) / (2 * q), -m, m) - PF; PF += x; W[0] += x * q; W[1] -= x * q;
      m = ramps(D2.rear, TR) / 2; x = clamp(PR + (W[3] - W[2]) / (2 * q), -m, m) - PR; PR += x; W[2] += x * q; W[3] -= x * q;
      for (j = 0; j < 4; j++) if (bl[j] > 0) { z = clamp(B[j] - W[j] / q, -bl[j], bl[j]) - B[j]; B[j] += z; W[j] += z * q; }
    }
    if (s.tele) { s.dTd = [TF / 2 + PF, TF / 2 - PF, TR / 2 + PR, TR / 2 - PR]; s.dTb = [-B[0], -B[1], -B[2], -B[3]]; s.dAx = [TF, TR]; s.dCap = [ramps(D2.front, TF), ramps(D2.rear, TR)]; s.dMv = [2 * PF, 2 * PR]; }
    return W;
  }
""".replace('@FRONT@', ramp('front')).replace('@REAR@', ramp('rear')).replace('@TAIL@', str(TAIL))
def engine(s):
    """s: the text of the Rally engine (TGKCore of rally.html). Stage 1 first, as it is"""
    s = S1.engine(s)
    s = one(s, "  /** driver and car together, for the game and for the bench tests */", SOLVE + "  /** driver and car together, for the game and for the bench tests */")
    s = one(s, "window.__v11.tire === true;", "window.__v11.tire === true; V11D = V11T && window.__v11.drive === true; V11L = typeof window !== 'undefined' && !!window.__v11 && window.__v11.lever === true;")
    # the staff handbrake (staff-rally-hairpin.html): clutch down while the lever is up, then the front wheels pull first and the rear joins over 0.4 s
    s = one(s, "hook = D.hook, cut = D.lever === 'rear' && (hb > 0.1 || (hook !== undefined && s.dHk < 1))", "hook = V11L && D.hook ? { t: 0.4, max: 2600 } : D.hook, cut = V11L ? D.lever === 'rear' && hb <= 0.1 && hook !== undefined && s.dHk < 1 : D.lever === 'rear' && (hb > 0.1 || (hook !== undefined && s.dHk < 1))")
    # engine
    s = one(s, "if (D.turbo) Te *= 0.45 + 0.55 * s.dBst; if (D.tcs) Te *= s.dTq; }", "if (V11D && eR > 8000) Te *= tail(eR) / dTorque(eR, D); if (D.turbo) Te *= 0.45 + 0.55 * s.dBst; if (D.tcs) Te *= s.dTq; if (V11D) Te -= (1 - thr) * D.engineBrake * eR / D.rpmLimit; }")
    s = one(s, "  function driveline(s, D, Tax,", "  function tail(r) { var T = D2.tail; return r < T[0][0] ? 600 + (T[0][1] - 600) * (r - 8000) / (T[0][0] - 8000) : r < T[1][0] ? T[0][1] + (T[1][1] - T[0][1]) * (r - T[0][0]) / (T[1][0] - T[0][0]) : T[1][1]; }\n  function driveline(s, D, Tax,")
    s = one(s, "Tl = plates(w[2] - w[3], awd.ramp ? ramps(awd.ramp.rear, TaxR) : s.dLr, Ir, h) / 2; }", "Tl = plates(w[2] - w[3], awd.ramp ? ramps(awd.ramp.rear, TaxR) : s.dLr, Ir, h) / 2; if (s.tele && !V11D) { s.dAx = [TaxF, TaxR]; s.dCap = [s.dLf, s.dLr]; s.dMv = [-2 * TlF, -2 * Tl]; } }\n      var W2 = null; if (V11D && awd) { var slip = loose || Math.abs(wAv * G) * 9.549297 < rpm - 1, hk2 = s.dHk < 1 || hb > 0.1 ? (hb > 0.1 ? 0 : s.dHk * s.dHk * hook.max) : Math.abs(w[0] + w[1] - w[2] - w[3]) > 2 ? Math.max(hook ? hook.max : 0, 2600) : 1e9; W2 = driveline(s, D, Tax, D2.shaft + (slip ? 0 : D.engineI * G * G), hk2, Fxw, s.dRev ? 0 : BL.f, (s.dRev ? 0 : BL.r) + BL.h, h); }")
    s = one(s, "        if (s.sC[i] === 0) spin +=", "        if (W2) wn = W2[i];\n        if (s.sC[i] === 0) spin +=")
    s = one(s, "if (s.tele) { s.dTd[i] = Td; s.dTb[i] = tbi; }", "if (s.tele && !W2) { s.dTd[i] = Td; s.dTb[i] = tbi; }")
    return s
if __name__ == '__main__' and sys.argv[1:2] == ['core']:
    src = pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'); i, j = S1.core(src); pathlib.Path(sys.argv[3]).write_text(src[:i] + engine(src[i:j]) + src[j:], encoding='utf-8'); print(RAMP, ramp('front'), ramp('rear'))

def build():
    page = (R / 'rally.html').read_text(encoding='utf-8'); i, j = S1.core(page); src = (R / 'tools/offroad-drive/staff.py').read_text(encoding='utf-8'); ISO = re.search(r'ISO = \"\"\"(.*?)\"\"\"', src, re.S).group(1).replace('\\\\.', '\\.')
    p = page[:i] + engine(page[i:j]) + page[j:]
    BTN = """<script>(function () { var q = location.search, L = [['R4', 'R4 (LIVE)', '#c2660a', {}], ['STAGE 1', 'STAGE 1 (TIRES)', '#2f6fd0', { tire: true }], ['STAGE 2', 'STAGE 2 (TIRES + DRIVETRAIN)', '#0f8f84', { tire: true, drive: true }]], n = /[?&]v=r4/.test(q) ? 0 : /[?&]v=1/.test(q) ? 1 : 2, lev = /[?&]lever=clutch/.test(q);
function set() { window.__v11 = Object.assign({ lever: lev, name: L[n][0] + (lev ? ' + clutch lever' : '') }, L[n][3]); } set();
window.addEventListener('load', function () { var css = 'position:fixed;left:6px;z-index:99999;border:0;border-radius:8px;color:#fff;font:700 13px system-ui,sans-serif;padding:9px 12px;top:', b = document.createElement('button'), h = document.createElement('button'), g = document.createElement('div');
 b.type = h.type = 'button'; b.id = 'v11Btn'; h.id = 'v11Lev'; b.style.cssText = css + 'calc(27% - 44px)'; h.style.cssText = css + '27%'; g.id = 'v11Tag'; g.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:8px;z-index:99999;border-radius:8px;color:#fff;font:800 14px system-ui,sans-serif;padding:6px 14px;pointer-events:none;white-space:nowrap';
 function t() { set(); b.textContent = 'Car: ' + L[n][0]; b.style.background = g.style.background = L[n][2]; h.textContent = 'Handbrake: ' + (lev ? 'CLUTCH' : 'LIVE'); h.style.background = lev ? '#8a3fc0' : '#444'; g.textContent = 'ACTIVE: ' + L[n][1] + (lev ? ' + CLUTCH HANDBRAKE' : ''); }
 b.onclick = function (e) { e.stopPropagation(); n = (n + 1) % 3; t(); b.blur(); }; h.onclick = function (e) { e.stopPropagation(); lev = !lev; t(); h.blur(); }; t(); [b, h, g].forEach(function (x) { document.body.appendChild(x); });
 window.addEventListener('keydown', function (e) { if (e.repeat || (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) return; if (e.code === 'KeyV') b.click(); if (e.code === 'KeyB') h.click(); }); }); })();</script>"""
    p = one(p, '<head><script>/* RALLY, player page.', '<head>' + ISO + BTN + '<script>/* RALLY, player page.')
    p = one(p, "var staff = !!(sess && sess.token && sess.exp > now && sess.staff === true), K =", "var staff = true, K =")
    p = one(p, "test: staff && Q.get('test') === '1' };", "test: true };"); p = one(p, "return 'rally.html?stage='", "return 'staff-rally-v11-stage2.html?stage='"); p = one(p, "window.__rally.ask = function () { var c", "window.__rally.ask = function () { return; var c")
    p = one(p, "off1: function (date, salt) { return typeof date", "off1: function (date, salt) { return true || typeof date"); p = one(p, "go: Q.get('go') === '1'", "go: Q.get('go') !== '0'")
    T = S1.TELE      # the same telemetry with the drivetrain added at the end of each row
    T = one(T, ".join(''); }).join('');\n P.step", ".join(''); }).join('') + ',front_axle_Nm,rear_axle_Nm,front_plates_most_Nm,rear_plates_most_Nm,front_plates_moved_Nm,rear_plates_moved_Nm,boost';\n P.step")
    T = one(T, "[window.__v11 && window.__v11.tire ? 'Stage 1' : 'R4',", "[window.__v11 ? window.__v11.name : 'R4',"); T = one(T, " B.push(q);", " var a2 = s.dAx || [0, 0], c2 = s.dCap || [0, 0], m2 = s.dMv || [0, 0]; q.push(a2[0], a2[1], c2[0], c2[1], m2[0], m2[1], s.dBst || 0); B.push(q);")
    T = one(T, "'\\ndrive Nm' + w(7, 0);", "'\\ndrive Nm' + w(7, 0) + '\\nwheel mph' + w(0, 0).slice(1) + '\\naxle Nm   F ' + q[49].toFixed(0) + '  R ' + q[50].toFixed(0) + '\\nplates hold F ' + q[51].toFixed(0) + '  R ' + q[52].toFixed(0) + '\\nplates move F ' + Math.abs(q[53]).toFixed(0) + '  R ' + Math.abs(q[54]).toFixed(0);")
    k = p.rindex('</body>'); p = p[:k] + T + p[k:]; (R / 'staff-rally-v11-stage2.html').write_text(p, encoding='utf-8'); print('drive', len(p)); return page
if __name__ == '__main__' and len(sys.argv) == 1: build()
