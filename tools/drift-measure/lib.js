const path=require('path'); const BE='/tmp/work/be/tgkarcade-backend/tools/env-physics/next/';
const CORE=process.env.CORE||'core_planc.js'; const FLAGS=(process.env.FLAGS||'').split(',').filter(Boolean);   // FLAGS=drift5,dslope5 switches the Phase 2 physics on for a rig run (needs CORE=core_drift2.js)
const C=require(CORE.startsWith('/')?CORE:BE+CORE);   // default core_planc.js = f7a04bf4, the server's Drift re-drive core
const K=C.BITS, HZ=120, CD=C.COUNTDOWN_TICKS, DATE=process.env.DATE||'2026-12-15';
const flat=(d)=>{ const t=C.generateTrack(d,{drift:1}), ds=C.DS; for(let i=0;i<t.N;i++){t.X[i]=0;t.Z[i]=(i-t.startIdx)*ds;t.Y[i]=0;if(t.K)t.K[i]=0;t.TX[i]=0;t.TZ[i]=1;} t.hills=0;t.cliffs=[];t.water=[];t.ramps=[];t.cuts=[];t.width=400;t.dzones=[];if(t.props)for(let n=0;n<t.props.r.length;n++){t.props.r[n]=0.001;t.props.h[n]=-100;}if(t.terrain)t.terrain.H.fill(0);t.surf=null; for(const f of FLAGS) t[f]=true; return t;};
// run: f(tt,s,K) -> bits. Optional preset: {u,v,yaw,r,x,z}. returns samples every 'every' ticks.
function run(f,secs,opt){ opt=opt||{}; const t=flat(opt.date||DATE), s=new C.Sim(t); s.reset(); for(let n=1;n<=CD;n++) s.step(0);
  if(opt.u!==undefined){ s.u=opt.u; s.v=opt.v||0; s.r=opt.r||0; s.yaw=opt.yaw||0; if(s.dw){const w=opt.u/0.33; s.dw=[w,w,w,w];} }
  const out=[]; let tt=0; for(let n=0;n<secs*HZ;n++){ tt=n; const b=f(n/HZ,s,K); s.step(b); if(n%(opt.every||6)===0) out.push({t:n/HZ,u:s.u,v:s.v,r:s.r,beta:s.dBeta||0,del:s.dDelta||0,steer:s.steer,rpm:s.dRpm,g:s.dGear,mph:Math.hypot(s.u,s.v)*2.23694,drift:s.drift,wspin:s.wspin||0,sr:s.dSr?s.dSr.slice():null,sa:s.dSa?s.dSa.slice():null,use:s.dUse?s.dUse.slice():null,yaw:s.yaw,x:s.x,z:s.z,ay:s.dAyNow,ax:s.dAxNow,score:s.dScore,Tt:s.tT?s.tT.slice():null,fz:s.dFz?s.dFz.slice():null,crashes:s.crashes}); }
  return {out,s}; }
module.exports={C,K,run,flat,HZ,CD,DATE,FLAGS,CORE};
