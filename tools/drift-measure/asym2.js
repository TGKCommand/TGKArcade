// Which ground term creates the L/R difference? Variants of the flat rig's road cross-section (t.rd2).
const {C,K,flat,HZ,CD,DATE}=require('./lib.js');
function sim(dir,variant,secs){ const t=flat(DATE); const p=t.rd2;
  if(variant==='none') t.rd2=null;
  else if(variant==='nocrown'){ for(const a of [p.sL,p.sR]) a.fill(0); }
  else if(variant==='crown-only-symmetric'){ // keep crown, make both shoulders the mirror of the right side
    p.sL.set(p.sR); }
  const s=new C.Sim(t); s.reset(); for(let n=0;n<CD;n++) s.step(0);
  const o=[]; for(let n=0;n<secs*HZ;n++){ let b=K.THR; if(n/HZ>0.5) b|= dir>0?K.RIGHT:K.LEFT; s.step(b); o.push({u:s.u,v:s.v,r:s.r,yaw:s.yaw,gx:s.gx,x:s.x}); } return o; }
for(const variant of ['as-is','crown-only-symmetric','nocrown','none']){ const R=sim(1,variant,2),L=sim(-1,variant,2);
 let md=0; for(let i=0;i<R.length;i++){ md=Math.max(md,Math.abs(R[i].yaw+L[i].yaw)+Math.abs(R[i].v+L[i].v)+Math.abs(R[i].r+L[i].r)); }
 const j=Math.round(1.5*HZ), i4=Math.round(0.4*HZ);
 console.log(variant.padEnd(22),'straight v@0.4',R[i4].v.toExponential(2),'gx',R[i4].gx.toFixed(4),'| @1.5s yaw R',R[j].yaw.toFixed(5),'L',L[j].yaw.toFixed(5),'diff%',(100*(R[j].yaw+L[j].yaw)/Math.abs(R[j].yaw)).toFixed(2),'| max mirror err',md.toExponential(2)); }
