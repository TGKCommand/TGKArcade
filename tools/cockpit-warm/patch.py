#!/usr/bin/env python3
"""Switching between the cockpit and the outside without a freeze, and a lighter cockpit. LOOKS THE SAME. python3 -B tools/cockpit-warm/patch.py"""
W = r"""  /* THE OTHER VIEW'S SHADERS. From the driver's seat the car's body is cut away behind the windshield, and a cut material needs its own shader: about twenty of them used to be made in the one frame in which the camera was switched,
     a freeze of up to seconds. They are handed to the graphics chip here, at the end of the loading screen, without waiting for its answer: it makes them while the lights are red. Nothing is drawn, and the view is put back before the next picture. */
  function warmOtherView() {
    if (window.__noWarm || !carObj || !world || !renderer || rv || crowd) return; var on = camId() === 'cockpit', k = -1, i, cm0 = camMode; for (i = 0; i < CAMS.length; i++) if (CAMS[i].id === (on ? 'chase' : 'cockpit')) k = i; if (k < 0) return;
    var c0 = Object.assign({}, cam), h0 = Object.assign({}, HEAD, { kp: HEAD.kp.slice() }), p0 = camera.position.clone(), q0 = camera.quaternion.clone(), f0 = camera.fov, P = renderer.info.programs, push = P.push, N = [], stop = {}, rt = null, junk = [], sm = renderer.shadowMap.autoUpdate, su = renderer.shadowMap.needsUpdate, t0 = performance.now(), vs = [], ck0 = carObj.cockpit, CM = on && ck0 && ck0.userData.clipMats ? ck0.userData.clipMats.slice() : null;
    try {
      camMode = k; updateCamera(0.0001, view); var ck = cockpitRig(); if (!on) CM = ck && ck.userData.clipMats; if (!CM || !CM.length) return;
      /* three.js takes the number of cuts from the last thing it drew: so one point with the same cuts goes through it first, with the graphics chip left out, because asking it anything would mean waiting for it */
      var gl = renderer.getContext(), last = function (mat, o1, s1) { o1.material = mat; P.push = function (p) { p.getUniforms = function () { return { seq: [], map: {}, setValue: function () { }, setOptional: function () { } }; }; p.getAttributes = function () { return {}; }; return push.call(P, p); }; gl.useProgram = gl.drawArrays = gl.drawElements = function () { }; try { renderer.setRenderTarget(rt); renderer.render(s1, camera); } finally { delete P.push; delete gl.useProgram; delete gl.drawArrays; delete gl.drawElements; renderer.setRenderTarget(null); } };
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); var m = new THREE.MeshBasicMaterial(); if (!on) { m.clippingPlanes = CM[0].clippingPlanes; m.clipIntersection = CM[0].clipIntersection; } var o1 = new THREE.Mesh(g, m), s1 = new THREE.Scene(); o1.frustumCulled = false; s1.add(o1); junk.push(g, m); rt = new THREE.WebGLRenderTarget(1, 1); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; last(m, o1, s1);
      var L = [], seen = []; carObj.body.traverse(function (o) { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (q) { if (q && CM.indexOf(q) >= 0 && seen.indexOf(q) < 0) { seen.push(q); L.push({ o: o, m: q }); } }); });
      var hold = function () { P.push = function (p) { var u = p.getUniforms; N.push(p); p.getUniforms = function () { throw stop; }; p._u9 = u; return push.call(P, p); }; }; hold();
      var sc = Object.create(scene); sc.traverse = function (f) { L.forEach(function (q) { var w = Object.create(q.o); w.material = q.m; try { f(w); } catch (e) { if (e !== stop) throw e; } }); }; var tc = performance.now(); renderer.compile(sc, camera);
      var lk = !on && carObj.cockLiner && carObj.cockLiner.children[0]; if (lk) { var m2 = new THREE.MeshBasicMaterial(); junk.push(m2); last(m2, o1, s1); hold(); L = [{ o: lk, m: lk.material }]; renderer.compile(sc, camera); }
      window.__ovT = [Math.round(tc - t0), Math.round(performance.now() - tc)];
    } catch (e) { window.__ovErr = String(e && e.stack || e); }
    finally { delete P.push; N.forEach(function (p) { p.getUniforms = p._u9; }); renderer.setRenderTarget(null); junk.forEach(function (j) { j.dispose(); }); if (rt) rt.dispose(); camMode = cm0; try { updateCamera(0.0001, view); } catch (e2) { } for (i in cam) if (!(i in c0)) delete cam[i]; Object.assign(cam, c0); Object.assign(HEAD, h0); camera.position.copy(p0); camera.quaternion.copy(q0); camera.fov = f0; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); renderer.shadowMap.autoUpdate = sm; renderer.shadowMap.needsUpdate = su; }
    window.__ov = { n: N.length, ms: Math.round(performance.now() - t0) };
  }
"""
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    def r(a, b, n=1):
        global s
        assert s.count(a) == n, (p, s.count(a), a[:90]); s = s.replace(a, b)
    r("  function warmScenery() {", W + "  function warmScenery() {")
    r("function finish() { if (done) return; done = true;", "function finish() { if (done) return; done = true; warmOtherView();")
    # the copy of the last picture is only for drops on the glass: none, no copy
    r("|| !X.inside || !GWX || GWX.low) return; if (++X.sn % 2) return;", "|| !X.inside || !GWX || GWX.low) return; if (!X.dryT) X.wetE = 1; if (!X.wetE || X.dryT > 15) return; if (++X.sn % 2) return;")
    # one mirror every other picture: at 60 and more a second nobody sees the difference, and each one draws the world again
    r("else if (seen.length) { if (seen.length === 1 || low) { if (MIR.n % 2) return; }", "else if (seen.length) { if (MIR.n % 2) return;")
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
