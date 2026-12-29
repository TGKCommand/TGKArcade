#!/usr/bin/env python3
"""Builds staff-rally-forest.html (STAFF ONLY): the reference forest stage. usage: build.py
Input: the approved Rally page (stage 5.9, IN below) exactly as it is in the repository, and the files in this folder. Output: one new file. It never writes to the Rally chat's files, index.html or any other page,
and it stops if a line it expects is missing, so it can be run again on a newer Rally page by changing IN."""
import pathlib, sys, re, json, base64
here = pathlib.Path(__file__).resolve().parent; root = here.parents[1]
IN, OUT = 'staff-rally-v1-tires.html', 'staff-rally-forest.html'
p = (root / IN).read_text(encoding='utf-8'); src = p
def rd(n): return (here / n).read_text(encoding='utf-8')
def one(a, b, first=False):
    global p
    n = p.count(a)
    if n != 1 and not (first and n > 1): sys.exit('STOP: expected once, found %d: %s' % (n, a[:110]))
    p = p.replace(a, b, 1)
# ---- the ground (simulation core, only when a stage asks for it: t.rw) ----
one("  /** turns a finished course into a gravel stage:", rd('world_core.js') + "  /** turns a finished course into a gravel stage:")
one("out.ry = ry; out.gy = wt <= 0 ? ry :", "out.ry = ry; if (t.rw) out.gy = rwG(t, x, z, out); else out.gy = wt <= 0 ? ry :", True)
one("  function terrainH(t, x, z) { var h = terrainH0(t, x, z);", "  function terrainH(t, x, z) { if (t.rw) return rwG(t, x, z, surface(t, x, z, undefined, _t2s)); var h = terrainH0(t, x, z);", True)
one("t.width = 9.4; t.worn =", "t.width = 9.4; if (t.rlStage && t.rlStage.world) rwStart(t); t.worn =")
one("    rallyPools(t); t.things = rallyThings(t); return t;", "    rallyPools(t); if (t.rw) rwDress(t); t.things = rallyThings(t); return t;")
one("    var b = clamp((out - 1.4) / 2.2, 0, 1); var q = roadAt(", "    var b = t.rw ? rwEdge(t, s, latS) : clamp((out - 1.4) / 2.2, 0, 1); var q = roadAt(")
one("    internals: { rallyNotes: rallyNotes,", "    internals: { rwG: rwG, rwSide: rwSide, rwLand: rwLand, rwWood: rwWood, rwKind: rwKind, rwSize: rwSize, rwWarm: rwWarm, rwSd: rwSd, rwEdge: rwEdge, rwN2: rwN2, rlN: rlN, rlH: rlH, surface: surface, rallyNotes: rallyNotes,")
one("|| P.r[p] < C4_THIN)) { this.felled[p] = 1;", "|| (t.rw ? rwSnaps(t, P.sp[p]) : P.r[p] < C4_THIN))) { this.felled[p] = 1;", True)
# (Jon, 28 Dec: fewer things to hit right beside the road) no logs in the road, no boulders on the inside of corners, cones off the road
one("if (o.k === 'narrow') for (s = -1;", "if (o.k === 'narrow' && !t.rw) for (s = -1;")
one("add('cone', i + 1.6, s * (HW - 0.2)); });", "add('cone', i + 1.6, s * (HW + (t.rw ? 1.0 : -0.2))); });")
one("rallyNotes(t).forEach(function (n) { if (n.dir && n.sev <= 2) { var c", "rallyNotes(t).forEach(function (n) { if (!t.rw && n.dir && n.sev <= 2) { var c")
# (Jon, 28 Dec: the water hazards look out of place) none on a rebuilt stage: no pool, no dip for it, no cones, no pace note
one("P = [], used = [], i, j, k, N = t.N, len = t.finishIdx - t.startIdx;", "P = [], used = [], i, j, k, N = t.N, len = t.finishIdx - t.startIdx; if (t.rw) W = W.filter(function (w) { return w[0] !== 'water' && w[0] !== 'narrow'; });")
# ---- the stage ----
def again(k, w, n, t):      # the same stage with a rebuilt land
    m = re.search(r"\n  %s: \{ (.*?) \},?\n" % k, p); e = m.group(1); e = re.sub(r"n: '[^']*', t: '[^']*'", "n: '%s', t: '%s'" % (n, t), e, 1); return "  %s: { world: '%s', %s },\n" % (w + '2', w, e)
