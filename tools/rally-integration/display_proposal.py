"""PROPOSAL, NOT APPLIED: the clear race display in Rally. python3 hud.py index.html rally_in.html rally_out.html"""
import sys,re
a=open(sys.argv[1],encoding='utf-8',newline='').read(); s=open(sys.argv[2],encoding='utf-8',newline='').read()
def sub(x,y):
    global s; assert s.count(x)==1,(s.count(x),x[:90]); s=s.replace(x,y)
la=a.split('\n'); one=lambda t:next(l for l in la if t in l); ls=s.split('\n'); mine=lambda t:next(l for l in ls if t in l)
sub(mine('<div class="timer"><div id="modeBadge"'),one('<div class="timer"><div class="tl">')); sub(mine('<div id="lane" aria-live="polite">'),one('<div id="lane" aria-live="polite">'))
i=next(k for k,l in enumerate(la) if '---- CLEAR VIEW (2026-12-27)' in l); j=next(k for k in range(i,len(la)) if '#rvEye{top:calc(env(safe-area-inset-top,0px) + 108px)' in la[k]); css='\n'.join(la[i:j+1])
k=ls.index(next(l for l in ls if l.startswith('.staffchip{'))); sub('\n'+ls[k]+'\n','\n'+css+'\n'+ls[k]+'\n')
f=lambda t:re.search(r'  function placeLane\(\) \{.*?\n  \}',t,re.S).group(0); sub(f(s),f(a))
# Rally's own part: the pace notes hang under the line; its old rules for phones go
i=s.index('/* a phone held upright: the clock, par time and pace notes stack'); j=s.index('#rlS{display:none;gap:6px'); 
s=s[:i]+'''/* the pace notes hang under the top line (#rlH stands on its own: the line is a grid) */
#hud .timer #hudSurf,#hud .timer #hudLim{display:none!important}
#rlH{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 62px);margin:0;z-index:20}
@media (max-width:1080px){body:not(.touch) #rlH{top:calc(env(safe-area-inset-top,0px) + 110px)}}
body.touch.portrait #rlH{top:calc(env(safe-area-inset-top,0px) + 60px)}body.touch.portrait #rlN{transform:scale(.72);transform-origin:50% 0}
html body.touch.portrait.racing{--pTop:106px}
body.touch.landscape #rlH{left:calc(max(14px,env(safe-area-inset-left,0px)) + 124px);transform:none;top:calc(env(safe-area-inset-top,0px) + 8px)}body.touch.landscape #rlN{transform:scale(.6);transform-origin:0 0}html body.touch.landscape.racing #modeBadge{display:none!important}body.touch.landscape #rlN>div{background:rgba(9,10,12,.5)}
html body .tp{background:rgba(14,16,18,.18)!important}
'''+s[j:]
sub("TM = document.querySelector('#hud .timer'); if (TM) TM.appendChild(H);","TM = document.getElementById('hud'); if (TM) TM.appendChild(H);")
open(sys.argv[3],'w',encoding='utf-8',newline='').write(s)
