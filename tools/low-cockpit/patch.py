"""LOW COCKPIT AND SHORT SCREENS (31 Dec 2026, Jon: "cockpit hands arent moving and there are shards", "in horizontal mode ... the loading screen information" is cut off). Looks only.
On Low graphics every car was built as the light copy for distant racers, the player's own too: a driver frozen in one piece, and the old dash whose ends stop short of the car's side. Run once: python3 -B tools/low-cockpit/patch.py"""
import pathlib
CSS = """/* short screens (a phone on its side with the browser's bars showing): everything of the loading screen fits, tighter first, then the logo gives way */
@media (max-height:400px){ #loadScr{gap:7px;padding-top:8px;padding-bottom:8px;overflow-y:auto} #loadScr>*{flex-shrink:0} #loadScr #lsLogo{width:auto;height:34px;max-width:64vw} #loadScr .lsBrand{font-size:24px} #loadScr .lsTrack{font-size:16px} #loadScr #lsRally{max-width:min(720px,90vw);font-size:13px;gap:1px} #loadScr #lsRally b{font-size:15px} #loadScr .lsTip{max-width:min(720px,90vw);min-height:0;font-size:13px} #loadScr .lsStep{font-size:13px} #loadScr #lsCancel{margin-top:0} }
@media (max-height:300px){ #loadScr #lsLogo,#loadScr .lsTip{display:none} }
"""
for f in ('index.html', 'rally.html'):
    p = pathlib.Path(f); s = p.read_bytes().decode()
    def rep(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a[:80]); s = s.replace(a, b)
    rep('var cabM = { lite: lite || !!window.__extCar,', 'var cabM = { own: !window.__liteCar && !window.__extCar, lite: lite || !!window.__extCar,')
    rep('still: m.lite, q: dqL', 'still: m.lite && !m.own, q: dqL')       # the player's own driver always moves; on Low with the simple gloves
    rep('(m.lite || !window.TGKCabLook || !TGKCabLook.on ? gt3Dash : gt3Dash2)();', '(m.lite && !m.own || !window.TGKCabLook || !TGKCabLook.on ? gt3Dash : gt3Dash2)();')
    a = 'for (k = 0; k < NXs; k++) { var A = P[k], B = P[k + 1]; if (!A || !B) continue; tri('
    rep(a, 'for (k = 0; k < NXs; k++) { var A = P[k], B = P[k + 1]; if (!A || !B || k === 0 || k === NXs - 1 || !P[k - 1] || !P[k + 2]) continue;       /* (not its two outermost pieces: their corner came out through the hood) */ tri(')
    a = '@media (prefers-reduced-motion:reduce){ #loadScr,#loadScr .lsBar i{transition:none} }\n'; rep(a, a + CSS)
    p.write_bytes(s.encode()); print(f, 'patched')
