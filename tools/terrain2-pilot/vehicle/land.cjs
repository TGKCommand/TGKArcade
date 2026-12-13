// Controlled landings (node, same core as the page; physics does not depend on the car model): the car is put in the air above a flat stretch of road at a set
// height, speed and attitude, then left to land. Current physics (no air attitude) vs AIR2 with four-corner landing.
const C=require('/tmp/work/t2/c2.js');
const G=(air)=>{ const t=C.generateTrack('2026-12-12',{salt:'rstfprv'}); t.cuts=[]; t.real=true; t.mode='real'; C.t2Enable(t); if(air) C.t2Air(t); return t; };
const T={off:G(0), on:G(1)};
function drop(t, h, u, dP, dR, pr, rr, vy0){ const i0=549, s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<2000) s.step(0); for(let q=0;q<5;q++) s.step(1);
  s.lastCkIdx=i0; s.recover(); s.u=u; const g=C.groundAt(t,s.x,s.z,i0,{}); for(let q=0;q<30;q++) s.step(1);       // settle on the road at speed
  s.y=s.gy+h; s.vy=vy0||0; s.grounded=false; s.airTicks=40; s.aOn=true; s.aP=dP; s.aR=dR; s.aPr=pr||0; s.aRr=rr||0;
  const u0=Math.hypot(s.u,s.v); let landed=-1, hops=0, wasG=false, hAfter=0, peak=[0,0,0,0], rolledAny=false;
  for(let tick=0;tick<240;tick++){ s.step(1); if(s.grounded&&landed<0) landed=tick; if(landed>=0){ if(wasG&&!s.grounded) hops++; if(!s.grounded) hAfter=Math.max(hAfter,s.y-s.gy); if(s.sD) for(let c=0;c<4;c++) peak[c]=Math.max(peak[c],s.sD[c]); } wasG=s.grounded; if(s.rolled) rolledAny=true; }
  return { landing:s.aLast||null, speedLoss:+(u0-Math.hypot(s.u,s.v)).toFixed(2), hopsAfterLanding:hops, maxHeightAfterLanding:+hAfter.toFixed(2), peakCompression:peak.map(v=>+v.toFixed(3)), rolled:rolledAny, yawRate:+s.r.toFixed(2) };
}
const CASES=[['four-wheel, 1 m',1,25,0,0],['four-wheel, 3 m',3,25,0,0],['front-first (nose -0.3)',1.5,25,-0.3,0],['rear-first (nose +0.3)',1.5,25,0.3,0],['sideways (roll 0.4)',1.5,25,0,0.4],['nose-down big (-0.9, 4 m)',4,25,-0.9,0],['side-down big (roll 0.9, 3 m)',3,25,0,0.9],['large jump (8 m drop, level)',8,30,0,0]];
for(const [n,h,u,dP,dR] of CASES){ const a=drop(T.off,h,u,dP,dR), b=drop(T.on,h,u,dP,dR); console.log(n.padEnd(30),'| current:',JSON.stringify({loss:a.speedLoss,hops:a.hopsAfterLanding,hAfter:a.maxHeightAfterLanding,peak:a.peakCompression,rolled:a.rolled})); console.log(''.padEnd(30),'| AIR2:   ',JSON.stringify({out:b.landing&&b.landing.out, first:b.landing&&b.landing.first, order:b.landing&&b.landing.order, iv:b.landing&&b.landing.iv, loss:b.speedLoss,hops:b.hopsAfterLanding,hAfter:b.maxHeightAfterLanding,peak:b.peakCompression,rolled:b.rolled,yaw:b.yawRate})); }
