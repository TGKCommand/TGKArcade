import subprocess,re,json,sys
cars='sentinel drover bastion kestrel starter outrider corvid ember ronin phantom vanta four v12 rotary'.split()
def lu(f):
    t=subprocess.run(['ffmpeg','-ss','3.6','-t','7.8','-i',f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',t)[-1])
if __name__=='__main__':
    T=float(sys.argv[1]);G=json.load(open('gains.json')) if len(sys.argv)>2 else {}
    for c in cars:
        v=lu(f'w/n_{c}_full.wav');G[c]=round(G.get(c,1)*10**((T-v)/20*1.35),3);print(c,v,G[c])
    json.dump(G,open('gains.json','w'))
