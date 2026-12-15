const {C}=require('./lib.js'); const I=C.internals, D0=I.DRIFT.CAR, step=I.DRIFT.step, init=I.DRIFT.init;
const mk=(o)=>Object.freeze(Object.assign({},D0,{tcSlip:0.18,pwr:1.10,gearHold:1},o||{}));
function sim(cfg,init0,steer,thr,secs){ const s={dCfg:cfg}; let [u,v,r]=init0; init(s,u); let o=[]; for(let n=0;n<secs*120;n++){ step(s,u,v,r,steer,thr,0,0,1,0,0,0,1/120,false); u=s.dU;v=s.dV;r=s.dR; if(n%60===59) o.push({t:(n+1)/120,u,v,r,beta:s.dBeta,mph:Math.hypot(u,v)*2.237,rpm:s.dRpm,g:s.dGear,use:s.dUse.slice(),sa:s.dSa.slice(),del:s.dDelta}); } return o; }
function envelope(cfg,label,start,secs){ let hits=[]; for(let thr=0.3;thr<=1.001;thr+=0.1) for(let st=-0.3;st<=1.001;st+=0.1){ const o=sim(cfg,start,st,thr,secs); const b=o[o.length-1], a=o[Math.floor(o.length/2)]; const mph0=Math.hypot(start[0],start[1])*2.237;
    const sust=b.beta>0.25&&b.beta<0.9&&Math.abs(b.beta-a.beta)<0.12&&b.mph>0.6*mph0; if(sust) hits.push(`steer ${st.toFixed(1)} thr ${thr.toFixed(1)} -> beta ${b.beta.toFixed(2)} ${b.mph.toFixed(0)}mph`); }
  console.log(label+': '+hits.length+' of 88 fixed-input combinations hold a 0.25-0.9 rad slide for '+secs+' s at >=60% of start speed.'+(hits.length?' e.g. '+hits.slice(0,4).join(' | '):'')); }
for(const [nm,st] of [['60 mph, 0.43 rad start',[24,11,-1.1]],['40 mph, 0.45 rad start',[16,8,-1.0]],['85 mph, 0.35 rad start',[36,13,-0.8]]]) envelope(mk(),nm,st,6);
