"""Puts the world feel (feel_core.js) into a page's simulation. Used by tools/modes-world/build.py and tools/rally-world/build.py. Everything it adds runs only on a course with t.feel.
The lines that let four springs alone carry a car are Rally's own (tools/rally-v1/build_v1.py, stage 5.2): they are read from there, so all modes have one version of them."""
import re, ast, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; H = R / 'tools/world-feel'; V = R / 'tools/rally-v1'
def cut(s, a, b): i = s.index(a); return s[i:s.index(b, i)]
SKIP = ("function seatWheels", "(t.vehicle ? 1 : gripOn)", "driftDyn(this, this.u", "? 7.0 : 4.6", "? thrF", ": 0, bPd, lock")      # (Rally's own driver, pedals and grip stay Rally's)
def rally_lines():
    out = []
    for n in ast.parse((V / 'build_v1.py').read_text(encoding='utf-8')).body:
        if not (isinstance(n, ast.Expr) and isinstance(n.value, ast.Call) and getattr(n.value.func, 'id', '') == 'one'): continue
        try: a = [ast.literal_eval(x) for x in n.value.args]
        except ValueError: continue
        if len(a) < 2 or any(k in a[0] or k in a[1] for k in SKIP) or 't.rally' in a[1] or 'track.rally' in a[1]: continue
        if re.search(r"t\.vehicle|track\.vehicle|\bDv\b|!dfx|VP = susp", a[1]) : out.append((a[0], a[1], len(a) > 2 and a[2]))
    return out
