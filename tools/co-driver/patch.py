"""The co-driver's voice in Rally (Jon, 30 Dec 2026: "add a copilot voice (you can turn it off in the settings) that tells you what turn is next like real rally"; "use voice A").
Also: the empty "Use my own" row on the pause menu (hidden, but .row's display won over it), in both pages.
Run from the repo root after make_clips.py; safe to run twice. Sound and menus only."""
import hashlib, re
B, E = '<script id="coDriver">', '</script><!--/coDriver-->\n'
js = open('tools/co-driver/player.js', encoding='utf-8').read(); tab = open('tools/co-driver/a.json').read()
js = js.replace('/*TAB*/{}', tab).replace('/*VER*/', hashlib.md5(open('assets/codriver/a.mp3', 'rb').read()).hexdigest()[:8])
ROW = '<style id="pRowFix">html body #pause .row[hidden]{display:none!important}</style>\n'
for f in ('index.html', 'rally.html'):
    s = t = open(f, encoding='utf-8', newline='').read()
    if 'id="pRowFix"' not in s: i = s.rindex('</body>'); s = s[:i] + ROW + s[i:]
    if f == 'rally.html':
        w = '<style id="pRowLast">@media (min-width:700px) and (min-height:521px){html body #pause:has(#pGhostRow[hidden]) .row:last-child{grid-column:1/-1!important}}</style>\n'
        if w not in s: i = s.rindex('</body>'); s = s[:i] + w + s[i:]
        if B in s: i = s.index(B); s = s[:i] + s[s.index(E, i) + len(E):]
        i = s.rindex('</body>'); s = s[:i] + B + js + E + s[i:]
        a = "  function syncSoundUi() { ['sndSel', 'sndMenu']"; b = "  window.__cdAud = function () { return aud && actx && aud.voice ? { ctx: actx, out: aud.voice(), duck: aud.duck, on: soundLevel !== 'off', vol: soundVol(), rv: !!rv } : null; };       /* the co-driver speaks through the game's own sound (tools/co-driver) */\n"
        if b not in s: assert s.count(a) == 1; s = s.replace(a, b + a)
        s = s.replace("  window.__cdAud = function () { return aud && actx && aud.voice ? { ctx: actx, out: aud.voice(), on:", "  window.__cdAud = function () { return aud && actx && aud.voice ? { ctx: actx, out: aud.voice(), duck: aud.duck, on:")
        for a, b in (("master2.connect(trim); punch.gain", "var dk = ctx.createGain(); dk.connect(trim); master2.connect(dk); punch.gain"), ("comp.connect(trim); trim.connect(ctx.destination);", "comp.connect(dk); trim.connect(ctx.destination);")):       # dk: everything but the co-driver, turned down while he speaks
            if b not in s: assert s.count(a) == 1; s = s.replace(a, b)
        a = "tap: function () { try { if (!this._tap)"; b = "voice: function () { return trim; }, "; b2 = "duck: function (v, t0, t1) { var g = dk.gain; try { g.cancelScheduledValues(0); if (v >= 1) { g.setTargetAtTime(1, ctx.currentTime, 0.08); return; } g.setTargetAtTime(v, Math.max(ctx.currentTime, t0 - 0.02), 0.03); g.setTargetAtTime(1, t1 + 0.05, 0.16); } catch (e) { } }, "
        if b2 not in s and b in s: s = s.replace(b, b + b2)
        b += b2
        if b not in s: assert s.count(a) == 1; s = s.replace(a, b + a)
        a = "par2|\\.pin\\.|attempt)/i"; b = "par2|\\.pin\\.|attempt|codriver)/i"       # the choice is remembered
        if b not in s: assert s.count(a) == 1, s.count(a); s = s.replace(a, b)
    if s != t: open(f, 'w', encoding='utf-8', newline='').write(s)
    print(f, 'changed' if s != t else 'same')
