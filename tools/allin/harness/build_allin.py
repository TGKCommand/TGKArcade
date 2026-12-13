import sys,re
sys.path.insert(0,'/tmp/work/t2'); from t2patch import patch_core
sha=sys.argv[1]
src=open('/tmp/work/road/build_staff_road.py').read()
src=src.replace("sha=sys.argv[1]","sha='%s'"%sha).replace("open('/tmp/work/road/staff-road.html','w').write(s); print('ok',len(s))","")
g={}; exec(src,g); s=g['s']
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:70],s.count(a)); s=s.replace(a,b)
# 2) TERRAIN2: the profile in the current core (first TGKCore only; the dated cores, the Arcade core and the server are untouched)
s=patch_core(s)
# 3) TERRAIN2: the strip that draws it, and the normal shoulder dressing and gutters left off where it is drawn
W=open('/tmp/work/t2/t2world.js').read()
rep('  function buildWorld(THREE, track, q) {', W+'\n  function buildWorld(THREE, track, q) {')
rep("    root.add(terrain.mesh);\n    root.add(roadMesh(THREE, track, pal, q));\n    root.add(shoulderMesh(THREE, track, 1, pal, !!(q.scenery && q.scenery <= 200)), shoulderMesh(THREE, track, -1, pal, !!(q.scenery && q.scenery <= 200)));\n    if (road2On(track)) {",
    "    root.add(terrain.mesh);\n    root.add(roadMesh(THREE, track, pal, q));\n    if (track.t2) root.add(t2Strip(THREE, track, pal, !!(q.scenery && q.scenery <= 200))); else root.add(shoulderMesh(THREE, track, 1, pal, !!(q.scenery && q.scenery <= 200)), shoulderMesh(THREE, track, -1, pal, !!(q.scenery && q.scenery <= 200)));       /* TERRAIN2 STAFF PILOT */\n    if (track.t2 && road2On(track)) { (window.__allinConflicts = window.__allinConflicts || {}).edgeFringe = 'road2Edge (gravel fringe, silt strip, rocks) skipped: terrain2 draws its own corridor instead of the shoulder rows it sits on'; }\n    if (road2On(track) && !track.t2) {")
rep("    if (look2 && !(typeof window !== 'undefined' && window.__noWorks)) { try { var rsw", "    if (look2 && !track.t2 && !(typeof window !== 'undefined' && window.__noWorks)) { try { var rsw")
# 3b) TERRAIN2: the normal (12 m) ground is pushed down under the drawn corridor everywhere the profile lowers the ground (embankments, ditches), so it never shows through
rep("      return Hm; }\n",
    "      if (track.t2) { if (typeof window !== 'undefined') window.__t2clamp = (window.__t2clamp || 0) + 1; for (var t2p = 0; t2p < 3; t2p++) for (k = 0; k < N; k++) for (var t2h = 0; t2h < 3; t2h++) { var t2j = Math.min(N - 1, k + 1), t2f = t2h / 3, t2bx = track.X[k] + (track.X[t2j] - track.X[k]) * t2f, t2bz = track.Z[k] + (track.Z[t2j] - track.Z[k]) * t2f, t2nx = track.TZ[k], t2nz = -track.TX[k];\n        for (var t2s = -1; t2s <= 1; t2s += 2) for (var t2u = 0.3; t2u <= 28; t2u += (t2u < 6 ? 0.35 : 0.7)) { var t2x = t2bx + t2nx * t2s * (half + t2u), t2z = t2bz + t2nz * t2s * (half + t2u), t2g = C.groundAt(track, t2x, t2z, k, tmp).gy - 0.06;\n          var t2fx = (t2x - T.x0) / T.cell, t2fz = (t2z - T.z0) / T.cell, t2i = Math.max(0, Math.min(nxe - 2, Math.floor(t2fx))), t2q = Math.max(0, Math.min(nze - 2, Math.floor(t2fz))), t2ux = C.clamp(t2fx - t2i, 0, 1), t2uz = C.clamp(t2fz - t2q, 0, 1), t2a = t2q * nxe + t2i, t2w0 = (1 - t2ux) * (1 - t2uz), t2w1 = t2ux * (1 - t2uz), t2w2 = (1 - t2ux) * t2uz, t2w3 = t2ux * t2uz;\n          var t2e = Hm[t2a] * t2w0 + Hm[t2a + 1] * t2w1 + Hm[t2a + nxe] * t2w2 + Hm[t2a + nxe + 1] * t2w3 - t2g; if (t2e > 0) { var t2ww = t2w0 * t2w0 + t2w1 * t2w1 + t2w2 * t2w2 + t2w3 * t2w3 || 1; Hm[t2a] -= t2e * t2w0 / t2ww; Hm[t2a + 1] -= t2e * t2w1 / t2ww; Hm[t2a + nxe] -= t2e * t2w2 / t2ww; Hm[t2a + nxe + 1] -= t2e * t2w3 / t2ww; } } } }       /* TERRAIN2 STAFF PILOT */\n      return Hm; }\n")
