"""THE PLAYER'S OWN CAR ON LOW (31 Dec 2026, Jon: "when a game loads on low mode the simple cars are too simple and ruin the realism of the game"). Looks only.
On Low every car was the light copy made for distant racers, the player's own too. Now only the others are (ghost, crowd, Watch all, small pictures). Run once: python3 -B tools/low-own-car/patch.py"""
import pathlib
for f in ('index.html', 'rally.html'):
    p = pathlib.Path(f); s = p.read_bytes().decode()
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:80]); s = s.replace(a, b)
    rep("var lite = !!(window.__liteCar || quality === 'low'), P", "var lite = !!(window.__liteCar || quality === 'low' && window.__extCar), P")       # (the ghost and the small pictures are built with __extCar)
    rep("function bodyKey() { return curCar() + (qName === 'low' ? '|lite' : ''); }", "function bodyKey() { return curCar(); }")       # the finished body kept on the device is the full one now
    a = "var s = new C.Sim(track), c = W.buildCar(THREE, qName, normCar(r.car)); W.setPaint(c, r.hex"
    rep(a, "var s = new C.Sim(track), l0 = window.__liteCar, c; window.__liteCar = l0 || qName === 'low' && mine.length > 1; try { c = W.buildCar(THREE, qName, normCar(r.car)); } finally { window.__liteCar = l0; } W.setPaint(c, r.hex")       # several past runs side by side on Low: light copies, as before
    p.write_bytes(s.encode()); print(f, 'patched')
