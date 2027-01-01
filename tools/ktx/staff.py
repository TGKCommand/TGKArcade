"""Staff page: the forest stage with packed pictures (KTX2) or today's, with a switch, a count of the graphics memory and the speed. Built from rally.html and assets/rally/world.js, which are not changed.   python3 tools/ktx/staff.py"""
import re
W = open('tools/world/staff_w2.py', encoding='utf-8').read(); i = W.index("# the staff page stays"); j = W.index("open('staff-rally-ground.html'")
w = open('assets/rally/world.js', encoding='utf-8', newline='').read()
def wp(a, b):
    global w
    assert w.count(a) == 1, (w.count(a), a[:80]); w = w.replace(a, b)
wp("  function pic(T, n, an) { var t = new T.Texture();", "  var KX = window.TGKKtx || { has: function () { return false; }, start: function () { return false; } };\n  function pic(T, n, an) { if (KX.has(n)) return KX.pic(T, n, an, function (t) { when(n + '.webp', function (i) { if (i.ok) { t.isCompressedTexture = false; t.format = T.RGBAFormat; t.mipmaps = []; t.generateMipmaps = true; t.image = i; t.needsUpdate = true; } }); }); var t = new T.Texture();")
wp("window.__rwGt = { k: GK, t: grounds(T, hi ? 1024 : 512, CY.g) }; S.gt = window.__rwGt.t;", "{ KX.start(renderer.getContext()); var gk = KX.grounds && !KX.off && KX.start(renderer.getContext()) && KX.grounds(T, hi, CY.g, renderer); if (gk) gk.__old = function () { var o = grounds(T, hi ? 1024 : 512, CY.g); window.__rwGt = { k: GK, t: o }; S.gt = o; S.uG.value = o; }; window.__rwGt = { k: GK, t: gk || grounds(T, hi ? 1024 : 512, CY.g) }; } S.gt = window.__rwGt.t;")
wp("var c = CO[k] || CO.forest; [c.trees", "var c = CO[k] || CO.forest; if (KX.preload && KX.preload(c)) return; [c.trees"); wp("window.TGKRallyWorld = (function () {", "window.TGKRallyWorld = (function () { var KX = window.TGKKtx || { has: function () { return false; }, start: function () { return false; } };"); wp("  var KX = window.TGKKtx || { has: function () { return false; }, start: function () { return false; } };\n", "")
wp("uG: { value: S.gt }", "uG: S.uG = { value: S.gt }")
wp("    when(CY.trees + '.webp', function (i) {", "    (KX.has(CY.trees) ? KX.when : function (n, f) { when(n + '.webp', f); })(CY.trees, function (i) {")
open('assets/rally-r4-staff/world-ktx.js', 'w', encoding='utf-8', newline='').write(w)
src = W[:i].replace("staffRallyW2", "staffRallyKtx").replace("Ground W2.", "Textures."); src = src[:src.index("i = s.index('</script>'")] + W[i:j].replace('staff-rally-ground.html', 'staff-rally-textures.html'); ns = {}; exec(src, ns); s = ns['s']
s, n = re.subn(r'<script src="assets/rally/world\.js[^"]*"', '<script src="assets/rally-ktx/ktx.js?v=1"></script><script src="assets/rally-ktx/panel.js?v=1"></script><script src="assets/rally-r4-staff/world-ktx.js?v=1"', s); assert n == 1, n
s = s.replace('<head>', '<head><script src="assets/rally-ktx/meter.js?v=1"></script>', 1)
open('staff-rally-textures.html', 'w', encoding='utf-8', newline='').write(s); print('staff-rally-textures.html', len(s))
