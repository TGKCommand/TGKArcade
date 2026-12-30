#!/usr/bin/env python3
"""STAGE B, STEP 1: LIGHT ADDS UP AS LIGHT (Jon's brief of 30 Dec 2026, 11:16). Looks only: nothing here is read by the driving code, and rally.html is not changed.
  python3 -B tools/light/stage_b1.py      builds staff-light.html (Arcade, Realistic, Drift, garage) and staff-rally-light.html, and assets/world/world-light.js. The live files are only read
The whole game gets it from one place: the four kinds of lit material of three.js. Only what was tuned by eye on top of them is named below.
The game lights with colors as they are shown on a screen. Adding two lights that way counts the weaker one far too much: shade turns gray, reflections turn milky. Here every color and light is turned into real light where it meets a surface, added there, and turned back at the end, before the film curve the game already has.
One light alone looks exactly as before; only the way lights ADD changes. So sky, fog, smoke, HUD and every finished material keep their colors.
?light=old draws the page as it is live (the helpers do nothing then), from the same file.
bcC: a color to light. bcS: a strength that was tuned by eye, to light. bcE: light back to a color. bcP(old, new): a number that has a proper value once light is light."""
import pathlib, re
R = pathlib.Path(__file__).resolve().parents[2]
def one(s, a, b, n=1):
    assert s.count(a) == n, (s.count(a), a[:90]); return s.replace(a, b)
