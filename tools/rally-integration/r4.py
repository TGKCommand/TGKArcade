"""RALLY R4: what was left of Rally's own code in rally.html goes to assets/rally (31 Dec 2026). Run once: python3 -B tools/rally-integration/r4.py, then r2.py stamp.
setup.js and menu.js are the old text word for word. ride.js and sound.js get the last conditions and numbers that only a rally car uses."""
import pathlib
D = pathlib.Path('assets/rally'); rd = lambda p: pathlib.Path(p).read_bytes().decode(); wr = lambda p, t: pathlib.Path(p).write_bytes(t.encode())
s = rd('rally.html'); tag = lambda f: '<script src="assets/rally/%s?v=" onerror="__rlMiss()"></script>' % f
def rep(a, b, t=None):
    global s
    u = s if t is None else t; assert u.count(a) == 1, (u.count(a), a[:90]); u = u.replace(a, b)
    if t is None: s = u
    return u
def take(a, b, f, head):
    """the inline script that starts with a goes to file f, its tag takes its place"""
    global s
    o = '<script>' + a; assert s.count(o) == 1, a[:60]; i = s.index(o); j = s.index(b, i); t = s[i + 8:j]; wr(D / f, head + t.strip('\n') + '\n'); s = s[:i] + tag(f) + s[j + len('</script>'):]; return t
A = take("(function () { var A = { voice: false, box: true, start: true, lean: true, ride: true }, B =", '</script>', 'setup.js', "/* RALLY: SET-UP. The stage of the day, its weather and its car, and Rally in the place of Realistic. Runs right after stages.js. Moved out of rally.html word for word (R4, tools/rally-integration/r4.py). */\n")
B = take('/* the frame around the Rally race: its menu page, and the way back to the other games */', '</script>', 'menu.js', '/* RALLY: MENU. Moved out of rally.html word for word (R4, tools/rally-integration/r4.py). */\n')
# the car on its own springs
r = rd(D / 'ride.js')
r = rep("  return { RIDE: RIDE,", """  /** a course that names its car: the car stands on the springs of the driving model, and nothing of the game's own smoothing is laid over them */
  function springs() { return !!(GX.track && GX.track.vehicle); }
  function holds(car) { return !!car._vk; }
  function room() { return [0.17, 0.17, 0.17, 0.17]; }       /* gravel ride height: room for the whole travel */
  function follow(dt) { return 1 - Math.exp(-60 * dt); }       /* the springs are the smoothing */
  return { springs: springs, holds: holds, room: room, follow: follow, RIDE: RIDE,""", r); wr(D / 'ride.js', r)
rep('if (car._vk) RM = [0.17, 0.17, 0.17, 0.17];       /* gravel ride height: room for the whole travel */', 'if (RR.holds(car)) RM = RR.room();'); rep('if (car._vk) RR.vhub(car, h); else', 'if (RR.holds(car)) RR.vhub(car, h); else'); rep('if (!carObj._vk) for (q4 = 0;', 'if (!RR.holds(carObj)) for (q4 = 0;')
rep('if (track && track.vehicle && !atRest) return ROAD_LIFT;', 'if (RR.springs() && !atRest) return ROAD_LIFT;'); rep('if (track && track.vehicle && !atRest) k = kr = 1 - Math.exp(-60 * dt);       /* the springs are the smoothing */', 'if (RR.springs() && !atRest) k = kr = RR.follow(dt);')
rep('if (track && track.vehicle) vis.bob = vis.bobV = 0;', 'if (RR.springs()) vis.bob = vis.bobV = 0;'); rep('if (!sim.rolled && !sim.rb && track && track.vehicle && !atRest) try { var B9', 'if (!sim.rolled && !sim.rb && RR.springs() && !atRest) try { var B9'); rep('(sim.grounded || (track && track.vehicle && !sim.rb))', '(sim.grounded || (RR.springs() && !sim.rb))')
# gearbox to sound
q = rd(D / 'sound.js'); a = "if (sq9) { rpmM = 850 + clamp((sq9.rpm - 1500) / 7500, 0, 1.03) * (red - 850); sq9.ev.forEach("; i = s.index(a); assert s.count(a) == 1; j = s.index('\n', i); L = s[i:j]; body = L[len('if (sq9) { rpmM = 850 + clamp((sq9.rpm - 1500) / 7500, 0, 1.03) * (red - 850); '):]; assert body.endswith(' }')
s = s[:i] + 'if (sq9) rpmM = window.TGKRallyFeed.revs(sq9, red, clamp, model);' + s[j:]
rep('.concat(sq9 ? [1, sq9.rpm, sq9.tq, sq9.cut, sq9.blip, sq9.als] : [0, 0, 0, 0, 0, 0])', '.concat(window.TGKRallyFeed.state(sq9))')
q += """/** the box as the audio thread gets it: revs on this engine's own scale, each change of gear once, and its state */
window.TGKRallyFeed = {
  revs: function (sq9, red, clamp, model) { """ + body[:-2] + """ return 850 + clamp((sq9.rpm - 1500) / 7500, 0, 1.03) * (red - 850); },
  state: function (sq9) { return sq9 ? [1, sq9.rpm, sq9.tq, sq9.cut, sq9.blip, sq9.als] : [0, 0, 0, 0, 0, 0]; }
};
"""; wr(D / 'sound.js', q); wr('rally.html', s)
old = pathlib.Path('/tmp/r4base.html')
if old.exists(): o = rd(old); print('word for word:', A in o and A.strip('\n') in rd(D / 'setup.js'), B in o and B.strip('\n') in rd(D / 'menu.js'), 'lines', A.count('\n') + 1, B.count('\n') + 1)
