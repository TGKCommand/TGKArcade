#!/usr/bin/env python3
"""RALLY V1.1, STAGE 4: STEERING (Jon's brief, 2026-12-30 04:14). On top of the Stage 3 car; the earlier builders are not edited. Staff pages: staff-rally-v11-stage4.html (drive), staff-rally-v11-tests.html (tests A to D).
window.__v11.steer = 'hands' (Stage 4) | 'natural' (self-center) | 'plain' (only 1 and 3 below). A sim rig with direct steering is not touched: there the driver's own hands do all this.
  1. The push. A button is a hand that starts to push gently and pushes harder the longer it is held: a tap is a small correction, a held button the whole turn, as far as before at every speed. (Before: 149 degrees a second from the first instant, 7 degrees of wheel for a tap of 0.05 s, and a tap the other way within half a second was taken for a big throw.)
  2. Countersteering. The road pulls the front wheels round until they roll the way they travel (caster and the tire's trail). When the driver himself steers that way, his push and that pull work together: the wheel runs through his hands to 60% of the way, and his push goes on from there. So the first degrees work at any slide angle. (Before: the center was always straight ahead, and the first 15 to 20 degrees were spent getting to where the wheels roll anyway.)
     A counter push that begins in a slide reaches less far past that point (past, c0, c1), so that it does not throw the car the other way.
     natural: the wheels also go 40% of the way by themselves with no button pressed.
     Extra, off unless chosen (foot): the gas button just after the handbrake gives half at once and the rest over 1.2 s.
  3. The gearbox picks the gear by how fast the car moves, not by how fast it moves nose first. Sideways it took first gear.
To be plain about 2: it does use the car's own slide, to know where the front wheels would roll. It never steers without a button (except natural), it adds no force, grip or turning moment, and with the front axle in the air or standing still the road pulls nothing. 'plain' is there to drive the car without any of it."""
import pathlib, re, sys
H = pathlib.Path(__file__).resolve().parent; R = H.parents[1]; sys.path.insert(0, str(H)); sys.dont_write_bytecode = True
import stage1 as S1, stage3 as S3
one = S1.one
HANDS = """  /* (V1.1 STAGE 4) ease: how a push begins (share of the whole per s), grow: how it gathers, back: letting go, over: across to the other side, cap: s a held button needs at least; trail: m, give: Nm s/rad, friction, push, hold: Nm at the front wheels: the steering's own, a hand that steers with the road's pull, two hands that hold or bring it back; run: how far toward rolling freely the wheel is let go; past: share of the reach used beyond that  */
  var V11S = 0, HD = { ease: 4.0, grow: 12, back: 6, over: 20, trail: 0.035, give: 120, friction: 12, push: 250, hold: 420, run: 0.60, past: 0.22, rest: 0.4, turn: 0, c0: 0.06, c1: 0.20, gas: 0.5, foot: 1.2 };
  function hands(s, D, u, steer, dt) {
    var h = s.hH || 0, t = clamp(steer, -1, 1), a = Math.abs(h), rate, sp = Math.sqrt(u * u + (s.dV || 0) * (s.dV || 0));
    if (t === 0 || (h !== 0 && t * h < 0)) { rate = t === 0 ? HD.back * (0.35 + 0.65 * Math.min(1, a * 2)) : HD.over; if (t !== 0) s.hThrow = Math.max(s.hThrow || 0, a); h = h > 0 ? Math.max(0, h - rate * dt) : Math.min(0, h + rate * dt); if (t === 0) s.hThrow = 0; }
    else if (a < Math.abs(t)) { rate = HD.ease + HD.grow * a + 16 * (s.hThrow || 0); h += (t > 0 ? 1 : -1) * Math.min(rate * dt, Math.abs(t) - a); }       /* thrown over from full lock the hands are already moving */
    else { s.hThrow = 0; h -= (h > 0 ? 1 : -1) * Math.min(HD.back * dt, a - Math.abs(t)); }
    s.hH = h; var same = false, lim = DRIVER.low / (1 + DM.pow(sp / DRIVER.speed, 1.5)) + DRIVER.high,       /* as far as before at every speed */ c = s.hC || 0;
    if (V11S < 3) {       /* where the front wheels would roll without side slip. The road pulls them there; hands that are not asked to hold the wheel against it. Only when the driver himself steers that way do his push and the road's pull work together, and the wheel runs through his hands until it bites */
      var F = s.dFz ? s.dFz[0] + s.dFz[1] : 0, roll = clamp(DM.atan2((s.dV || 0) + D.a1 * (s.dR || 0), Math.max(u, 2)), -D.steerLock, D.steerLock), against = t * roll < 0, goal; same = t * roll > 0; if (t === 0 || t * (s.hT0 || 0) <= 0) s.hCatch = t !== 0 && same && !(s.hThrow > 0.5) ? smoothstep(HD.c0, HD.c1, Math.abs(roll)) : 0; s.hT0 = t;       /* what the push is for is settled when the button goes down: from rest, the more the car is already sliding (front wheels rolling 3 to 11 degrees off straight) the more it is to catch the slide and stays short of throwing the car the other way; straight across from the other side it is a change of direction, with all there is */
      goal = (same ? HD.run : against ? HD.turn : V11S === 2 ? HD.rest : 0) * roll; var e = goal - c, road = F * 0.9 * HD.trail * smoothstep(1.5, 6, sp), Nm = e * roll > 0 && !against ? road + (same ? HD.push * Math.abs(h) : 0) : HD.hold;
      c += (e > 0 ? 1 : -1) * Math.min(Math.abs(e), Math.max(0, Nm - HD.friction) / HD.give * dt); }
    s.hC = c; var d = c + h * lim; if (same) { d = c + h * lim * HD.past; if (Math.abs(d) < Math.abs(h) * lim) d += (h * lim - d) * (1 - (s.hCatch || 0)); }       /* an ordinary turn: never less than the push gives when driving straight */ s.dTgt = clamp(d, -D.steerLock, D.steerLock); s.dRack = 12; }
"""
def engine(s):
    s = S3.engine(s)
    s = one(s, "  function vehDriver(s, D, u, steer, thr, brk, hb, dt, free) {", HANDS + "  function vehDriver(s, D, u, steer, thr, brk, hb, dt, free) {")
    s = one(s, "if (s.dDirect2) s.dTgt = steer * D.steerLock;", "s.hIn = steer; if (s.dDirect2) s.dTgt = steer * D.steerLock; else if (V11S) hands(s, D, u, free ? 0 : steer, dt);")
    s = one(s, "V11C = V11G && window.__v11.chassis === true;", "V11C = V11G && window.__v11.chassis === true; V11S = !V11C ? 0 : window.__v11.steer === 'natural' ? 2 : window.__v11.steer === 'hands' ? 1 : window.__v11.steer === 'plain' ? 3 : 0; if (!V11S) s.hC = s.hH = 0;")
    s = one(s, "road = Math.abs(u) / D.wheelR, av =", "road = (V11S ? Math.sqrt(u * u + (s.dV || 0) * (s.dV || 0)) : Math.abs(u)) / D.wheelR, av =")
    # a switch of its own, off unless chosen (window.__v11.foot): just after the handbrake a gas button gives half at once and the rest over 1.2 s, as a foot would. It knows the lever and the clock, not the wheels
    s = one(s, "if (thr === 0 && s.dThF < 0.04) s.dThF = 0;", "if (thr === 0 && s.dThF < 0.04) s.dThF = 0; if (V11S && !s.dDirect2 && window.__v11.foot === true) { if (hb > 0.1) s.hFoot = 0; else if (s.hFoot < 1) { s.hFoot = Math.min(1, s.hFoot + dt / HD.foot); s.dThF = Math.min(s.dThF, HD.gas + (1 - HD.gas) * s.hFoot * s.hFoot); } }")
    return s
