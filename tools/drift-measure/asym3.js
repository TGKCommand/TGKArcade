// Is the bias tied to world axes (heading), and how common is the crown on generated drift courses?
const {C,K,flat,HZ,CD,DATE}=require('./lib.js');
function flatDir(sign){ const t=flat(DATE),ds=C.DS; for(let i=0;i<t.N;i++){ t.Z[i]=sign*(i-t.startIdx)*ds; t.TZ[i]=sign; } return t; }
function yawAt(dir,sign,t1){ const t=flatDir(sign), s=new C.Sim(t); s.reset(); for(let n=0;n<CD;n++) s.step(0);
  for(let n=0;n<t1*HZ;n++){ let b=K.THR; if(n/HZ>0.5) b|= dir>0?K.RIGHT:K.LEFT; s.step(b);} return {yaw:s.yaw,gx:s.gx,v:s.v}; }
for(const sign of [1,-1]){ const R=yawAt(1,sign,1.5),L=yawAt(-1,sign,1.5); console.log('road heading',sign>0?'+z':'-z','| yaw R',R.yaw.toFixed(5),'L',L.yaw.toFixed(5),'| |R|-|L| %',(100*(Math.abs(R.yaw)-Math.abs(L.yaw))/Math.abs(L.yaw)).toFixed(2)); }
const seen={}; for(let d=1;d<=28;d++){ const date='2026-12-'+String(d).padStart(2,'0'); try{ const t=C.generateTrack(date,{drift:1}); const p=t.rd2&&t.rd2.pr; const k=p?p.name+' crown '+p.crown:'no rd2'; seen[k]=(seen[k]||0)+1; }catch(e){} }
console.log('generated drift courses by road profile:',JSON.stringify(seen));
