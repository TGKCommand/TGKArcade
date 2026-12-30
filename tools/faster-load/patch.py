#!/usr/bin/env python3
"""Race start: all shaders handed over at once; the car's shadow from a light copy of the car. LOOKS THE SAME. python3 -B tools/faster-load/patch.py"""
A = r"""  /** every shader of the race handed to the graphics chip at once, then a wait without standing still. Asking for each one's answer in turn, as three.js does, had them made one after the other. Without the chip's help for this, the old way */
  function shadersAll(done) {
    var gl = renderer.getContext(), PX = null, P = renderer.info.programs, push = P.push, N = [], stop = {}, t0 = performance.now(), nr = window.__noRender, fin = function () { window.__noRender = nr; window.__shAll = [N.length, Math.round(performance.now() - t0)]; try { renderer.compile(scene, camera); } catch (e2) { } done(); };
    try { PX = gl.getExtension('KHR_parallel_shader_compile'); } catch (e) { } if (window.__shTest) PX = { COMPLETION_STATUS_KHR: gl.LINK_STATUS }; if (!PX || /[?&]noshf\b/.test(location.search)) return fin();
    try { P.push = function (p) { var u = p.getUniforms; N.push(p); p.getUniforms = function () { throw stop; }; p._u9 = u; return push.call(P, p); }; var sc = Object.create(scene); sc.traverse = function (f) { scene.traverse(function (o) { if (!o.material) return; if (Array.isArray(o.material)) o.material.forEach(function (m) { var w = Object.create(o); w.material = m; try { f(w); } catch (e) { if (e !== stop) throw e; } }); else try { f(o); } catch (e) { if (e !== stop) throw e; } }); }; renderer.compile(sc, camera); }
    catch (e) { window.__shErr = String(e && e.stack || e); } finally { delete P.push; N.forEach(function (p) { p.getUniforms = p._u9; }); }
    window.__noRender = true;       /* (nothing is drawn behind the cover meanwhile: a drawing would wait for each shader again) */
    (function look() { var ok = true; try { ok = N.every(function (p) { return gl.getProgramParameter(p.program, PX.COMPLETION_STATUS_KHR); }); } catch (e) { } if (ok || performance.now() - t0 > 6000) fin(); else setTimeout(look, 12); })();
  }
"""
S = r"""      if (!FULLSH) { var c9 = s9Thin(P, null, n, 0.028, S.pc.filter(function (q9) { return q9.p === pi9; })), g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(c9.V, 3)); g2.setIndex(new THREE.BufferAttribute(c9.I, 1)); g2._s9 = null; S.P.push(s9Piece(g2, sd)); SAME9.light = (SAME9.light || []).concat([[n / 3, c9.I.length / 3]]); return; }
"""
T = r"""  /* A LIGHT COPY FOR THE SHADOW. One dot of the shadow picture is 4.4 cm on the car, yet the full car and its wheels (about 250,000 triangles) were drawn into it for every picture. Corners closer than 2.8 cm become one in the copy, which the shadow
     cannot show. The car and the wheels you see are not touched. ?fullsh=1: the full ones. R: pieces { a, n } whose places in the list are updated */
  var FULLSH = /[?&]fullsh=1\b/.test(location.search);
  function s9Thin(P, ix, n, cell, R) { var CL = new Map(), cs = 1 / cell, ids = new Int32Array(n), c = 0, X = [], Y = [], Z = [], N = [], i, j; for (i = 0; i < n; i++) { j = (ix ? ix[i] : i) * 3; var x = P[j], y = P[j + 1], z = P[j + 2], k = (Math.floor(x * cs) + 2048) * 16777216 + (Math.floor(y * cs) + 2048) * 4096 + (Math.floor(z * cs) + 2048), id = CL.get(k); if (id === undefined) { id = c++; CL.set(k, id); X.push(0); Y.push(0); Z.push(0); N.push(0); } ids[i] = id; X[id] += x; Y[id] += y; Z[id] += z; N[id]++; }
    var I = [], V = new Float32Array(c * 3); for (i = 0; i < c; i++) { V[i * 3] = X[i] / N[i]; V[i * 3 + 1] = Y[i] / N[i]; V[i * 3 + 2] = Z[i] / N[i]; }
    (R || [{ a: 0, n: n }]).forEach(function (q) { var a0 = I.length, T = new Set(), t; for (t = q.a; t < q.a + q.n; t += 3) { var a = ids[t], b = ids[t + 1], d = ids[t + 2]; if (a === b || b === d || a === d) continue; var lo = Math.min(a, b, d), hi = Math.max(a, b, d), kt = (lo * c + hi) * c + (a + b + d - lo - hi); if (kt < 9e15) { if (T.has(kt)) continue; T.add(kt); } I.push(a, b, d); } q.a = a0; q.n = I.length - a0; });
    return { V: V, I: c > 65535 ? new Uint32Array(I) : new Uint16Array(I) }; }
  /** the heavy pieces that are drawn into the shadow by themselves (the wheels): their light copies. Made behind the loading screen or in the menu, never while driving */
  function s9Heavy(c) { var H = c._h9; if (H && H.t > SAME9.tick - 90) return H; if (!H || state !== 'racing' || SAME9.now || sim.phase === 'countdown') { H = c._h9 = { t: SAME9.tick, L: [] }; [c.body].concat(c.holders || [], c.wheels || []).forEach(function (h) { h.traverse(function (o) { var g = o.geometry, p = g && g.attributes && g.attributes.position; if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !p || Array.isArray(o.material) || p.isInterleavedBufferAttribute || p.itemSize !== 3 || g.morphAttributes && g.morphAttributes.position || g.drawRange.count !== Infinity || (g.index || p).count < 3000 || o._s9p || o.material.alphaTest || H.L.indexOf(o) >= 0) return; H.L.push(o); }); }); } else H.t = SAME9.tick; return H; }
  function s9Light(o) { var g = o.geometry, v = g.attributes.position.version + '|' + (g.index ? g.index.version : 0), l = g._lt9; if (l && l.v === v) return l.g; if (state === 'racing' && sim.phase !== 'countdown') return null; var ix = g.index, c = s9Thin(g.attributes.position.array, ix && ix.array, (ix || g.attributes.position).count, 0.028, null), n = new THREE.BufferGeometry(); if (l) l.g.dispose(); n.setAttribute('position', new THREE.BufferAttribute(c.V, 3)); n.setIndex(new THREE.BufferAttribute(c.I, 1)); n._s9 = null; n.boundingSphere = (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere)).clone(); n.boundingSphere.radius += 0.02; g._lt9 = { v: v, g: n }; g.addEventListener('dispose', function () { if (g._lt9) { g._lt9.g.dispose(); g._lt9 = null; } }); SAME9.light = (SAME9.light || []).concat([[(ix || g.attributes.position).count / 3, c.I.length / 3]]); return n; }
"""
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    def r(a, b, n=1):
        global s
        assert s.count(a) == n, (p, s.count(a), a[:90]); s = s.replace(a, b)
    r("  function loadThenRace(ev) {", A + "  function loadThenRace(ev) {")
    r("farShade(); try { renderer.compile(scene, camera); } catch (e2) { } try { warmScenery(); } catch (e3) { }", "farShade(); shadersAll(function () { if (done) return; try { warmScenery(); } catch (e3) { }")
    r("    t0 = performance.now(); lastF = t0; nFr = 0; requestAnimationFrame(tick); }); });", "    t0 = performance.now(); lastF = t0; nFr = 0; requestAnimationFrame(tick); }); }); });")
    r("(el >= 1100 && nFr >= 8 && rfOk && s9ok)", "(el >= 350 && nFr >= 8 && rfOk && s9ok)"); r("Math.max(el / 1300, nFr / 10)", "Math.max(el / 700, nFr / 10)")
    r("  function s9Car(c) {", T + "  function s9Car(c) {")
    r("try { return s0.call(this, li, sc, cam); } finally { U.forEach(", "var H9 = []; if (SAME9.on && !FULLSH && li.length) SAME9.C.forEach(function (c) { try { s9Heavy(c).L.forEach(function (o) { if (!o.castShadow || o._h9g) return; var l = s9Light(o); if (l) { o._h9g = o.geometry; o.geometry = l; H9.push(o); } }); } catch (eH) { SAME9.err = String(eH && eH.stack || eH); } }); window.__same9 = SAME9; try { return s0.call(this, li, sc, cam); } finally { H9.forEach(function (o) { o.geometry = o._h9g; o._h9g = null; }); U.forEach(")
    r("      var at = new THREE.BufferAttribute(P, 3), w = s9Weld([at], n)", S + "      var at = new THREE.BufferAttribute(P, 3), w = s9Weld([at], n)")
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
