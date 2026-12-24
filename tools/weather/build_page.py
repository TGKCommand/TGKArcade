"""staff-weather.html = the isolation header of staff-world3.html (its own storage, no account, nothing sent) + this branch's index.html + the weather panel. python3 tools/weather/build_page.py"""
import os,re,subprocess,datetime
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');rd=lambda f:open(os.path.join(R,f),encoding='utf8').read()
w=rd('staff-world3.html');h=w[w.index('<head>')+6:w.index('<script>window.__TGK_DEMO')]
def r(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a);h=h.replace(a,b)
r("({arcade:'2026-12-25',drift:'2027-01-22'})[q.get('mode')||'arcade']||'2026-12-28'","({arcade:'2026-12-25',real:'2026-12-28',drift:'2027-01-22'})[q.get('mode')||'real']||'2026-12-28'")
r("/^(arcade|real|drift)$/.test(q.get('mode')||'')?q.get('mode'):'arcade'","/^(arcade|real|drift)$/.test(q.get('mode')||'')?q.get('mode'):'real'")
r("|phantom|starter|vrs)$/","|phantom|vanta|outrider|ronin|starter|vrs)$/")
r("if(/^(day|dusk|night)$/.test(q.get('mood')||'day'))window.__mood=q.get('mood')||'day';","window.__mood='day';window.__wx={};window.__wxFeel=q.get('feel')!=='0';")
r("if(/^(dawn|overcast|mist|rain)$/.test(q.get('wx')||'')){window.__weather=q.get('wx');window.__mood='day';}","var wk=q.get('wx');if(/^[a-z]+$/.test(wk||'')){window.__wx.plan=[{t:-120,over:1,kind:wk}];if(/snow|bliz/.test(wk))window.__wx.temp=-4;else if(/rain|^storm/.test(wk))window.__wx.temp=14;}")
assert h.count('new URLSearchParams(location.search)')==2,h.count('new URLSearchParams(location.search)')
h=h.replace('new URLSearchParams(location.search)','new URLSearchParams(window.__wxQ())')
r("({arcade:'2026-12-25',real:'2026-12-28',drift:'2027-01-22'})[q.get('mode')||'real']||'2026-12-28'","({arcade:'2026-12-30',real:'2026-12-31',drift:'2027-01-05'})[q.get('mode')||'real']||'2026-12-31'")       # the Circuit: open, easy to read, same corners every time
r("if(off){class F extends D","window.__wxSetup();if(off){class F extends D")
i=h.index('<script>(function(){');h=h[:i]+'<script>'+open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'drive.js'),encoding='utf8').read()+'</script>'+h[i:]
i=h.index('<script>(function(){');AC=open(os.environ.get('ARCADE_CORE','/tmp/work/be_wx/supabase/functions/submit-mode/core_arcade.js'),encoding='utf8').read().replace('export default TGKCoreArcadeA;','');h=h[:i]+'<script>\n'+AC+'\n</script>'+h[i:]       # the live Arcade physics, unchanged
s=rd('index.html');assert 'var TGKWX = ' in s
def rs(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]);s=s.replace(a,b)
rs("  var driftMode = false, driftLast = 0;","  var driftMode = window.__stMode === 'drift', driftLast = 0;")
rs("    else { track = C.generateTrack(raceDate, (hintAttempt || dsalt)","    else if (window.__stMode && !pastDate) { C = window.__stMode === 'arcade' ? window.TGKCoreArcadeA : TGKCore; W.setCore(C); var CW = window.__wxFeel ? Object.assign(Object.create(C), { generateTrack: function (d, h) { return C.generateTrack(d, Object.assign({}, h, { wx: 1 })); } }) : C; track = TGKModes.course(CW, window.__stMode, raceDate, 'env1ab', 0); if (!track) throw new Error('staff course'); track.pageSalt = null; wxStaff(track); }\n    else { track = C.generateTrack(raceDate, (hintAttempt || dsalt)")
rs("    if (driftMode) { var dvs = driftSaltFor(raceDate); track = C.generateTrack(raceDate, dvs ? { drift: 1, dsalt: dvs } : { drift: 1 });","    var wxStaff = function (t) { if (t.wx === true || window.__stMode === 'arcade') { if (window.__wx && window.__wx.ahead) window.__wx.dir = window.__wxInto(t); t.wxO = window.__wx; t.wxOn = true; if (window.__wxFix) t._wx = window.__wxFixed(t, window.__wxFix); } };\n    if (driftMode) { var dvs = driftSaltFor(raceDate); track = C.generateTrack(raceDate, dvs ? { drift: 1, dsalt: dvs } : { drift: 1 });")
rs("var o = window.__wx || {}, e = track.wx === true","var o = window.__wx || {}, e = window.__wxFix && track._wx ? track._wx.fork() : track.wx === true")
rs("    if (track.oldPhys) track.sig += '.old' + track.oldPhys;","    if (track.wx === true || window.__stMode === 'arcade') track.sig += '.wx2.' + (window.__wxT ? window.__wxT.id : 'own'); if (track.oldPhys) track.sig += '.old' + track.oldPhys;")
rs("  function parRun() {\n","  function parRun() {\n    if (!window.__wxPar) return null;       /* the PAR car is off on the test page unless asked for */\n")
rs("  function ghostSource() {\n","""  window.__wxR = { restart: function () { if (track) startRace(true); }, state: function () { return state; },
    /* the weather was changed by hand: every ghost and the PAR lap belong to the old weather, so they go. Runs driven from now on are kept under the new weather. */
    changed: function (e) { if (!track.sigWx) track.sigWx = track.sig; var h = 5381, z = JSON.stringify([e.plan, e.temp0, e.wind0]), i; for (i = 0; i < z.length; i++) h = (h * 33 + z.charCodeAt(i)) >>> 0; track.sig = track.sigWx + '.c' + h.toString(36);
      Object.keys(track).forEach(function (k) { if (/^_g3p/.test(k)) delete track[k]; }); parCache = { key: '', run: null }; ghostPick = null; ghost = null; if (ghostCar) ghostCar.group.visible = false; } };
  function ghostSource() {\n""")
