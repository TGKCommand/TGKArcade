#!/usr/bin/env python3
"""Builds staff-drift-judge.html: STAFF-ONLY preview of Drift judging Stage 1 (dj_stage1.js) from index.html.
Stage 1 = sections, clipping points, outside zones, touch-and-go, initiation zones, markers, debug overlays and angle telemetry.
It changes NO score, NO physics, NO course: the page drives today's live Drift course and physics; the old markers are hidden and
the old clip pop-up is silenced so they don't confuse the new layout; the old live score still shows and is unchanged.
Drift runs on this page are never sent to the server (answered locally with 403). index.html, admin.html and the server are untouched.
Run from the repo root:  python3 tools/drift-judge/build_stage1.py"""
import pathlib, subprocess, datetime
root = pathlib.Path(__file__).resolve().parents[2]
src = (root / 'index.html').read_text(encoding='utf-8')
mod = (root / 'tools/drift-judge/dj_stage1.js').read_text(encoding='utf-8')

def sub(s, old, new):
    assert s.count(old) == 1, 'anchor not found exactly once: ' + old[:80]
    return s.replace(old, new, 1)

# 1) the world builder draws the Stage 1 markers instead of the old ones on Drift courses
src = sub(src, "if (track.dzones && track.dzones.length) {       // drift course clipping points",
          "if (window.TGKDJ && track.drift === true) { try { root.add(TGKDJ.build(THREE, track, drawnH)); } catch (eDJ) { console.error('drift judge markers', eDJ); } } else if (track.dzones && track.dzones.length) {       // drift course clipping points")
# 2) the observer watches the live run (read-only copy of vehicle state, after each 120 Hz step)
src = sub(src, "sim = wxJoin(cleanResets(new C.Sim(track)));",
          "sim = wxJoin(cleanResets(new C.Sim(track))); if (window.TGKDJ) { try { TGKDJ.attach(sim, track); } catch (eDJ) { } }")
# 3) silence the old INSIDE CLIP / OUTSIDE ZONE pop-up (it refers to the old marker positions); the old score itself is unchanged
src = sub(src, "hud.jT = performance.now() + 1500; var zk = (track.dzones",
          "hud.jT = window.TGKDJ ? 0 : performance.now() + 1500; var zk = (track.dzones")

try: commit = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, text=True).strip()
except Exception: commit = 'unknown'
stamp = datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')
shim = ('<meta name="robots" content="noindex,nofollow"><script>/* STAFF DRIFT JUDGE PREVIEW: Drift runs on this page are never sent to the server. Course requests and everything else go to the network untouched. */'
        '(function () { var F = window.fetch; if (!F) return; function J(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: { "content-type": "application/json" } }); }'
        ' window.fetch = function (u, o) { try { var url = String(u && u.url || u); if (/\\/functions\\/v1\\/submit-(mode|run)/.test(url) && o && typeof o.body === "string") { var b = JSON.parse(o.body);'
        ' if (b && b.mode === "drift" && (Array.isArray(b.log) || b.claimedScore !== undefined)) return Promise.resolve(J({ status: "error", reason: "Staff preview: Drift runs on this page are not recorded" }, 403)); } } catch (e) { }'
        ' return F.apply(this, arguments); }; })();</script><script>\n' + mod + '\n</script>')
badge = ('<div style="position:fixed;right:6px;top:calc(18px + env(safe-area-inset-top,0px));z-index:71;background:#0d6e63;color:#fff;font:700 11px/1.2 system-ui,sans-serif;padding:6px 9px;border-radius:6px;pointer-events:none;text-align:right">'
         'DRIFT JUDGE STAGE 1 STAFF<br><span style="font-weight:400;opacity:.85">build ' + stamp + ' \u00b7 ' + commit + '</span></div>'
         '<div style="position:fixed;left:6px;bottom:calc(4px + env(safe-area-inset-bottom,0px));z-index:71;color:#fff;opacity:.7;font:10px/1.2 system-ui,sans-serif;pointer-events:none">'
         'Drift judge Stage 1: new markers and overlays only. Score, physics and course are the live ones. Runs here are not recorded. J toggles debug.</div>')
out = src.replace('<head>', '<head>' + shim, 1); i = out.rfind('</body>'); out = out[:i] + badge + out[i:]
(root / 'staff-drift-judge.html').write_text(out, encoding='utf-8'); print('staff-drift-judge.html', len(out), commit, stamp)
