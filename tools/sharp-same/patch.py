#!/usr/bin/env python3
"""Sharpness: High never goes below full, and what was lowered comes back. Drift: same daylight and live sky as the other games, always dry. LOOKS ONLY. python3 -B tools/sharp-same/patch.py"""
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    def r(a, b, n=1):
        global s
        assert s.count(a) == n, (p, s.count(a), a[:90]); s = s.replace(a, b)
    r("lim = 22, lo = 13, flo = 0.6;", "lim = 22, lo = 13, flo = qName === 'high' ? 1 : qName === 'medium' ? 0.85 : 0.7;       /* (2026-12-30, Jon: crystal clear) High is always full sharpness, whatever the frame rate; Medium and Low may give up a little */\n   ")
    # a 60 Hz screen never shows less than 16.7 ms: 'under 14.5' kept every device with such a screen soft for good
    r("else if (av < 14.5 && prPerf < prCeil) prPerf = Math.min(prCeil, prPerf + 0.05);", "else if (av < 18.2 && prPerf < 1) { prPerf = Math.min(1, prPerf + 0.05); prCeil = Math.max(prCeil, prPerf); } prPerf = Math.max(flo, prPerf); prCeil = Math.max(prCeil, prPerf);\n        /* a screen with more dots than are drawn: when the race before ran smoothly the picture gets sharper than the usual limit, step by step, and one step back (for good) if that was too much */\n        if (qName === 'high') { if (av > 20 && prUp > 1) { prUp = Math.max(1, prUp / 1.12); perf.upNo = true; } else if (av < 17.6 && !perf.upNo) prUp = Math.min(prUpMax(), prUp * 1.12); } else prUp = 1;")
    r("var prPerf = 1, prCeil = 1;", "var prUp = 1;\n  function prUpMax() { var dpr = window.devicePixelRatio || 1, q = QUALITY.high; return coarse ? 1 : Math.max(1, Math.min(2, dpr) / Math.max(0.3, Math.min(dpr, q.pr, Math.sqrt(q.maxPix / Math.max(1, window.innerWidth * window.innerHeight))))); }\n  var prPerf = 1, prCeil = 1;")
    r("return Math.max(0.55, Math.min(dpr, qpr, qbud) * (state === 'menu' ? prMenu : prPerf)); }", "return Math.max(0.55, Math.min(dpr, qpr, qbud) * (state === 'menu' ? prMenu : prPerf * (qName === 'high' ? Math.min(prUp, prUpMax()) : 1))); }")
    r("'tgk.pr18'", "'tgk.pr20'", 2)
    r("no: perf.noPix ? 1 : 0, t: Date.now()", "no: perf.noPix ? 1 : 0, up: +prUp.toFixed(3), un: perf.upNo ? 1 : 0, t: Date.now()")
    r("if (o.no) perf.noPix = { pr: prPerf, ceil: prCeil };", "if (o.up >= 1 && o.up <= 3) prUp = o.up; perf.upNo = !!o.un; if (qName === 'high') prPerf = prCeil = 1; if (o.no) perf.noPix = { pr: prPerf, ceil: prCeil };")
    r("track.driftSalt = dvs || null; track.wxNo = true; }", "track.driftSalt = dvs || null; track.wxShow = track.wxDry = true; }")
    r("plan: o.plan, temp: o.temp,", "plan: track.wxDry ? wxDryPlan(track) : o.plan, temp: o.temp,")
    r("  function wxStart(THREE, track) {", "  /* Drift: the same live sky as the other games, but never rain, snow or fog, because its road is always dry. Clear, or clouds coming or going, by the day */\n  function wxDryPlan(track) { var h = TGKCore.hashSeed('drift-sky:' + track.raceDate) % 3; return h === 0 ? [{ t: 0, over: 1, kind: 'clear' }] : h === 1 ? [{ t: 0, over: 1, kind: 'clear' }, { t: 18, over: 22, kind: 'cloudy' }] : [{ t: 0, over: 1, kind: 'cloudy' }, { t: 18, over: 22, kind: 'clear' }]; }\n  function wxStart(THREE, track) {")
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
