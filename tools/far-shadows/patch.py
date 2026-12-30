#!/usr/bin/env python3
"""python3 -B tools/far-shadows/patch.py : first run patches both pages, later runs swap far.js"""
import re, os
J = open(os.path.join(os.path.dirname(__file__), 'far.js'), encoding='utf8').read()
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    if '/* FARS-END */' in s:
        i = s.index('  /* SHADOWS OF THE WHOLE COURSE'); j = s.index('  /* FARS-END */\n'); s = s[:i] + J + s[j:]
    else:
        def r(a, b):
            global s
            assert s.count(a) == 1, (p, s.count(a), a[:80]); s = s.replace(a, b)
        r('  /* the air. three.js fog, with the haze', J + '  /* FARS-END */\n  /* the air. three.js fog, with the haze')
        r('    lights.add(hemi, sun, sun.target, fill);\n', '    lights.add(hemi, sun, sun.target, fill); var farS = q.shadows && FARS.on ? farSunLight(THREE) : null; if (farS) lights.add(farS);\n')
        r('    renderer.shadowMap.type = THREE.PCFSoftShadowMap;\n', '    renderer.shadowMap.type = THREE.PCFSoftShadowMap; if (window.__FARS && (!renderer.capabilities.isWebGL2 || renderer.getContext().getParameter(renderer.getContext().MAX_VARYING_VECTORS) < 24)) window.__FARS.on = false;\n')
        r('  return { pitMirror: pitMirror,', '  return { farSunBake: farSunBake, farInfo: function () { return FARS.info; }, pitMirror: pitMirror,')
        r('    return { w2: !!w2, w2T:', '    return { farSun: farS, w2: !!w2, w2T:')
        r('      world.sun.target.updateMatrixWorld();\n', '      world.sun.target.updateMatrixWorld(); if (world.farSun) { var fs9 = Math.max(0, Math.min(1, (world.sun.intensity - 0.2) / (world.mood === "night" ? 0.4 : 0.6))); world.farSun.shadow.radius = fs9 * fs9 * (3 - 2 * fs9); }\n')
        r("  function warmScenery() {", "  function farShade() { try { if (W.farSunBake && world && world.farSun) W.farSunBake(THREE, renderer, world, track); } catch (e) { window.__farErr = String(e && e.stack || e); } }\n  function warmScenery() {")
        r("lsLines(true); try { renderer.compile(scene, camera);", "lsLines(true); farShade(); try { renderer.compile(scene, camera);")
        r("if (!warm9) { try { raceWarm(true); }", "if (!warm9) { farShade(); try { raceWarm(true); }")
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
