"""Puts the faster opening into the live Rally page. Once only: it stops if it is already there.   python3 tools/rally-load/live.py   (staff.py works on the page as it was before this)"""
import sys, hashlib; sys.dont_write_bytecode = True; sys.path.insert(0, 'tools/rally-load'); import patch
rd = lambda f: open(f, encoding='utf-8', newline='').read(); wr = lambda f, t: open(f, 'w', encoding='utf-8', newline='').write(t); st = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:8]
W = 'assets/rally/world.js'; w, s, old = rd(W), rd('rally.html'), st(W); assert '(LOADING)' not in w + s, 'already there'; assert s.count(old) == 2, s.count(old)
w = patch.world(w).replace('GWSTAMP', st('assets/rally/groundwork.js')); s = patch.page(s); wr(W, w); wr('rally.html', s.replace(old, st(W))); print(old, '->', st(W))
