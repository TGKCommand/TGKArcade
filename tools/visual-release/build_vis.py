# VISUAL-ONLY staff review build (Cedar Touge, Option B).
# Base: the existing staff demo exactly as build_all.py makes it (CRASH4 staff preview, offline, nothing saved).
# On top: DRAWING-ONLY patches. No TGKCore is touched (no terrain2 profile, no RD2, no AIR2, no recovery AI); the build asserts that every
# core in the page is byte-identical to the base staff build. Usage: python3 build_vis.py <game sha> [out.html]
import sys, hashlib
sha = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/work/vis/staff-visual.html'
src = open('/tmp/work/prev/build_all.py').read()
src = src.replace("open('/tmp/work/prev/staff-realism.html','w').write(s); print('ok',len(s))", "")
src = src.replace("sha=sys.argv[1]", "sha='%s'" % sha)
g = {}; exec(src, g); s = g['s']; BASE = s
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)

# A) the Realistic course of 12 Dec (Cedar Touge) is the review course: the page is pinned to Saturday 12 Dec (Chicago), as the staff demo already was.
#    track.cv marks that one course for the road-surface drawing only (the driving model never reads it; it is not added to track.sig).
head = ("<script>(function(){ window.__visOn=true; var D=Date, n=D.now.bind(D);"
 " var f=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}), today=f.format(new D(n()));"
 " var off=Math.round((D.parse(today+'T12:00:00Z')-D.parse('2026-12-12T12:00:00Z'))/86400000)*86400000; if(!off) return; window.__visShift=off;"
 " class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; })();</script>")
rep('<meta name="robots" content="noindex,nofollow">', '<meta name="robots" content="noindex,nofollow">' + head)
rep("    track.pageSalt = dsalt || null; store.set(akey, String(track.attempt || 0)); }\n",
    "    track.pageSalt = dsalt || null; store.set(akey, String(track.attempt || 0)); }\n    if (window.__visOn && modeOn && modeSel && modeSel.mode === 'real' && track.mode === 'real' && raceDate === '2026-12-12' && track.theme === 'touge' && !driftMode) track.cv = true;       /* VISUAL-ONLY REVIEW: Cedar Touge road surface (drawing flag only) */\n")
rep('STAFF DEMO ' + sha + ' &middot; everything from 12 Dec: CRASH4 (GT3, Realistic, Arcade, Drift), felled trees, world, roads, exhausts, stands, menus &middot; offline, nothing saved',
    'STAFF DEMO (VISUAL-ONLY REVIEW) ' + sha + ' &middot; everything from 12 Dec + Cedar Touge visuals: wheel seating, aftermarket damage, road surface &middot; no new driving physics &middot; offline, nothing saved')

# B) STAFF: a read-only handle on the drawn car for the tests
rep("  window.__tgk = { thumbDebug:", "  window.__tgk = { carRef: function () { return carObj; }, thumbDebug:")

# C) CONTACT FIX 1 (drawing only): the body's "lean about the planted wheels" lift used the whole drawn roll, including the ground's own cross-slope,
#    so on any sideways slope the body rose by 0.8*sin(roll) and the wheels hung at full droop. Only the roll relative to the ground lifts it now. ?leanold = old drawing.
rep("    var px = sim.rolled ? 0 : -0.8 * C.clamp(vis.roll / 0.1, -1, 1);          // lean about the wheels that stay planted, so the other side visibly lifts\n    carObj.body.position.set(sim.rolled && !pitchTum ? py * Math.sin(rollA) : px * (1 - Math.cos(vis.roll)), vis.bob + (carObj.stance || 0) + (sim.rolled ? py * (1 - Math.cos(rollA)) : -px * Math.sin(vis.roll)), pitchTum ? py * Math.sin(rollA) : 0);",
    "    var rRel = (/[?&]leanold\\b/.test(location.search)) ? vis.roll : vis.roll - (onWheels ? groll : 0), px = sim.rolled ? 0 : -0.8 * C.clamp(rRel / 0.1, -1, 1);          // lean about the wheels that stay planted (STAFF CONTACT FIX: only the roll relative to the ground)\n    carObj.body.position.set(sim.rolled && !pitchTum ? py * Math.sin(rollA) : px * (1 - Math.cos(rRel)), vis.bob + (carObj.stance || 0) + (sim.rolled ? py * (1 - Math.cos(rollA)) : -px * Math.sin(rRel)), pitchTum ? py * Math.sin(rollA) : 0);")

