#!/usr/bin/env python3
"""Lean cars: each different corner of a car is sent to the graphics chip once. Same picture, less than half the memory. LOOKS ONLY. python3 -B tools/lean-cars/patch.py (safe to run twice)"""
import os, re
J = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lean.js'), encoding='utf8').read()
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    A, Z = '  /* LEAN CARS (tools/lean-cars).', '  /* (end of lean cars) */\n'
    if A in s: i = s.index(A); s = s[:i] + J + s[s.index(Z, i):]; open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'renewed'); continue
    def r(a, b, n=1):
        global s
        assert s.count(a) == n, (p, s.count(a), a[:90]); s = s.replace(a, b)
    r("  function s9Take(o) {", J + Z + "  function s9Take(o) {")
    r("if (!p || g.index || g._s9 !== undefined", "if (!p || g.index && !(LEAN.on && lnCar(o)) || g._s9 !== undefined")
    r("carObj = { tipBore: bore9,", "carObj = car._car9 = { tipBore: bore9,")
    r("var S = g._s9 = { g: g, ix: new THREE.BufferAttribute(w.ix, 1), v:", "var S = g._s9 = { g: g, ix: null, v:")
    r("SAME9.stat.after += w.n;\n    var d0 = g.dispose; g.dispose = function () { S.dead = true; g.index = S.ix; try { d0.call(g); } finally { g.index = null; } g._s9 = undefined; g.dispose = d0; };",
      "SAME9.stat.after += w.n;\n    var d0 = S.d0 = g.dispose; if (LEAN.on && lnCar(o)) { try { if (lnMake(S, w)) d0.call(g); else S.L = null; } catch (eL) { S.L = null; LEAN.err = String(eL && eL.stack || eL); } } if (!S.L) { if (g.index) { SAME9.W.pop(); g._s9 = null; return; } S.ix = new THREE.BufferAttribute(w.ix, 1); }\n    g.dispose = function () { var A = g.attributes, I = g.index; S.dead = true; if (S.L) g.attributes = S.L.at; g.index = S.L ? S.L.dx || S.L.ix : S.ix || I; try { d0.call(g); } finally { g.index = I; g.attributes = A; } g._s9 = undefined; g.dispose = d0; if (S.L) d0.call(g); };")
    r("S = W[i]; if (S.dead) continue; W[k++] = S; v =", "S = W[i]; if (S.dead) continue; W[k++] = S; if (S.L) { lnIn(S); continue; } if (S.fat) continue; v =")
    r("S.put = true; } } W.length = k; }", "S.put = true; } } W.length = k; LEAN.again = false; }")
    r("if (W[i].put) { W[i].g.index = null; W[i].put = false; }", "if (W[i].put) { W[i].g.index = W[i].A ? W[i].i0 : null; if (W[i].A) { W[i].g.attributes = W[i].A; W[i].A = null; } W[i].put = false; }")
    # the light shadow copy is made from the game's own numbers, also while the copy is on the model
    r("function s9Light(o) { var g = o.geometry, v = g.attributes.position.version + '|' + (g.index ? g.index.version : 0), l = g._lt9;", "function s9Light(o) { var g = o.geometry, S0 = g._s9, own = S0 && S0.A || g.attributes, ownI = S0 && S0.A ? S0.i0 : g.index, v = own.position.version + '|' + (ownI ? ownI.version : 0), l = g._lt9;")
    r("var ix = g.index, c = s9Thin(g.attributes.position.array, ix && ix.array, (ix || g.attributes.position).count,", "var ix = ownI, c = s9Thin(own.position.array, ix && ix.array, (ix || own.position).count,")
    r("(ix || g.attributes.position).count / 3, c.I.length / 3]]); return n; }", "(ix || own.position).count / 3, c.I.length / 3]]); return n; }")
    r("cvs.addEventListener('webglcontextrestored', function () {", "cvs.addEventListener('webglcontextrestored', function () { LEAN.again = true;")
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
