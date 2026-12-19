#!/usr/bin/env python3
"""Builds staff-arcade-x.html: a frozen copy of the game (index.html) with the Arcade X prototype physics (physics id arcade-x-proto.1)
plugged into the page's existing staff-only Arcade physics preview switch as option X. Practice only: the page's preview path never sends a run.
Usage: python3 tools/arcade-x/build_staff_page.py /path/to/arcade_x_core.js"""
import sys, hashlib
core = open(sys.argv[1], encoding='utf-8').read()
html = open('index.html', encoding='utf-8').read()
n = 0
def rp(a, b):
    global html, n
    c = html.count(a)
    if c != 1: sys.exit('PATCH FAILED (%d): %s' % (c, a[:80]))
    html = html.replace(a, b); n += 1
h = hashlib.md5(core.encode()).hexdigest()
# 1. the new core, as its own object (never touches TGKCore or TGKCoreArcadeA)
rp('<script>window.TGK_CONFIG = {', '<script>/* ARCADE X PROTOTYPE core, md5 %s */\n%s\n</script>\n<script>window.TGK_CONFIG = {' % (h, core))
rp('<head><script>window.__TGK_DEMO=true;', '<head><meta name="robots" content="noindex,nofollow"><title>TGK Arcade X prototype (staff)</title><script>window.__TGK_DEMO=true;')
# 2. the switch: option X, its table entry, the class
rp("<option value=\"B\">B: hybrid, 3 December driving on the current four-corner suspension (today's course)</option></select></div>",
   "<option value=\"B\">B: hybrid, 3 December driving on the current four-corner suspension (today's course)</option><option value=\"X\">X: NEW Arcade prototype physics arcade-x-proto.1 (today's course)</option></select></div>"
   "<div class=\"srow\" id=\"setAxRow\" style=\"display:none\"><span>Arcade X vehicle class</span><select id=\"setAxClass\" aria-label=\"Arcade X vehicle class\"><option value=\"super\">Supercar: stable, high grip and downforce</option><option value=\"muscle\">Muscle: hard launch, tail-happy on throttle</option><option value=\"light\">Lightweight: quick steering, slides easily, lower top speed</option><option value=\"offroad\">Off-road: soft, rolls a lot, forgiving, slower</option></select></div>")
rp("B: { obj: 'TGKCoreArcadeB', id: 'arcade-b-dec3-hybrid.1', label: 'ARCADE B \\u00b7 HYBRID', flag: 'arcadeB', file: 'arcade-b', v: '1' } };",
   "B: { obj: 'TGKCoreArcadeB', id: 'arcade-b-dec3-hybrid.1', label: 'ARCADE B \\u00b7 HYBRID', flag: 'arcadeB', file: 'arcade-b', v: '1' }, X: { obj: 'TGKCoreArcadeX', id: 'arcade-x-proto.1', label: 'ARCADE X \\u00b7 PROTOTYPE', flag: 'arcadeX', file: 'arcade-x', v: '1' } };")
rp("aopt[ARC[arcPrev].flag] = 1; track = C.generateTrack(raceDate, aopt);", "aopt[ARC[arcPrev].flag] = 1; if (arcPrev === 'X') aopt.axClass = window.__axClass || 'super'; track = C.generateTrack(raceDate, aopt);")
# 3. boost: key B, a touch pad, a meter, the class picker
rp("Space: B.HB, KeyR: B.RECOVER };", "Space: B.HB, KeyR: B.RECOVER, KeyB: 1048576, ShiftLeft: 1048576, ShiftRight: 1048576 };")
rp('<div class="tp" id="tRec" data-bit="32" role="button" aria-label="Recover to last gate">RECOVER</div>', '<div class="tp" id="tRec" data-bit="32" role="button" aria-label="Recover to last gate">RECOVER</div>\n    <div class="tp" id="tBoost" data-bit="1048576" role="button" aria-label="Boost">BOOST</div>')
css = ("#tBoost{display:none;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px) + 34vh + 34px + min(15vh,64px) + 10px);width:min(22vw,124px);height:min(15vh,64px);font-size:15px;border-color:#ffb020;color:#ffb020}"
       "body.touch.portrait #tBoost{right:max(10px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px) + 16px + var(--ph) + 10px + 58px);width:clamp(70px,22vw,98px);height:48px;font-size:13px}"
       "body.axon.touch #tBoost{display:flex}"
       "#axBar{display:none;position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);transform:translateX(-50%);max-width:52vw;z-index:60;background:rgba(0,0,0,.6);border:1px solid rgba(255,176,32,.7);border-radius:10px;padding:4px 10px;color:#ffb020;font:700 12px system-ui,sans-serif;letter-spacing:.05em;pointer-events:none;text-align:center}"
       "#axBar i{display:block;height:6px;margin-top:3px;border-radius:3px;background:#ffb020;width:0}"
       "body.axon #axBar{display:block}")
rp("</style>\n</head>", "%s</style>\n</head>" % css) if html.count("</style>\n</head>") == 1 else sys.exit('no style anchor')
js = r"""
    /* ARCADE X PREVIEW EXTRAS (staff page only): class picker, boost meter, banner */
    (function () {
      var sel = $('setAxClass'), row = $('setAxRow'), bar = document.createElement('div'); bar.id = 'axBar'; bar.innerHTML = '<span id="axTxt"></span><i id="axFill"></i>'; document.body.appendChild(bar);
      var saved = store.get('tgk.axclass'); if (saved && /^(super|muscle|light|offroad)$/.test(saved)) sel.value = saved; window.__axClass = sel.value;
      sel.addEventListener('change', function () { window.__axClass = sel.value; store.set('tgk.axclass', sel.value); if (arcPrev === 'X' && state === 'menu') { try { playDay(C.chicagoDate(Date.now())); } catch (e) { } toast('Arcade X class: ' + sel.options[sel.selectedIndex].text.split(':')[0]); } else if (arcPrev !== 'X') toast('Pick option X in Arcade physics preview to use this'); });
      setInterval(function () { var on = arcPrev === 'X' && !!(auth && auth.staff); document.body.classList.toggle('axon', on); row.style.display = (auth && auth.staff) ? '' : 'none'; if (!on || !sim) return; var e = sim.boostE || 0, t = $('axTxt'), f = $('axFill'); if (t) t.textContent = 'ARCADE X \u00b7 ' + ((track && track.axClass) || '').toUpperCase() + ' \u00b7 BOOST ' + Math.round(e * 100) + '%' + (sim.boosting ? ' \u00b7 ON' : '') + ' (B or Shift, or the BOOST pad)'; if (f) f.style.width = Math.round(e * 100) + '%'; }, 100);
    })();
"""
anchor = "    $('setEnv').addEventListener('change', function () { var on = !!(auth && auth.staff && $('setEnv').value === '1');"
rp(anchor, js + anchor)
open('staff-arcade-x.html', 'w', encoding='utf-8').write(html)
print('wrote staff-arcade-x.html', len(html), 'bytes,', n, 'patches, core md5', h)
