#!/usr/bin/env python3
"""Builds staff-arcade-x.html: a frozen copy of the game (index.html) with the Arcade X prototype physics (physics id arcade-x-proto.1)
plugged into the page's existing staff-only Arcade physics preview switch as option X. Practice only: the page's preview path never sends a run.
Usage: python3 tools/arcade-x/build_staff_page.py /path/to/arcade_x_core.js"""
import sys, hashlib
core = open(sys.argv[1], encoding='utf-8').read()
html = open('index.html', encoding='utf-8').read()
n = 0
def rp(a, b):
    global html, n
    c = html.count(a)
    if c != 1: sys.exit('PATCH FAILED (%d): %s' % (c, a[:80]))
    html = html.replace(a, b); n += 1
h = hashlib.md5(core.encode()).hexdigest()
# 1. the new core, as its own object (never touches TGKCore or TGKCoreArcadeA)
rp('<script>window.TGK_CONFIG = {', '<script>/* ARCADE X PROTOTYPE core, md5 %s */\n%s\n</script>\n<script>window.TGK_CONFIG = {' % (h, core))
rp('<head><script>window.__TGK_DEMO=true;', '<head><meta name="robots" content="noindex,nofollow"><title>TGK Arcade X prototype (staff)</title><script>window.__TGK_DEMO=true;')
# 2. the switch: option X, its table entry, the class
rp("<option value=\"B\">B: hybrid, 3 December driving on the current four-corner suspension (today's course)</option></select></div>",
   "<option value=\"B\">B: hybrid, 3 December driving on the current four-corner suspension (today's course)</option><option value=\"X\">X: NEW Arcade prototype physics arcade-x-proto.1 (today's course)</option></select></div>"
   "<div class=\"srow\" id=\"setAxRow2\" style=\"display:none\"><span>Arcade X course</span><select id=\"setAxCourse\" aria-label=\"Arcade X course\"><option value=\"today\">Today's course</option><option value=\"pg\">Proving ground (hairpins, sweepers, bank, jumps, bumps, rollers)</option></select></div>"
   "<div class=\"srow\" id=\"setAxKerbRow\" style=\"display:none\"><span>Kerb feel (drawing of the body only)</span><select id=\"setAxKerb\" aria-label=\"Kerb feel\"><option value=\"1\">Standard (current)</option><option value=\"0.35\">Softer kerbs</option></select></div>")
rp("B: { obj: 'TGKCoreArcadeB', id: 'arcade-b-dec3-hybrid.1', label: 'ARCADE B \\u00b7 HYBRID', flag: 'arcadeB', file: 'arcade-b', v: '1' } };",
   "B: { obj: 'TGKCoreArcadeB', id: 'arcade-b-dec3-hybrid.1', label: 'ARCADE B \\u00b7 HYBRID', flag: 'arcadeB', file: 'arcade-b', v: '1' }, X: { obj: 'TGKCoreArcadeX', id: 'arcade-x-proto.1', label: 'ARCADE X \\u00b7 PROTOTYPE', flag: 'arcadeX', file: 'arcade-x', v: '1' } };")
rp("aopt[ARC[arcPrev].flag] = 1; track = C.generateTrack(raceDate, aopt);", "aopt[ARC[arcPrev].flag] = 1; if (arcPrev === 'X') { if (window.__axPG) aopt.proving = 1; } track = C.generateTrack(raceDate, aopt);")
# 3. boost: key B, a touch pad, a meter, the class picker
# (boost removed on Jon's request 2026-12-19: no key, no pad, no meter; the page never sends the boost bit)
css = ("#axBar{display:none;position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);transform:translateX(-50%);max-width:70vw;z-index:60;background:rgba(0,0,0,.6);border:1px solid rgba(255,176,32,.7);border-radius:10px;padding:4px 10px;color:#ffb020;font:700 12px system-ui,sans-serif;letter-spacing:.05em;pointer-events:none;text-align:center}"
       "body.axon #axBar{display:block}"
       "body.demoSkin.axstaff #setArcRow{display:flex!important}")
