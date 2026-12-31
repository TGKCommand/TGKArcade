#!/usr/bin/env python3
"""The driving camera stays inside a tunnel (2026-12-31, tester: "I can't see where I'm going when the camera clips through the wall").
Replays already keep every outside view inside the bore (tools/tunnel-replay). While driving they did not, and in a drift the camera swings wide behind the car, through the tunnel wall.
Now the same rule holds while driving, in every game. Views from the car (hood, bumper, cockpit) are untouched. Drawing only. Usage: patch.py index.html"""
import sys
f = sys.argv[1]; s = open(f, encoding='utf8', newline='').read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
if 'TUN.live' in s: sys.exit('already there')
rep("var tg = rv && TUN.on ?", "var tg = TUN.on ?")
rep("function tunStep(v) { if (!rv || !tunList().length)", "function tunStep(v) { /* TUN.live: while driving too, not only in a replay */ if (!v || !tunList().length)")
rep("if (TUN.on && rv && !(TV.shot", "if (TUN.on && !(rv && TV.shot")
open(f, 'w', encoding='utf8', newline='').write(s)
