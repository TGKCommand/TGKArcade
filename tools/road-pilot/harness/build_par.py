import sys
s=open(sys.argv[1]).read(); OUT=sys.argv[2]
arc=open('/tmp/work/prev/arcA.js').read(); assert 'arcade-a-stable.1' in arc
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:60],s.count(a)); s=s.replace(a,b)
rep('https://keltorhzisxuzbzdamfw.supabase.co','https://staff-preview-offline.invalid')
rep("navigator.serviceWorker.register('sw.js')","Promise.reject()")
rep("function prevLoad(file, objName, good, cb) { if (window[objName]) { cb(good()); return; } if (!(auth && auth.token)) { cb(false, 403); return; }",
    "function prevLoad(file, objName, good, cb) { if (window[objName]) { cb(good()); return; } var pvEl = document.getElementById('prevCore-' + file); if (pvEl) { var pvS = document.createElement('script'); pvS.textContent = speedTest(pvEl.textContent, file); document.head.appendChild(pvS); cb(good()); return; } if (!(auth && auth.token)) { cb(false, 403); return; }")
# 2) a local competition course for Arcade / Realistic (practice: the server never sees it), Drift through its own path
rep("var modeSel = null, modeLim = null, modeLast = null;",
    "var modeSel = null, modeLim = null, modeLast = null;\n  window.__tgkPrevMode = function (m, cb) { cb = cb || function () { }; var today = C.chicagoDate(Date.now()); if (state !== 'menu') { cb(false, 'not on the menu'); return; }\n    if (m === 'drift') { modeSel = null; arcPrev = false; envPrev = false; oldPhys = false; previewDay = null; driftMode = false; try { playDay(today); } catch (e) { } var dT = 0, dG = function () { if ((pastDate || ($('loading') && !$('loading').classList.contains('hidden'))) && dT++ < 40) { setTimeout(dG, 150); return; } setDrift(true); cb(!!driftMode); }; setTimeout(dG, 150); return; }\n    var go = function () { var Cx = m === 'arcade' ? window.TGKCoreArcadeA : TGKCore, salt = 'stfprv', t = null; try { t = TGKModes.course(Cx, m, today, salt, 0); } catch (e) { t = null; } if (!t) { cb(false, 'course'); return; }\n      modeSel = { mode: m, date: today, attempt: t.attempt, salt: salt, courseId: t.courseId, physics: TGKModes.physicsFor(m, today) }; arcPrev = false; envPrev = false; oldPhys = false; previewDay = null; driftMode = false; try { playDay(today); } catch (e) { cb(false, String(e)); return; } cb(true); };\n    if (m === 'arcade') arcCore('A', function (ok) { if (!ok) { cb(false, 'arcade core'); return; } go(); }); else go(); };       /* STAFF PREVIEW ONLY */")
k0=s.index('<script'); s=s[:k0]+'<script type="text/plain" id="prevCore-arcade-a">'+arc.replace('</script','<\\/script')+'</script>'+s[k0:]
s=s.replace('  window.__tgk = { thumbDebug:','  window.__tgk = { carRef: function () { return carObj; }, thumbDebug:',1)
open(OUT,'w').write(s); print('ok',len(s))