def core(page, one, rally):
    c = (H / 'feel_core.js').read_text(encoding='utf-8')
    if rally: c = c.replace('/*@SHARED*/\n', '')
    else:
        rc = (V / 'rally_core.js').read_text(encoding='utf-8'); fit = (V / 'fit.js').read_text(encoding='utf-8')
        c = c.replace('/*@SHARED*/\n', cut((V / 'vehicle.js').read_text(encoding='utf-8'), '  /** a damper with two slopes each way', '  /** the two ends of the travel.') + cut(rc, '  /** THE CAR AND THE ROAD (stage 5.2)', '  /** the car waits at the start already standing'))
        for a, b, f in rally_lines(): one(a, b, f)
        i = fit.index("  /** the body's pitch and roll in the world"); one("  function seatWheels(car, hint, onGround, tumbling, dt, snap) {", fit[i:] + "  function seatWheels(car, hint, onGround, tumbling, dt, snap) {")
        one("      if (t.vehicle) vehRoad(this, t.vehicle, gz4, kb4, dt);\n", "      if (t.feel) for (wi2 = 0; wi2 < 4; wi2++) { var wfx = fx0 * WXs[wi2] + fz0 * WYs[wi2], wfz = fz0 * WXs[wi2] - fx0 * WYs[wi2]; kb4[wi2] += feelBump(t, this.x + wfx, this.z + wfz, Math.abs(this.lat + wfx * t.TZ[kI] - wfz * t.TX[kI]) - half); }\n      if (t.vehicle) vehRoad(this, t.vehicle, gz4, kb4, dt);\n", True)
        one("      this.dBoth = t.wat2 === true && !!thr && !!brk", "      if (t.vehicle) this.dCfg = t.vehicle;\n      this.dBoth = t.wat2 === true && !!thr && !!brk", True)
        one("sG = s.sG, c;\n      for (c = 0; c < 4; c++) { var hc", "sG = s.sG, c;\n      if (D.feel) feelSprings(s, D, X, Y, h, k, n, dF, Fz, Fzf0, Fzr0); else {\n      for (c = 0; c < 4; c++) { var hc", True)
        one("(1 - D.loadSens * (fz / fz0 - 1)) * gsurf", "(D.feel ? Math.max(0.35, 1 - D.loadSens * (fz / fz0 - 1)) : 1 - D.loadSens * (fz / fz0 - 1)) * gsurf", True)      # a tire pressed very hard grips less and less, never less than nothing: past 6.5 times its load the old line turned the force round and pushed the car
        one("      var gFr = 0, rArm = D.cgH;\n", "      }\n      var gFr = 0, rArm = D.cgH;\n", True)
        one("      s.sZv = clamp(s.sZv + zdd * h, -3, 3); s.sZ", "      if (D.feel) { for (c = 0; c < 4; c++) if (!s.sC[c]) Fz[c] = 0; s.sZv += zdd * h; s.sZ += s.sZv * h; s.sThv += thdd * h; s.sTh += s.sThv * h; s.sPhv += phdd * h; s.sPh += s.sPhv * h; } else {\n      s.sZv = clamp(s.sZv + zdd * h, -3, 3); s.sZ", True)
        one("s.sPh = clamp(s.sPh + s.sPhv * h, -0.09, 0.09);", "s.sPh = clamp(s.sPh + s.sPhv * h, -0.09, 0.09); }", True)
    one("  Sim.prototype.timeMs = function () {", "  var stepF0 = Sim.prototype.step; Sim.prototype.step = function () { var ev = stepF0.apply(this, arguments); if (this.track.feel === true && ev) feelStep(this, this.track, ev, DT); return ev; };\n  Sim.prototype.timeMs = function () {", True)
    one("    internals: { ", "    feelOn: feelOn, feelBump: feelBump, internals: { ", True)
    one("  function Sim(track) { this.track = track;", c + "  function Sim(track) { this.track = track;", True)
    # what you hear and see of it: twigs and leaves for a bush, a knock for a post
    one("        case 'land': m = clamp(mag / 20, 0.15, 1); thud(now, m * 0.9, true); break;", "        case 'land': m = clamp(mag / 20, 0.15, 1); thud(now, m * 0.9, true); break;\n        case 'brush': m = clamp(mag / 26, 0.12, 1); burst(now, { f: 2100, f2: 900, q: 0.6, peak: 0.5 * m, atk: 0.012, dec: 0.20, off: now * 9 }); for (var bq = 0; bq < 4; bq++) burst(now + bq * 0.028 + 0.01 * Math.random(), { f: 1500 + 2600 * Math.random(), q: 4, peak: 0.26 * m, atk: 0.0008, dec: 0.02, off: now * 3 + bq }); thud(now, 0.18 * m, true); break;\n        case 'post': m = clamp(mag / 30, 0.2, 1); tone(now, { f: 210, f2: 90, type: 'triangle', peak: 0.4 * m, atk: 0.001, dec: 0.08 }); burst(now, { f: 1300, q: 1.2, peak: 0.45 * m, atk: 0.001, dec: 0.05, off: now * 5 }); break;")
    one("    if (ev.land > 2) { kickBob(ev.land * 0.6);", "    if (ev.brush > 1.5) { cam.shake = Math.min(3, cam.shake + 0.10 + ev.brush * 0.006); sfx('brush', ev.brush); if (FX && FX.smoke) for (var bf = 0; bf < 7; bf++) FX.smoke.emit(sim.x + Math.sin(sim.yaw) * 1.7 + (Math.random() - 0.5) * 1.8, sim.y + 0.3 + Math.random() * 0.7, sim.z + Math.cos(sim.yaw) * 1.7 + (Math.random() - 0.5) * 1.8, sim.u * Math.sin(sim.yaw) * 0.5, sim.u * Math.cos(sim.yaw) * 0.5, 1, bf % 3 ? 'debris' : 'dust'); }\n    if (ev.post) { cam.shake = Math.min(3, cam.shake + 0.18); sfx('post', ev.post); }\n    if (ev.land > 2) { kickBob(ev.land * 0.6);")
    one("ev.save || ev.rolled || ev.scrape || ev.bounce || ev.pitch) handleEvents(ev);", "ev.save || ev.rolled || ev.scrape || ev.bounce || ev.pitch || ev.brush > 1.5 || ev.post) handleEvents(ev);")
    # trees: broken or not by their thickness and the speed of the hit; what it took is gone from the car, at the corner that hit
    one("if (t.biome !== 'industrial') { var d0 = Math.sqrt(d2) || 1e-3, n0x", "if (t.biome !== 'industrial' && !(t.feel && this.c4on)) { var d0 = Math.sqrt(d2) || 1e-3, n0x", True)
    one("rbz = ocx * rz + ocz * fz; rbOn = true;\n", "rbz = ocx * rz + ocz * fz; rbOn = true;\n            if (t.feel && P.kind[p] !== 1 && t.biome !== 'industrial') { var hJ = feelHit(this, P, p, nx, nz, rbx, rbz); if (hJ > 0) { var eJ = 0.5 * feelE(P, p) / t.vehicle.mass; if (eJ * DMG2.tree > hE * hMat) { hE = eJ; hMat = DMG2.tree; hX = rbx * rx + rbz * rz; hZ = rbx * fx + rbz * fz; hNx = nx * rx + nz * rz; hNz = nx * fx + nz * fz; } hJ = Math.max(eJ > 2 ? 2.5 : 1.5, hJ); if (hJ > hit) { hit = hJ; this.lastImpact = { x: rbx * rx + rbz * rz, z: rbx * fx + rbz * fz, nx: nx * rx + nz * rz, nz: nx * fx + nz * fz, m: hJ, rock: false }; } continue; } }\n", True)
    return c
