// Deterministic gain search so the driver is a *good* driver before we judge the car (seeded, reproducible).
const {C,K,flat,HZ,CD,DATE}=require('./lib.js'); const {Driver}=require('./driver.js');
let seed=12345; const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
function trial(aT,gains,init,u0,vT,secs,profile){ const t=flat(DATE); t.rd2=null; const s=new C.Sim(t); s.reset(); for(let n=0;n<CD;n++) s.step(0);
  const w=u0/0.33; s.u=u0; s.dw=[w,w,w,w]; const d=new Driver(C,{dir:1,aT,vT,init,t0:0.3,gains,profile:profile||'pro',initLen:gains.initLen,steerIn:gains.steerIn,hbTime:gains.hbTime});
  let inBand=0,n0=Math.round((0.3+0.9)*HZ),N=secs*HZ,err=0,minSp=1e9,spin=0;
  for(let n=0;n<N;n++){ s.step(d.step(s)); if(n>=n0){ const a=Math.atan2(-s.v,Math.max(Math.abs(s.u),1)); const sp=Math.hypot(s.u,s.v); err+=Math.abs(a-aT); if(Math.abs(a-aT)<0.07) inBand++; minSp=Math.min(minSp,sp); if(a>1.75||s.rolled) spin=1; } }
  return {score:inBand/(N-n0)*100-spin*50-Math.max(0,(14-minSp))*4, inBand:inBand/(N-n0), err:err/(N-n0), minSp, spin}; }
module.exports={trial};
if(require.main===module){ const targets=process.argv[2]?process.argv[2].split(',').map(Number):[0.35,0.61,0.79,1.05];
 for(const aT of targets){ let best=null; for(let i=0;i<260;i++){ const g={ff:0.6+rnd()*1.2,kp:rnd()*4,kd:rnd()*0.5,kt:rnd()*3,ks:rnd()*0.15,thBase:0.3+rnd()*0.7,steerIn:0.15+rnd()*0.4,initLen:0.45}; const r=trial(aT,g,'power',28,26,6); if(!best||r.score>best.r.score) best={g,r}; }
  console.log('aT',aT,JSON.stringify(best.r),JSON.stringify(best.g)); } }