# D) CONTACT FIX 2 (drawing only): on sloped ground the tire was seated one radius STRAIGHT ABOVE the ground under its centre, as if the ground were flat.
#    A tire touches a slope where the ground is one radius away at right angles to the slope, so on a slope of angle a the centre must sit r/cos(a) above
#    (more exactly r*sqrt(1-(n.axle)^2)/n_y, the tire disc's lowest point toward the ground). On the 17 degree shoulder that was the ~2 cm one wheel sank in.
#    The ground slope comes from the smooth driving-surface height (TGKCore.groundAt, read only), never from the kerb-tooth drawing heights.
#    Only the wheel's own travel changes (within the same -95/+80 mm limits); the body is not raised or lowered. ?seatold = old seating.
rep("          want = (gy - 0.008 + (car.tireR || TIRE_R) - wy) / (uy > 0.5 ? uy : 0.5);",
    "          var rT = car.tireR || TIRE_R; if (!SEAT_OLD) { var gsN = C.groundAt(track, wx, wz, hint < 0 ? undefined : hint, _gN).gy, gsX = C.groundAt(track, wx + 0.2, wz, hint < 0 ? undefined : hint, _gN).gy - gsN, gsZ = C.groundAt(track, wx, wz + 0.2, hint < 0 ? undefined : hint, _gN).gy - gsN;\n"
    "            var nl = Math.sqrt(gsX * gsX + 0.04 + gsZ * gsZ), nX = -gsX / nl, nY = 0.2 / nl, nZ = -gsZ / nl; if (nY > 0.6) { var aX = cr * cy + sr * sp * sy, aY = sr * cp, aZ = -cr * sy + sr * sp * cy, na = nX * aX + nY * aY + nZ * aZ; rT = rT * Math.sqrt(Math.max(0, 1 - na * na)) / nY; } }       /* STAFF CONTACT FIX: seated at right angles to a sloped ground */\n"
    "          want = (gy - 0.008 + rT - wy) / (uy > 0.5 ? uy : 0.5);")
rep("  function seatWheels(car, hint, onGround, tumbling, dt, snap) {", "  var _gN = {}, SEAT_OLD = (typeof location !== 'undefined') && /[?&]seatold\\b/.test(location.search);\n  function seatWheels(car, hint, onGround, tumbling, dt, snap) {")

# D2) CONTACT FIX 3 (drawing only): off the tarmac the car was drawn on the DRIVING surface while the shoulder strips are drawn 6-10 cm above it (they are laid proud
#     of the terrain so it never shows through). The wheels then needed more than their 80 mm of bump travel and sank 2-3 cm into the drawn shoulder (measured on
#     the base game too). Off the tarmac the car is now drawn on the surface that is drawn there; on the tarmac nothing changes (the old 4 cm lift is kept as a floor).
#     The driving model is not read back or written: only the drawn group's height. ?seatold = old seating.
rep("    var g = carObj.group, atRest = state === 'menu'; g.position.set(view.x, view.y + ROAD_LIFT * (atRest ? 1 : 1 - sim.offroad), view.z); g.rotation.y = view.yaw;",
    "    var g = carObj.group, atRest = state === 'menu', liftW = ROAD_LIFT * (atRest ? 1 : 1 - sim.offroad);\n"
    "    if (!SEAT_OLD && !atRest && track && sim.grounded && !sim.rolled) { var lgo = C.groundAt(track, view.x, view.z, sim.idx, _gN); if (Math.abs(lgo.lat) > track.width / 2 - 0.2) { var ldr = glowGroundY(view.x, view.z, sim.idx) - 0.008 - lgo.gy; if (ldr > liftW && ldr < 0.25) liftW = ldr; } }\n"
    "    carObj._liftV = (carObj._liftV === undefined || atRest) ? liftW : carObj._liftV + (liftW - carObj._liftV) * Math.min(1, dt * 14);       /* STAFF CONTACT FIX: off the tarmac the car stands on the drawn shoulder */\n"
    "    g.position.set(view.x, view.y + carObj._liftV, view.z); g.rotation.y = view.yaw;")

# D3) CONTACT FIX 4 (drawing only): the wheels and the car were seated on a two-step guess of the shoulder's drawn height (10 cm above the ground within 0.4 m
#     of the tarmac, 6 cm beyond). The shoulder is drawn as three rows (verge start, middle, outer edge), each 6 cm above the ground, with flat panels between,
#     so on a cut or fill slope it can be several cm above or below that guess. The rows are now recorded when the shoulder is built and the seating reads the
#     drawn panel itself. ?seatold = old seating.
rep("        var g = C.groundAt(track, x, z, i, tmp).gy + 0.06;",
    "        var g = C.groundAt(track, x, z, i, tmp).gy + 0.06; SHR.o[i * 3 + k] = LOOKV2 ? o2[k] : offs[k]; SHR.y[i * 3 + k] = g;       /* STAFF CONTACT FIX: where the drawn shoulder is */")
rep("  function shoulderMesh(THREE, track, side, pal, low) {\n    var N = track.N,",
    "  function shoulderMesh(THREE, track, side, pal, low) {\n    var SHR = { o: new Float32Array(track.N * 3), y: new Float32Array(track.N * 3) }; (track._shr = track._shr || {})[side > 0 ? 1 : -1] = SHR;\n    var N = track.N,")
