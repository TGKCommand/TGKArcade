import sys,subprocess
sys.path.insert(0,'/tmp/work/t2'); from t2patch import patch_core
sha=sys.argv[1]
# 1) the combined staff preview, exactly as build_all.py makes it
src=open('/tmp/work/prev/build_all.py').read()
src=src.replace("open('/tmp/work/prev/staff-realism.html','w').write(s); print('ok',len(s))","")
src=src.replace("sha=sys.argv[1]","sha='%s'"%sha)
g={}; exec(src,g); s=g['s']
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a)); s=s.replace(a,b)
# 2) TERRAIN2: the profile in the current core (first TGKCore only; the dated cores, the Arcade core and the server are untouched)
s=patch_core(s)
# 3) TERRAIN2: the strip that draws it, and the normal shoulder dressing and gutters left off where it is drawn
W=open('/tmp/work/t2/t2world.js').read()
rep('  function buildWorld(THREE, track, q) {', W+'\n  function buildWorld(THREE, track, q) {')
rep("    root.add(terrain.mesh);\n    root.add(roadMesh(THREE, track, pal, q));\n    root.add(shoulderMesh(THREE, track, 1, pal, !!(q.scenery && q.scenery <= 200)), shoulderMesh(THREE, track, -1, pal, !!(q.scenery && q.scenery <= 200)));\n    if (look2 && !(typeof window !== 'undefined' && window.__noWorks)) {",
    "    root.add(terrain.mesh);\n    root.add(roadMesh(THREE, track, pal, q));\n    if (track.t2) root.add(t2Strip(THREE, track, pal, !!(q.scenery && q.scenery <= 200))); else root.add(shoulderMesh(THREE, track, 1, pal, !!(q.scenery && q.scenery <= 200)), shoulderMesh(THREE, track, -1, pal, !!(q.scenery && q.scenery <= 200)));       /* TERRAIN2 STAFF PILOT */\n    if (look2 && !track.t2 && !(typeof window !== 'undefined' && window.__noWorks)) {")
# 3b) TERRAIN2: the normal (12 m) ground is pushed down under the drawn corridor everywhere the profile lowers the ground (embankments, ditches), so it never shows through
rep("      return Hm; }\n",
    "      if (track.t2) { if (typeof window !== 'undefined') window.__t2clamp = (window.__t2clamp || 0) + 1; for (var t2p = 0; t2p < 3; t2p++) for (k = 0; k < N; k++) for (var t2h = 0; t2h < 3; t2h++) { var t2j = Math.min(N - 1, k + 1), t2f = t2h / 3, t2bx = track.X[k] + (track.X[t2j] - track.X[k]) * t2f, t2bz = track.Z[k] + (track.Z[t2j] - track.Z[k]) * t2f, t2nx = track.TZ[k], t2nz = -track.TX[k];\n        for (var t2s = -1; t2s <= 1; t2s += 2) for (var t2u = 0.3; t2u <= 28; t2u += (t2u < 6 ? 0.35 : 0.7)) { var t2x = t2bx + t2nx * t2s * (half + t2u), t2z = t2bz + t2nz * t2s * (half + t2u), t2g = C.groundAt(track, t2x, t2z, k, tmp).gy - 0.06;\n          var t2fx = (t2x - T.x0) / T.cell, t2fz = (t2z - T.z0) / T.cell, t2i = Math.max(0, Math.min(nxe - 2, Math.floor(t2fx))), t2q = Math.max(0, Math.min(nze - 2, Math.floor(t2fz))), t2ux = C.clamp(t2fx - t2i, 0, 1), t2uz = C.clamp(t2fz - t2q, 0, 1), t2a = t2q * nxe + t2i, t2w0 = (1 - t2ux) * (1 - t2uz), t2w1 = t2ux * (1 - t2uz), t2w2 = (1 - t2ux) * t2uz, t2w3 = t2ux * t2uz;\n          var t2e = Hm[t2a] * t2w0 + Hm[t2a + 1] * t2w1 + Hm[t2a + nxe] * t2w2 + Hm[t2a + nxe + 1] * t2w3 - t2g; if (t2e > 0) { var t2ww = t2w0 * t2w0 + t2w1 * t2w1 + t2w2 * t2w2 + t2w3 * t2w3 || 1; Hm[t2a] -= t2e * t2w0 / t2ww; Hm[t2a + 1] -= t2e * t2w1 / t2ww; Hm[t2a + nxe] -= t2e * t2w2 / t2ww; Hm[t2a + nxe + 1] -= t2e * t2w3 / t2ww; } } } }       /* TERRAIN2 STAFF PILOT */\n      return Hm; }\n")
