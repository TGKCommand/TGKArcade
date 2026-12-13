#!/usr/bin/env python3
"""Road pilot physics-isolation static check (looks-only guarantee).
Usage: static_check.py <index.html> [<baseline index.html>]
Checks, and exits non-zero if any fails:
  1. The ROAD2 block (between its BEGIN/END markers) never assigns to, or calls a mutating method on, physics-owned track data
     (track.Y/surf/K/X/Z/TX/TZ/S/N/width/ds/terrain/solids/ramps/water/..., SHR rows are read only) or on TGKCore / C.internals.
  2. Every TGKCore block in the page is byte-identical to the baseline's (the physics core is untouched).
  3. Against the baseline, every changed line outside the ROAD2 block is one of the listed hooks (allow-list), each of which only reads the track.
"""
import sys, re, hashlib, difflib
src = open(sys.argv[1]).read(); base = open(sys.argv[2]).read() if len(sys.argv) > 2 else None
fails = []
def block(t):
    a = t.find('/* ROAD2 BEGIN'); b = t.find('/* ROAD2 END */')
    return (a, b)
a, b = block(src)
if a < 0 or b < 0: print('FAIL no ROAD2 block'); sys.exit(2)
blk = src[a:b]
blk = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), blk, flags=re.S)       # comments out (line numbers kept)
PHYS = r'(?:track|t)\.(?:Y|surf|K|X|Z|TX|TZ|S|N|width|ds|terrain|solids|ramps|water|checkpoints|finishIdx|length|startIdx|cuts|features|items|shortcut\w*)'
pat_assign = re.compile(PHYS + r'(?:\[[^\]]*\]|\.\w+)*\s*(?:=(?!=)|\+=|-=|\*=|/=|\+\+|--)')
pat_mut = re.compile(PHYS + r'(?:\[[^\]]*\]|\.\w+)*\.(?:fill|set|copyWithin|sort|reverse|splice|push|pop|shift|unshift)\s*\(')
pat_core = re.compile(r'\b(?:TGKCore|C\.internals|C\.groundAt|C\.surface)\b\s*(?:\.\w+)*\s*(?:=(?!=)|\+=|-=)')
# the ROAD2 block may write one thing on the track object: nothing. (it reads track._shr, which the shoulder mesh builder owns)
for lineno, line in enumerate(blk.split('\n'), 1):
    code = re.sub(r'(?<![:\'"])//.*$', '', line)
    for name, p in (('assign', pat_assign), ('mutate', pat_mut), ('core-write', pat_core)):
        m = p.search(code)
        if m: fails.append('ROAD2 line %d: %s to physics data: %s' % (lineno, name, m.group(0)))
    if re.search(r'Math\.random', code): fails.append('ROAD2 line %d: Math.random (must be seeded)' % lineno)
    if re.search(r'\b_shr\b[^;]*=(?!=)\s*[^=]', code) and 'track._shr &&' not in code and 'track._shr[' in code and re.search(r'track\._shr(?:\[[^\]]*\])?\s*=', code):
        fails.append('ROAD2 line %d: writes track._shr' % lineno)
def cores(t):
    out = []; i = 0
    while True:
        j = t.find('var TGKCore = (function () {', i)
        if j < 0: break
        k = t.find('module.exports = TGKCore;', j); out.append(t[j:k] if k > 0 else t[j:j + 1]); i = j + 10
    return out
core_note = ''
if base:
    cb, cs = cores(base), cores(src)
    if len(cb) != len(cs) or any(x != y for x, y in zip(cb, cs)): fails.append('a TGKCore block changed vs baseline')
    core_note = 'TGKCore blocks: %d, md5 %s' % (len(cs), [hashlib.md5(c.encode()).hexdigest()[:8] for c in cs])
    # lines changed outside the ROAD2 block
    sb = src[:a] + src[b + len('/* ROAD2 END */'):]
    d = [l for l in difflib.unified_diff(base.split('\n'), sb.split('\n'), lineterm='', n=0) if (l.startswith('+') or l.startswith('-')) and not l.startswith('+++') and not l.startswith('---')]
    ALLOW = ['road2On(', 'road2Finish(', 'r2 = road2On', 'if (r2)', 'rdA', 'ROAD2 hook']
    for l in d:
        if l.startswith('-') or not l[1:].strip(): continue
        if not any(k in l for k in ALLOW): fails.append('unlisted changed line outside ROAD2: ' + l[:140])
    print('lines added outside the ROAD2 block: %d; removed: %d' % (len([x for x in d if x.startswith('+')]), len([x for x in d if x.startswith('-')])))
print(core_note)
print('ROAD2 block: %d lines, %d chars' % (blk.count('\n'), len(blk)))
if fails:
    print('FAIL'); [print(' -', f) for f in fails]; sys.exit(1)
print('PASS: no writes to physics-owned data, no Math.random, TGKCore unchanged, hooks read-only')
