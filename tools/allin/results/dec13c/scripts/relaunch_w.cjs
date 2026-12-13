const mk=(f,prep)=>({C:require(f),prep}); const THR=1;
const cfg={ real:['/tmp/work/wall/core_w.js',(C,d)=>{ const t=C.generateTrack(d,{salt:'rstfprv'}); t.cuts=[]; t.shortcutCount=0; t.real=true; t.mode='real'; C.rdEnable(t); C.t2Enable(t); C.t2Air(t); t.c4=false; return t; }],
 arcade:['/tmp/work/wall/arcA_w.js',(C,d)=>{ const t=C.generateTrack(d,{salt:'astfprv'}); t.cuts=[]; t.shortcutCount=0; t.mode='arcade'; C.rdEnable(t); C.t2Enable(t); C.t2Air(t); return t; }] };
function boot(C,t,i0){ const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<3000) s.step(0); for(let q=0;q<5;q++) s.step(0); s.lastCkIdx=i0; s.recover(); s.recoveries=0; return s; }
for(const [mode,[f,prep]] of Object.entries(cfg)){ const C=require(f);
 for(const d of ['2026-12-10','2026-12-12','2026-12-14','2026-12-17']){ let t; try{t=prep(C,d);}catch(e){console.log(mode,d,'err',String(e).slice(0,60));continue;} const half=t.width/2,N=t.N;
  const spots=[]; for(const sg of [1,-1]){ let run=null; for(let i=30;i<N-30;i++){ const lat=sg*(half+4); const o=C.groundAt(t,t.X[i]+t.TZ[i]*lat,t.Z[i]-t.TX[i]*lat,i,{}); if(o.gy-t.Y[i]<-8){ if(!run) run={i0:i,i1:i,sg}; run.i1=i; } else if(run){ spots.push(run); run=null; } } if(run) spots.push(run); }
  for(const sp of spots.slice(0,3)){ const ci=Math.floor((sp.i0+sp.i1)/2), sg=sp.sg, TX=t.TX[ci],TZ=t.TZ[ci]; const th=(sg>0?-1:1)*12*Math.PI/180; const s=boot(C,t,Math.max(10,ci-25)); s.x=t.X[ci]; s.z=t.Z[ci]; s.idx=ci; s.yaw=Math.atan2(TX*Math.cos(th)+TZ*Math.sin(th), TZ*Math.cos(th)-TX*Math.sin(th)); s.u=18; s.grounded=true;
   let air=0, landed=false, ly=0, rel=0, maxRise=0, maxAbove=0, reAir=0, y0=s.y, prevG=true, firstLand=-1, spdLand=0;
   for(let q=0;q<1500;q++){ const yb=s.y; s.step(0); const gy=C.groundAt(t,s.x,s.z,s.idx,{}).gy; if(!s.grounded){ air++; } if(prevG===false&&s.grounded&&air>12&&!landed){ landed=true; ly=s.y; firstLand=q; spdLand=Math.hypot(s.u,s.v); }
    if(landed&&q>firstLand&&q<firstLand+240){ if(!s.grounded){ reAir++; maxAbove=Math.max(maxAbove,s.y-gy); } maxRise=Math.max(maxRise,s.y-ly); }
    prevG=s.grounded; if(q>firstLand+240&&landed) break; }
   if(process.env.TR&&mode===process.env.TR&&d.slice(5)===process.env.TD&&spots.indexOf(sp)==+process.env.TI){ const s2=boot(C,t,Math.max(10,ci-25)); s2.x=t.X[ci]; s2.z=t.Z[ci]; s2.idx=ci; s2.yaw=s.yaw0; }
   console.log(mode,d.slice(5),sp.sg>0?'L':'R','fallAirTicks',air,'landed',landed,'spdAtLand',+spdLand.toFixed(1),'reAirTicks(240)',reAir,'maxAboveGround',+maxAbove.toFixed(2),'maxRiseFromLand',+maxRise.toFixed(2)); } } }
