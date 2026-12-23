"""python3 sync_server.py <backend checkout>: puts the same weather engine and tire rules into the server's Realistic core (submit-mode/core_real.js), its Drift core (submit-run/index.ts) and the mode table. Arcade's core file is not opened."""
import sys,os
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D); import core_patch
B=sys.argv[1]+'/supabase/functions/'
for f in ('submit-mode/core_real.js','submit-run/index.ts'):
    s=open(B+f,encoding='utf8').read(); open(B+f,'w',encoding='utf8').write(core_patch.patch(s)); print('patched',f)
g=open(os.path.join(D,'../../index.html'),encoding='utf8').read(); i=g.index('/*TGKMODES-BEGIN*/'); 
m=open(B+'submit-mode/modes.js',encoding='utf8').read()
for a,b in (("var VERSION = 'modes.16';","var VERSION = 'modes.17';"),("physics: 'gt3-r5.1', next: [","physics: 'gt3-r5.1', next: [{ physics: 'gt3-r6.1', from: '2099-01-01' }, "),("physics: 'drift-d6.1', next: [","physics: 'drift-d6.1', next: [{ physics: 'drift-d7.1', from: '2099-01-01' }, ")):
    assert m.count(a)==1,a; m=m.replace(a,b)
open(B+'submit-mode/modes.js','w',encoding='utf8').write(m); print('patched modes.js')
