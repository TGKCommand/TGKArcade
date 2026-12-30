"""Trees and plants stay where they are when frames get slow. LOOKS ONLY, assets/world/world.js.
On a slow device the number of close-up trees was halved in one step and whole blocks of plants were switched off while their own fade still showed them: a close tree over the number was not drawn while its far picture had already
made way for it, so trees came and went as the car moved. Now the distance at which a tree changes to its far picture, and at which plants fade, shrinks slowly, and never reaches past the last close tree that is drawn."""
import io
fn = 'assets/world/world.js'; t = io.open(fn, encoding='utf8', newline='').read()
for a, b in [
 ("sh.uniforms.uF = { value: PF };", "sh.uniforms.uF = S.uF || (S.uF = { value: PF });"),
 ("S.light = 1; if (S.PF) S.PF *= 0.42; S.max = Math.round(S.max * 0.5); } } }", "S.light = 1; } }\n    } if (S.light) { var e9 = Math.min(1, (S.lt = (S.lt || 0) + Math.min(0.1, dt || 0.016)) / 8); if (S.PF) { S.PF0 = S.PF0 || S.PF; S.PF = S.PF0 * (1 - 0.45 * e9); if (S.uF) S.uF.value = S.PF; } S.nr = S.NEAR * (1 - 0.3 * e9); }\n    if (S.nr === undefined) S.nr = S.NEAR; S.uNear.value = Math.min(S.nr, S.cap === undefined ? 1e9 : S.cap, S.uNear.value + 4 * Math.min(0.1, dt || 0.016)); if (S.cap9 !== undefined) S.cap = S.cap9;\n    /* (eases out over 8 seconds; the change to the far picture comes with it, so nothing is ever missing) */"),
 (" var T = S.T, x = -cam.position.x, z = cam.position.z, i, j, k; S.uT.value", "\n    var T = S.T, x = -cam.position.x, z = cam.position.z, i, j, k; S.uT.value"),
 ("for (i = 0; i < L.length; i++) { var o = L[i], m = S.nm[o.k]; if (n[o.k] >= S.max) continue;", "S.cap9 = undefined; S.cap = 1e9; for (i = 0; i < L.length; i++) { var o = L[i], m = S.nm[o.k]; if (n[o.k] >= S.max) { if (S.cap9 === undefined) { S.cap9 = S.cap = Math.max(4, Math.sqrt(o.d) - 2.6); S.uNear.value = Math.min(S.uNear.value, S.cap); } continue; }"),
]:
    assert t.count(a) == 1, (t.count(a), a[:80]); t = t.replace(a, b)
io.open(fn, 'w', encoding='utf8', newline='').write(t)
import hashlib, re
v = hashlib.sha256(t.encode()).hexdigest()[:8]; i = io.open('index.html', encoding='utf8', newline='').read(); i, n = re.subn(r"(WV = ')[0-9a-f]{8}(')", r'\g<1>' + v + r'\2', i); assert n == 1
io.open('index.html', 'w', encoding='utf8', newline='').write(i)