# 4) TERRAIN2: switched on for one course only: the Realistic course of 12 Dec (Cedar Touge), GT3 physics, ?terrain2 in the address
rep("    track.pageSalt = dsalt || null; store.set(akey, String(track.attempt || 0)); }\n",
    "    track.pageSalt = dsalt || null; store.set(akey, String(track.attempt || 0)); }\n    if (window.__t2On && !/[?&]t2off\\b/.test(location.search) && C === TGKCore && C.t2Enable && modeOn && modeSel && modeSel.mode === 'real' && track.mode === 'real' && raceDate === '2026-12-12' && track.theme === 'touge' && !driftMode) { if (C.rdEnable && /[?&]rd2\\b/.test(location.search)) C.rdEnable(track); C.t2Enable(track); if (C.t2Air && !/[?&]air2off\\b/.test(location.search)) C.t2Air(track); window.__t2Track = track; }       /* TERRAIN2 STAFF PILOT */\n")
rep("    if (envOn || track.env1 || track.solids) track.sig += '.env1';","    if (track.t2) track.sig += '.t2'; if (track.rd2) track.sig += '.rd2';\n    if (envOn || track.env1 || track.solids) track.sig += '.env1';")
# 5) TERRAIN2: ?terrain2 switches it on and pins the page to Saturday 12 Dec (Chicago), the day of the course
head=("<script>(function(){ window.__t2On=true; if(/[?&]t2off\\b/.test(location.search)) return; var D=Date, n=D.now.bind(D);"
 " var f=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}), today=f.format(new D(n()));"
 " var off=Math.round((D.parse(today+'T12:00:00Z')-D.parse('2026-12-12T12:00:00Z'))/86400000)*86400000; if(!off) return; window.__t2Shift=off;"
 " class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; })();</script>")
rep('<meta name="robots" content="noindex,nofollow">','<meta name="robots" content="noindex,nofollow">'+head)
rep('STAFF DEMO '+sha+' &middot; everything from 12 Dec: CRASH4 (GT3, Realistic, Arcade, Drift), felled trees, world, roads, exhausts, stands, menus &middot; offline, nothing saved',
    '<span id="t2Ban">STAFF DEMO '+sha+' &middot; everything from 12 Dec &middot; offline, nothing saved</span>')
rep('</body>','<script>(function(){ var b=document.getElementById("t2Ban"); if(!b) return; b.innerHTML=/[?&]t2off\\b/.test(location.search)?"STAFF DEMO '+sha+' &middot; everything from 12 Dec, Touge terrain pilot OFF (t2off) &middot; offline, nothing saved":"STAFF DEMO '+sha+' &middot; everything from 12 Dec, incl. Touge terrain pilot on Realistic (add ?t2off to compare) &middot; offline, nothing saved"; })();</script></body>')
# 6) STAFF: a read-only handle on the drawn car for the contact tests
rep("  window.__tgk = { thumbDebug:", "  window.__tgk = { carRef: function () { return carObj; }, thumbDebug:")
# 7) TERRAIN2 contact fix (looks only): off the tarmac the wheels rest on the drawn ground. Without terrain2 the shoulder sheet is drawn 6 cm proud of the
#    ground and the wheels sat on that sheet; on terrain2 the corridor is drawn exactly on the ground, so they sat 6-10 cm above it. ?glowold restores the old offset.
rep("    var base = gy + (out < 0.4 ? 0.1 : 0.06);", "    var base = gy + ((track.t2 && !/[?&]glowold\\b/.test(location.search)) ? 0.008 : (out < 0.4 ? 0.1 : 0.06));       /* TERRAIN2: the corridor is drawn on the ground itself */")
# 8) CONTACT FIX (looks only, staff build): the body's "lean about the planted wheels" lift used the whole drawn roll, including the ground's own cross-slope,
#    so on any sideways slope the body rose by 0.8*sin(roll) and the wheels hung at full droop above the ground. Now only the roll relative to the ground lifts it. ?leanold restores the old drawing.
rep("    var px = sim.rolled ? 0 : -0.8 * C.clamp(vis.roll / 0.1, -1, 1);          // lean about the wheels that stay planted, so the other side visibly lifts\n    carObj.body.position.set(sim.rolled && !pitchTum ? py * Math.sin(rollA) : px * (1 - Math.cos(vis.roll)), vis.bob + (carObj.stance || 0) + (sim.rolled ? py * (1 - Math.cos(rollA)) : -px * Math.sin(vis.roll)), pitchTum ? py * Math.sin(rollA) : 0);",
    "    var rRel = (/[?&]leanold\\b/.test(location.search)) ? vis.roll : vis.roll - (onWheels ? groll : 0), px = sim.rolled ? 0 : -0.8 * C.clamp(rRel / 0.1, -1, 1);          // lean about the wheels that stay planted (STAFF CONTACT FIX: only the roll relative to the ground)\n    carObj.body.position.set(sim.rolled && !pitchTum ? py * Math.sin(rollA) : px * (1 - Math.cos(rRel)), vis.bob + (carObj.stance || 0) + (sim.rolled ? py * (1 - Math.cos(rollA)) : -px * Math.sin(rRel)), pitchTum ? py * Math.sin(rollA) : 0);")
