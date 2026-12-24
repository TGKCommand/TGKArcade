import sys;sys.path.insert(0,'/tmp/work/r4/s')
exec(compile(open('/tmp/work/r4/s/fitb.py').read().split("_a=np.array(YT)")[0],'f','exec'));o=[]
for a in [0,.3,.38,.44,.48,.52,.6,.7,.78,.85,.92,1.0,1.1,1.2,1.35,1.5,1.65,1.8,1.95]:
    d,y=ray(a);o.append([a,round(float(y),4)]);print(a,round(float(d),3),round(float(y),3))
o+=[[2.1,.884],[2.4,.893],[2.8,.907],[3.2,.919],[3.6,.929],[4.0,.934],[4.5,.935],[4.8,.938],[5.1,.946],[5.3,.956],[5.5,.963],[round(float(LN),4),.968]]
open('/tmp/work/r4/s/car0.py','w').write('YT='+repr(o)+'\n')
