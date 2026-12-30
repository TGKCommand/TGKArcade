#!/usr/bin/env python3
"""?perf=1 only. (1) frames drawn behind the loading screen no longer count as countdown frames; (2) a line for every 5 s of the race. python3 -B tools/perf-line/patch.py"""
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    def r(a, b):
        global s
        assert s.count(a) == 1, (p, s.count(a), a[:70]); s = s.replace(a, b)
    r("PERF.why = ''; var now = t2, mem", "PERF.why = ''; if (loadHold) { PERF.last = 0; PERF.ld = PERF.ld || t2; return; } if (PERF.ld) { PERF.load = t2 - PERF.ld; PERF.ld = 0; } var now = t2, mem")       # everything is built and sent to the chip behind the loading screen: those frames are not the race
    r("PERF.upd += t1 - t0; PERF.ren += t2 - t1;", "PERF.upd += t1 - t0; PERF.ren += t2 - t1; { var K9 = sim.phase === 'racing' ? 1 + Math.floor(sim.raceTick / 600) : 0, Q9 = PERF.sec = PERF.sec || [], E9 = Q9[K9] || (Q9[K9] = [0, 0, 0, 0, 0, 0]); E9[0]++; E9[1] += d; if (d > E9[2]) E9[2] = d; E9[3] += renderer.info.render.calls; E9[4] += renderer.info.render.triangles; E9[5] = Math.round(prPerf * 100); }")
    r("+ '\\n  memory: page '", "+ '\\n  every 5 s (average ms / longest ms / draw calls / triangles / sharpness): ' + (PERF.sec || []).map(function (e, k) { return e && e[0] ? (k ? (k - 1) * 5 + '-' + k * 5 + ' s' : 'countdown') + ' ' + (e[1] / e[0]).toFixed(1) + '/' + e[2].toFixed(0) + '/' + Math.round(e[3] / e[0]) + '/' + Math.round(e[4] / e[0] / 1000) + 'k/' + e[5] + '%' : ''; }).filter(Boolean).join(', ') + ' | camera ' + (function () { try { return camId(); } catch (e) { return '?'; } })() + ' | behind the loading screen ' + ((PERF.load || 0) / 1000).toFixed(1) + ' s (not counted)'\n      + '\\n  memory: page '")
    r("PERF.sp = null; PERF.bk = null; PERF.fr = 0;", "PERF.sp = null; PERF.sec = null; PERF.bk = null; PERF.fr = 0;")
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
