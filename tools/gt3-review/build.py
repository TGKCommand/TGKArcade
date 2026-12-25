#!/usr/bin/env python3
"""Builds staff-gt3b1.html: STAFF-ONLY review of the GT3 brakes, phase 1 (brake1.py), from index.html. 'Today' is pinned (?day=), runs are never sent to the server (drift-review/shim.html).
?old=1 drives the live gt3-r6.1 car on the same course. index.html, admin.html and the server are untouched. Run from the repo root."""
import pathlib, subprocess, datetime, sys
root = pathlib.Path(__file__).resolve().parents[2]; sys.path.insert(0, str(root / 'tools/gt3-review')); import brake1
PIN = sys.argv[1]; src = brake1.apply((root / 'index.html').read_text(encoding='utf-8'), PIN)
G = "var GT3B1 = { from: '%s' }" % PIN; assert src.count(G) == 1
src = src.replace(G, "var GT3B1 = { from: typeof location !== 'undefined' && /[?&]old=1/.test(location.search) ? '9999-12-31' : '%s' }" % PIN)
old = (root / 'tools/drift-review/build9.py').read_text(encoding='utf-8'); a = old.index("head_pin = ("); b = old.index("shim = (root"); exec(old[a:b])       # the same day pin as the Drift review pages
commit = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, text=True).strip(); stamp = datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')
shim = (root / 'tools/drift-review/shim.html').read_text(encoding='utf-8')
panel = ('<div id="gb1" style="position:fixed;right:6px;top:calc(18px + env(safe-area-inset-top,0px));z-index:71;background:#1f4f7a;color:#fff;font:700 11px/1 system-ui,sans-serif;padding:7px 9px;border-radius:6px;pointer-events:none">GT3 BRAKES 1 STAFF</div>'
 '<div style="position:fixed;left:6px;bottom:calc(4px + env(safe-area-inset-bottom,0px));z-index:71;color:#fff;opacity:.7;font:10px/1.2 system-ui,sans-serif;pointer-events:none">Realistic only. Runs not recorded. Build ' + commit + ' ' + stamp + '</div>'
 '<script>if(/[?&]old=1/.test(location.search)){var g=document.getElementById("gb1");g.textContent="LIVE CAR r6.1 (compare)";g.style.background="#555";}</script>')
out = src.replace('<head>', head_pin + shim, 1); i = out.rfind('</body>'); out = out[:i] + panel + out[i:]
(root / 'staff-gt3b1.html').write_text(out, encoding='utf-8'); print('staff-gt3b1.html', len(out), commit, 'pin', PIN)
