#!/usr/bin/env python3
"""Builds staff-drift3.html (STAFF-ONLY review of the Phase 3 Drift physics, DEVELOPMENT core core_drift3.js, gates DRIFT5/DSLOPE5/DRIFT6) from index.html.
The page core in index.html equals core_gt3r_live.js; this swaps in core_drift3.js (identical for every real day) with its three drift gates moved to 2026-12-22,
pins 'today' to that day (?day=), answers the Drift/Realistic course request locally on pinned days and refuses run submission. index.html and the server are untouched.
Run from repo root with the backend core path: python3 tools/drift-review/build.py <core_drift3.js>"""
import pathlib, subprocess, datetime, sys
root = pathlib.Path(__file__).resolve().parents[2]
core = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8').rstrip('\n')
core = core.replace("module.exports = TGKCore;", "if (typeof module !== 'undefined') module.exports = TGKCore;")
assert core.count("var DRIFT5 = { from: '2099-01-01' }, DSLOPE5 = { from: '2099-01-01' };") == 1 and core.count("var DRIFT6 = { from: '2099-01-01' };") == 1
core = core.replace("var DRIFT5 = { from: '2099-01-01' }, DSLOPE5 = { from: '2099-01-01' };", "var DRIFT5 = { from: '2026-12-22' }, DSLOPE5 = { from: '2026-12-22' };").replace("var DRIFT6 = { from: '2099-01-01' };", "var DRIFT6 = { from: '2026-12-22' };")
L = (root / 'index.html').read_text(encoding='utf-8').split('\n')
s = 2087; assert L[s].startswith('var TGKCore = (function () {')
e = next(i for i in range(s, 4300) if 'module.exports = TGKCore' in L[i])
L[s:e + 1] = core.split('\n')
src = '\n'.join(L)
try: commit = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, text=True).strip()
except Exception: commit = 'unknown'
stamp = datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')
head_pin = ('<head><meta name="robots" content="noindex,nofollow"><script>(function(){ var q=/[?&]day=(\\d{4}-\\d{2}-\\d{2})/.exec(location.search), PIN=q?q[1]:"2026-12-22"; var D=Date, n=D.now.bind(D); '
 'var f=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}), today=f.format(new D(n())); '
 'var off=Math.round((D.parse(today+"T12:00:00Z")-D.parse(PIN+"T12:00:00Z"))/86400000)*86400000; window.__reviewDay=PIN; if(!off) return; window.__visShift=off; '
 'class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; })();</script>')
shim = (root / 'tools/drift-review/shim.html').read_text(encoding='utf-8')
panel = (root / 'tools/drift-review/panel.html').read_text(encoding='utf-8').replace('{{BUILD}}', commit + ' ' + stamp)
out = src.replace('<head>', head_pin + shim, 1)
i = out.rfind('</body>'); assert i > 0
out = out[:i] + panel + out[i:]
(root / 'staff-drift3.html').write_text(out, encoding='utf-8'); print('staff-drift3.html', len(out), commit)
