import sys,subprocess
sha=sys.argv[1]
s=open('/tmp/work/road_pilot/index.html').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:60],s.count(a)); s=s.replace(a,b)
rep('https://keltorhzisxuzbzdamfw.supabase.co','https://staff-preview-offline.invalid')
pass  # (staff demo) the frame/tree meter stays off unless ?fellprof is in the address
rep("navigator.serviceWorker.register('sw.js')","Promise.reject()")
rep("testCrash = false; try { testCrash = false; } catch (e) { }","testCrash = true; try { testCrash = true; } catch (e) { }       /* STAFF PREVIEW: CRASH4 on */")
rep("var ROAD2 = /[?&]road=2(?:&|#|$)/.test(","var ROAD2 = !/[?&]road=0(?:&|#|$)/.test(")      # staff demo: road pilot ON by default, ?road=0 turns it off
assert s.startswith('<!DOCTYPE html>')
rep('<head>','<head><meta name="robots" content="noindex,nofollow">')
banner=('<div id="tgkPreviewBanner" style="position:fixed;left:0;right:0;top:0;z-index:70;padding:calc(2px + env(safe-area-inset-top,0px)) 8px 2px;'
 'background:#b3261e;color:#fff;font:600 9px/1.2 system-ui,sans-serif;text-align:center;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'
 'STAFF DEMO '+sha+' &middot; everything from 12 Dec: CRASH4 (GT3, Realistic, Arcade, Drift), felled trees, world, roads, exhausts, stands, menus &middot; offline, nothing saved</div>')
i=s.index('<body'); j=s.index('>',i)+1; s=s[:j]+banner+s[j:]

# --- mode buttons keep their own physics (preview only) ---
import json
arc=open('/tmp/work/prev/arcA_c4.js').read()
assert 'arcade-a-stable.1' in arc
# 1) local copy of the approved Arcade A core, used only when the server cannot be reached
rep("function prevLoad(file, objName, good, cb) { if (window[objName]) { cb(good()); return; } if (!(auth && auth.token)) { cb(false, 403); return; }",
    "function prevLoad(file, objName, good, cb) { if (window[objName]) { cb(good()); return; } var pvEl = document.getElementById('prevCore-' + file); if (pvEl) { var pvS = document.createElement('script'); pvS.textContent = speedTest(pvEl.textContent, file); document.head.appendChild(pvS); cb(good()); return; } if (!(auth && auth.token)) { cb(false, 403); return; }")
# 2) a local competition course for Arcade / Realistic (practice: the server never sees it), Drift through its own path
rep("var modeSel = null, modeLim = null, modeLast = null;",
    "var modeSel = null, modeLim = null, modeLast = null;\n  window.__tgkPrevMode = function (m, cb) { cb = cb || function () { }; var today = C.chicagoDate(Date.now()); if (state !== 'menu') { cb(false, 'not on the menu'); return; }\n    if (m === 'drift') { modeSel = null; arcPrev = false; envPrev = false; oldPhys = false; previewDay = null; driftMode = false; try { playDay(today); } catch (e) { } var dT = 0, dG = function () { if ((pastDate || ($('loading') && !$('loading').classList.contains('hidden'))) && dT++ < 40) { setTimeout(dG, 150); return; } setDrift(true); cb(!!driftMode); }; setTimeout(dG, 150); return; }\n    var go = function () { var Cx = m === 'arcade' ? window.TGKCoreArcadeA : TGKCore, salt = 'stfprv', t = null; try { t = TGKModes.course(Cx, m, today, salt, 0); } catch (e) { t = null; } if (!t) { cb(false, 'course'); return; }\n      modeSel = { mode: m, date: today, attempt: t.attempt, salt: salt, courseId: t.courseId, physics: TGKModes.physicsFor(m, today) }; arcPrev = false; envPrev = false; oldPhys = false; previewDay = null; driftMode = false; try { playDay(today); } catch (e) { cb(false, String(e)); return; } cb(true); };\n    if (m === 'arcade') arcCore('A', function (ok) { if (!ok) { cb(false, 'arcade core'); return; } go(); }); else go(); };       /* STAFF PREVIEW ONLY */")
# 3) CRASH4: the GT3 practice course and Realistic (GT3 physics) only; never Arcade (its own core) or Drift
rep("track.c4 = !!(testCrash && !pastDate && C === TGKCore);",
    "track.c4 = !!(testCrash && C === TGKCore && (!pastDate || driftMode || track.drift || (modeSel && modeSel.mode === 'real' && track.mode === 'real'))) || !!(testCrash && window.TGKCoreArcadeA && C === window.TGKCoreArcadeA && modeSel && modeSel.mode === 'arcade' && track.mode === 'arcade' && window.__prevArcC4 !== false); if (track.c4 && track.mode === 'arcade') track.c3 = true;")
# 4) nothing written to this browser's storage (the live game shares it)
rep("  if (window.__TGK_DEMO && !window.__TGK_PUB) (function () {",
    "  (function () { var ov = {}, gone = {}, g0 = store.get; store.get = function (k) { if (gone[k]) return null; return Object.prototype.hasOwnProperty.call(ov, k) ? ov[k] : g0(k); }; store.set = function (k, v) { ov[k] = String(v); delete gone[k]; }; store.del = function (k) { delete ov[k]; gone[k] = 1; }; })();       /* STAFF PREVIEW: storage kept in memory */\n  if (window.__TGK_DEMO && !window.__TGK_PUB) (function () {")
k0=s.index('<script'); s=s[:k0]+'<script type="text/plain" id="prevCore-arcade-a">'+arc.replace('</script','<\\/script')+'</script>'+s[k0:]
lab=open('/tmp/work/prev/lab.html').read()
lab=lab+'<style>#tgkCrashMeter{display:none!important}</style>'
lab=lab.replace('Realistic runs GT3 with CRASH4, Drift is unchanged.','Realistic runs GT3 with CRASH4, Drift runs its own drift physics with CRASH4.')
k=s.rindex('</body>'); s=s[:k]+lab+s[k:]
assert 'supabase.co' not in s
open('/tmp/work/road/staff-road.html','w').write(s); print('ok',len(s))
