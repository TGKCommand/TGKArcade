"""STAGE 3, SMOOTH RACING. python3 tools/stage3/patch.py index.html rally.html   (looks and loading only; no physics)
1. what a race makes late (cracked windshield, drops on the glass, Rally's tire tracks and dust) is made behind the loading screen
2. the same ghost is not dressed again; racing the same course again with the same car: the steps whose result is still there are not done again"""
import sys
def sub(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:90]); return s.replace(a, b)
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8', newline='').read(); rally = 'window.TGKRallyTracks = function' in s
    # the cracked windshield: both kinds, with the same kind of shape as the real one (it has a picture on it, the stand-in box was drawn before its look was final)
    s = sub(s, "new THREE.Mesh(bx9, CM.web), new THREE.LineSegments(lg, CM.line)]", "new THREE.Mesh(bx9, CM.web), new THREE.Mesh(bx9, CM.web1), new THREE.LineSegments(lg, CM.line)]")
    # snow on the cracked glass: a fresh crack is clean and the snow gathers on it, up to what lies on everything round it (live, it came all at once, up to four seconds after the crash)
    s = sub(s, "mm.renderOrder = 3.12; mm.name = 'cxShatter'; CX.g.add(mm);", "mm.renderOrder = 3.12; mm.name = 'cxShatter'; if (window.__cxSnow) { var sn9 = window.__cxSnow.value, tn9 = performance.now(); if (!CX.web) sn9.y = 0; mm.onBeforeRender = function () { var n = performance.now(), d = Math.min(0.1, (n - tn9) / 1000), g = world && world.wx && world.wx.U ? world.wx.U.g.value.y : 0; tn9 = n; sn9.y += (g - sn9.y) * Math.min(1, d * 0.8); }; } CX.g.add(mm);")
    # the drops on the glass
    s = sub(s, "  /* one pane: where its glass is, laid out flat in meters", """  /** (STAGE 3) the brushes that paint water and snow on the glass, used once with nothing on it, so none is made when the first drop lands. Only those this course's weather can ever use: its whole plan is known before the start. 1 drying (every course), 2 rain, 4 snow */
  function wxCan(e) { var KD = TGKCore.WX.KIND, n9 = 1; if (e.plan.some(function (x) { var k = KD[x.kind]; return !k || k.rain > 0 || k.snow > 0; })) n9 |= 2; if (n9 & 2 && ((TGKCore.WX.BIO[e.biome] || {}).cold || e.plan.some(function (x) { return (KD[x.kind] || {}).snow > 0; }))) n9 |= 4; return n9; }
  function gwWarm(THREE, R, e) { var G = GWX, n9; if (!G || !R || !e) return; n9 = wxCan(e); n9 &= ~(G.wm | 0); if (!n9) return; G.wm |= n9; var old = R.getRenderTarget(), ac = R.autoClear, su = R.shadowMap.autoUpdate; R.autoClear = false; R.shadowMap.autoUpdate = false; if (!G.mWipe0) G.mWipe0 = gwDry(THREE, G);
    try { R.setRenderTarget(G.D); G.a.array.fill(0, 0, 4); G.a.needsUpdate = true; G.g.instanceCount = 1; G.qm.visible = true; G.sm.visible = false; [].concat(n9 & 1 ? G.mWipe0 : [], n9 & 2 ? [G.mWipe, G.mDrop] : [], n9 & 4 ? [G.mSnow, G.mSnowOff] : []).forEach(function (m) { G.qm.material = m; R.render(G.sc, G.cam); }); if (!G.sec) { G.sp.array.fill(0); G.sp.needsUpdate = true; } G.qm.visible = false; G.sm.visible = true; [].concat(n9 & 2 ? G.mSec : [], n9 & 4 ? G.mSecN : []).forEach(function (m) { G.sm.material = m; R.render(G.sc, G.cam); }); }
    finally { R.setRenderTarget(old); R.autoClear = ac; R.shadowMap.autoUpdate = su; } }
  function gwDry(THREE, G) { var q = G.mSnowOff.clone(); q.blendSrc = THREE.ZeroFactor; q.blendDst = THREE.OneFactor; q.blendSrcAlpha = THREE.ZeroFactor; q.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; return q; }
  /* one pane: where its glass is, laid out flat in meters""")
    s = sub(s, "full(G.mWipe0 || (G.mWipe0 = (function () { var q = G.mSnowOff.clone(); q.blendSrc = THREE.ZeroFactor; q.blendDst = THREE.OneFactor; q.blendSrcAlpha = THREE.ZeroFactor; q.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; return q; })()),", "full(G.mWipe0 || (G.mWipe0 = gwDry(THREE, G)),")
    s = sub(s, "wxReady: wxReady,", "wxReady: wxReady, gwWarm: gwWarm, wxCan: wxCan, wxDress: wxDress,")
    s = sub(s, "    try { tr = W.wxReady(THREE, world, qName, carObj); } catch (e) { }\n", "    try { tr = W.wxReady(THREE, world, qName, carObj); } catch (e) { } try { if (world.wx) { W.gwWarm(THREE, renderer, world.wx.e); if (full && window.__cxWarm && world.wx.U) { var sn9 = (W.wxCan(world.wx.e) & 4) !== 0; window.__cxWarm.forEach(function (o) { var u = o.material.userData; if (o.material.isMeshLambertMaterial && !u.cxSn) { u.wxDr = sn9 ? 0 : 1; u.cxSn = sn9 ? 1 : 0; } }); if (sn9) W.wxDress({ traverse: function (f) { window.__cxWarm.forEach(f); } }, window.__cxSnow || (window.__cxSnow = { value: new THREE.Vector4() })); } }       /* (where it cannot snow, the cracked glass has no snow layer) */ } catch (e) { window.__s3Err = String(e && e.stack || e); }\n" + ("    if (full && track && track.rally) try { TGKRallyDust(THREE, world, track, sim, view, 0, renderer, camera, qName, FX); TGKRallyTracks(THREE, world, track, C, sim, view, qName, glowGroundY); } catch (e) { window.__s3Err = String(e && e.stack || e); }       /* (STAGE 3: the tracks and the dust exist before the start, empty) */\n" if rally else ""))
    if rally:
        s = sub(s, "S.g.add(b.o); }\n    return b; }\n", "S.g.add(b.o); }\n    return b; }\n  if (!S.w0) { S.w0 = 1; S.W.forEach(function (q) { var b = block(q); if (!q.n) { b.g.setDrawRange(0, 0); b.o.visible = false; } }); }       /* (STAGE 3: the first piece of each wheel's track, empty) */\n")
    # the same course, car and picture quality as the race before
    s = sub(s, "  function loadThenRace(ev) {\n", "  /** (STAGE 3) what a loading screen got ready is written on the course itself: this car, this picture quality, this ghost car */\n  function run9() { return [carObj && carObj.group.uuid, qName, ghostCar && ghostCar.group.uuid].join(); }\n  function loadThenRace(ev) {\n")
    s = sub(s, "ts9 = performance.now(); try { warmScenery(); } catch (e3) { } LD9.wa", "ts9 = performance.now(); same9 = !!world && !window.__noRun9 && world._run9 === run9(); if (!same9) try { warmScenery(); } catch (e3) { } LD9.wa")
    s = sub(s, "done = false, lastF = t0, slow = 0;\n    try { var lg = $('lsLogo')", "done = false, lastF = t0, slow = 0, same9 = false;\n    try { var lg = $('lsLogo')")
    s = sub(s, "if ((el >= 350 && nFr >= 8 && rfOk && s9ok)", "if ((el >= (same9 ? 60 : 350) && nFr >= (same9 ? 4 : 8) && rfOk && s9ok)")
    s = sub(s, "try { startRace(ev); } catch (eAg) { } t0 = performance.now();", "try { startRace(ev); } catch (eAg) { } same9 = false; t0 = performance.now();")
    s = sub(s, "function finish() { if (done) return; done = true;", "function finish() { if (done) return; done = true; if (world) world._run9 = run9();")
    # the same ghost as the race before is already dressed, painted and on the graphics chip
    s = sub(s, "  function setupGhost() {\n", """  /** (STAGE 3) everything the ghost's look is made of */
  function ghostKey(run) { return JSON.stringify([!!run.par, run.hex, run.car, run.garage, run.name, run.who, !!carEnv, !!window.__noGhost13]); }
  function setupGhost() {\n""")
    s = sub(s, "    paintGhost(run); try { if (carEnv) envCar(ghostCar); } catch (e) { }", "    var gk9 = ghostKey(run), gs9 = !window.__noRun9 && ghostCar._k9 === gk9; if (gs9) { ghostExhOff(); ghostExh = makeOtherExh(ghostCar, 0.6); } else { ghostCar._k9 = gk9; paintGhost(run); try { if (carEnv) envCar(ghostCar); } catch (e) { } }")
    s = sub(s, "ghostCar.group.visible = true; try { warmGhost(); } catch (e) { }", "ghostCar.group.visible = true; if (!gs9) try { warmGhost(); } catch (e) { }")
    open(f, 'w', encoding='utf-8', newline='').write(s); print(f, 'ok')
