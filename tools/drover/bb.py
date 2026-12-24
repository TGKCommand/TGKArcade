import subprocess,re,sys
sys.path.insert(0,'/tmp/work/rs6/s');exec(open('/tmp/work/rs6/s/car.py').read())
R='/tmp/work/wt_wx/';s=subprocess.run(['git','-C',R,'show','claude/bastion-rsq8:index.html'],capture_output=True).stdout.decode('utf-8')
def r(a,b,n=1):
    global s
    c=s.count(a);assert c==n,(c,a[:110]);s=s.replace(a,b)
def js(v):return '['+', '.join(obj(q) for q in v)+']' if isinstance(v,list) and v and isinstance(v[0],dict) else json.dumps(v)
def obj(d):return '{'+', '.join(k+': '+(obj(v) if isinstance(v,dict) else ("'%s'"%v if isinstance(v,str) else js(v))) for k,v in d.items())+'}'
def line(pre,new):
    global s
    i=s.index('\n'+pre)+1;e=s.index('\n',i);print(s[i:e][-14:]);s=s[:i]+new+s[e:]
line('    drover: {z0: ','    drover: '+obj(RSXV)+',')
line('    drover: {yb: ','    drover: '+obj(KV)+',')
s,n_=re.subn(r"([\w.]+) === 'kestrel' \|\| \1 === 'bastion'",r"\1 === 'kestrel' || \1 === 'bastion' || \1 === 'drover'",s);print('cond',n_)
r("if (z[0] <= y || i === N - 1) break; a = z; }","if (Z.e && i === N - 1) z = [z[0], at9(n - 1, z[0])]; if (z[0] <= y || i === N - 1) break; a = z; }")
r("blade(rv(KT.barB), 0.044,","blade(rv(KT.barB), KT.barW || 0.044,")
r("(0.916 - y) / 0.022","((Z.t || 0.916) - y) / 0.022")
r("drover: [0.179, 0.91, -1.15, 1.81, -2.04, 0.72, 0.551]","drover: [0.155, 0.85, -1.15, 1.83, -2.06, 0.55, 0.50]")
i=s.index("drover: { k: '",s.index("var TSTY = {"));e=s.index("}",i);print(s[i:e+1]);s=s[:i]+"drover: { k: 'blade', n: 2, bw: 0.017, fi: 0.24 }"+s[e+1:]
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
