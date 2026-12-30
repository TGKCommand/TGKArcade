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
S = r"""      /* A LIGHT COPY FOR THE SHADOW. One dot of the shadow picture is 4.4 cm on the car; the full car (about 260,000 triangles) was drawn into it for every picture. Corners closer than 2 cm become one here, which the shadow picture cannot show. The car itself is not touched. ?fullsh=1: the full one */
      if (!/[?&]fullsh=1\b/.test(location.search)) { var CL = new Map(), cs9 = 1 / 0.02, ids = new Int32Array(n), cn = 0, sx = [], sy = [], sz = [], sn = []; for (i = 0; i < n; i++) { var x9 = P[i * 3], y9 = P[i * 3 + 1], z9 = P[i * 3 + 2], ke = (Math.floor(x9 * cs9) + 2048) * 16777216 + (Math.floor(y9 * cs9) + 2048) * 4096 + (Math.floor(z9 * cs9) + 2048), id = CL.get(ke); if (id === undefined) { id = cn++; CL.set(ke, id); sx.push(0); sy.push(0); sz.push(0); sn.push(0); } ids[i] = id; sx[id] += x9; sy[id] += y9; sz[id] += z9; sn[id]++; }
        var I2 = [], V2 = new Float32Array(cn * 3); for (i = 0; i < cn; i++) { V2[i * 3] = sx[i] / sn[i]; V2[i * 3 + 1] = sy[i] / sn[i]; V2[i * 3 + 2] = sz[i] / sn[i]; } S.pc.forEach(function (q9) { if (q9.p !== pi9) return; var a0 = I2.length, T9 = new Set(), t; for (t = q9.a; t < q9.a + q9.n; t += 3) { var a = ids[t], b9 = ids[t + 1], c9 = ids[t + 2]; if (a === b9 || b9 === c9 || a === c9) continue; var lo = Math.min(a, b9, c9), hi = Math.max(a, b9, c9), kt = (lo * cn + hi) * 2097152 + (a + b9 + c9 - lo - hi); if (kt < 9e15) { if (T9.has(kt)) continue; T9.add(kt); } I2.push(a, b9, c9); } q9.a = a0; q9.n = I2.length - a0; });
        var g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(V2, 3)); g2.setIndex(new THREE.BufferAttribute(cn > 65535 ? new Uint32Array(I2) : new Uint16Array(I2), 1)); g2._s9 = null; S.P.push(s9Piece(g2, sd)); SAME9.light = [n / 3, I2.length / 3]; return; }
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
    r("      var at = new THREE.BufferAttribute(P, 3), w = s9Weld([at], n)", S + "      var at = new THREE.BufferAttribute(P, 3), w = s9Weld([at], n)")
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
