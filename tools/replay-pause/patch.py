#!/usr/bin/env python3
"""Replays keep playing (Jon 2026-12-30 21:31: "Its a realistic replay and the car doesnt move"). python3 patch.py index.html rally.html
1. leaving the window for a moment put a replay into the RACE's pause, which the replay's own Play button cannot end: the car stood still. A replay is no longer paused that way (a hidden page draws nothing anyway)
2. the cockpit's shaders are made a few pictures into the replay, when the car has its rain, snow and dust, so the first cut to the driver finds them ready"""
import sys
for f in sys.argv[1:]:
    s = open(f, encoding='utf-8', newline='').read()
    def one(a, b):
        global s
        assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
    one("function pauseGame() { if (state !== 'racing') return;", "function pauseGame() { if (state !== 'racing' || rv) return;       /* (a replay has its own Play button) */")
    one("if (!crowd) try { warmOtherView(); TV.has = false; TV.shot = null; } catch (eWv) { }", "rv.warm = 8;")
    one("  function filmDraw(dt) { if (!rv || crowd || !carObj || state === 'menu') return false; var id = camId();", "  function filmDraw(dt) { if (!rv || crowd || !carObj || state === 'menu') return false; if (rv.warm > 0 && --rv.warm === 0 && camId() !== 'cockpit') { var h9 = TV.has, s9 = TV.shot; try { warmOtherView(); } catch (eWv) { } TV.has = h9; TV.shot = s9; } var id = camId();")
    open(f, 'w', encoding='utf-8', newline='').write(s); print(f, 'ok')
