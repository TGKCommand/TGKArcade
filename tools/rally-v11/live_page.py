"""The picture and the sound of Rally R5, for rally.html. r5_page.json: what the approved staff page (build Dec 30 10:15) has and the live page did not, piece by piece: gearbox sounds with stronger blips, anti-lag flames at the start, the leaning view, the ride (stage 2).
Left out: test menus, telemetry, manual gears and the thumb slider."""
import json, pathlib
H = pathlib.Path(__file__).resolve().parent
def patch(p):
    for o, n in json.loads((H / 'r5_page.json').read_text(encoding='utf-8')):
        assert p.count(o) == 1, (p.count(o), o[:120]); p = p.replace(o, n)
    a = "TGKRally.SAMPLE = {"; assert p.count(a) == 1
    return p.replace(a, """(function () { var A = { voice: false, box: true, start: true, lean: true, ride: true }, B = { voice: false, lean: true, ride: true }; Object.defineProperty(window, '__v11', { get: function () { var t = null; try { t = window.__tgk.trackRef(); } catch (e) { } return t && t.r5 === true ? A : B; } }); })();       /* what the picture and the sound may show on this road: the new gearbox and the anti-lag start only where that car drives */\n""" + a)
