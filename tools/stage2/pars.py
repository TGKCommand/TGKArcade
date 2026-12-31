# The five Pine roads whose par was an estimate. The par driver tries its three paces; when none of them is a clean lap it now goes on a little slower. Nothing else reaches those steps. The car is not touched.
#   python3 pars.py PAGE... BACKEND_DIR
import sys
A="[t.rlStage.pace, t.rlStage.pace * 0.96, t.rlStage.pace * 0.92]"; B="[t.rlStage.pace, t.rlStage.pace * 0.96, t.rlStage.pace * 0.92, t.rlStage.pace * 0.95, t.rlStage.pace * 0.94, t.rlStage.pace * 0.90, t.rlStage.pace * 0.86]"
F=sys.argv[1:-1]+[sys.argv[-1]+'/supabase/functions/submit-mode/core_rally.js']
for f in F:
    s=open(f,encoding='utf8').read(); n=s.count(A); assert n<=1; open(f,'w',encoding='utf8').write(s.replace(A,B)); print(f,n)