rp("</style>\n</head>", "%s</style>\n</head>" % css) if html.count("</style>\n</head>") == 1 else sys.exit('no style anchor')

rp("    seatWheels(carObj, atRest ? -1 : sim.idx, atRest || (sim.grounded && !sim.rolled), sim.rolled, dt, atRest);",
   "    var axvOn = !!(window.__axv && arcPrev === 'X' && !atRest && track && track.ax === true); if (window.__axv) window.__axv.body(carObj, sim, dt, vis, axvOn);\n    seatWheels(carObj, atRest ? -1 : sim.idx, atRest || (sim.grounded && !sim.rolled), sim.rolled, dt, atRest);\n    if (window.__axv) window.__axv.wheels(carObj, sim, dt, axvOn);")
js = r"""
    /* ARCADE X PREVIEW EXTRAS (staff page only): physics banner. There are no vehicle classes: every car uses the one universal Arcade X physics. */
    (function () {
      var bar = document.createElement('div'); bar.id = 'axBar'; bar.innerHTML = '<span id="axTxt"></span><i id="axFill"></i>'; document.body.appendChild(bar);
      setInterval(function () { var st = !!(auth && auth.staff), x = arcPrev === 'X' && st, old = st && !arcPrev && $('setMode') && $('setMode').value === 'arcade'; document.body.classList.toggle('axon', x); var t = $('axTxt'), f = $('axFill'), b = $('axBar'); if (b) b.style.display = (x || old || (st && arcPrev)) ? 'block' : 'none'; if (!t) return;
        if (x) { t.textContent = 'PHYSICS: ARCADE X PROTOTYPE \u00b7 arcade-x-proto.1 \u00b7 ' + (window.__axPG ? 'PROVING GROUND' : "TODAY'S COURSE"); if (f) f.style.width = '0'; }
        else if (st && arcPrev && ARC[arcPrev]) { t.textContent = 'PHYSICS: OLD ARCADE ' + arcPrev + ' \u00b7 ' + ARC[arcPrev].id + ' (comparison)'; if (f) f.style.width = '0'; }
        else if (old) { t.textContent = 'PHYSICS: OLD ARCADE \u00b7 LIVE (current race physics)'; if (f) f.style.width = '0'; } }, 100);
    })();
"""