NEW = again('rain', 'rain', 'Wet Woods, new', 'Rain forest, rebuilt') + again('farm', 'farm', 'Green Valley, new', 'Farmland, rebuilt') + again('alps', 'alps', 'High Alps, new', 'Alps, rebuilt') + again('desert', 'desert', 'Red Sands, new', 'Desert, rebuilt') + again('coast', 'coast', 'Coast Road, new', 'Coast, rebuilt')
one("window.TGKRallyStages = {\n", "window.TGKRallyStages = {\n  forest: { ride: 0.09, n: 'Pine Ridge, new', t: 'Forest, rebuilt', d: '2027-03-23', wear: 'mild', pace: 1.0, world: 'forest', roads: [[0, 'gravel'], [.52, 'dirt'], [.74, 'gravel']], kit: 'gravel', fit: 'Medium gravel tires', pal: [[.56, .50, .42], [.42, .35, .27], [.62, .60, .55]], dust: [.8, .70, .62, .50] },\n" + NEW)
one("window.__rlStage = S[m && m[1]] || S.pine; window.__rlKey = S[m && m[1]] ? m[1] : 'pine';", "window.__rlStage = S[m && m[1]] || S.forest; window.__rlKey = S[m && m[1]] ? m[1] : 'forest';")
# the car is the Rally launch car (5.9 with the four tire switches Jon approved on 28 Dec 2026), fixed: this page is for looking at the stage, not for tuning
one("window.__rlY = m ? m[1].replace(/[^bpdnwk]/g, '') : '';", "window.__rlY = 'bdnw';")
one("Object.keys(ST).forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = ST[k].t;", "['forest', 'rain2', 'farm2', 'alps2', 'desert2', 'coast2', 'pine', 'rain', 'farm', 'alps', 'desert', 'coast'].forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = { forest: 'Forest', rain2: 'Rain forest', farm2: 'Farmland', alps2: 'Alps', desert2: 'Desert', coast2: 'Coast' }[k] || 'Old ' + { pine: 'forest', rain: 'rain', farm: 'farm', alps: 'alps', desert: 'desert', coast: 'coast' }[k];")
one("  [['full', 'Brake: all yours'], ['ease', 'Brake: eases as you steer']].forEach(", "  [].forEach(")
one("HD.textContent = 'Tire tests on the 5.9 car: tap to switch each one on or off'; SB.appendChild(HD);", "HD.textContent = 'Same car on both: the Rally launch car. Only the stage differs.'; SB.appendChild(HD);")
one("  Object.keys(XN).forEach(function (k) { var b = document.createElement('button'), on = X0", "  [].forEach(function (k) { var b = document.createElement('button'), on = X0")
one("  (function () { [['', 'All off: 5.9'], ['bdnw', 'My suggested mix']].forEach(", "  (function () { [].forEach(")
# ---- the new contact with the scenery (tools/world-feel), a switch: 5.9 as Jon approved it stays the default ---- Only on the staff page: the live Rally page is built from this script too and never gets it
if OUT == 'staff-rally-forest.html':
    sys.path.insert(0, str(root / 'tools/world-feel')); import apply as feel
    feel.core(lambda: p, one, True)
    one("if (t.rw) rwDress(t); t.things = rallyThings(t); return t;", "if (t.rw) rwDress(t); t.things = rallyThings(t); if (t.rw && typeof window !== 'undefined' && window.__rlFeel) feelOn(t); return t;")
    one("window.__rlY = 'bdnw';", "window.__rlY = 'bdnw'; window.__rlFeel = /[?&]feel=new\\b/.test(location.search || '');")
    one("HD.textContent = 'Same car on both: the Rally launch car. Only the stage differs.'; SB.appendChild(HD);", "HD.textContent = 'Trees, bushes and posts'; SB.appendChild(HD); [['', 'As approved: 5.9'], ['new', 'New: they give, hold and break']].forEach(function (F) { var b = document.createElement('button'), on = (window.__rlFeel ? 'new' : '') === F[0]; b.type = 'button'; b.textContent = F[1]; b.className = on ? 'on' : ''; b.onclick = function () { if (on) return; var q = new URLSearchParams(location.search); if (F[0]) q.set('feel', F[0]); else q.delete('feel'); location.search = q.toString(); }; SB.appendChild(b); });")
    one("(window.__rlY ? '&x=' + window.__rlY : ''); }", "(window.__rlY ? '&x=' + window.__rlY : '') + (window.__rlFeel ? '&feel=new' : ''); }")
exec(rd('build_look.py')) if (here / 'build_look.py').exists() else None
(root / OUT).write_text(p, encoding='utf-8'); print('wrote', OUT, len(p), 'from', IN, len(src))