HEAD = r"""<script>/* (STAGE B, STEP 1, STAFF PREVIEW, LOOKS ONLY) light adds up as light. tools/light/stage_b1.py */
(function (T) { if (!T || !T.ShaderChunk) return; var old = /[?&]light=old\b/.test(location.search), ex = +(/[?&]bcx=([\d.]+)/.exec(location.search) || [])[1] || 1.22, K = T.ShaderChunk, bad = [];
  function put(o, k, a, b, n) { var c = o[k].split(a).length - 1; if (c !== (n || 1)) { bad.push(k + ' ' + c + ' ' + a.slice(0, 40)); return; } o[k] = o[k].split(a).join(b); }
  K.common += old ? '\nvec3 bcC(vec3 c) { return c; }\nfloat bcS(float v) { return v; }\nvec3 bcE(vec3 c) { return c; }\nfloat bcP(float a, float b) { return a; }\n'
    : '\nvec3 bcC(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }\nfloat bcS(float v) { return pow(max(v, 0.0), 2.2); }\nvec3 bcE(vec3 c) { return pow(max(c, vec3(0.0)), vec3(0.4545454)); }\nfloat bcP(float a, float b) { return b; }\n';
  window.TGKLight = { on: !old, bad: bad, ex: ex }; if (old) return;
  /* the lights */
  put(K, 'lights_pars_begin', 'vec3 irradiance = ambientLightColor;', 'vec3 irradiance = bcC(ambientLightColor);'); put(K, 'lights_pars_begin', 'directLight.color = directionalLight.color;', 'directLight.color = bcC(directionalLight.color);'); put(K, 'lights_pars_begin', 'directLight.color = pointLight.color;', 'directLight.color = bcC(pointLight.color);'); put(K, 'lights_pars_begin', 'directLight.color = spotLight.color;', 'directLight.color = bcC(spotLight.color);'); put(K, 'lights_pars_begin', 'mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight )', 'mix( bcC(hemiLight.groundColor), bcC(hemiLight.skyColor), hemiDiffuseWeight )');
  put(K, 'envmap_physical_pars_fragment', 'return PI * envMapColor.rgb * envMapIntensity;', 'return PI * bcC(envMapColor.rgb * envMapIntensity);'); put(K, 'envmap_physical_pars_fragment', 'return envMapColor.rgb * envMapIntensity;', 'return bcC(envMapColor.rgb * envMapIntensity) * mix(1.0, 0.3, roughness);');       /* (rough things sit among other things: they see only part of the sky) */
  /* the surface: its color and what it gives off, just before the light falls on it */
  var S = 'diffuseColor.rgb = bcC(diffuseColor.rgb); totalEmissiveRadiance = bcC(totalEmissiveRadiance);\n'; K.lights_physical_fragment = S + K.lights_physical_fragment; K.lights_phong_fragment = S + K.lights_phong_fragment; put(K, 'lights_phong_fragment', 'material.specularColor = specular;', 'material.specularColor = bcC(specular);');
  put(T.ShaderLib.lambert, 'fragmentShader', '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#include <bc_lambert>'); K.bc_lambert = S;
  /* and back, before the same film curve as ever */
  ['lambert', 'phong', 'standard', 'physical'].forEach(function (k) { var L = T.ShaderLib[k]; if (L && L.fragmentShader.indexOf('#include <bc_out>') < 0) put(L, 'fragmentShader', '#include <tonemapping_fragment>', '#include <bc_out>\n#include <tonemapping_fragment>'); }); K.bc_out = 'gl_FragColor.rgb = bcE(gl_FragColor.rgb * ' + ex.toFixed(4) + ');';
})(window.THREE);</script>
"""
def patch(p):
    a = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'; p = one(p, a, a + '\n' + HEAD.rstrip('\n'))
    # --- the car's own look: shade is a strength, a mirrored sky is a color
    p = one(p, "reflectedLight.directDiffuse *= clkS; reflectedLight.directSpecular *= clkS; reflectedLight.indirectDiffuse *= clkA * (0.80 + 0.20 * clkS); reflectedLight.indirectSpecular *= clkA;", "reflectedLight.directDiffuse *= bcS(clkS); reflectedLight.directSpecular *= bcS(clkS); reflectedLight.indirectDiffuse *= bcS(clkA * (0.80 + 0.20 * clkS)); reflectedLight.indirectSpecular *= bcS(clkA);")
    p = one(p, "reflectedLight.indirectSpecular += clkR * (0.17 + 0.45 * clkF) * clkG * clkA;", "reflectedLight.indirectSpecular += bcC(clkR * (bcP(0.17, 0.0) + 0.45 * clkF) * clkG * clkA);")
    # the mirrored sky is worked out as a color: what the light code already turned into light is turned back first
    p = one(p, "clkR = clearcoatRadiance;", "clkR = bcE(clearcoatRadiance);"); p = one(p, "clkR = radiance;", "clkR = bcE(radiance);")
    p = one(p, "mix(reflectedLight.indirectSpecular + clkR * (0.07 + 0.40 * clkF) * (1.0 - smoothstep(0.24, 0.52, roughnessFactor)) * clkA, clkR * material.specularColor * (0.30 + 1.35 * clkL) * clkA * (0.75 + 0.25 * clkS), clkM)", "mix(reflectedLight.indirectSpecular + bcC(clkR * (bcP(0.07, 0.0) + 0.40 * clkF) * (1.0 - smoothstep(0.24, 0.52, roughnessFactor)) * clkA), bcC(clkR * (0.30 + 1.35 * clkL) * clkA * (0.75 + 0.25 * clkS)) * material.specularColor, clkM)")
    # --- the cabin
    p = one(p, "reflectedLight.directDiffuse *= cbV; reflectedLight.directSpecular *= cbV; reflectedLight.indirectDiffuse *= cbQ; reflectedLight.indirectSpecular *= mix(0.25, 1.0, cbY);", "reflectedLight.directDiffuse *= bcS(cbV); reflectedLight.directSpecular *= bcS(cbV); reflectedLight.indirectDiffuse *= bcS(cbQ); reflectedLight.indirectSpecular *= bcS(mix(0.25, 1.0, cbY));")
    p = one(p, "'indirectDiffuse *= cbQ;'", "'indirectDiffuse *= bcS(cbQ);'", 2); p = one(p, "'indirectDiffuse *= cbQ * 1.55;'", "'indirectDiffuse *= bcS(cbQ * 1.55);'")
    p = one(p, "+= vec3(0.013, 0.014, 0.016) * a9 * cbQ * mix(0.6, 1.0, ckF);", "+= bcC(vec3(0.013, 0.014, 0.016) * a9 * cbQ * mix(0.6, 1.0, ckF));"); p = one(p, "+= vec3(0.11, 0.105, 0.10) * s9 * cbV;", "+= bcC(vec3(0.11, 0.105, 0.10) * s9 * cbV);")
    p = one(p, "+= vec3(0.085, 0.088, 0.094) * (0.25 + f9) * cbQ;", "+= bcC(vec3(0.085, 0.088, 0.094) * (0.25 + f9) * cbQ);"); p = one(p, "+= diffuseColor.rgb * f9 * 0.45 * cbQ;", "+= diffuseColor.rgb * bcS(f9 * 0.45 * cbQ);")
    p = one(p, "+= diffuseColor.rgb * mix(0.05, 0.62, l9 * mix(0.25, 1.0, o9)) * cbY;", "+= diffuseColor.rgb * bcS(mix(0.05, 0.62, l9 * mix(0.25, 1.0, o9)) * cbY);"); p = one(p, "reflectedLight.indirectSpecular = s9 * mix(0.24, 1.0, o9) * (@A@ + @B@ * f9) * mix(vec3(1.0), @C@, 0.75);", "reflectedLight.indirectSpecular = bcC(s9 * mix(0.24, 1.0, o9) * (@A@ + @B@ * f9) * mix(vec3(1.0), @C@, 0.75));")
    # --- road and wet road: the mirror is mixed in as a color, so it is done as one
    p = one(p, "{ float g3v = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);", "{ outgoingLight = bcE(outgoingLight); float g3v = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);"); p = one(p, "clamp(sh3, 0.0, 0.55)); }\\n#endif", "clamp(sh3, 0.0, 0.55)); outgoingLight = bcC(outgoingLight); }\\n#endif")
    p = one(p, "'#include <envmap_fragment>\\n{ vec3 wV = normalize(vWw - cameraPosition);", "'#include <envmap_fragment>\\n{ outgoingLight = bcE(outgoingLight); vec3 wV = normalize(vWw - cameraPosition);"); p = one(p, "0.0, 0.85));') + ' }'); if (WXU) wxRoadU(sh);", "0.0, 0.85));') + ' outgoingLight = bcC(outgoingLight); }'); if (WXU) wxRoadU(sh);")
    # --- cloth, lamp lenses, brakes
    p = one(p, "outgoingLight += diffuseColor.rgb * ckE * ckE * 0.35;", "outgoingLight += diffuseColor.rgb * bcS(ckE * ckE * 0.35);"); p = one(p, "/ max(diffuseColor.rgb, vec3(0.02)); float lpFr", "/ max(diffuseColor.rgb, vec3(bcS(0.02))); float lpFr"); p = one(p, "+ lpTint.rgb * lpTint.a * lpL,", "+ bcC(lpTint.rgb * lpTint.a) * lpL,"); p = one(p, "gl_FragColor = vec4(outgoingLight * (1.0 + 1.6 * lpFr)", "gl_FragColor = vec4(outgoingLight * bcS(bcP(1.0, 0.30)) * (1.0 + 1.6 * lpFr)")       # (lamp glass is laid over the lamp as it is shown on the screen)
    p = one(p, "bkAn * dL * directionalLights[ i ].color * material.specularColor", "bkAn * dL * bcC(directionalLights[ i ].color) * material.specularColor"); p = one(p, "RECIPROCAL_PI * fU * smoothstep(0.25, 0.8, metalnessFactor) * 2.05;", "RECIPROCAL_PI * bcS(fU * smoothstep(0.25, 0.8, metalnessFactor) * 2.05);"); p = one(p, "RECIPROCAL_PI * cF * (0.5 + 5.0 * bn) * (1.0 - smoothstep(0.30, 0.60, roughnessFactor));", "RECIPROCAL_PI * bcS(cF * (0.5 + 5.0 * bn) * (1.0 - smoothstep(0.30, 0.60, roughnessFactor)));")
    return p