# 4) TERRAIN2: switched on for one course only: the Realistic course of 12 Dec (Cedar Touge), GT3 physics, ?terrain2 in the address
rep("    track.pageSalt = dsalt || null; store.set(akey, String(track.attempt || 0)); }\n",
    "    track.pageSalt = dsalt || null; store.set(akey, String(track.attempt || 0)); }\n    if (window.__t2On && !/[?&]t2off\\b/.test(location.search) && C === TGKCore && C.t2Enable && modeOn && modeSel && modeSel.mode === 'real' && track.mode === 'real' && (/[?&]t2all\\b/.test(location.search) || (raceDate === '2026-12-12' && track.theme === 'touge')) && !driftMode) { if (C.rdEnable && !/[?&]rd2off\\b/.test(location.search)) C.rdEnable(track); C.t2Enable(track); if (C.t2Air && !/[?&]air2off\\b/.test(location.search)) C.t2Air(track); window.__t2Track = track; }       /* TERRAIN2 STAFF PILOT */\n")
rep("    if (envOn || track.env1 || track.solids) track.sig += '.env1';","    if (track.t2) track.sig += '.t2'; if (track.rd2) track.sig += '.rd2';\n    if (envOn || track.env1 || track.solids) track.sig += '.env1';")
# 5) TERRAIN2: ?terrain2 switches it on and pins the page to Saturday 12 Dec (Chicago), the day of the course
head=("<script>(function(){ window.__t2On=true; if(/[?&]t2off\\b/.test(location.search)) return; var D=Date, n=D.now.bind(D);"
 " var f=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}), today=f.format(new D(n()));"
 " var dm=/[?&]d=(\\d{4}-\\d{2}-\\d{2})/.exec(location.search), tg=dm?dm[1]:(/[?&]t2all\\b/.test(location.search)?today:'2026-12-12'); var off=Math.round((D.parse(today+'T12:00:00Z')-D.parse(tg+'T12:00:00Z'))/86400000)*86400000; if(!off) return; window.__t2Shift=off;"
 " class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; })();</script>")
rep('<meta name="robots" content="noindex,nofollow">','<meta name="robots" content="noindex,nofollow">'+head)
rep('STAFF DEMO '+sha+' &middot; everything from 12 Dec: CRASH4 (GT3, Realistic, Arcade, Drift), felled trees, world, roads, exhausts, stands, menus &middot; offline, nothing saved',
    '<span id="t2Ban">STAFF DEMO '+sha+' &middot; everything from 12 Dec &middot; offline, nothing saved</span>')
rep('</body>','<script>(function(){ var b=document.getElementById("t2Ban"); if(!b) return; b.innerHTML=/[?&]t2off\\b/.test(location.search)?"STAFF DEMO '+sha+' &middot; everything from 12 Dec, Touge terrain pilot OFF (t2off) &middot; offline, nothing saved":"STAFF DEMO '+sha+' &middot; everything from 12 Dec, incl. Touge terrain pilot on Realistic (add ?t2off to compare) &middot; offline, nothing saved"; })();</script></body>')
# 6) STAFF: a read-only handle on the drawn car for the contact tests
rep("  window.__tgk = { thumbDebug:", "  window.__tgk = { carRef: function () { return carObj; }, thumbDebug:")
# 9) AIR2 (staff experiment, drawing side): in the air the body is drawn at the attitude the experiment carries (it keeps rotating at its launch rate) instead of freezing
rep("    if (!sim.grounded && !atRest) { tp = vis.pitch; tr = vis.roll; }", "    if (!sim.grounded && !atRest) { if (track && track.air2 && sim.aOn) { tp = -sim.aP; tr = sim.aR; } else { tp = vis.pitch; tr = vis.roll; } }       /* AIR2 STAFF EXPERIMENT */")
# 11) RD2 (staff experiment, ?rd2): crowned road + banked corners. Every drawn piece on the road reads the same surface as the driving model.
R=lambda e: "(track.rd2 ? C.rdDHAt(track, %s) : 0)" % e
rep("var COLS = [0, 0.2, 0.42, 0.58, 0.8, 1], NC = COLS.length", "var COLS = track.rd2 ? [0, 0.2, 0.42, 0.5, 0.58, 0.8, 1] : [0, 0.2, 0.42, 0.58, 0.8, 1], NC = COLS.length")
rep("pos[o * 3] = track.X[i] + nxr * lat; pos[o * 3 + 1] = y;", "pos[o * 3] = track.X[i] + nxr * lat; pos[o * 3 + 1] = y + "+R("i, 0, lat")+";")
rep("Math.max(y + 0.04, gy) + h, pz]", "Math.max(y + "+R("i, f, lat")+" + 0.04, gy) + h, pz]")
rep("y = (r === 0 && !kw) ? track.Y[i] + 0.035 :", "y = (r === 0 && !kw) ? track.Y[i] + "+R("i, 0, lat")+" + 0.035 :")
rep("return Math.max(track.Y[o.idx] + 0.04, gy + 0.1)", "return Math.max((track.rd2 && o.ry !== undefined ? o.ry : track.Y[o.idx]) + 0.04, gy + 0.1)")
rep("if (rr === 0 && !kw) return track.Y[i] + 0.035;", "if (rr === 0 && !kw) return track.Y[i] + "+R("i, 0, sd * half")+" + 0.035;")
rep("tq = (Math.abs(off) <= half + 0.3) ? track.Y[k] - 0.05", "tq = (Math.abs(off) <= half + 0.3) ? track.Y[k] + "+R("k, 0, off")+" - 0.05")
rep("target = (Math.abs(off) <= half + 0.3) ? track.Y[k] - 0.05", "target = (Math.abs(off) <= half + 0.3) ? track.Y[k] + "+R("k, 0, off")+" - 0.05")
# 13) ALL-IN INTERACTION FIX (looks only): road pilot markings sit at track.Y+0.042; with RD2 the road is crowned/banked, so each marking vertex also gets the RD2 surface offset (reads rdDHAt only)
rep("y: track.Y[ptr] + (track.Y[k] - track.Y[ptr]) * f + 0.03 + 0.012, nx:", "i: ptr, y: track.Y[ptr] + (track.Y[k] - track.Y[ptr]) * f + 0.03 + 0.012, nx:")
rep("pos.push(p.x + p.nx * o, p.y, p.z + p.nz * o); aMk.push(side, ss[k], kind);", "pos.push(p.x + p.nx * o, p.y + (track.rd2 ? C.rdDHAt(track, p.i, 0, o) : 0), p.z + p.nz * o); aMk.push(side, ss[k], kind);")