s=s.replace('<head>','<head>'+h,1);i=s.rindex('</body>');s=s[:i]+open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'panel.html'),encoding='utf8').read()+s[i:]
OUT='staff-weather.html'
if os.environ.get('ARCADE_PAGE')=='1':       # staff-arcade-weather.html: the same page, opening in Arcade, with the Arcade core that feels the weather (ARCADE_CORE = what tools/arcade-weather/patch.py in the backend repo wrote)
    OUT='staff-arcade-weather.html';assert 'ARCADE WEATHER' in AC
    assert s.count("q.get('mode')||'real'")>=1;s=s.replace("q.get('mode')||'real'","q.get('mode')||'arcade'")
    rs("?q.get('mode'):'real'","?q.get('mode'):'arcade'")
    rs('Arcade shows all the weather. Its handling is the live Arcade handling, unchanged.','NEW: the Arcade car feels the road under its tires. Pick "Rain, live physics" to compare with today. Practice only, nothing is sent.')
    rs('#demoPick{display:none!important}','@media(orientation:portrait){#wxB{right:auto!important;left:14px!important;top:calc(env(safe-area-inset-top,0px) + 250px)!important}#wxH{right:auto!important;left:92px!important;top:calc(env(safe-area-inset-top,0px) + 247px)!important}}#demoPick{display:none!important}')
    s=s.replace('</body>','<div style="position:fixed;left:calc(env(safe-area-inset-left,0px) + 6px);top:calc(env(safe-area-inset-top,0px) + 2px);z-index:99989;font:600 10px/1.3 system-ui,sans-serif;color:#fff;background:#0009;border-radius:5px;padding:2px 6px;pointer-events:none">Arcade weather test '+os.environ.get('BUILD','')+'</div></body>') if s.count('</body>')==1 else s[:s.rindex('</body>')]+'<div style="position:fixed;left:6px;top:calc(env(safe-area-inset-top,0px) + 2px);z-index:99989;font:600 10px/1.3 system-ui,sans-serif;color:#fff;background:#0009;border-radius:5px;padding:2px 6px;pointer-events:none">Arcade weather test '+os.environ.get('BUILD','')+'</div>'+s[s.rindex('</body>'):]
open(os.path.join(R,OUT),'w',encoding='utf8').write(s);print(OUT,len(s))
