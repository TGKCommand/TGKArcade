"""python3 sync_server.py <backend checkout at main>: the same core text in the Realistic and Drift servers as in the game, the look rule in the Arcade core (and in the copy players download), the mode table, and the salt of a course made again today."""
import sys,os,json
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D); import core_patch,looks7
R=sys.argv[1]; B=R+'/supabase/functions/'; rd=lambda f:open(f,encoding='utf8').read()
def wr(f,s): open(f,'w',encoding='utf8').write(s); print('patched',f[len(R)+1:])
for f in ('submit-mode/core_real.js','submit-run/index.ts'): wr(B+f,core_patch.patch(rd(B+f)))
old=rd(B+'submit-mode/core_arcade.js'); new=looks7.arcade(old); wr(B+'submit-mode/core_arcade.js',new)
cut=lambda s:s[s.index('var TGKCoreArcadeA'):s.rindex('})();')+5]
F=B+'preview-core/files.ts'; t=rd(F); i=t.index('= {')+2; j=t.rindex('}')+1; d=json.loads(t[i:j]); c=d['arcade-a']['code']; assert c.count(cut(old))==1,'the copy players download is not the server core'
d['arcade-a']['code']=c.replace(cut(old),cut(new)); wr(F,t[:i]+json.dumps(d)+t[j:])
for f in (B+'submit-mode/modes.js',R+'/tools/modes/modes.js'): wr(f,looks7.modes(rd(f)))
f=B+'submit-mode/handler.ts'; h=rd(f); a="} else if (i === 1 && date === '2026-12-23' && mode === 'arcade') {"; assert h.count(a)==1; wr(f,h.replace(a,"} else if ((i === 1 || i === 2) && date === '2026-12-23') {"))