def land(p):       # shade of trees and clouds on the land: in rally.html itself, for the other games in assets/world/world.js
    p = one(p, "reflectedLight.directDiffuse *= lkS; reflectedLight.directSpecular *= lkS; reflectedLight.indirectDiffuse *= 0.72 + 0.28 * lkS;", "reflectedLight.directDiffuse *= bcS(lkS); reflectedLight.directSpecular *= bcS(lkS); reflectedLight.indirectDiffuse *= bcS(0.72 + 0.28 * lkS);"); p = one(p, "reflectedLight.directDiffuse *= 0.66; reflectedLight.indirectDiffuse *= 0.74;", "reflectedLight.directDiffuse *= bcS(0.66); reflectedLight.indirectDiffuse *= bcS(0.74);")
    return p
def rally(p):       # the rally ground, and the page itself
    p = one(p, "reflectedLight.directDiffuse *= sunk; reflectedLight.indirectDiffuse *= 0.80 + 0.20 * sunk;", "reflectedLight.directDiffuse *= bcS(sunk); reflectedLight.indirectDiffuse *= bcS(0.80 + 0.20 * sunk);"); p = one(p, "+= uSky * fr * gWet * 0.62 * sunk;", "+= bcC(uSky * fr * gWet * 0.62 * sunk);")
    p = p.replace("'rally.html?stage='", "'staff-rally-light.html?stage='"); return p.replace("location.replace('./')", "location.replace('staff-light.html')")
def index(p):
    p = one(p, "'assets/world/world.js?v=' + WV", "'assets/world/world-light.js?v=' + WV"); return p.replace("rally.html", "staff-rally-light.html")
if __name__ == '__main__':
    rd = lambda f: (R / f).read_text(encoding='utf-8'); wr = lambda f, t: ((R / f).write_text(t, encoding='utf-8'), print(f, len(t)))
    wr('staff-rally-light.html', rally(land(patch(rd('rally.html'))))); wr('staff-light.html', index(patch(rd('index.html')))); wr('assets/world/world-light.js', land(rd('assets/world/world.js')))
