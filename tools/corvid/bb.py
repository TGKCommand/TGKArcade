import subprocess,re,sys
sys.path.insert(0,'/tmp/work/rs5/s');exec(open('/tmp/work/rs5/s/car.py').read())
R='/tmp/work/wt_wx/';s=subprocess.run(['git','-C',R,'show','origin/main:index.html'],capture_output=True).stdout.decode('utf-8')
def r(a,b,n=1):
    global s
    c=s.count(a);assert c==n,(c,a[:110]);s=s.replace(a,b)
def js(v):return '['+', '.join(obj(q) for q in v)+']' if isinstance(v,list) and v and isinstance(v[0],dict) else json.dumps(v)
def obj(d):return '{'+', '.join(k+': '+(obj(v) if isinstance(v,dict) else ("'%s'"%v if isinstance(v,str) else js(v))) for k,v in d.items())+'}'
def line(pre,new):
    global s
    i=s.index('\n'+pre)+1;e=s.index('\n',i);print(s[i:e][-14:]);s=s[:i]+new+s[e:]
line('    corvid: {z0: ','    corvid: '+obj(RSXV)+',')
line('    corvid: {yb: ','    corvid: '+obj(KV)+',')
s,n_=re.subn(r"([\w.]+) === 'bastion' \|\| \1 === 'drover'",r"\1 === 'bastion' || \1 === 'drover' || \1 === 'corvid'",s);print('cond',n_)
r("corvid: [0.169, 0.82, -1.06, 1.72, -1.95, 0.72, 0.551]","corvid: [0.145, 0.77, -0.98, 1.72, -1.97, 0.55, 0.50]")
i=s.index("corvid: { k: '",s.index("var TSTY = {"));e=s.index("}",i);print(s[i:e+1]);s=s[:i]+"corvid: { k: 'blade', n: 2, bw: 0.017, fi: 0.24 }"+s[e+1:]
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
