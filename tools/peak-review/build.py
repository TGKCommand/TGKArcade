#!/usr/bin/env python3
"""Builds staff-mountain.html (staff-only Pikes Peak mountain review page) from index.html.
Same renderer as the game: the page is index.html with (1) a head script that pins 'today' to a chosen day
(?day=YYYY-MM-DD) and turns the review-only Pikes Peak look on (window.__peak, so it is NOT part of the daily rotation) and
(2) a review panel appended before </body>. Nothing in the game cores or physics is touched.
Run from the repo root:  python3 tools/peak-review/build.py"""
import pathlib
root = pathlib.Path(__file__).resolve().parents[2]
DEFAULT = '2026-12-19'
DAYS = [('2026-12-19', 'DAY1'), ]
src = (root / 'index.html').read_text(encoding='utf-8')
import json, sys
cfg = json.loads((root / 'tools/peak-review/days.json').read_text()) if (root / 'tools/peak-review/days.json').exists() else {'default': DEFAULT, 'days': DAYS}
head_pin = ('<head><meta name="robots" content="noindex,nofollow"><script>(function(){ var q=/[?&]day=(\\d{4}-\\d{2}-\\d{2})/.exec(location.search), PIN=q?q[1]:"'+cfg['default']+'"; var D=Date, n=D.now.bind(D); '
 'window.__peak = !/[?&]peak=0\\b/.test(location.search); window.__peakCollide = !/[?&]collide=0\\b/.test(location.search); '
 'var f=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}), today=f.format(new D(n())); '
 'var off=Math.round((D.parse(today+"T12:00:00Z")-D.parse(PIN+"T12:00:00Z"))/86400000)*86400000; window.__reviewDay=PIN; if(!off) return; window.__visShift=off; '
 'class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; })();</script>')
assert src.count('<head>') >= 1
out = src.replace('<head>', head_pin, 1)
panel = (root / 'tools/peak-review/panel.html').read_text(encoding='utf-8') if (root / 'tools/peak-review/panel.html').exists() else ''
panel = panel.replace('{{DAYS}}', ' '.join('<button data-day="%s">%s</button>' % tuple(d) for d in cfg['days']))
i = out.rfind('</body>')
out = out[:i] + panel + out[i:]
(root / 'staff-mountain.html').write_text(out, encoding='utf-8')
print('staff-mountain.html', len(out))
