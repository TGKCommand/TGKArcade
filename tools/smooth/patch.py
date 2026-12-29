#!/usr/bin/env python3
"""LESS WORK PER PICTURE, THE SAME PICTURE (29 Dec 2026, Jon: "make it run less laggy without losing any details or quality"). Puts smooth.js straight after three.js in a game page. index.html: python3 -B tools/smooth/patch.py; the Rally build calls dress(). The world files (joined trees and land) are in tools/rally-world/rally_world.js. ?smooth=old: as before"""
import pathlib
H = pathlib.Path(__file__).resolve().parent; A, Z = '<script>/*SMOOTH-BEGIN*/', '/*SMOOTH-END*/</script>'; T3 = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
def fixes(p):
    def one(a, b):
        nonlocal p
        if b in p: return
        assert p.count(a) == 1, (p.count(a), a[:120]); p = p.replace(a, b, 1)
    # a part's first hit gave it a copy of its material without its livery, finish and dust, and a new shader for each on that very frame. The copy keeps them now, so nothing is compiled
    one("m.userData.pdMat0 = m.material; m.material = m.material.clone();", "m.userData.pdMat0 = m.material; m.material = m.material.clone(); if (!window.__smOld) { var o9 = m.userData.pdMat0; m.material.onBeforeCompile = o9.onBeforeCompile; m.material.userData = o9.userData; if (o9.defines) m.material.defines = Object.assign({}, o9.defines); if (Object.prototype.hasOwnProperty.call(o9, 'customProgramCacheKey')) m.material.customProgramCacheKey = o9.customProgramCacheKey; }")
    # smashed lamps and bars get the car's finish while they are warmed up, not at the crash
    one("new THREE.Mesh(bx9, CM.web), new THREE.LineSegments(lg, CM.line)]; })());", "new THREE.Mesh(bx9, CM.web), new THREE.LineSegments(lg, CM.line)]; })()); if (window.TGKCarLook && !window.__smOld) try { dm.forEach(function (o) { TGKCarLook.wrap(THREE, o.material); }); } catch (eW9) { }")
    return p
def dress(p):
    p = fixes(p)
    s = A + (H / 'smooth.js').read_text(encoding='utf-8') + Z
    if A in p: i = p.index(A); return p[:i] + s + p[p.index(Z, i) + len(Z):]
    assert p.count(T3) == 1; return p.replace(T3, T3 + '\n' + s, 1)
if __name__ == '__main__':
    I = H.parents[1] / 'index.html'; a = I.read_text(encoding='utf-8'); b = dress(a); I.write_text(b, encoding='utf-8'); print('index.html', len(a), '->', len(b))