# 14) ALL-IN labelling: banner and a physics label that is never the production ID. Offline build, nothing is submitted; no server hash is registered for these labels.
lab14 = """<script>(function(){ var q=location.search, off=/[?&]t2off\\b/.test(q), rdoff=off||/[?&]rd2off\\b/.test(q), airoff=off||/[?&]air2off\\b/.test(q), road=!/[?&]road=0\\b/.test(q);
 var ex=[]; if(!off) ex.push('terrain2'); if(!rdoff) ex.push('rd2'); if(!airoff) ex.push('air2'); var pid=ex.length?'gt3-8e944eb7+'+ex.join('+')+' (EXPERIMENTAL, no approved ID)':'gt3-8e944eb7 (production physics)';
 window.__allin={ build:'__SHA__', physicsId:pid, experiments:ex, road2:road, crash4PreviewStaffOnly:true, appliesTo:'Realistic course of 12 Dec (Cedar Touge) only; every other course and mode runs production physics', conflicts:function(){ return window.__allinConflicts||{}; } };
 var b=document.getElementById('t2Ban'); if(b) b.innerHTML='STAFF ALL-IN EXPERIMENTAL __SHA__ &middot; road polish'+(road?'':' OFF')+' + CRASH4 preview + '+(ex.length?ex.join(' + ').toUpperCase():'no physics experiments (baseline)')+' &middot; physics '+pid+' &middot; add ?t2off for the production-physics baseline &middot; offline, nothing saved';
 if(b&&b.parentNode){ b.parentNode.style.whiteSpace='normal'; b.parentNode.style.fontSize='8px'; b.parentNode.style.lineHeight='1.15'; } })();</script>""".replace('__SHA__',sha)
k=s.rindex('</body>'); s=s[:k]+lab14+s[k:]

# 15) STAFF DEMO: no Crash Lab button or panel
k=s.rindex('</body>'); s=s[:k]+'<style>#tgkLabBtn,#tgkLab,#tgkLabPanel,#tgkCrashMeter{display:none!important}</style>'+s[k:]

# 16) STAFF live state line (so any screenshot shows what the sim thinks): ?nodiag hides it
live16 = """<script>(function(){ if(/[?&]nodiag\\b/.test(location.search)) return; var el=document.createElement('div'); el.id='tgkLive'; el.style.cssText='position:fixed;left:6px;right:6px;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:74;background:rgba(0,0,0,.6);color:#9fe870;font:600 9px/1.25 monospace;padding:2px 5px;border-radius:3px;pointer-events:none;white-space:normal'; document.body.appendChild(el);
 setInterval(function(){ try{ var g=window.__tgk, s=g&&g.simRef&&g.simRef(), t=g&&g.track&&g.track(); if(!s||!t||s.phase!=='racing'){ el.style.display='none'; return; } el.style.display='block'; var half=t.width/2, P=t.surf, i=s.idx, kk=P&&P.kL?(s.lat>0?P.kL[i]:P.kR[i]):-1;
  el.textContent='u='+s.u.toFixed(1)+' lean='+(s.lean||0).toFixed(2)+' rolled='+(!!s.rolled)+' grounded='+(!!s.grounded)+' edge='+(Math.abs(s.lat)-half).toFixed(2)+' kerbKind='+kk+' idx='+i+' core='+(s.c4on!==undefined?('arcade c4='+s.c4on):'real')+(s.aOn?' AIR':'')+' stuck='+(s.stuck?1:0); }catch(e){} },250); })();</script>"""
k=s.rindex('</body>'); s=s[:k]+live16+s[k:]

assert 'supabase.co' not in s
open(__import__('os').environ.get('ALLIN_OUT','/tmp/work/road/staff-allin.html'),'w').write(s); print('ok',len(s))
