// Same flat rig rotated so the road runs along +x (and -x). If the bias is tied to world axes, the yaw difference should change.
const {C,K,flat,HZ,CD,DATE}=require('./lib.js');
function rig(h){ const t=flat(DATE),ds=C.DS; for(let i=0;i<t.N;i++){ const d=(i-t.startIdx)*ds; t.X[i]=h.fx*d; t.Z[i]=h.fz*d; t.TX[i]=h.fx; t.TZ[i]=h.fz; } return t; }
function run(h,dir){ const s=new C.Sim(rig(h)); s.reset(); for(let n=0;n<CD;n++) s.step(0); const y0=s.yaw; for(let n=0;n<1.5*HZ;n++){ let b=K.THR; if(n/HZ>0.5) b|= dir>0?K.RIGHT:K.LEFT; s.step(b);} return {y0,yaw:s.yaw-y0,x:s.x,z:s.z,gx:s.gx,gz:s.gz}; }
for(const [name,h] of [['+z',{fx:0,fz:1}],['+x',{fx:1,fz:0}],['-x',{fx:-1,fz:0}],['-z',{fx:0,fz:-1}]]){ const R=run(h,1),L=run(h,-1);
 console.log(name.padEnd(3),'start yaw',R.y0.toFixed(3),'| turn R',R.yaw.toFixed(4),'L',L.yaw.toFixed(4),'| (|R|-|L|)/|L| =',(100*(Math.abs(R.yaw)-Math.abs(L.yaw))/Math.abs(L.yaw)).toFixed(2)+'%'); }
