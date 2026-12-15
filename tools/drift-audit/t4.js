const {C}=require('./lib.js'); const I=C.internals, D0=I.DRIFT.CAR, step=I.DRIFT.step, init=I.DRIFT.init;
const cfg=Object.freeze(Object.assign({},D0,{tcSlip:0.18,pwr:1.10,gearHold:1}));   // = DCAR_DRIFT4, the live Drift setup
function sim(init0,ctl,secs,opt){ opt=opt||{}; const s={dCfg:cfg,dMuW:opt.muW||null,gx:0}; let [u,v,r]=init0; init(s,u); const dt=1/120; let out=[]; s.dBoth=false;
  for(let n=0;n<secs*120;n++){ const t=n/120; const c=ctl(t,{u,v,r,beta:Math.atan2(v,Math.max(Math.abs(u),3))}); step(s,u,v,r,c.steer,c.thr,c.brk||0,c.hb||0,opt.gs||1,0,0,0,dt,!!c.free); u=s.dU;v=s.dV;r=s.dR; if(n%12===0) out.push({t,u,v,r,beta:s.dBeta,del:s.dDelta,rpm:s.dRpm,g:s.dGear,use:s.dUse.slice(),sa:s.dSa.slice(),mph:Math.hypot(u,v)*2.237,yaw:0,ay:s.dAyNow}); }
  return out; }
// Steady-state map from a mid-drift starting state, fixed (analog) steering and throttle. +steer = RIGHT = counter-steer for this (beta>0) drift
console.log('start: u 17 v 7 r -1.0 (beta ~0.39, ~41 mph); fixed analog inputs for 8 s; report state at 4 s and 8 s');
console.log('steer thr | t=4: beta speed yaw | t=8: beta speed yaw | verdict');
for(const thr of [1,0.6,0.3,0]) for(const st of [1,0.6,0.3,0,-0.3]){ const o=sim([17,7,-1.0],(t,q)=>({steer:st,thr}),8); const a=o.find(q=>q.t>=4),b=o[o.length-1]; const mb=Math.max(...o.map(q=>Math.abs(q.beta)));
  let v='?'; if(b.mph<5) v='stalls'; else if(mb>1.3&&Math.abs(b.beta)<0.2) v='spins then recovers'; else if(Math.abs(b.beta)<0.12&&Math.abs(b.r)<0.25) v='grips up (drift lost)'; else if(Math.abs(b.beta-a.beta)<0.08&&Math.abs(b.r-a.r)<0.2) v='STEADY drift'; else v='transient';
  console.log(`${st.toFixed(1).padStart(5)} ${thr.toFixed(1)} | ${a.beta.toFixed(2).padStart(5)} ${a.mph.toFixed(0).padStart(4)}mph ${a.r.toFixed(2).padStart(5)} | ${b.beta.toFixed(2).padStart(5)} ${b.mph.toFixed(0).padStart(4)}mph ${b.r.toFixed(2).padStart(5)} | ${v}`); }
