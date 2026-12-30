"""Less work per picture, the same picture (2026-12-29 evening), index.html and rally.html. Run from the repo root; safe to run twice.
1. The suspension arm table is kept per wheel position; two wheels at slightly different widths threw each other's table away every frame.
2. Matrix and vector values sent to the graphics chip are compared in small typed arrays, so three.js no longer makes thousands of throwaway numbers per frame. Same values reach the chip.
3. ?perf=1 no longer disturbs what it measures: the eight extra drawings are done once, while the car waits at the start (?perf=2: every 150 frames, as before)."""
FU = r'''
  /* 3. (tools/smooth-frames) values for the graphics chip: compared and kept as plain 32-bit numbers. three.js compares them as boxed numbers, which on a phone fills the memory with rubbish that has to be cleared away while you drive */
  function fastU(p) { p._fu9 = true; var L = p.getUniforms().seq, i, u, M4 = null, M3 = null, V3 = null, t16 = new Float32Array(16), t9 = new Float32Array(9); 
    for (i = 0; i < L.length; i++) { u = L[i]; if (u.seq || !u.setValue) continue; if (u.id === 'modelViewMatrix' || u.id === 'projectionMatrix') M4 = u.setValue; else if (u.id === 'normalMatrix') M3 = u.setValue; else if (u.id === 'diffuse' || u.id === 'cameraPosition') V3 = u.setValue; }
    function m4(gl, v) { var e = v.elements || v, n = this._f9, k; t16.set(e); for (k = 0; k < 16; k++) if (n[k] !== t16[k]) { n.set(t16); gl.uniformMatrix4fv(this.addr, false, n); return; } }
    function m3(gl, v) { var e = v.elements || v, n = this._f9, k; t9.set(e); for (k = 0; k < 9; k++) if (n[k] !== t9[k]) { n.set(t9); gl.uniformMatrix3fv(this.addr, false, n); return; } }
    function v3(gl, v) { var n = this._f9; if (v.isColor) { t9[0] = v.r; t9[1] = v.g; t9[2] = v.b; } else if (v.isVector3) { t9[0] = v.x; t9[1] = v.y; t9[2] = v.z; } else { n[0] = NaN; this._s9.call(this, gl, v); return; } if (n[0] !== t9[0] || n[1] !== t9[1] || n[2] !== t9[2]) { n[0] = t9[0]; n[1] = t9[1]; n[2] = t9[2]; this.cache[0] = NaN; gl.uniform3f(this.addr, n[0], n[1], n[2]); } }
    (function walk(S) { for (var i = 0; i < S.length; i++) { var u = S[i], n; if (u.seq) { walk(u.seq); continue; } n = !u.setValue ? null : M4 && u.setValue === M4 ? [m4, 16] : M3 && u.setValue === M3 ? [m3, 9] : V3 && u.setValue === V3 ? [v3, 3] : null; if (n) { u._f9 = new Float32Array(n[1]).fill(NaN); u._s9 = u.setValue; u.setValue = n[0]; } } })(L); }
  function fastAll(r) { var P = r.info.programs, i; if (P) for (i = 0; i < P.length; i++) if (P[i]._fu9 !== true) { try { fastU(P[i]); } catch (e) { P[i]._fu9 = true; } } }
'''
for f in ('index.html', 'rally.html'):
    s = open(f, encoding='utf-8', newline='').read()
    if '(tools/smooth-frames)' in s: print(f, 'same'); continue
    def one(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:90]); s = s.replace(a, b)
    one("  var R0 = T.WebGLRenderer; T.WebGLRenderer = function (o) {", FU.lstrip('\n') + "  var FU9 = !/[?&]fastu=0\\b/.test(location.search), R0 = T.WebGLRenderer; T.WebGLRenderer = function (o) {")
    one("F++; return r.call(this, s, c); };", "F++; r.call(this, s, c); if (FU9) fastAll(this); };")
    one("T = S[K], a, i, n = 45; if (!T || Math.abs(T.hx - hx) > 0.03) {", "TL = S[K] || (S[K] = []), T = null, a, i, n = 45; for (i = 0; i < TL.length; i++) if (Math.abs(TL[i].hx - hx) <= 0.03) { T = TL[i]; break; } if (!T) {")
    one("T = S[K] = { hx: hx, v: [] };", "T = { hx: hx, v: [] }; if (TL.length > 5) TL.shift(); TL.push(T);")
    one("if (++PERF.fr % 150 === 90) {", "if (++PERF.fr % 150 === 90 && /[?&]perf=2/.test(location.search) || PERF.fr === 12 && sim.phase !== 'racing') {")
    one("var PERF = { on: /[?&]perf=1/", "var PERF = { on: /[?&]perf=[12]/")
    open(f, 'w', encoding='utf-8', newline='').write(s); print(f, 'changed')
