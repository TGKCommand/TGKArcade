// steep-face tests: old (wall off) vs new (wall on), Real and Arcade cores with Terrain2/RD2/AIR2
const W=process.env.WALL!=='0'; global.window=undefined;
const cores={ real:[W?'./core_w.js':'/tmp/work/t2/core_p5.js',(C,d)=>{ const t=C.generateTrack(d,{salt:'rstfprv'}); t.cuts=[]; t.shortcutCount=0; t.real=true; t.mode='real'; C.rdEnable(t); C.t2Enable(t); C.t2Air(t); t.c4=false; return t; }],
 arcade:[W?'./arcA_w.js':'/tmp/work/t2/arcA_t2.js',(C,d)=>{ const t=C.generateTrack(d,{salt:'astfprv'}); t.cuts=[]; t.shortcutCount=0; t.mode='arcade'; C.rdEnable(t); C.t2Enable(t); C.t2Air(t); return t; }],
 drift:[W?'./core_w.js':'/tmp/work/t2/core_p5.js',(C,d)=>{ const t=C.generateTrack(d,{drift:true,dsalt:'dstf'}); C.rdEnable(t); C.t2Enable(t); C.t2Air(t); return t; }] };
function boot(C,t,i0){ const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<3000) s.step(0); for(let q=0;q<5;q++) s.step(0); s.lastCkIdx=i0; s.recover(); s.recoveries=0; return s; }
const out=[]; const dates=(process.env.DATES||'2026-12-10,2026-12-12,2026-12-14,2026-12-17').split(',');
for(const mode of (process.env.MODES||'real,arcade,drift').split(',')){ const [f,prep]=cores[mode]; const C=require(f);
 for(const d of dates){ let t; try{t=prep(C,d);}catch(e){ out.push({mode,d,err:String(e).slice(0,80)}); continue; } const half=t.width/2,N=t.N;
  // find steep faces near the road: sample lateral 4..30 m, gradient > 1.2 (50 deg)
  const faces=[]; const g=(x,z,i)=>C.groundAt(t,x,z,i,{}).gy;
  for(let i=20;i<N-20&&faces.length<6;i+=6) for(const sg of [1,-1]) for(let L=half+3;L<half+30;L+=1.5){ const lx=t.TZ[i]*sg, lz=-t.TX[i]*sg, x=t.X[i]+lx*L, z=t.Z[i]+lz*L; const e=0.5, gx=(g(x+e,z,i)-g(x-e,z,i))/(2*e), gz=(g(x,z+e,i)-g(x,z-e,i))/(2*e), G=Math.hypot(gx,gz); if(G>1.2&&G<20){ // base point: step 3 m downslope
      const nx=gx/G,nz=gz/G; let bx=x,bz=z; for(let k=0;k<30;k++){ const gx2=(g(bx+e,bz,i)-g(bx-e,bz,i))/(2*e), gz2=(g(bx,bz+e,i)-g(bx,bz-e,i))/(2*e); if(Math.hypot(gx2,gz2)<0.5) break; bx-=nx*0.5; bz-=nz*0.5; }
      const bx2=bx-nx*12, bz2=bz-nz*12; if(Math.abs(C.groundAt(t,bx2,bz2,i,{}).lat||99)<=half+1) break; faces.push({i,sg,x,z,nx,nz,bx:bx2,bz:bz2,G:+G.toFixed(2)}); i+=30; break; } }
  for(const fc of faces){ for(const [ang,spd] of [[0,12],[0,25],[40,20],[180,15]]){ // approach: 0 = straight at the face uphill, 40 = angled, 180 = from above going down
     const s=boot(C,t,Math.max(10,fc.i-10)); let sx=fc.bx, sz=fc.bz, dirx=fc.nx, dirz=fc.nz;
     if(ang===180){ // start at the top, heading downslope
       sx=fc.x+fc.nx*6; sz=fc.z+fc.nz*6; dirx=-fc.nx; dirz=-fc.nz; }
     const a=ang===40?40*Math.PI/180:0, cx=dirx*Math.cos(a)-dirz*Math.sin(a), cz=dirx*Math.sin(a)+dirz*Math.cos(a);
     s.x=sx; s.z=sz; s.idx=fc.i; s.yaw=Math.atan2(cx,cz); s.u=spd; s.v=0; s.r=0; s.y=C.groundAt(t,sx,sz,fc.i,{}).gy; s.grounded=true;
     const y0=s.y; let maxGainG=0,maxGain=0,nan=false,rev=0,prevU=s.u,minSp=1e9, stuckT=0; let air=0, recov=false;
     for(let q=0;q<720;q++){ s.step(1); if(s.recoveries>0){ recov=true; break; } if(![s.x,s.y,s.z,s.u,s.v].every(Number.isFinite)){nan=true;break;} if(s.grounded) maxGainG=Math.max(maxGainG,s.y-y0); maxGain=Math.max(maxGain,s.y-y0); if(prevU>3&&s.u<-3) rev++; prevU=s.u; }
     out.push({mode,d,face:[fc.i,fc.sg,fc.G],ang,spd,maxGainGrounded:+maxGainG.toFixed(1),maxGain:+maxGain.toFixed(1),nan,rev,recov,walls:s.aWall||0,end:{u:+s.u.toFixed(1),grounded:s.grounded,rolled:!!s.rolled,y:+(s.y-y0).toFixed(1)}}); } }
 } }
require('fs').writeFileSync(process.env.OUT||'wall_'+(W?'on':'off')+'.json',JSON.stringify(out)); 
const agg={}; for(const r of out){ if(r.err) continue; const k=r.mode+' a'+r.ang+' v'+r.spd; agg[k]=agg[k]||{n:0,maxG:0,max:0,nan:0,rev:0}; const a=agg[k]; a.n++; a.maxG=Math.max(a.maxG,r.maxGainGrounded); a.max=Math.max(a.max,r.maxGain); a.nan+=r.nan?1:0; a.rev+=r.rev; }
console.log(W?'WALL ON':'WALL OFF'); for(const k in agg) console.log(k,JSON.stringify(agg[k]));
