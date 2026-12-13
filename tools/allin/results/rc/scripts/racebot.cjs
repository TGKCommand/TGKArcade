// full scripted races, Node, cores as used by staff-allin (Terrain2+RD2+AIR2, CRASH4 gate as page: real t.c4 per core default)
const W=process.env.WALL!=='0'; const B={THR:1,BRK:2,LEFT:4,RIGHT:8,HB:16,REC:32};
const cores={ real:[W?'./core_w.js':'/tmp/work/t2/core_p5.js',(C,d)=>{ const t=C.generateTrack(d,{salt:'rstfprv'}); t.cuts=[]; t.shortcutCount=0; t.real=true; t.mode='real'; C.rdEnable(t); C.t2Enable(t); C.t2Air(t); return t; }],
 arcade:[W?'./arcA_w.js':'/tmp/work/t2/arcA_t2.js',(C,d)=>{ const t=C.generateTrack(d,{salt:'astfprv'}); t.cuts=[]; t.shortcutCount=0; t.mode='arcade'; C.rdEnable(t); C.t2Enable(t); C.t2Air(t); return t; }],
 drift:[W?'./core_w.js':'/tmp/work/t2/core_p5.js',(C,d)=>{ const t=C.generateTrack(d,{drift:true,dsalt:'dstf'}); C.rdEnable(t); C.t2Enable(t); C.t2Air(t); return t; }] };
const dates=(process.env.DATES||'2026-12-08,2026-12-09,2026-12-10,2026-12-11,2026-12-12,2026-12-13,2026-12-14,2026-12-15,2026-12-16,2026-12-17').split(',');
const rows=[];
for(const mode of (process.env.MODES||'real,arcade,drift').split(',')){ const [f,prep]=cores[mode]; const C=require(f); const DS=C.DS||3;
 for(const d of dates){ let t; try{ t=prep(C,d);}catch(e){ rows.push({mode,d,err:String(e).slice(0,100)}); continue; }
  const s=new C.Sim(t); s.reset&&s.reset(); const pst={}; let lastRec=0, k=0, nan=false, maxAir=0, air=0, frozen=0, recPress=0, lastIdx=0, stall=0, lastProg=0; const T0=Date.now(); const cap=+(process.env.CAP||1.0);
  for(k=0;k<120*400&&s.phase!=='finished';k++){ let bits=0;
   if(s.phase==='racing'){ const N=t.N, Ld=8+0.5*Math.abs(s.u); let j=s.idx; while(j<N-1&&t.S[j]-t.S[s.idx]<Ld) j++; const dx=t.X[j]-s.x, dz=t.Z[j]-s.z, fx=Math.sin(s.yaw), fz=Math.cos(s.yaw), ang=Math.atan2(dx*fz-dz*fx, dx*fx+dz*fz);
     let Kmax=0; for(let q=s.idx;q<N-1&&t.S[q]-t.S[s.idx]<25+2.2*Math.abs(s.u);q++) Kmax=Math.max(Kmax,Math.abs(t.K[q]||0)); const vT=Math.max(9,Math.min(+(process.env.VMAX||38),Math.sqrt((+(process.env.ALAT||6))/Math.max(Kmax,1e-4))));
     if(s.u<vT) bits|=B.THR; else if(s.u>vT+2) bits|=B.BRK; const ae=ang-(+(process.env.KD||0.12))*(s.r||0); if(ae>0.012) bits|=B.RIGHT; else if(ae<-0.012) bits|=B.LEFT;
     if(s.recoveries!==lastRec){ lastRec=s.recoveries; lastProg=s.idx; stall=0; } if(s.idx>lastProg){ lastProg=s.idx; stall=0; } else stall++;
     if(stall>120*6||s.rolled&&stall>240){ bits=B.REC; recPress++; stall=0; } }
   s.step(bits); if(![s.x,s.y,s.z,s.u,s.v].every(Number.isFinite)){ nan=true; break; } if(!s.grounded){ air++; maxAir=Math.max(maxAir,air);} else air=0; }
  rows.push({mode,d,biome:t.biome,look:t.look,N:t.N,finished:s.phase==='finished',ms:s.finishMs||null,ticks:k,nan,recPress,recoveries:s.recoveries||0,crashes:s.crashes||0,maxAirTicks:maxAir,walls:s.aWall||0,score:mode==='drift'?Math.round(s.driftScore||0):undefined,wallMs:Date.now()-T0}); console.log(JSON.stringify(rows[rows.length-1])); } }
require('fs').writeFileSync(process.env.OUT||('race_'+(W?'on':'off')+'.json'),JSON.stringify(rows));
