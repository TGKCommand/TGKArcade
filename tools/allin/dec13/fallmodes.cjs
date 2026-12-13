const THR=1,REC=32; const rows=[];
const cores={ real:['./core_p4.js',(C,d)=>{ const t=C.generateTrack(d,{salt:'rstfprv'}); t.cuts=[]; t.shortcutCount=0; t.real=true; t.mode='real'; C.rdEnable(t); C.t2Enable(t); C.t2Air(t); t.c4=false; return t; }],
  arcade:['/tmp/work/prev/arcA.js',(C,d)=>{ const t=C.generateTrack(d,{salt:'astfprv'}); t.cuts=[]; t.shortcutCount=0; t.mode='arcade'; return t; }],
  drift:['./core_p4.js',(C,d)=>{ const t=C.generateTrack(d,{drift:true,dsalt:'dstf'}); return t; }] };
const dates=['2026-12-08','2026-12-09','2026-12-10','2026-12-11','2026-12-12','2026-12-13','2026-12-14','2026-12-15','2026-12-16','2026-12-17'];
function boot(C,t,i0){ const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<3000) s.step(0); for(let q=0;q<5;q++) s.step(0); s.lastCkIdx=i0; s.recover(); s.recoveries=0; return s; }
for(const [mode,[f,mk]] of Object.entries(cores)){ const C=require(f);
 for(const d of dates){ let t; try{ t=mk(C,d);}catch(e){ rows.push({mode,d,err:String(e).slice(0,80)}); continue; } const N=t.N, half=t.width/2; const spots=[];
  for(const sg of [1,-1]){ let run=null; for(let i=30;i<N-30;i++){ const lat=sg*(half+4); const o=C.groundAt(t,t.X[i]+t.TZ[i]*lat,t.Z[i]-t.TX[i]*lat,i,{}); const dr=o.gy-t.Y[i]; if(dr<-8){ if(!run) run={i0:i,i1:i,dr,sg}; run.i1=i; run.dr=Math.min(run.dr,dr);} else if(run){ spots.push(run); run=null; } } if(run) spots.push(run); }
  if(!spots.length){ rows.push({mode,d,biome:t.biome,cliffs:0}); continue; }
  for(const sp of spots.slice(0,2)){ const ci=Math.floor((sp.i0+sp.i1)/2), sg=sp.sg; const TX=t.TX[ci],TZ=t.TZ[ci]; const th=(sg>0?-1:1)*12*Math.PI/180; const mkS=()=>{ const s=boot(C,t,Math.max(10,ci-25)); s.x=t.X[ci]; s.z=t.Z[ci]; s.idx=ci; s.yaw=Math.atan2(TX*Math.cos(th)+TZ*Math.sin(th), TZ*Math.cos(th)-TX*Math.sin(th)); s.u=18; s.grounded=true; return s; };
   const ck=Math.max(10,ci-25); const res={mode,d,biome:t.biome,spot:[sp.i0,sp.i1,sg>0?'L':'R'],depth:+sp.dr.toFixed(0)};
   { const s=mkS(); let maxDrop=0, lowest=1e9, q=0, air=0; for(;q<2400;q++){ s.step(0); maxDrop=Math.max(maxDrop,t.Y[ci]-s.y); if(!s.grounded) air++; if(q>60&&s.grounded&&Math.abs(s.u)<0.3&&Math.abs(s.v)<0.3) break; }
     const pre={idx:s.idx,rolled:!!s.rolled,dmg:+(s.damage||0).toFixed(2),finite:[s.x,s.y,s.z].every(Number.isFinite)}; s.step(REC); s.step(0); for(let k=0;k<240;k++) s.step(0);
     res.A={fallM:+maxDrop.toFixed(0),airTicks:air,rest:pre,postIdx:s.idx,ck:s.lastCkIdx,onCk:s.idx===s.lastCkIdx,ahead:s.idx>pre.idx&&s.idx>ck,lat:+Math.abs(s.lat).toFixed(1),upright:!s.rolled,grounded:!!s.grounded,rec:s.recoveries}; }
   { const s=mkS(); let q=0; for(;q<600;q++){ s.step(0); if(!s.grounded && s.y-s.gy>2.5) break; } const mid={air:!s.grounded,h:+(s.y-s.gy).toFixed(1),idx:s.idx}; s.step(REC); s.step(0); for(let k=0;k<300;k++) s.step(0);
     res.B={mid,postIdx:s.idx,ck:s.lastCkIdx,onCk:s.idx===s.lastCkIdx,upright:!s.rolled,grounded:!!s.grounded,finite:[s.x,s.y,s.z].every(Number.isFinite)}; }
   { const s=mkS(); for(let q=0;q<2400;q++){ s.step(0); if(q>60&&s.grounded&&Math.abs(s.u)<0.3) break; } s.rolled=true; s.rollAng=Math.PI; s.rollRate=0; s.restAng=Math.PI; s.u=0; for(let k=0;k<60;k++) s.step(0); s.step(REC); s.step(0); for(let k=0;k<240;k++) s.step(0);
     res.C={postIdx:s.idx,onCk:s.idx===s.lastCkIdx,upright:!s.rolled,grounded:!!s.grounded}; }
   rows.push(res); console.log(JSON.stringify(res)); } } }
require('fs').writeFileSync('fallmodes.json',JSON.stringify(rows,null,1));