rep("    var base = gy + (out < 0.4 ? 0.1 : 0.06);",
    "    var base = gy + (out < 0.4 ? 0.1 : 0.06);\n"
    "    if (!SEAT_OLD && track._shr && out > 0) { var SR = track._shr[o.lat > 0 ? 1 : -1], j0 = o.along >= 0 ? o.idx : o.idx - 1; if (SR && j0 >= 0 && j0 < track.N - 1) { var shH = function (j) { var b = j * 3, la = o.lat; if (la < SR.o[b] || la > SR.o[b + 2]) return null; var q = la <= SR.o[b + 1] ? 0 : 1, w = (la - SR.o[b + q]) / Math.max(1e-3, SR.o[b + q + 1] - SR.o[b + q]); return SR.y[b + q] + (SR.y[b + q + 1] - SR.y[b + q]) * w; };\n"
    "      var hA = shH(j0), hB = shH(j0 + 1), spS = Math.max(0.1, track.S[j0 + 1] - track.S[j0]), fa = C.clamp((o.along >= 0 ? o.along : spS + o.along) / spS, 0, 1); if (hA !== null && hB !== null) base = hA + (hB - hA) * fa; } }       /* STAFF CONTACT FIX: on the drawn shoulder panel itself */")

# E) STAFF: aftermarket part damage (drawing only). ?pdoff turns it off.
PD = open('/tmp/work/vis/partdmg.js').read(); PG = open('/tmp/work/vis/pdgame.js').read()
rep('  function applyDents(THREE, carObj, dents) {', PD + '\n  function applyDents(THREE, carObj, dents) {')
rep('applyDents: applyDents,', "applyDents: function (T3, co, l) { applyDents(T3, co, l); try { if (!/[?&]pdoff\\b/.test(location.search)) { var pdo = partDamage(T3, co, l, co._rollN || 0); if (pdo && pdo.length) (co._pdOut = co._pdOut || []).push.apply(co._pdOut, pdo); } } catch (ePD) { } }, partDamage: partDamage,")
rep("    seatWheels(carObj, atRest ? -1 : sim.idx, atRest || (sim.grounded && !sim.rolled), sim.rolled, dt, atRest);", PG + "    seatWheels(carObj, atRest ? -1 : sim.idx, atRest || (sim.grounded && !sim.rolled), sim.rolled, dt, atRest);")

# F) STAFF road surface (drawing only, Cedar Touge): vertex colour on the road's existing six strips (no new geometry, no new texture, no road shape change).
#    ?roadold = the road as before.
RS = open('/tmp/work/vis/roadsurf.js').read().strip()
rep("        colA[o * 3] = colA[o * 3 + 1] = colA[o * 3 + 2] = v; }", RS + "\n        colA[o * 3] = v * rsT[0]; colA[o * 3 + 1] = v * rsT[1]; colA[o * 3 + 2] = v * rsT[2]; }")
rep("        if (Math.abs(u - 0.5) < 0.36) v *= 1 - 0.07 * brk;       /* braking zone: rubber laid down on the approach */",
    "        if (Math.abs(u - 0.5) < 0.36) v *= 1 - (track.cv && !RS_OLD ? 0.04 : 0.07) * brk;       /* braking zone: rubber laid down on the approach (Cedar Touge review: the wheel tracks carry it, below) */")
rep("    var COLS = [0, 0.2, 0.42, 0.58, 0.8, 1], NC = COLS.length, circ = LK(track) === 'circuit';",
    "    var COLS = [0, 0.2, 0.42, 0.58, 0.8, 1], NC = COLS.length, circ = LK(track) === 'circuit', RS_OLD = /[?&]roadold\\b/.test(location.search), rsT = [1, 1, 1];")

# --- PHYSICS SEPARATION GUARDS ---
import re
def cores(t):
    out = []; i = 0
    while True:
        j = t.find('var TGKCore = (function () {', i)
        if j < 0: break
        k = t.find("module.exports = TGKCore;", j); out.append(t[j:k]); i = k
    return out
cb, cv = cores(BASE), cores(s)
assert len(cb) == len(cv) and len(cv) >= 1 and all(a == b for a, b in zip(cb, cv)), 'a TGKCore changed'
for bad in ['t2Enable', 'rdEnable', 't2Air', 't2Pilot', 'rdDH', 'air2', 't2Ground', '.rd2', 'track.t2']:
    assert bad not in s, ('experiment code found in the visual-only build', bad)
assert 'supabase.co' not in s
open(OUT, 'w').write(s)
print('ok', len(s), 'cores', len(cv), 'identical to base', [hashlib.sha1(c.encode()).hexdigest()[:10] for c in cv])
