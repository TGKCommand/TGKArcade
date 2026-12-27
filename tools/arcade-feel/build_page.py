"""staff-arcade-feel.html = the isolation header of staff-arcade-weather.html (own storage, no account, network blocked, nothing sent) + index.html + the Arcade core with the feel settings (feel.py) + a small panel.
   python3 tools/arcade-feel/build_page.py <live core_arcade.js>"""
import os,sys
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import feel
rd=lambda f:open(os.path.join(R,f),encoding='utf8').read()
w=rd('staff-arcade-weather.html');h=w[w.index('<head>')+6:w.index('<script>window.__TGK_DEMO')];i=h.index('<script>\n// GENERATED: Arcade physics');j=h.index('</script>',i)
AC=feel.apply(open(sys.argv[1],encoding='utf8').read()).replace('export default TGKCoreArcadeA;','')
h=h[:i]+'<script>window.__af=(/^[012]$/.test(new URLSearchParams(location.search).get("af")||"")?+new URLSearchParams(location.search).get("af"):1);</script><script>\n'+AC+'\n</script>'+h[j+9:]
a="t=P.filter(function(x){return x.id===q.get('test')})[0]||(q.get('wx')?null:P.filter(function(x){return x.id==='random'})[0])";assert h.count(a)==1;h=h.replace(a,"t=P.filter(function(x){return x.id===(q.get('test')||'dry')})[0]")
s=rd('index.html')
def rs(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]);s=s.replace(a,b)
rs("  var driftMode = false, driftLast = 0;","  var driftMode = window.__stMode === 'drift', driftLast = 0;")
rs("    else { track = C.generateTrack(raceDate, (hintAttempt || dsalt)","    else if (window.__stMode && !pastDate) { C = window.TGKCoreArcadeA; W.setCore(C); var wrap = function (x) { return Object.assign(Object.create(C), { generateTrack: function (d, h) { return C.generateTrack(d, Object.assign({}, h, { wx: 1 }, x)); } }); }; track = TGKModes.course(wrap({}), 'arcade', raceDate, 'env1ab', 0); if (track && window.__af) track = TGKModes.course(wrap({ feel: window.__af, attempt: track.attempt }), 'arcade', raceDate, 'env1ab', 0); if (!track) throw new Error('staff course'); track.pageSalt = null; if (window.__wx && window.__wx.ahead) window.__wx.dir = window.__wxInto(track); track.wxO = window.__wx; track.wxOn = true; if (window.__wxFix) track._wx = window.__wxFixed(track, window.__wxFix); }\n    else { track = C.generateTrack(raceDate, (hintAttempt || dsalt)")
rs("var o = window.__wx || {}, e = track.wx === true","var o = window.__wx || {}, e = window.__wxFix && track._wx ? track._wx.fork() : track.wx === true")
rs("    if (track.oldPhys) track.sig += '.old' + track.oldPhys;","    track.sig += '.af' + window.__af + '.' + (window.__wxT ? window.__wxT.id : 'own'); if (track.oldPhys) track.sig += '.old' + track.oldPhys;")
rs("  function parRun() {\n","  function parRun() {\n    return null;       /* no PAR car on the test page */\n")
rs("  function ghostSource() {\n","  window.__wxR = { restart: function () { if (track) startRace(true); }, state: function () { return state; } };\n  function ghostSource() {\n")
# looks only: the body moves more on its springs, and the view widens more with speed
rs("var S = { k: 0.22,","var S = { k: [0.22, 0.42, 0.62][window.__af || 0],")
rs("    var targetFov = 60 + Math.min(speed, 70) * 0.09 +","    var targetFov = 60 + Math.min(speed, 80) * [0, 0.12, 0.2][window.__af || 0] + Math.min(speed, 70) * 0.09 +")
s=s.replace('<head>','<head>'+h,1);i=s.rindex('</body>');s=s[:i]+rd('tools/arcade-feel/panel.html')+s[i:]
open(os.path.join(R,'staff-arcade-feel.html'),'w',encoding='utf8').write(s);print('staff-arcade-feel.html',len(s))
