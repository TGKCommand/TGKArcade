const G=require('./g.cjs');
const C=require('./c2.js'); const t0=G(); const t=G(); C.t2Enable(t);
const half=t.width/2, tmp={}; const g=(tr,x,z,i)=>C.groundAt(tr,x,z,i,tmp).gy;
let n=0, inZone=0, newOver=[], hist={}, mx=0, worst=null;
for(let i=0;i<t.N;i++) for(const sg of [1,-1]) for(let u=0.6;u<=27;u+=0.35){ const nx=t.TZ[i], nz=-t.TX[i], x=t.X[i]+nx*sg*(half+u), z=t.Z[i]+nz*sg*(half+u); const d=0.2;
 const dd=Math.abs(g(t,x,z,i)-g(t0,x,z,i)); if(dd<0.01) continue; inZone++;
 const a=(tr)=>{const gx=(g(tr,x+d,z,i)-g(tr,x-d,z,i))/(2*d), gz=(g(tr,x,z+d,i)-g(tr,x,z-d,i))/(2*d); return Math.atan(Math.hypot(gx,gz))*57.2958;};
 const a1=a(t), a0=a(t0); const b=Math.floor(a1/5)*5; hist[b]=(hist[b]||0)+1; if(a1>35 && a1>a0+0.5){ newOver.push([i,sg,+u.toFixed(2),+a1.toFixed(1),+a0.toFixed(1)]); } if(a1>mx && a1>a0+0.5){mx=a1;worst=[i,sg,u.toFixed(2),a0.toFixed(1)];} }
console.log('zone pts',inZone,'hist',JSON.stringify(hist),'newOver35',newOver.length,'max new',mx.toFixed(1),worst); console.log(JSON.stringify(newOver.slice(0,30)));
