#!/usr/bin/env python3
"""Builds staff-gt3r.html (STAFF-ONLY review page of the GT3 R Realistic physics, phases 1 to 5, plus the six-speed HUD and engine audio) from index.html.
The page is index.html with (1) a head script that pins 'today' to a chosen day (?day=YYYY-MM-DD, default 2026-12-22, the first day all five phases are live),
(2) a head shim that answers Realistic's course request and refuses run submissions on those future days LOCALLY, so the page works before the server has the new
physics and nothing from this page is ever recorded, and (3) a small review panel. Nothing in the game cores or physics is touched; production index.html is unchanged.
Run from the repo root:  python3 tools/gt3r-review/build.py"""
import pathlib, subprocess, datetime
root = pathlib.Path(__file__).resolve().parents[2]
src = (root / 'index.html').read_text(encoding='utf-8')
try: commit = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, text=True).strip()
except Exception: commit = 'unknown'
stamp = datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')
head_pin = ('<head><meta name="robots" content="noindex,nofollow"><script>(function(){ var q=/[?&]day=(\\d{4}-\\d{2}-\\d{2})/.exec(location.search), PIN=q?q[1]:"2026-12-22"; var D=Date, n=D.now.bind(D); '
 'var f=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}), today=f.format(new D(n())); '
 'var off=Math.round((D.parse(today+"T12:00:00Z")-D.parse(PIN+"T12:00:00Z"))/86400000)*86400000; window.__reviewDay=PIN; if(!off) return; window.__visShift=off; '
 'class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; })();</script>')
shim = (root / 'tools/gt3r-review/shim.html').read_text(encoding='utf-8')
panel = (root / 'tools/gt3r-review/panel.html').read_text(encoding='utf-8').replace('{{BUILD}}', commit + ' ' + stamp)
assert src.count('<head>') >= 1
out = src.replace('<head>', head_pin + shim, 1)
i = out.rfind('</body>'); assert i > 0
out = out[:i] + panel + out[i:]
(root / 'staff-gt3r.html').write_text(out, encoding='utf-8')
print('staff-gt3r.html', len(out), commit)
