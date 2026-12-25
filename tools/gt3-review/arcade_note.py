#!/usr/bin/env python3
"""Staff GT3 pages only (no physics): these pages pin a future day, so the server answers Arcade's course request with 'that competition is closed'. This answers that one request on the page itself, with a plain note.
Realistic and Drift stay with drift-review/shim.html; every other request goes to the network. usage: arcade_note.py <staff page> ..."""
import sys
MARK = '<!--GT3-ARCADE-NOTE-->'
JS = MARK + """<script>(function () { var F = window.fetch; if (!F) return;
  window.fetch = function (u, o) { try { if (/\\/functions\\/v1\\/submit-mode/.test(String(u && u.url || u)) && o && typeof o.body === 'string') { var b = JSON.parse(o.body); if (b.mode === 'arcade' && b.action === 'course' && b.raceDate === window.__reviewDay)
        return Promise.resolve(new Response(JSON.stringify({ status: 'rejected', reason: 'This staff page tests Realistic only. Race Arcade in the main game' }), { status: 200, headers: { 'content-type': 'application/json' } })); } } catch (e) { }
    return F.apply(this, arguments); }; })();</script>"""
if __name__ == '__main__':
    for p in sys.argv[1:]:
        s = open(p, encoding='utf-8').read()
        if MARK in s: print(p, 'already done'); continue
        k = s.index('return F.apply(this, arguments); }; })();</script>') + len('return F.apply(this, arguments); }; })();</script>')       # straight after the page's own shim
        open(p, 'w', encoding='utf-8').write(s[:k] + JS + s[k:]); print(p, 'note added')
