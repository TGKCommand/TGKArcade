import json,sys,numpy as np,subprocess,scipy.io.wavfile as W,os
D=json.load(open('snd.json'));os.makedirs('../wt_s3/assets/engines',exist_ok=True)
for k in sys.argv[1:]:
    a=W.read(f'sw/{k}_on.wav')[1];b=W.read(f'sw/{k}_off.wav')[1];z=np.zeros((int(44100*(D[k]['off'][0]+D[k]['off'][1]+.1)),2),'<i2');z[int(.05*44100)]=26000
    i=int(.1*44100);z[i:i+len(a)]=a;i=int(round(D[k]['off'][0]*44100));z[i:i+len(b)]=b;W.write('w/e.wav',44100,z);o=f'../wt_s3/assets/engines/{k}.mp3';subprocess.run(['ffmpeg','-y','-loglevel','error','-i','w/e.wav','-c:a','libmp3lame','-b:a','160k','-joint_stereo','1',o]);print(k,os.path.getsize(o)//1024,'KB')
