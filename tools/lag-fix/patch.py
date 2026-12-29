"""29 Dec 2026, afternoon. Looks only, run from the repo root, safe to run twice.
1. trees(p): the close-up tree and its far picture swap over without either being see-through, so no dotted trees. Rally and the other games' biomes.
2. dents(p): a restart sends the whole mended body to the graphics chip. Only the dented strips were sent, so a cut or half-worked-out dent stayed on the car.
3. page(p): the page you leave gives its graphics memory back at once (Chrome can keep it alive in the background with everything loaded). The ground lookup takes a smaller slice of each frame. Dust uses half the flakes snow does.
4. stay(p), Rally: Rewards opens on Rally's own page. It used to load the whole main game first."""
import sys


def one(p, a, b, n=1):
    assert p.count(a) == n, (p.count(a), a[:100]); return p.replace(a, b)


def trees(p):
    if 'ign() < vFd * 2.0 - 1.0' in p: return p
    p = one(p, 'if (vFd < 0.999 && ign() > vFd) discard;', 'if (vFd < 0.5 && ign() > vFd * 2.0) discard;')          # the far picture stays whole until the real tree is
    return one(p, 'if (vFd > 0.001 && ign() < vFd) discard;', 'if (vFd > 0.5 && ign() < vFd * 2.0 - 1.0) discard;')       # the real tree comes in while the far picture is still whole


def dents(p):
    if 'T._allB' in p: return p
    p = one(p, "      if (!act.length && !back.length && !T._cxOrig && !T._cxWas) return; T._cxWas = !!T._cxOrig;", "      var all9 = !!T._cxOrig !== !!T._cxWas || (!hurt && T._allB); if (hurt) T._allB = 1; if (!act.length && !back.length && !T._cxOrig && !T._cxWas && !all9) return; T._cxWas = !!T._cxOrig;       /* (mended, or a bumper cut out or put back: the whole panel is sent, not just the strips that were bent. A dent that was called off halfway left strips nobody knew about) */")
    p = one(p, "var show = function () { var ch = act.concat(back); rngB(", "if (all9 && !hurt) { if (T.nOrig.length === n) N.set(T.nOrig); if (sc) sc.fill(1); DB.fill(0); T._allB = 0; }\n      var show = function () { var ch = act.concat(back); if (all9) { ch = []; for (var a9 = 0; a9 < nB; a9++) ch.push(a9); } rngB(")
    return one(p, "if (T.paint) carObj._scB = act.concat(back);", "if (T.paint) { carObj._scB = act.concat(back); if (all9) for (carObj._scB = [], b = 0; b < nB; b++) carObj._scB.push(b); }")


def page(p):
    if 'function freeGpu()' in p: return p
    p = one(p, "try { gndStep(state === 'racing' && sim.phase === 'racing' ? 4 : 12); }", "try { gndStep(state === 'racing' && sim.phase === 'racing' ? 1.5 : 4); }")
    p = one(p, "U.fall.geometry.setDrawRange(0, Infinity);", "U.fall.geometry.setDrawRange(0, Math.ceil(U.fall.geometry.attributes.position.count / 2));")
    a = "  window.addEventListener('beforeunload', function (e) { if (postHolding())"
    return one(p, a, "  /* leaving for the other page (Rally, or back to the main game): the graphics memory goes back at once. If the browser brings this page back from its store it starts afresh */\n  var gpuGone = false; function freeGpu() { if (gpuGone) return; gpuGone = true; try { renderer.forceContextLoss(); } catch (e) { } }\n  window.addEventListener('pagehide', freeGpu); window.addEventListener('pageshow', function (e) { if (e.persisted && gpuGone) location.reload(); });\n" + a)


def stay(p):
    a = ", earn: 'open=rewards', rewards: 'open=rewards' };"
    return p.replace(a, " };       /* (Rewards opens right here) */") if a in p else p


if __name__ == '__main__':
    for f, L in (('index.html', [dents, page]), ('rally.html', [dents, trees, page, stay]), ('assets/world/world.js', [trees]), ('tools/rally-world/rally_world.js', [trees])):
        s = open(f, encoding='utf-8', newline='').read(); t = s
        for fn in L: t = fn(t)
        if t != s: open(f, 'w', encoding='utf-8', newline='').write(t)
        print(f, 'changed' if t != s else 'already in')
