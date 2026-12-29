#!/usr/bin/env python3
"""SNOW DAY LOOKS (Jon, 29 Dec 2026, a photo of his phone: "Does this look right"). Drawing only. index.html: python3 -B tools/snow-fix/patch.py; the Rally build calls dress() after the weather look.
1. the soft shade under trees and rocks fades in fog like the ground it lies on (it hung in the white as dark smudges)  2. tread the size of real tread, softer  3. the mountains go into the same air as the sky"""
import pathlib
def dress(p):
    def one(a, b):
        nonlocal p
        if b in p: return
        assert p.count(a) == 1, (p.count(a), a[:120]); p = p.replace(a, b, 1)
    # 1
    one("new THREE.ShaderMaterial({ uniforms: { map: { value: shadeAtlas(THREE) }, k: { value: strength } }, transparent: true,", "new THREE.ShaderMaterial({ fog: true, uniforms: { map: { value: shadeAtlas(THREE) }, k: { value: strength }, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2000 } }, transparent: true,")
    one("vertexShader: 'varying vec2 vUv; void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); float h = fract(", "vertexShader: 'varying vec2 vUv; varying float vFz; void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); float h = fract(")
    one("vec4 mv = modelViewMatrix * w; float L = length(mv.xyz); mv.xyz *= max(0.0, L - 0.6)", "vec4 mv = modelViewMatrix * w; vFz = -mv.z; float L = length(mv.xyz); mv.xyz *= max(0.0, L - 0.6)")
    one("fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 vUv; void main(){ float d = 1.0 - texture2D(map, vUv).r; gl_FragColor = vec4(vec3(1.0 - clamp(d * k * 1.9, 0.0, 0.4)), 1.0); }'",
        "fragmentShader: 'uniform sampler2D map; uniform float k; uniform float fogNear; uniform float fogFar; varying vec2 vUv; varying float vFz; void main(){ float d = 1.0 - texture2D(map, vUv).r, th = 1.0 - smoothstep(270.0, 520.0, fogFar), fg = mix(smoothstep(fogNear, fogFar, vFz), 1.0 - exp(-2.9 * vFz / fogFar), th); gl_FragColor = vec4(vec3(1.0 - clamp(d * k * 1.9, 0.0, 0.4) * (1.0 - 0.45 * th) * (1.0 - fg) * (1.0 - fg * th)), 1.0); }'")
    # 2: ribs and blocks of 3 to 4 cm, and the pattern melts away before its pieces get smaller than a dot on the screen
    one("rib = smoothstep(0.10, 0.24, abs(fract(a * 3.4 + 0.5) - 0.5)), sip = smoothstep(0.08, 0.20, abs(fract(b * 8.0 + abs(a) * 1.5) - 0.5)), tread = mix(0.62, rib * sip, near);", "px9 = max(fwidth(a) * 5.2, fwidth(b) * 26.0), rib = smoothstep(0.08, 0.26, abs(fract(a * 5.2 + 0.5) - 0.5)), sip = smoothstep(0.06, 0.28, abs(fract(b * 26.0 + abs(a) * 2.6 + floor(a * 5.2 + 0.5) * 0.37) - 0.5)), tread = mix(0.66, rib * (0.35 + 0.65 * sip), near * (1.0 - smoothstep(0.22, 0.60, px9)));")
    one("vec3 pack = mix(vec3(0.40, 0.455, 0.53), vec3(0.62, 0.685, 0.76), tread)", "vec3 pack = mix(vec3(0.50, 0.545, 0.60), vec3(0.70, 0.745, 0.795), tread)")
    one("polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });\n    m.onBeforeCompile = function (sh) { sh.uniforms.uNow = U.uNow;", "polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.extensions = { derivatives: true };\n    m.onBeforeCompile = function (sh) { sh.uniforms.uNow = U.uNow;")
    one("return 'wxTracks1';", "return 'wxTracks2';")
    # off the road there is no asphalt under the snow: the track is packed snow, never black
    one("mu > 0) wt = 0; if (S.ice > 0.3", "mu > 0) wt = 0; if (off && S.snow > 1) sn = Math.max(sn, 0.66); if (S.ice > 0.3")
    # wheels in snow raise snow, not brown dust
    if 'var SF = SURF_FX[o.kind] || SURF_FX[0], loose' in p or 'SNOW_FX9' in p:       # (Rally raises its own dust and snow)
        one("var SF = SURF_FX[o.kind] || SURF_FX[0], loose = o.kind >= 10 && o.kind !== 13,", "var SF = SURF_FX[o.kind] || SURF_FX[0], loose = o.kind >= 10 && o.kind !== 13; if (loose && !(track && track.rw) && ((track && track.look === 'alps') || (window.__bioX && window.__bioX.snow && window.__bioX.snow() > 0.35))) SF = SNOW_FX9; var")
        one("  var SURF_FX = {", "  var SNOW_FX9 = [[0.90, 0.93, 0.97], 0.9, 1.15, 1.0, [0.86, 0.90, 0.95], 0.40];\n  var SURF_FX = {")
    one("Smoke.prototype.emit = function (x, y, z, cvx, cvz, amt, kind, tint) {\n", "Smoke.prototype.emit = function (x, y, z, cvx, cvz, amt, kind, tint) {\n    if ((kind === true || kind === 'dust') && !tint && window.__bioX && window.__bioX.snow && window.__bioX.snow() > 0.35) { kind = 'smoke'; tint = [0.88, 0.91, 0.95]; }\n")
    # 3
    i = p.index("float D = length(vD); vec3 d = vD / D;"); j = p.index("gl_FragColor = vec4(", i); e = p.index("; ", j) + 2
    if 'skVeil > 0.001' not in p[i:e + 90]: p = p[:e] + "if (skVeil > 0.001) gl_FragColor.rgb = mix(gl_FragColor.rgb, skFog * (1.0 + 0.10 * smoothstep(0.1, 0.9, d.y)), 1.0 - exp(-skVeil / (max(d.y, 0.0) + 0.045))); " + p[e:]; a = "uniform float uHz; uniform float uTr;\\n' + SKY3_GLSL"; assert p.count(a) == 1; p = p.replace(a, "uniform float uHz; uniform float uTr; uniform float skVeil;\\n' + SKY3_GLSL")
    return p
if __name__ == '__main__':
    I = pathlib.Path(__file__).resolve().parents[2] / 'index.html'; a = I.read_text(encoding='utf-8'); b = dress(a); I.write_text(b, encoding='utf-8'); print('index.html', len(a), '->', len(b))
