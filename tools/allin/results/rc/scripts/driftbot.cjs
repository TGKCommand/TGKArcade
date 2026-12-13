const C=require(process.env.CF||'./core_w.js'); const B=C.BITS; const W=process.env.T2!=='0';
const dates=(process.env.DATES||'2026-12-08,2026-12-09,2026-12-10,2026-12-11,2026-12-12,2026-12-13,2026-12-14,2026-12-15,2026-12-16,2026-12-17').split(',');
for(const d of dates){ const t=C.generateTrack(d,{drift:true,dsalt:'dstf'}); if(W){ C.rdEnable(t); C.t2Enable(t); C.t2Air(t); }
 const s=new C.Sim(t); s.reset&&s.reset(); const N=t.N; let hb=0, k, slid=0, maxv=0;
 for(k=0;k<120*400&&s.phase!=='finished';k++){ let bits=0; if(s.phase==='racing'){ const Ld=7+0.45*Math.abs(s.u); let j=s.idx; while(j<N-1&&t.S[j]-t.S[s.idx]<Ld) j++; const dx=t.X[j]-s.x, dz=t.Z[j]-s.z, fx=Math.sin(s.yaw), fz=Math.cos(s.yaw), ang=Math.atan2(dx*fz-dz*fx,dx*fx+dz*fz);
   let Km=0; for(let q=s.idx;q<N-1&&t.S[q]-t.S[s.idx]<18;q++) Km=Math.max(Km,Math.abs(t.K[q]||0));
   const vT=Math.max(10,Math.min(+(process.env.VMAX||24),Math.sqrt(9/Math.max(Km,1e-4))));
   if(Km>0.03&&s.u>12&&hb<=0&&Math.abs(s.v)<1.5) hb=+(process.env.HBT||14);
   if(hb>0){ bits|=B.HB|B.THR; hb--; } else if(s.u<vT) bits|=B.THR; else if(s.u>vT+3) bits|=B.BRK;
   if(Math.abs(s.v)>2) bits|=B.THR; const ae=ang-0.1*(s.r||0); if(ae>0.02) bits|=B.RIGHT; else if(ae<-0.02) bits|=B.LEFT; }
  s.step(bits); if(Math.abs(s.v)>2.5) slid++; maxv=Math.max(maxv,Math.abs(s.v)); }
 console.log(d,t.look,'zones',(t.dzones||[]).length,'fin',s.phase==='finished','ms',s.finishMs,'score',Math.round(s.driftScore||0),'slidTicks',slid,'maxSideV',maxv.toFixed(1),'rec',s.recoveries); }