jsT = r"""
    /* staff page test hook (read-only access for the equality test): the car list, the garage pick, the live sim and the page's own Sim constructor call */
    window.__axTest = { cars: function () { return CAR_IDS.slice(); }, pick: function (id) { pickCar(id); return curCar(); }, car: curCar, sim: function () { return sim; }, track: function () { return track; }, fresh: function () { return cleanResets(new C.Sim(track)); }, play: function () { var d = C.chicagoDate(Date.now()); if (track && track.ax && world && raceDate === d) { sim.reset(); snapshot(); return 'reused'; } playDay(d); return 'built'; }, st: function () { return { state: state, modeSel: modeSel && modeSel.mode, arcPrev: arcPrev, pastDate: pastDate, driftMode: driftMode }; } };
"""
js2 = r"""
    /* ARCADE X VISUAL SUSPENSION (staff page only, DRAWING ONLY: it never touches the physics, the tyre-ground contact or what is recorded).
       Four wheel travels are already followed from the road by the game (seatWheels). This adds a toy-like layer on top: a body that dives under braking and squats under power,
       leans more than the physics lean, bounces on landings and over bumps and kerbs, rocks on an uneven landing, and lifts the inside wheel in a hard corner. ONE setting only (strength 0.22, halfway between calm and none), always on for every car in Arcade X. Not a garage option. */
    window.__axv = (function () {
      var S = { k: 0.22, dv: 0, vyG: 0,  hv: 0, hvV: 0, ph: 0, phV: 0, ro: 0, roV: 0, air: 0, was: true, vyP: 0, yP: null, landN: 0, land: 0, lift: [0, 0, 0, 0], liftV: [0, 0, 0, 0], lp: [0, 0, 0, 0], hp: [0, 0, 0, 0], lastZ: 0 };
      var P = { w: 16, z: 1.0, pit: 0.0062, rx: 0.22, bn: 1.7, lw: 1.5 }, U = (window.TGKCoreArcadeX && TGKCoreArcadeX.AXU) || { liftA: 0.3, liftB: 0.6 };       /* one set of numbers for every car */
      function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
      function clear(car) { if (!car || !car.holders) return; for (var i = 0; i < car.holders.length; i++) { var h = car.holders[i], o = h.userData.axOff || 0; if (o) { h.position.y -= o; h.userData.axOff = 0; } } }
      function reset() { S.hv = S.hvV = S.ph = S.phV = S.ro = S.roV = 0; S.air = 0; S.was = true; S.yP = null; S.vyP = 0; S.dv = 0; S.vyG = 0; for (var i = 0; i < 4; i++) { S.lift[i] = S.liftV[i] = S.lp[i] = S.hp[i] = 0; } }
      return {
        state: S,
        body: function (car, sim, dt, vis, on) {
          if (!car || !car.holders) return; clear(car); S.dbg = { on: on, k: S.k, rolled: sim.rolled, lean: sim.lean, u: sim.u, idx: sim.idx, g: sim.grounded, ax: sim.ax, ph: sim.phase };       // our wheel offsets come off before the game seats the wheels, so it does not mistake them for ride height
          if (!on || sim.rolled || sim.phase === 'countdown') { if (S.hv || S.ph || S.ro || S.lift[0] || S.lift[1] || S.lift[2] || S.lift[3] || S.liftV[0] || S.liftV[1] || S.liftV[2] || S.liftV[3]) reset(); return; }
          var c = P, K = S.k; dt = Math.min(dt, 0.033); if (!(dt > 0)) return;
          var y = sim.y, vy = S.yP === null ? 0 : (y - S.yP) / dt; S.yP = y;
          if (sim.grounded) { var da = (vy - S.vyG) / dt; S.vyG = vy; S.dv += (cl(da, -60, 60) - S.dv) * Math.min(1, dt * 8); } else { S.vyG = vy; S.dv *= 0.9; }       /* vertical acceleration of the ground path: positive = pushed up a ramp (compress), negative = crest or drop-off (extend) */
          if (!sim.grounded) { S.air += dt; S.vyP = vy; }
          else { if (!S.was && S.air > 0.12) {       /* a landing: the body squashes into its springs, the nose dips and one side lands harder (the side it leans to, else alternating) */
              var imp = cl(-S.vyP, 0, 16) * K, side = sim.lean > 0.03 ? 1 : (sim.lean < -0.03 ? -1 : ((++S.landN & 1) ? 1 : -1)); S.land = imp; S.hvV -= imp * 0.05 * c.bn; S.phV += imp * 0.012; S.roV += side * imp * 0.028 * c.bn;
              for (var q = 0; q < 4; q++) S.liftV[q] += (car.holders[q].position.x * side > 0 ? 1 : -1) * imp * 0.05 * c.bn; }
            S.air = 0; }
          S.was = sim.grounded;
          // road bumps and kerbs: what each wheel travel does faster than a low pass (the game already moves the wheels with the road; the body now feels it)
          var shz = (car.holders[0].parent && car.holders[0].parent !== car.body) ? car.holders[0].parent.position.z : 0, f = 0, r = 0, L = 0, R = 0, a = 0, kk = Math.min(1, dt * 5);
          for (var i = 0; i < 4; i++) { var h = car.holders[i], so = h.userData.susOff || 0; S.lp[i] += (so - S.lp[i]) * kk; var hp = cl(so - S.lp[i], -0.1, 0.1) * (window.__axKerb || 1); S.hp[i] = hp; a += hp; if (h.position.z + shz > 0) f += hp; else r += hp; if (h.position.x > 0) R += hp; else L += hp; }
          var air = S.air > 0 ? Math.min(1, S.air / 0.12) : 0, rz = car.body.rotation.z, hvT = 0.45 * a / 4 * K - 0.0045 * cl(S.dv, 0, 60) * K + 0.0025 * cl(-S.dv, 0, 60) * K + 0.05 * air * K, phT = cl(-c.pit * (sim.ax || 0), -0.14, 0.10) * K - (f - r) / 2 / 2.91 * 0.9 * K - (sim.boosting ? 0.03 * K : 0) + air * cl(vy * 0.010, -0.09, 0.09) * K * -1, roT = c.rx * rz * K + (R - L) / 2 / 1.6 * 0.9 * K;
          var w = c.w, z = c.z, a1;
          a1 = w * w * (hvT - S.hv) - 2 * z * w * S.hvV; S.hvV += a1 * dt; S.hv += S.hvV * dt;
          a1 = (w * 0.9) * (w * 0.9) * (phT - S.ph) - 2 * z * (w * 0.9) * S.phV; S.phV += a1 * dt; S.ph += S.phV * dt;
          a1 = (w * 1.1) * (w * 1.1) * (roT - S.ro) - 2 * z * (w * 1.1) * S.roV; S.roV += a1 * dt; S.ro += S.roV * dt;
          car.body.rotation.x += cl(S.ph, -0.2, 0.2); car.body.rotation.z += cl(S.ro, -0.25, 0.25); car.body.position.y += cl(S.hv, -0.26, 0.18); S.lastZ = shz;
        },
        wheels: function (car, sim, dt, on) {
          if (!car || !car.holders) return; if (!on || sim.rolled) { return; }
          var c = P, K = S.k, rz = car.body.rotation.z, lf = Math.min(1, Math.max(0, (Math.abs(sim.lean || 0) - U.liftA) / (U.liftB - U.liftA))); lf = lf * lf * (3 - 2 * lf); dt = Math.min(dt, 0.033); if (Math.abs(sim.u || 0) < 2 || !sim.grounded) lf = 0;       /* (fix) no inside-wheel lift when the car is stopped or in the air: the lean value can linger there */       /* the wheel lift follows the physics: the same lean that takes grip away (liftA to liftB) raises the inside wheel */
          for (var i = 0; i < car.holders.length; i++) { var h = car.holders[i], side = h.position.x > 0 ? 1 : -1, inside = rz * side > 0, tgt = (inside ? 0.16 * lf * c.lw * K : 0) - (S.air > 0 ? 0.045 * Math.min(1, S.air / 0.15) * K : 0), ww = 30, zz = 1.0, a2;       /* the wheel on the inside of a hard corner comes up off the road */
            var ns = Math.max(1, Math.ceil(dt / 0.008)), hs = dt / ns, kq; for (kq = 0; kq < ns; kq++) { a2 = ww * ww * (tgt - S.lift[i]) - 2 * zz * ww * S.liftV[i]; S.liftV[i] += a2 * hs; S.lift[i] += S.liftV[i] * hs; }       /* (fix) the spring is stepped in small slices: one big step on a slow frame (30 fps phones, a busy tab) made it overshoot more each frame until a wheel sat on a long arm */
            if (!isFinite(S.lift[i]) || !isFinite(S.liftV[i])) { S.lift[i] = 0; S.liftV[i] = 0; } S.lift[i] = cl(S.lift[i], -0.3, 0.3); S.liftV[i] = cl(S.liftV[i], -6, 6); var off = cl(S.lift[i], -0.12, 0.10); h.position.y += off; h.userData.axOff = off; }
        }
      };
    })();
    (function () {
      var cs = $('setAxCourse'), r2 = $('setAxRow2'); if (!cs) return;
      var sc = store.get('tgk.axcourse'); if (sc === 'pg') cs.value = 'pg'; window.__axPG = cs.value === 'pg';
      $('setArc').addEventListener('change', function () { window.__axSel = $('setArc').value; }); cs.addEventListener('change', function () { window.__axPG = cs.value === 'pg'; store.set('tgk.axcourse', cs.value); if (arcPrev === 'X' && state === 'menu') { try { playDay(C.chicagoDate(Date.now())); } catch (e) { } toast(window.__axPG ? 'Proving ground' : "Today's course"); } else if (arcPrev !== 'X') toast('Pick option X in Arcade physics preview to use this'); });
      var ks = $('setAxKerb'), kr = $('setAxKerbRow'); if (ks) { var sk = store.get('tgk.axkerb'); if (sk === '0.35') ks.value = '0.35'; window.__axKerb = parseFloat(ks.value) || 1; ks.addEventListener('change', function () { window.__axKerb = parseFloat(ks.value) || 1; store.set('tgk.axkerb', ks.value); toast(window.__axKerb < 1 ? 'Softer kerbs' : 'Standard kerbs'); }); }
      setInterval(function () { var st = !!(auth && auth.staff); if (kr) kr.style.display = st ? '' : 'none'; r2.style.display = st ? '' : 'none'; document.body.classList.toggle('axstaff', st);       /* this page's demo skin hides the Arcade physics row with CSS; the class below shows it again for staff */ }, 500);
    })();
"""
anchor = "    $('setEnv').addEventListener('change', function () { var on = !!(auth && auth.staff && $('setEnv').value === '1');"
# the Home tiles and the Mode row run through the competition-mode switch, which resets the preview to the old physics. With X chosen, keep X (the competition record stays attached so the Home screen finishes loading; nothing is sent because the preview is practice only).
rp("var go = function () { modeSel = { mode: m, date: today, attempt: b.attempt, salt: b.salt, courseId: b.courseId, physics: b.physics }; arcPrev = false; envPrev = false; oldPhys = false; previewDay = null; if (driftMode) driftMode = false; try { $('setArc').value = '0';",
   "var go = function () { var xk = !!(m === 'arcade' && window.__axSel === 'X' && window.TGKCoreArcadeX && TGKCoreArcadeX.physics === 'arcade-x-proto.1'); modeSel = { mode: m, date: today, attempt: b.attempt, salt: b.salt, courseId: b.courseId, physics: b.physics }; arcPrev = xk ? 'X' : false; envPrev = false; oldPhys = false; previewDay = null; if (driftMode) driftMode = false; try { $('setArc').value = xk ? 'X' : '0';")
