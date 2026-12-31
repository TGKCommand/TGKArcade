import json,re,difflib,sys
a=open('index.html',encoding='utf-8').read().split('\n');b=open('rally.html',encoding='utf-8').read().split('\n');H=json.load(open('hunks.json'))
lo,hi,cap=map(int,sys.argv[1:4]);skip=set(map(int,sys.argv[4].split(','))) if len(sys.argv)>4 else set()
T=re.compile(r'\w+|\s+|[^\w\s]')
for n in range(lo,hi):
    if n in skip:continue
    i1,i2,j1,j2,_=H[n];A='\n'.join(a[i1:i2]);B='\n'.join(b[j1:j2]);print(f'### {n} i{i1+1} r{j1+1}')
    if not A or not B: print(('  R+ ' if B else '  I+ ')+(A or B)[:cap]);continue
    x=T.findall(A);y=T.findall(B);sm=difflib.SequenceMatcher(None,x,y,autojunk=False);out=0
    for t,p,q,r,s in sm.get_opcodes():
        if t=='equal':continue
        l=''.join(x[max(0,p-6):p]);print('  ..'+l.replace('\n','~')+' {-'+''.join(x[p:q])[:cap//3].replace('\n','~')+'-} {+'+''.join(y[r:s])[:cap//3].replace('\n','~')+'+}');out+=1
        if out>=12:print('  (more)');break
