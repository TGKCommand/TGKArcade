"""staff-weather.html = the isolation header of staff-world3.html (its own storage, no account, nothing sent) + this branch's index.html + the weather panel. python3 tools/weather/build_page.py"""
import os,re,subprocess,datetime
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');rd=lambda f:open(os.path.join(R,f),encoding='utf8').read()
w=rd('staff-world3.html');h=w[w.index('<head>')+6:w.index('<script>window.__TGK_DEMO')]
def r(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a);h=h.replace(a,b)
r("({arcade:'2026-12-25',drift:'2027-01-22'})[q.get('mode')||'arcade']||'2026-12-28'","({real:'2026-12-28',drift:'2027-01-22'})[q.get('mode')||'real']||'2026-12-28'")
r("/^(arcade|real|drift)$/.test(q.get('mode')||'')?q.get('mode'):'arcade'","/^(real|drift)$/.test(q.get('mode')||'')?q.get('mode'):'real'")
r("|phantom|starter|vrs)$/","|phantom|vanta|starter|vrs)$/")
r("if(/^(day|dusk|night)$/.test(q.get('mood')||'day'))window.__mood=q.get('mood')||'day';","window.__mood='day';window.__wx={};")
r("if(/^(dawn|overcast|mist|rain)$/.test(q.get('wx')||'')){window.__weather=q.get('wx');window.__mood='day';}","var wk=q.get('wx');if(/^[a-z]+$/.test(wk||''))window.__wx.plan=[{t:-120,over:1,kind:wk}];")
s=rd('index.html');assert 'var TGKWX = ' in s
def rs(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]);s=s.replace(a,b)
rs("  var driftMode = false, driftLast = 0;","  var driftMode = window.__stMode === 'drift', driftLast = 0;")
rs("    else { track = C.generateTrack(raceDate, (hintAttempt || dsalt)","    else if (window.__stMode && !pastDate) { track = TGKModes.course(C, window.__stMode, raceDate, 'env1ab', 0); if (!track) throw new Error('staff course'); track.pageSalt = null; }\n    else { track = C.generateTrack(raceDate, (hintAttempt || dsalt)")
s=s.replace('<head>','<head>'+h,1);i=s.rindex('</body>');s=s[:i]+open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'panel.html'),encoding='utf8').read()+s[i:]
open(os.path.join(R,'staff-weather.html'),'w',encoding='utf8').write(s);print('staff-weather.html',len(s))