if __name__ == '__main__' and sys.argv[1:2] == ['core']:
    src = pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'); i, j = S1.core(src); pathlib.Path(sys.argv[3]).write_text(src[:i] + engine(src[i:j]) + src[j:], encoding='utf-8')

def build():
    page = (R / 'rally.html').read_text(encoding='utf-8'); i, j = S1.core(page); eng = engine(page[i:j])
    p = (R / 'staff-rally-v11-stage3.html').read_text(encoding='utf-8'); a, b = S1.core(p); assert p[a:b] == S3.engine(page[i:j]), 'the stage 3 page is not the one stage3.py builds'; p = p[:a] + eng + p[b:]
    p = p.replace('staff-rally-v11-stage3.html', 'staff-rally-v11-stage4.html')
    p = one(p, "Object.assign({ box: true, chassis: true }, base)]], n = /[?&]v=r4/.test(q) ? 0 : /[?&]v=2/.test(q) ? 1 : 2,", "Object.assign({ box: true, chassis: true }, base)], ['STAGE 4', 'STAGE 4 (STEERING)', '#b3123f', Object.assign({ box: true, chassis: true }, base)]], SM = [['hands', 'HANDS'], ['natural', 'SELF-CENTER'], ['plain', 'PLAIN']], sm = /[?&]steer=self/.test(q) ? 1 : /[?&]steer=plain/.test(q) ? 2 : 0, ft = /[?&]gas=eased/.test(q), n = /[?&]v=r4/.test(q) ? 0 : /[?&]v=2/.test(q) ? 1 : /[?&]v=3/.test(q) ? 2 : 3,")
    p = one(p, "(n > 0 && man() ? ' manual' : '') }, L[n][3]); }", "(n === 3 ? ' ' + SM[sm][0] + (ft ? ' eased gas' : '') : '') + (n > 0 && man() ? ' manual' : '') }, L[n][3], n === 3 ? { steer: SM[sm][0], foot: ft } : {}); }")
    p = one(p, "rd = mk('v11Road', 'calc(27% - 88px)'),", "rd = mk('v11Road', 'calc(27% - 88px)'), sb = mk('v11Steer', 'calc(27% - 132px)'), fb = mk('v11Foot', 'calc(27% - 176px)'),")
    p = one(p, "rd.textContent = 'Road: '", "sb.textContent = 'Steering: ' + SM[sm][1]; sb.style.background = ['#b3123f', '#8a3fc0', '#444'][sm]; sb.style.display = fb.style.display = n === 3 ? '' : 'none'; fb.textContent = 'Gas after handbrake: ' + (ft ? 'EASED' : 'FULL'); fb.style.background = ft ? '#8a3fc0' : '#444'; rd.textContent = 'Road: '")
    p = one(p, "g.textContent = 'ACTIVE: ' + L[n][1] +", "g.textContent = 'ACTIVE: ' + L[n][1] + (n === 3 ? ' \u00b7 ' + SM[sm][1] + (ft ? ' \\u00b7 EASED GAS' : '') : '') +")
    p = one(p, "n = (n + 1) % 3;", "n = (n + 1) % 4;"); p = one(p, "on(rd, function () { grav = !grav; });", "on(rd, function () { grav = !grav; }); on(sb, function () { sm = (sm + 1) % 3; }); on(fb, function () { ft = !ft; });"); p = one(p, "if (e.code === 'KeyG') rd.click();", "if (e.code === 'KeyG') rd.click(); if (e.code === 'KeyT' && n === 3) sb.click();")
    # telemetry: the button, how fast the wheels turn, the tires' own turning-back torque (side force x 35 mm), the way the car goes, the rear axle after the lever
    p = one(p, "w + '_leg_speed_mm_s'; }).join('');", "w + '_leg_speed_mm_s'; }).join('') + ',steer_button,steer_rate_deg_s,front_aligning_torque_Nm,nose_deg,path_deg,rear_axle_joined';")
    p = one(p, "s.__pd = s.sDp.slice(); B.push(q);", "s.__pd = s.sDp.slice(); q.push(s.hIn || 0, (s.dDel - (s.__sd === undefined ? s.dDel : s.__sd)) * D * 60, -(s.dWy[0] + s.dWy[1]) * 0.035, s.yaw * D, (s.yaw + Math.atan2(s.v, s.u)) * D, s.dHb > 0.1 ? 0 : s.dHk === undefined ? 1 : s.dHk); s.__sd = s.dDel; B.push(q);")
    p = one(p, "+ '\\naxle Nm   F '", "+ '\\nbutton ' + q[75] + '  wheels ' + q[76].toFixed(0) + '/s  aligning ' + q[77].toFixed(0) + ' Nm' + '\\nrear axle ' + (q[80] >= 1 ? 'joined' : (100 * q[80]).toFixed(0) + '%') + '\\naxle Nm   F '")
    (R / 'staff-rally-v11-stage4.html').write_text(p, encoding='utf-8'); print('drive', len(p))
    l = (R / 'staff-rally-v11-lab3.html').read_text(encoding='utf-8'); a, b = S1.core(l); l = l[:a] + eng + l[b:]; T = (H / 'tests4.js').read_text(encoding='utf-8'); K = lambda n: T[T.index('/*' + n + '*/') + len(n) + 4:T.index('/*end ' + n + '*/')].strip('\n')
    x = l.index("  var N = [\n    ['Fast corner entry'"); y = l.index("  return { keys: KEYS", x); l = l[:x] + K('TESTS') + '\n' + l[y:]
    l = one(l, "  return { keys: KEYS,", "  return { pad: { car: car, go: go, slide: slide, sp: sp }, keys: KEYS,")
    l = one(l, "M = { R4: null, 'Stage 2.5': { tire: true, drive: true, lever: true, box: true }, 'Stage 3': { tire: true, drive: true, lever: true, box: true, chassis: true } }", "M = { R4: null, 'Stage 3': { tire: true, drive: true, lever: true, box: true, chassis: true } }"); l = one(l, "N = Object.keys(M), CL = ['#ffb454', '#6ea8ff', '#4fd1c5', '#c79bff']", "Z = ['Stage 4', 'hands', 'Self-center', 'natural', 'Plain', 'plain'], N = (Z.forEach(function (n, i) { if (i % 2 === 0) M[n] = Object.assign({ steer: Z[i + 1] }, M['Stage 3']); }), M['Eased gas'] = Object.assign({ foot: true }, M['Stage 4']), Object.keys(M)), CL = ['#ffb454', '#6ea8ff', '#4fd1c5', '#c79bff', '#ff7d9c', '#b8e06a']")
    l = l.replace("'abcd'[i]", "'abcdef'[i]"); l = one(l, ".d{color:#c79bff}", ".d{color:#c79bff}.e{color:#ff7d9c}.f{color:#b8e06a}" + K('CSS'))
    l = one(l, "'RR_leg_speed_mm_s');", "'RR_leg_speed_mm_s', 'steer_button', 'steer_rate_deg_s', 'front_aligning_torque_Nm', 'clutch', 'rear_axle_joined');")
    l = one(l, "q.pD = s.sDp.slice();", "r.push(s.hIn || 0, (s.dDel - (q.pS === undefined ? s.dDel : q.pS)) / dt * D, -(s.dWy[0] + s.dWy[1]) * 0.035, s.gPh || s.dHb > .1 ? 0 : s.dEr > 0 ? s.dClP || 0 : 1, s.dHb > .1 ? 0 : s.dHk === undefined ? 1 : s.dHk); q.pS = s.dDel; q.pD = s.sDp.slice();")
    l = one(l, "['rpm', 'Engine rpm']]", "['rpm', 'Engine rpm'], ['gear', 'Gear'], ['steer_button', 'Steering button'], ['steer_rate_deg_s', 'Front wheels turning (deg/s)'], ['front_aligning_torque_Nm', 'Front tires, aligning torque (Nm)'], ['path_deg', 'Direction the car goes (deg)'], ['lever', 'Handbrake'], ['clutch', 'Clutch (1 = closed)'], ['rear_axle_joined', 'Rear axle after the handbrake (1 = joined)']]")
    x = l.index('<h1>'); y = l.index('<div class="row"><select id="test"', x); l = l[:x] + K('TOP') + '\n' + l[y:]
    l = one(l, 'Run all twenty-five', 'Run all'); l = one(l, "opt($('test'), L.tests.map(", "pad(); opt($('test'), L.tests.map("); l = one(l, "(i + 1) + '. ' + q.name]; })", "q.name]; })"); l = one(l, "'<h2>' + (i + 1) + '. ' + q.name", "'<h2>' + q.name"); l = one(l, "function start() {", K('PAD') + '\nfunction start() {'); l = one(l, "'rally-v11-test-' + (+$('test').value + 1) + '.csv'", "(A.mine ? 'my-run' : 'rally-v11-test-' + (+$('test').value + 1)) + '.csv'"); l = one(l, "<title>Rally V1.1 lab</title>", "<title>Rally V1.1 steering tests</title>")
    (R / 'staff-rally-v11-tests.html').write_text(l, encoding='utf-8'); print('tests', len(l))
if __name__ == '__main__' and len(sys.argv) == 1: build()
