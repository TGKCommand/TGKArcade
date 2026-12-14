#!/usr/bin/env python3
"""Builds staff-desert.html (staff-only desert review page) from index.html.
Same renderer as the game: the page is index.html with (1) a head script that pins 'today' to a chosen day
(?day=YYYY-MM-DD, default 2026-12-21, a desert day) and (2) a review panel appended before </body>.
Nothing in the game cores or physics is touched. Run from the repo root:  python3 tools/desert-review/build.py"""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
BIO = sys.argv[1] if len(sys.argv) > 1 else 'desert'
CFG = {'desert': ('2026-12-21', [('2026-12-21','12-21 desert'),('2026-12-09','12-09 desert (night)'),('2026-12-02','12-02 desert'),('2026-12-16','12-16 beach (must be unchanged)')]), 'canyon': ('2026-12-03', [('2026-12-03','12-03 canyon'),('2026-12-05','12-05 canyon'),('2026-12-17','12-17 canyon'),('2026-12-21','12-21 desert (must match the live desert)')])}[BIO]
src = (root / 'index.html').read_text(encoding='utf-8')
head_pin = ('<head><meta name="robots" content="noindex,nofollow"><script>(function(){ var q=/[?&]day=(\\d{4}-\\d{2}-\\d{2})/.exec(location.search), PIN=q?q[1]:"'+CFG[0]+'"; var D=Date, n=D.now.bind(D); '
 'var f=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}), today=f.format(new D(n())); '
 'var off=Math.round((D.parse(today+"T12:00:00Z")-D.parse(PIN+"T12:00:00Z"))/86400000)*86400000; window.__reviewDay=PIN; if(!off) return; window.__visShift=off; '
 'class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; })();</script>')
assert src.count('<head>') >= 1
out = src.replace('<head>', head_pin, 1)
panel = (root / 'tools/desert-review/panel.html').read_text(encoding='utf-8')
panel = panel.replace('{{TITLE}}', BIO.upper()).replace('{{Title}}', BIO.capitalize()).replace('{{DAYS}}', ' '.join('<button data-day="%s">%s</button>' % d for d in CFG[1]))
assert '</body>' in out
i = out.rfind('</body>')
out = out[:i] + panel + out[i:]
(root / ('staff-%s.html' % BIO)).write_text(out, encoding='utf-8')
print('staff-%s.html' % BIO, len(out))
