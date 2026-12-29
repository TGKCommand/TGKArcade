#!/usr/bin/env python3
"""The biomes' new look in the live game (Arcade, Realistic, Drift). Writes assets/world/world.js (tools/world-look + biomes.js, as on the staff page) and puts the few lines that call it into index.html. Looks only: the simulation and modes code of index.html are not touched, and it checks that.
The files load quietly after the menu is up. Without them, or with ?world=old, the game draws the old look. Run again after a change to the look: only the file and its number in index.html change. usage: build_live.py"""
import re, pathlib, hashlib
R = pathlib.Path(__file__).resolve().parents[2]; H = R / 'tools/modes-world'; I = R / 'index.html'
src = (H / 'build.py').read_text(encoding='utf-8'); staff = (R / 'staff-biomes.html').read_text(encoding='utf-8')
a = staff.index('<script src="assets/rally-world/data.js"></script>'); b = staff.index('/* TGK DAILY RACE - simulation core'); b = staff.rindex('<script', 0, b); parts = re.findall(r'<script>([\s\S]*?)</script>', staff[a:b]); assert len(parts) == 2, len(parts)
js = '\n'.join(parts); (R / 'assets/world').mkdir(exist_ok=True); (R / 'assets/world/world.js').write_text(js, encoding='utf-8'); v = hashlib.sha256(js.encode()).hexdigest()[:8]
p0 = p = I.read_text(encoding='utf-8')
def core(s): return [m for m in re.findall(r'<script[^>]*>([\s\S]*?)</script>', s) if 'TGK DAILY RACE - simulation core' in m], s[s.index('/*TGKMODES-BEGIN*/'):s.index('/*TGKMODES-END*/')]
def one(a, b):
    global p
    assert p.count(a) == 1, (p.count(a), a[:140]); p = p.replace(a, b, 1)
if 'WORLD LOOK LIVE' in p: p = re.sub(r"(WV = ')[0-9a-f]{8}(')", r'\g<1>' + v + r'\2', p)
else:
    for n in ("scene.fog = new THREE.Fog(world.pal.fog, world.fogNear", "  function updateFx(dt) {", "  function drawnH(track, x, z) {", "  function richProp(THREE, name, lod, opt) {", "  function vegProp(THREE, name, seed) {"):
        m = [l for l in src.split('\n') if l.startswith('one("' + n) or l.startswith("one('" + n)]; assert len(m) == 1, (n, len(m))
        x, y = eval('(' + m[0][4:].rstrip()[:-1] + ')') if False else __import__('ast').literal_eval('(' + m[0].rstrip()[4:-1] + ')')
        if n.startswith('scene.fog'): y = x + "    window.__bioDress = function () { if (!world || world._bio || world.homeOnly || !window.TGKBiomes || !window.__worldOn) return; try { TGKBiomes.dress(THREE, world, track, C, qName, scene, renderer); } catch (eBi) { window.__bioErr = String(eBi && eBi.stack || eBi); console.error('biomes', eBi); } }; if (!lite) window.__bioDress(); window.__bioPre = function () { try { TGKBiomes.preload(window.__bioX.LK(track)); } catch (e) { } };\n"
        one(x, y)
    i = p.rfind('</body>'); p = p[:i] + """<script>/* WORLD LOOK LIVE: the pictures of the country, loaded after the menu is up. ?world=old: without them */
(function () { var WV = '%s', on = !/[?&]world=old\\b/.test(location.search); window.__worldOn = on; if (!on) return; var L = ['assets/rally-world/data.js', 'assets/rally-world/data2.js', 'assets/world/world.js?v=' + WV], n = 0;
  function next() { if (n >= L.length) { try { if (window.__bioDress && !document.body.classList.contains('racing')) window.__bioDress(); if (window.__bioPre) window.__bioPre(); } catch (e) { } return; } var s = document.createElement('script'); s.src = L[n++]; s.onload = next; document.body.appendChild(s); }
  next(); })();
</script>
""" % v + p[i:]
assert core(p) == core(p0), 'the simulation or modes code changed'
I.write_text(p, encoding='utf-8'); print('assets/world/world.js', len(js), v, '| index.html', len(p0), '->', len(p))
