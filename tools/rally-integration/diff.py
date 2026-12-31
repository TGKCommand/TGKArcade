import difflib,re,json
a=open('index.html',encoding='utf-8').read().split('\n');b=open('rally.html',encoding='utf-8').read().split('\n')
# anchor: patience style via unique common lines, autojunk off on chunks
sm=difflib.SequenceMatcher(None,a,b,autojunk=False)
ops=[o for o in sm.get_opcodes() if o[0]!='equal']
# merge hunks closer than 6 lines
H=[]
for t,i1,i2,j1,j2 in ops:
    if H and i1-H[-1][1]<=6 and j1-H[-1][3]<=6: H[-1][1]=i2;H[-1][3]=j2;H[-1][4]+=1
    else:H.append([i1,i2,j1,j2,1])
json.dump(H,open('hunks.json','w'));print(len(ops),'raw',len(H),'merged')
def scripts(L):
    # script block + nearest function name
    out=[];blk='';fn=''
    for l in L:
        m=re.match(r'\s*(?:</script>)?\s*<(script|style)[^>]*>(.{0,70})',l) 
        if m: blk=m.group(1)+':'+m.group(2)[:60]
        m=re.match(r'\s{0,6}(?:async )?function (\w+)|\s{0,4}(?:var|window\.)\s*([\w.]+) = (?:\()?function|\s{0,4}(\w+)\.prototype\.(\w+)',l)
        if m: fn=next(x for x in m.groups() if x)
        out.append((blk,fn))
    return out
sa=scripts(a);sb=scripts(b)
for n,(i1,i2,j1,j2,c) in enumerate(H):
    ca=sum(map(len,a[i1:i2]));cb=sum(map(len,b[j1:j2]))
    print(f"{n:3} i{i1+1}+{i2-i1} r{j1+1}+{j2-j1} c{ca}/{cb} [{sb[min(j1,len(b)-1)][1]}]", (b[j1] if j2>j1 else a[i1]).strip()[:95])
