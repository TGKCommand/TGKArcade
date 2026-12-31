"""RALLY INTEGRATION R1: python3 tools/rally-integration/r1.py rally.html   (screens only. Not one line of Rally's driving is read or changed)
1. the marker over the ghost: only the arrow, as in the other games (your own best and the par car are named by the line at the top)
2. settings, made ready for one page: which ones belong to every game is written down in one place. OFF: until window.__rallyShare is true, everything is kept and forgotten exactly as before"""
import sys
def sub(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:100]); return s.replace(a, b)
f = sys.argv[1]; s = open(f, encoding='utf-8', newline='').read()
s = sub(s, "String(run.name || 'GHOST').toUpperCase().slice(0, 10) : (ghost.par ? 'PAR' : 'BEST'))", "String(run.name || 'GHOST').toUpperCase().slice(0, 10) : '')")
s = sub(s, "cx.clearRect(0, 0, 128, 64); cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(8, 6, 112, 36); cx.fillStyle = '#5fd6cf'; var fsz", "cx.clearRect(0, 0, 128, 64); if (txt) { cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(8, 6, 112, 36); } cx.fillStyle = '#5fd6cf';       /* no text: only the arrow (your own best and the par car: the line at the top already says which) */ var fsz")
s = sub(s, "    P.setItem = function (k, v) { if (this !== ls || k === 'tgk.session') return W.call(this, k, v);", """    /* (RALLY INTEGRATION R1) the settings of the player, not of a game: controls, sound, picture quality, units, display. In one page all four games share them. Not in use yet: only when __rallyShare is set before this. Rally's own (camera, ghost on or off, co-driver, times, runs) are in KEEP and always stay Rally's */
    var SHARED = /^tgk\\.(quality|sound|quick|units|haptics|shake|hud|mini|miniView|mirrors|steer|cockmove|touchui|sens|fb|ffb|padhb|padgain|wlock|wrange|rig2|rigparts|rigbox|rigcl|rigdir|righ|rigpad)$/, share = function (k) { return window.__rallyShare === true && SHARED.test(k) && !KEEP.test(k); };
    P.setItem = function (k, v) { if (this !== ls || k === 'tgk.session' || share(String(k))) return W.call(this, k, v);""")
s = sub(s, "    P.removeItem = function (k) { if (this !== ls || k === 'tgk.session') return R.call(this, k);", "    P.removeItem = function (k) { if (this !== ls || k === 'tgk.session' || share(String(k))) return R.call(this, k);")
open(f, 'w', encoding='utf-8', newline='').write(s); print(f, 'ok')