# with X chosen the old Arcade core (A) is not needed and its download is what the Home screen was waiting on
rp("if (m === 'arcade') arcCore('A', function (ok) { if (!ok) { back('The Arcade physics could not be loaded'); return; } go(); }); else go();",
   "if (m === 'arcade' && !(window.__axSel === 'X' && window.TGKCoreArcadeX && TGKCoreArcadeX.physics === 'arcade-x-proto.1')) arcCore('A', function (ok) { if (!ok) { back('The Arcade physics could not be loaded'); return; } go(); }); else go();")
# playDay drops the competition record whenever a physics preview is on, so the Home loading screen (which waits for that record) must also accept the X preview
rp("okL = loading.target ? (hk === loading.target && nmN &&", "okL = loading.target ? ((hk === loading.target || (arcPrev === 'X' && loading.target === 'arcade' && !open)) && nmN &&")
# the demo's watchdog sends you Home whenever no competition record exists; the X preview has none by design
rp("if (!open && !loading && !pending && state === 'menu' && !modeSel && !driftMode &&", "if (!open && !loading && !pending && state === 'menu' && !modeSel && !driftMode && arcPrev !== 'X' &&")
# with the X preview there is no competition record, but the Arcade game panel (Start button) must still show
rp("document.body.classList.toggle('demoMode', !open && !!(modeSel || driftMode)); var hk = open ? null : (modeSel ? modeSel.mode : (driftMode ? 'drift' : null));",
   "document.body.classList.toggle('demoMode', !open && !!(modeSel || driftMode || arcPrev === 'X')); var hk = open ? null : (modeSel ? modeSel.mode : (driftMode ? 'drift' : (arcPrev === 'X' ? 'arcade' : null)));")
rp("lab = modeSel ? MODES[modeSel.mode].name + ' Daily' : (driftMode ? 'Drift Daily' :", "lab = modeSel ? MODES[modeSel.mode].name + ' Daily' : (arcPrev === 'X' ? 'Arcade X preview' : driftMode ? 'Drift Daily' :")
rp(anchor, js + jsT + js2 + anchor)
open('staff-arcade-x.html', 'w', encoding='utf-8').write(html)
print('wrote staff-arcade-x.html', len(html), 'bytes,', n, 'patches, core md5', h)
