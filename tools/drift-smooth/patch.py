"""Drift on a slow graphics chip (Jon's PC, AMD 740M: 28 pictures a second standing still, 21 in the smoke of a slide, and six seconds of stutter under the start lights). LOOKS ONLY.
1. a puff of smoke is drawn only as wide as its visible part (it wears away from its edge as it ages). The same picture.
2. the cockpit's shaders are finished behind the loading screen (5 s at most) instead of during the countdown."""
import io
for fn in ('index.html', 'rally.html'):
    t = io.open(fn, encoding='utf8', newline='').read()
    for a, b in [
     ("gl_PointSize = min(uMaxPx, px); vA = aAlpha * uDim * smoothstep(0.4, 2.2, d) * min(1.0, uMaxPx / max(px, 1.0)); vC = aColor; vR = vec2(cos(aRot), sin(aRot)); vP = aPf;",
      "vRf = 1.0 - 0.22 * clamp(aPf.x, 0.0, 1.0); gl_PointSize = min(uMaxPx, px) * vRf; vA = aAlpha * uDim * smoothstep(0.4, 2.2, d) * min(1.0, uMaxPx / max(px, 1.0)); if (vA < 0.004) gl_Position = vec4(9.0, 9.0, 9.0, 1.0); vC = aColor; vR = vec2(cos(aRot), sin(aRot)); vP = aPf;"),
     ("uniform float uDim; varying float vA; varying vec3 vC; varying vec2 vR; varying vec2 vP; varying float vCe;' +\n        'void main(){ vec4 mv", "uniform float uDim; varying float vA; varying vec3 vC; varying vec2 vR; varying vec2 vP; varying float vCe; varying float vRf;' +\n        'void main(){ vec4 mv"),
     ("varying vec2 vP; varying float vCe; ' + PUFF_FS + ' void main(){ vec4 s = tgkPuff(uMap, gl_PointCoord, vR,", "varying vec2 vP; varying float vCe; varying float vRf; ' + PUFF_FS + ' void main(){ vec4 s = tgkPuff(uMap, 0.5 + (gl_PointCoord - 0.5) * vRf, vR,"),
     ("    window.__ov = { n: N.length, ms: Math.round(performance.now() - t0) };\n", "    window.__ov = { n: N.length, ms: Math.round(performance.now() - t0) }; warmOtherView.N = N;\n"),
     ("LD9.all = performance.now() - LD9.t0; fill.style.width = '100%'; step.textContent = 'Ready'; setTimeout(function () { scr.classList.remove('on'); loadHold = false; lastTs = performance.now(); accum = 0; }, 180); }",
      "var N9 = warmOtherView.N || []; warmOtherView.N = null; (function w9() { var gl9 = renderer.getContext(), left = 0; if (shPar() && performance.now() - to9 < 5000) try { N9.forEach(function (p) { if (!p._ok9 && !(p._ok9 = !!gl9.getProgramParameter(p.program, shPar().COMPLETION_STATUS_KHR))) left++; }); } catch (e9) { } if (left && scr.classList.contains('on')) { setTimeout(w9, 30); return; } LD9.ov = performance.now() - to9; LD9.all = performance.now() - LD9.t0; fill.style.width = '100%'; step.textContent = 'Ready'; setTimeout(function () { scr.classList.remove('on'); loadHold = false; lastTs = performance.now(); accum = 0; }, 180); })(); }"),
    ]:
        assert t.count(a) == 1, (fn, t.count(a), a[:90]); t = t.replace(a, b)
    io.open(fn, 'w', encoding='utf8', newline='').write(t)
