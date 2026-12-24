import subprocess,re,sys
sys.path.insert(0,'/tmp/work/q5/s');exec(open('/tmp/work/q5/s/car.py').read())
R='/tmp/work/wt_wx/';s=subprocess.run(['git','-C',R,'show','claude/starter-new-body:index.html'],capture_output=True).stdout.decode('utf-8')
def r(a,b,n=1):
    global s
    c=s.count(a);assert c==n,(c,a[:110]);s=s.replace(a,b)
def js(v):return '['+', '.join(obj(q) for q in v)+']' if isinstance(v,list) and v and isinstance(v[0],dict) else json.dumps(v)
def obj(d):return '{'+', '.join(k+': '+(obj(v) if isinstance(v,dict) else ("'%s'"%v if isinstance(v,str) else js(v))) for k,v in d.items())+'}'
def line(pre,new):
    global s
    i=s.index('\n'+pre)+1;e=s.index('\n',i);print(s[i:e][-14:]);s=s[:i]+new+s[e:]
line('    ember: {z0: ','    ember: '+obj(RSXV)+',')
line('    ember: {yb: ','    ember: '+obj(KV)+',')
s,n_=re.subn(r"([\w.]+) === 'corvid' \|\| \1 === 'sentinel'(?! \|\| \1 === 'ember')",r"\1 === 'corvid' || \1 === 'sentinel' || \1 === 'ember'",s);print('cond',n_)
k=s.count("car.carId === 'corvid' || car.bodyId === 'sentinel'");s=s.replace("car.carId === 'corvid' || car.bodyId === 'sentinel'","car.carId === 'corvid' || car.carId === 'sentinel' || car.carId === 'ember'");print('carId',k)
i=s.index("ember: [",s.index("UKF = {"));e=s.index("]",i);print(s[i:e+1]);s=s[:i]+"ember: [0.215, 0.80, -0.93, 1.66, -1.86, 0.55, 0.50]"+s[e+1:]
i=s.index("ember: { k: '",s.index("var TSTY = {"));e=s.index("}",i);print(s[i:e+1]);s=s[:i]+"ember: { k: 'blade', n: 2, bw: 0.017, fi: 0.24 }"+s[e+1:]
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
