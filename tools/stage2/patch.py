# Stage 2: reliability and cleanup. Both pages. Drawing and driving are not touched.
import sys,re,hashlib,io
def sub(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
# the sky's pictures on their way are counted, so the page can wait for them
w='assets/world/world-light.js'; t=io.open(w,encoding='utf8',newline='').read()
if '_lkW' not in t:
    t=sub(t,"p.w.push(f); if (p.i) return;","p.w.push(f); if (p.i) return;")
    t=sub(t,"img('w_over', function (p) { if (!p.ok) return;","world._lkW = (world._lkW || 0) + 1, img('w_over', function (p) { world._lkW--; if (!p.ok) return;")
    t=sub(t,"    img(n, function (p) { if (!p.ok) return;","    world._lkW = (world._lkW || 0) + 1; img(n, function (p) { world._lkW--; if (!p.ok) return;")
    io.open(w,'w',encoding='utf8',newline='').write(t)
V=hashlib.sha256(t.encode()).hexdigest()[:8]
for f in sys.argv[1:]:
    s=open(f,encoding='utf8').read(); assert '(STAGE 2)' not in s
    # 1. graphics memory: what a course makes is freed with the course
    s=sub(s,"      if (o.geometry) o.geometry.dispose();\n      if (o.material) { (Array","      if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose();       /* (STAGE 2) the places of its copies (trees, rocks, grass) are the mesh's own, not the model's: they stayed on the graphics chip, about 300 blocks a course */\n      if (o.material) { (Array")
    s=sub(s,"  function disposeWorld() {\n    if (!world) return;\n","""  /* (STAGE 2) WHO OWNS WHAT ON THE GRAPHICS CHIP. A picture belongs to the course that uses it, unless the car, the ghost or anything else still in the scene uses it too, or a second course has used the very same one (then it is a shared one: road, stone,
     letters, and it stays). A picture freed by mistake would only be sent to the chip again: none can go missing. Pictures that are drawn on (shadows, reflections, light on the land) are freed by the one who made them. */
  var OWN9 = { n: new Map(), env: [], freed: 0 }; window.__own9 = OWN9;
  function own9Tex(L) { var T = new Set(), put = function (t) { if (t && t.isTexture) T.add(t); }, P = renderer && renderer.properties; L.forEach(function (r) { if (r && r.traverse) r.traverse(function (o) { if (!o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (!m) return; var k, u = P && P.get(m).uniforms; for (k in m) put(m[k]);
    for (k in m.uniforms || {}) put(m.uniforms[k] && m.uniforms[k].value); for (k in u || {}) put(u[k] && u[k].value); }); }); }); return T; }
  function own9Free(T) { var keep = own9Tex([scene, carObj && carObj.group, ghostCar && ghostCar.group]); T.forEach(function (t) { var i = t.image, n = (OWN9.n.get(t.uuid) || 0) + 1; OWN9.n.set(t.uuid, n); if (n > 1 || keep.has(t) || t === carEnv || (i && !i.data && !i.getContext && !('src' in i) && !(window.ImageBitmap && i instanceof ImageBitmap))) return; t.dispose(); OWN9.n.delete(t.uuid); OWN9.freed++; }); }
  /** the shadow picture of a course's own lights (the far shadows keep theirs: it is made once and drawn again) */
  function own9Lights(L) { L.forEach(function (r) { if (r && r.traverse) r.traverse(function (l) { var s = l.isLight && l.name !== 'farSun' && l.shadow; if (!s) return; if (s.map) { s.map.dispose(); s.map = null; } if (s.mapPass) { s.mapPass.dispose(); s.mapPass = null; } }); }); }
  /** what the cars reflect: made with the course. The last one is kept a while, because a part of a car can still show it until the next course is up */
  function own9Env(t) { if (t && t._rt9) OWN9.env.push(t._rt9); while (OWN9.env.length > 2) OWN9.env.shift().dispose(); }
  function disposeWorld() {
    if (!world) return; var t9 = null; try { t9 = own9Tex([world.root, world.sky, world.ridges]); } catch (e9) { }
""")
    s=sub(s,"    if (envTex) { envTex.dispose(); envTex = null; }\n    try { reflSetFree(); } catch (eRs) { }\n","    if (envTex) { envTex.dispose(); envTex = null; }\n    try { reflSetFree(); } catch (eRs) { }\n    try { own9Lights([world.lights, world.root]); if (t9) own9Free(t9); } catch (e9) { window.__own9Err = String(e9 && e9.stack || e9); }       /* (STAGE 2) */\n")
    s=sub(s,"t = pm.fromScene(es, 0.015, 0.1, 60).texture; pm.dispose(); return t; }","q9 = pm.fromScene(es, 0.015, 0.1, 60), t = q9.texture; t._rt9 = q9; pm.dispose(); return t; }")
    s=sub(s,"carEnv = pm.fromScene(es, 0.012).texture; pm.dispose(); eg.dispose();","var q9 = pm.fromScene(es, 0.012); carEnv = q9.texture; carEnv._rt9 = q9; pm.dispose(); eg.dispose();")
    s=sub(s,"    window.__carEnv = carEnv;\n","    window.__carEnv = carEnv; own9Env(carEnv);\n")
    s=sub(s,"carEnv._rt9 = q9; pm.dispose(); eg.dispose();","carEnv._rt9 = q9; pm.dispose(); eg.dispose(); sunDot.geometry.dispose();")
    # 2. the 3D library: our own copy when the outside address does not answer
    LIB='<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n'
    s=sub(s,LIB,LIB+'''<script>/* (STAGE 2) the outside copy did not load: our own (the same file, bit for bit), and only then. Neither: say so instead of an empty page */ if (!window.THREE) document.write('<script src="assets/lib/three-r128.min.js"><\\/script>');</script>
<script>if (!window.THREE) { window.__no3d = 1; (function () { var f = document.getElementById('fatal'), l = document.getElementById('loading'); if (l) l.classList.add('hidden'); f.innerHTML = '<b>The game could not load.</b><span>Part of it did not arrive. Check your connection and try again.</span><button type="button" onclick="location.reload()" style="background:#e8731c;color:#000;border:0;padding:12px 22px;font:inherit;font-weight:700">Try again</button>'; f.classList.remove('hidden'); f.style.zIndex = 99999; window.stop && window.stop(); })(); }</script>
''')
    # 3. what the car reflects: only once the sky and the weather are there
    s=sub(s,"  function reflTick() {\n    if (shHold(false)) return;\n","  /* (STAGE 2) THE SKY FIRST. The picture of the sky and the weather come in after the course is built. The one photograph Medium and Low take was made before them, on every course, and High's too when the sky came in slowly: a blue sky in the paint on a rainy\n     day. What the sky looked like is written down with each photograph; while nobody is driving a photograph of another sky is taken again, and the loading screen waits for the sky (3.5 seconds at most) */\n  function reflSky() { var u = world && world._lkSky; return u ? [world._lkPic | 0, world._lkPic2 | 0, Math.round(u.lkOn.value * 4), Math.round(u.lkOn2.value * 4)].join() : ''; }\n  function reflWait() { if (!window.__real || window.__noRefl || !world || world.pit || !carEnv || !carObj || !carObj.group.visible) return false; var n = performance.now(); if (REFL.ww !== world) { REFL.ww = world; REFL.wt = n; } if (n - REFL.wt > 3500) return false; return world._lkW > 0 || REFL.w !== world || REFL.sk !== reflSky(); }\n  function reflTick() {\n    if (shHold(false)) return;\n")
    s=sub(s,"if (fresh || (still && d > 6 && now - REFL.t > 1200 && !(state !== 'menu' && REFL.set && REFL.set.w === world))) {","if (fresh || ((still || loadHold) && REFL.sk !== reflSky() && now - REFL.t > 250) || (still && d > 6 && now - REFL.t > 1200 && !(state !== 'menu' && REFL.set && REFL.set.w === world))) {")
    s=sub(s,"REFL.w = world; REFL.t = performance.now(); }","REFL.w = world; REFL.t = performance.now(); REFL.sk = reflSky(); }")
    s=sub(s,"if (nFr > 2) rfOk = reflPrep(5);","if (nFr > 2) rfOk = !reflWait() && reflPrep(5);")
    s=sub(s,"var S = reflSet(); if (!S || S.done) return true;","var S = reflSet(); if (S && S.k + S.f && S.sk !== reflSky() && REFL.ww === world) { reflSetFree(); S = reflSet(); } if (S && !(S.k + S.f)) S.sk = reflSky(); if (!S || S.done) return true;")
    # 4. the screen lock: one at a time, its listener taken off, and none left on when the race ended while the phone was still answering
    s=sub(s,"if (on && navigator.wakeLock && !wakeLock) navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; l.addEventListener('release', function () { wakeLock = null; }); }).catch(function () { });","keepAwake.on = !!on; if (on && navigator.wakeLock && !wakeLock && !keepAwake.ask) { keepAwake.ask = true; navigator.wakeLock.request('screen').then(function (l) { keepAwake.ask = false; if (!keepAwake.on) { l.release(); return; } wakeLock = l; l.addEventListener('release', function off() { l.removeEventListener('release', off); if (wakeLock === l) wakeLock = null; }); }).catch(function () { keepAwake.ask = false; }); }       /* (STAGE 2) */")
    # 6. whose device it is: the player's number is in the middle part of the login
    s=sub(s,"var p = String(tok).split('.')[0].replace","var q9 = String(tok).split('.'), p = q9[q9.length === 3 ? 1 : 0].replace")
    s=sub(s,"if (prev && prev !== uid) wipePersonal();","if (prev && prev !== uid) { wipePersonal(); store.del('tgk.shop'); try { SHOP.reset(); } catch (e) { } }")
    s=re.sub(r"world-light\.js\?v=[0-9a-f]{8}",'world-light.js?v='+V,s) if 'world-light.js?v=' in s else s
    open(f,'w',encoding='utf8').write(s); print(f,'ok')
