// Left/right asymmetry bisection. Measurement only; never modifies production code.
const {C,K,flat,HZ,CD,DATE}=require('./lib.js');
function mk(mode){ const t=flat(DATE); if(mode==='zeroground'){ /* override ground sampler via terrain already 0 */ } return t; }
function sim(dir,secs,hook){ const t=mk(), s=new C.Sim(t); s.reset(); for(let n=0;n<CD;n++) s.step(0);
  const rec=[]; for(let n=0;n<secs*HZ;n++){ const tm=n/HZ; let b=K.THR; if(tm>0.5) b|= dir>0?K.RIGHT:K.LEFT; s.step(b); rec.push({u:s.u,v:s.v,r:s.r,yaw:s.yaw,x:s.x,z:s.z,steer:s.steer,gx:s.gx,gz:s.gz,dw:s.dw?s.dw.slice():null,sG:s.sG?(s.sG.slice?s.sG.slice():s.sG):null,lat:s.lat,dBeta:s.dBeta,dDelta:s.dDelta,roll:s.rollAng}); } return rec; }
const R=sim(1,2), L=sim(-1,2);
const mir={u:1,v:-1,r:-1,yaw:-1,x:-1,steer:-1,gx:-1,lat:-1,dBeta:-1,dDelta:-1,roll:-1,z:1,gz:1};
function first(thr){ for(let i=0;i<R.length;i++){ for(const k in mir){ const a=R[i][k],b=L[i][k]*mir[k]; if(typeof a==='number'&&Math.abs(a-b)>thr*(1+Math.abs(a))) return {tick:i,t:i/HZ,key:k,R:a,L:L[i][k]}; } } return null; }
for(const thr of [1e-12,1e-9,1e-6,1e-4]) console.log('first diff >',thr,JSON.stringify(first(thr)));
// straight-driving state at 0.4 s (before steering)
const i=Math.round(0.4*HZ); console.log('t=0.4 straight R',JSON.stringify({v:R[i].v,r:R[i].r,gx:R[i].gx,gz:R[i].gz,x:R[i].x,yaw:R[i].yaw,sG:R[i].sG,dw:R[i].dw}));
console.log('t=0.4 straight L',JSON.stringify({v:L[i].v,r:L[i].r,gx:L[i].gx,gz:L[i].gz,x:L[i].x,yaw:L[i].yaw,sG:L[i].sG,dw:L[i].dw}));
const j=Math.round(1.5*HZ); console.log('t=1.5 R yaw',R[j].yaw,'L',L[j].yaw,'r',R[j].r,L[j].r,'v',R[j].v,L[j].v);
