import sys;sys.path.insert(0,'/tmp/work/qt/s')
exec(compile(open('/tmp/work/qt/s/fitb.py').read().split("_a=np.array(YT)")[0],'f','exec'));o=[]
for a in [0,.3,.5,.7,.82,.92,1.0,1.1,1.2,1.35,1.5,1.65,1.8,1.95]:
    d,y=ray(a);o.append([a,round(float(y),4)]);print(a,round(float(d),3),round(float(y),3))
o+=[[2.1,.917],[2.4,.925],[2.8,.932],[3.4,.938],[4.0,.942],[4.5,.948],[4.8,.955],[5.1,.962],[5.5,.965],[round(float(LN),4),.965]]
open('/tmp/work/qt/s/car0.py','w').write('YT='+repr(o)+'\n')