# 9) AIR2 (staff experiment, drawing side): in the air the body is drawn at the attitude the experiment carries (it keeps rotating at its launch rate) instead of freezing
rep("    if (!sim.grounded && !atRest) { tp = vis.pitch; tr = vis.roll; }", "    if (!sim.grounded && !atRest) { if (track && track.air2 && sim.aOn) { tp = -sim.aP; tr = sim.aR; } else { tp = vis.pitch; tr = vis.roll; } }       /* AIR2 STAFF EXPERIMENT */")
# 10) STAFF: aftermarket part damage (looks only). ?pdoff turns it off.
PD=open('/tmp/work/t2/partdmg.js').read(); PG=open('/tmp/work/t2/pdgame.js').read()
rep('  function applyDents(THREE, carObj, dents) {', PD+'\n  function applyDents(THREE, carObj, dents) {')
rep('applyDents: applyDents,', "applyDents: function (T3, co, l) { applyDents(T3, co, l); try { if (!/[?&]pdoff\\b/.test(location.search)) { var pdo = partDamage(T3, co, l, co._rollN || 0); if (pdo && pdo.length) (co._pdOut = co._pdOut || []).push.apply(co._pdOut, pdo); } } catch (ePD) { } }, partDamage: partDamage,")
rep("    seatWheels(carObj, atRest ? -1 : sim.idx, atRest || (sim.grounded && !sim.rolled), sim.rolled, dt, atRest);", PG+"    seatWheels(carObj, atRest ? -1 : sim.idx, atRest || (sim.grounded && !sim.rolled), sim.rolled, dt, atRest);")
# 11) RD2 (staff experiment, ?rd2): crowned road + banked corners. Every drawn piece on the road reads the same surface as the driving model.
R=lambda e: "(track.rd2 ? C.rdDHAt(track, %s) : 0)" % e
rep("var COLS = [0, 0.2, 0.42, 0.58, 0.8, 1], NC = COLS.length", "var COLS = track.rd2 ? [0, 0.2, 0.42, 0.5, 0.58, 0.8, 1] : [0, 0.2, 0.42, 0.58, 0.8, 1], NC = COLS.length")
rep("pos[o * 3] = track.X[i] + nxr * lat; pos[o * 3 + 1] = y;", "pos[o * 3] = track.X[i] + nxr * lat; pos[o * 3 + 1] = y + "+R("i, 0, lat")+";")
rep("Math.max(y + 0.04, gy) + h, pz]", "Math.max(y + "+R("i, f, lat")+" + 0.04, gy) + h, pz]")
rep("y = (r === 0 && !kw) ? track.Y[i] + 0.035 :", "y = (r === 0 && !kw) ? track.Y[i] + "+R("i, 0, lat")+" + 0.035 :")
rep("return Math.max(track.Y[o.idx] + 0.04, gy + 0.1)", "return Math.max((o.ry !== undefined ? o.ry : track.Y[o.idx]) + 0.04, gy + 0.1)")
rep("if (rr === 0 && !kw) return track.Y[i] + 0.035;", "if (rr === 0 && !kw) return track.Y[i] + "+R("i, 0, sd * half")+" + 0.035;")
rep("tq = (Math.abs(off) <= half + 0.3) ? track.Y[k] - 0.05", "tq = (Math.abs(off) <= half + 0.3) ? track.Y[k] + "+R("k, 0, off")+" - 0.05")
rep("target = (Math.abs(off) <= half + 0.3) ? track.Y[k] - 0.05", "target = (Math.abs(off) <= half + 0.3) ? track.Y[k] + "+R("k, 0, off")+" - 0.05")
# 12) STAFF road surface (looks only, terrain2 course): a darker, dustier band right at the edge, subtle repair patches (resurfaced rectangles, slightly darker,
#     one lane or the full width), lighter polished wheel tracks; no new geometry (vertex colour on the existing strips)
rep("        colA[o * 3] = colA[o * 3 + 1] = colA[o * 3 + 2] = v; }", "        if (track.t2 && !/[?&]roadold\\b/.test(location.search)) { var ed = Math.abs(u - 0.5) * 2; v *= 1 - 0.13 * C.smoothstep(0.72, 1.0, ed); var pn = vnoise(track.S[i] * 0.021 + 7.7, 1.3), pl = vnoise(track.S[i] * 0.05 + 3.1, 2.9), lane = pl > 0.5 ? (u >= 0.5 ? 1 : 0) : (u < 0.5 ? 1 : 0); if (pn > 0.72 && (pl > 0.8 || pl < 0.2 || lane)) v *= 0.93 - 0.03 * C.smoothstep(0.72, 0.9, pn); if (Math.abs(ed - 0.38) < 0.12) v *= 1.035; }       /* STAFF ROAD SURFACE */\n        colA[o * 3] = colA[o * 3 + 1] = colA[o * 3 + 2] = v; }")
assert 'supabase.co' not in s
open('/tmp/work/t2/staff-terrain2.html','w').write(s); print('ok',len(s))
