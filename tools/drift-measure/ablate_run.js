// One DRIFT5 feature at a time: peak angle from each initiation at 60 mph + the 35 deg hold with the Phase 1 gains. node ablate_run.js (CORE=<variant>)
const R=require('./rig.js'); const G=require('./gains.json');
const drv=(o)=>{ const g=G['0.61']; return Object.assign({dir:1,aT:0.611,vT:26,init:'handbrake',t0:0.3,gains:g,initLen:g.initLen,steerIn:g.steerIn,hbTime:g.hbTime},o); };
const res={}; for(const init of ['power','lift','handbrake']){ const r=R.runDrv(drv({init,vT:26.8}),3,null,{u0:26.8,x0:-62,dir:1}); res[init]=+(Math.max(...r.out.filter(x=>x.t>0.3&&x.t<2).map(x=>Math.abs(x.beta)))*57.2958).toFixed(0); }
const h=R.runDrv(drv({}),8,null,{u0:28,x0:-62,dir:1}); const st=R.stats(h.out,1.2,8,0.611);
const {s}=R.newSim({}); let t60=null; for(let n=0;n<10*120;n++){ s.step(64|(15<<7)|(15<<12)); if(!t60&&s.u*2.23694>=60) t60=n/120; }
console.log(JSON.stringify({peakPower:res.power,peakLift:res.lift,peakHB:res.handbrake,hold35pctInBand:+st.pctInBand.toFixed(0),hold35meanDeg:+st.meanAngleDeg.toFixed(0),hold35speedMph:+st.meanMph.toFixed(0),zero60:t60}));
