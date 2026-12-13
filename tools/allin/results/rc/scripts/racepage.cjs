const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=9300+Math.floor(Math.random()*300);
const F=process.env.F, OUT=process.env.OUT||'/tmp/work/road/racepage.json'; const DATES=(process.env.DATES||'2026-12-08,2026-12-09,2026-12-10,2026-12-11,2026-12-12,2026-12-13,2026-12-14,2026-12-15,2026-12-16,2026-12-17').split(','), MODES=(process.env.MODES||'real,arcade,drift').split(',');
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const rows=[];
 for(const mode of MODES) for(const d of DATES){ const pg=await b.newPage({viewport:{width:640,height:360}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality','low'); });
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html?unlockall&d='+d); await pg.waitForTimeout(3500);
  if(mode==='drift') await pg.evaluate(()=>window.__tgk.setDriftTest()); else await pg.evaluate((m)=>new Promise(r=>window.__tgkPrevMode(m,()=>r(1))),mode);
  await pg.waitForTimeout(2500);
  const r=await pg.evaluate(()=>{ const t=window.__tgk.track(); const C=(t.mode==='arcade'&&window.TGKCoreArcadeA)?window.TGKCoreArcadeA:window.TGKCore; const B=C.BITS; const s=new C.Sim(t); s.reset&&s.reset();
    let k=0,nan=false,lastProg=0,stall=0,lastRec=0,recP=0,maxAir=0,air=0, frozen=0; const t0=performance.now();
    for(k=0;k<120*400&&s.phase!=='finished';k++){ let bits=0; if(s.phase==='racing'){ const N=t.N, Ld=8+0.5*Math.abs(s.u); let j=s.idx; while(j<N-1&&t.S[j]-t.S[s.idx]<Ld) j++; const dx=t.X[j]-s.x, dz=t.Z[j]-s.z, fx=Math.sin(s.yaw), fz=Math.cos(s.yaw), ang=Math.atan2(dx*fz-dz*fx,dx*fx+dz*fz);
      let Km=0; for(let q=s.idx;q<N-1&&t.S[q]-t.S[s.idx]<25+2.2*Math.abs(s.u);q++) Km=Math.max(Km,Math.abs(t.K[q]||0)); const vT=Math.max(9,Math.min(38,Math.sqrt(6/Math.max(Km,1e-4))));
      if(s.u<vT) bits|=B.THR; else if(s.u>vT+2) bits|=B.BRK; const ae=ang-0.12*(s.r||0); if(ae>0.012) bits|=B.RIGHT; else if(ae<-0.012) bits|=B.LEFT;
      if(s.recoveries!==lastRec){ lastRec=s.recoveries; lastProg=s.idx; stall=0; } if(s.idx>lastProg){ lastProg=s.idx; stall=0; } else stall++; if(stall>720){ bits=B.RECOVER; recP++; stall=0; } }
     s.step(bits); if(![s.x,s.y,s.z,s.u,s.v].every(Number.isFinite)){ nan=true; break; } if(!s.grounded){air++; maxAir=Math.max(maxAir,air);} else air=0; }
    return {look:t.look,biome:t.biome,mode:t.mode||'', drift:t.drift===true, t2:!!t.t2||!!window.__t2Track, rd2:!!t.rd2, air2:!!t.air2, c4:!!t.c4, physics:t.physics||null, finished:s.phase==='finished', ms:s.finishMs, score:t.drift?Math.round(s.driftScore||0):undefined, nan, recP, recoveries:s.recoveries||0, crashes:s.crashes||0, maxAir, walls:s.aWall||0, simMs:Math.round(performance.now()-t0)}; });
  rows.push({mode,d,...r,errs:errs.slice(0,2)}); console.log(JSON.stringify(rows[rows.length-1])); await pg.close(); }
 fs.writeFileSync(OUT,JSON.stringify(rows)); await b.close(); srv.close(); });
