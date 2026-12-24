#!/usr/bin/env python3
"""Builds staff-rig.html: STAFF-ONLY review of sim rig direct input Stage A (rig13_core.py + rig13_client.py) from index.html. The page's Drift core gets rig13
from the pinned day, 'today' is pinned (?day=), runs are never sent to the server. index.html, admin.html and the server are untouched. Run from repo root."""
import pathlib, subprocess, datetime, sys
root = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(root / 'tools/drift-review')); import rig13_core, rig13_client
PIN = sys.argv[1] if len(sys.argv) > 1 else '2026-12-24'
src = (root / 'index.html').read_text(encoding='utf-8'); src = rig13_client.apply_client(rig13_core.apply_core(src, PIN)); assert 'RIG13 = { from:' in src
try: commit = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, text=True).strip()
except Exception: commit = 'unknown'
stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC')
head_pin = ('<head><meta name="robots" content="noindex,nofollow"><script>(function(){ var q=/[?&]day=(\\d{4}-\\d{2}-\\d{2})/.exec(location.search), PIN=q?q[1]:"' + PIN + '"; var D=Date, n=D.now.bind(D); '
 'var f=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}), today=f.format(new D(n())); '
 'var off=Math.round((D.parse(today+"T12:00:00Z")-D.parse(PIN+"T12:00:00Z"))/86400000)*86400000; window.__reviewDay=PIN; if(!off) return; window.__visShift=off; '
 'class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; })();</script>')
shim = (root / 'tools/drift-review/shim.html').read_text(encoding='utf-8')
panel = ('<div style="position:fixed;right:6px;top:calc(18px + env(safe-area-inset-top,0px));z-index:71;background:#7a3b1f;color:#fff;font:700 11px/1 system-ui,sans-serif;padding:7px 9px;border-radius:6px;pointer-events:none">SIM RIG STAFF</div>'
 '<div style="position:fixed;left:6px;bottom:calc(4px + env(safe-area-inset-bottom,0px));z-index:71;color:#fff;opacity:.7;font:10px/1.2 system-ui,sans-serif;pointer-events:none">Sim rig stage A: clutch pedal, manual gears, direct steering in Drift (staff only, not live, runs not recorded). Build ' + commit + ' ' + stamp + '</div>')
out = src.replace('<head>', head_pin + shim, 1); i = out.rfind('</body>'); out = out[:i] + panel + out[i:]
(root / 'staff-rig.html').write_text(out, encoding='utf-8'); print('staff-rig.html', len(out), commit, 'pin', PIN)
