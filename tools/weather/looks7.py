"""NO MORE INDUSTRIAL (Jon, 2026-12-23), in every mode's course generator. On from race day 2026-12-24, and on 2026-12-23 only for a course made again after this went live (a mode's salt then starts with zzz). A day whose turn it was gets another look, one no other mode has that day.
Look only: every other day's look, and every car's physics, is what it was."""
LOOKS = """  /* (LOOKS 7) the Industrial look is retired: from 2026-12-24, and on 2026-12-23 for a course made again after this went live. A day that would have worn it wears another look that no other mode has that day */
  var LOOKS7 = { from: '2026-12-24', redo: '2026-12-23' };
  function new7On(date, salt) { return typeof date === 'string' && (date.slice(0, 10) >= LOOKS7.from || (date.slice(0, 10) === LOOKS7.redo && typeof salt === 'string' && (salt.length === 7 ? salt.slice(1, 4) === 'zzz' : /^[a-z0-9]{4}$/.test(salt)))); }
  function lookOfDay(date, salt, off) {
    var r = lookOfDay6(date, salt, off); if (r[0] !== 'industrial' || !new7On(date, salt)) return r; var used = {}, q, L; [0, 3, 6].forEach(function (o) { used[lookOfDayBase(date, o)[0]] = 1; });
    L = LOOKS11.filter(function (l) { return l[0] !== 'industrial' && !used[l[0]]; }); q = salt && !(salt.length === 7 && salt.charAt(1) !== 'z') ? salt : ''; return L[hashSeed('TGK-LOOKS7-' + date + '~' + q) % L.length];
  }
"""
def looks(c):
    a = "  function lookOfDay(date, salt, off) {\n"
    if c.count(a) != 1: raise SystemExit('looks anchor %d' % c.count(a))
    return c.replace(a, LOOKS + "  function lookOfDay6(date, salt, off) {\n")
def arcade(s):
    """the Arcade core: the look rule above and its new id. Nothing else"""
    s = looks(s); a = "tk.cave6 = true; tk.physics = 'arcade-x-proto.9'; }"
    if s.count(a) != 1: raise SystemExit('arcade id anchor %d' % s.count(a))
    return s.replace(a, a + " if (tk && tk.cave6 === true && new7On(d, h.salt)) tk.physics = 'arcade-x-proto.10';")
def modes(m):
    """the mode table: new ids, and the course made again today"""
    for a, b in (("var VERSION = 'modes.17';", "var VERSION = 'modes.18';"),
      ("next: [{ physics: 'arcade-x-proto.9', from: '2026-12-24' }", "next: [{ physics: 'arcade-x-proto.10', from: '2026-12-24' }, { physics: 'arcade-x-proto.9', from: '2026-12-24' }"),
      ("next: [{ physics: 'gt3-r5.6', from: '2026-12-24' }", "next: [{ physics: 'gt3-r6.1', from: '2026-12-24' }, { physics: 'gt3-r5.6', from: '2026-12-24' }"),
      ("next: [{ physics: 'drift-d6.6', from: '2026-12-24' }", "next: [{ physics: 'drift-d6.7', from: '2026-12-24' }, { physics: 'drift-d6.6', from: '2026-12-24' }"),
      ("salt.charAt(0) === 'z') return mode === 'arcade' ?", "salt.charAt(0) === 'z') return salt.slice(0, 3) === 'zzz' ? (mode === 'arcade' ? 'arcade-x-proto.10' : 'gt3-r6.1') : mode === 'arcade' ?")):
        if m.count(a) != 1: raise SystemExit('modes anchor %d: %s' % (m.count(a), a))
        m = m.replace(a, b)
    return m
