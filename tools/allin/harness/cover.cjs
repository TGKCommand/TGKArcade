const { chromium } = require('playwright'); const fs=require('fs'), http=require('http');
const F=process.env.F||'/tmp/work/road/staff-allin.html', QS=process.env.QS||'?unlockall'; const DATES=(process.env.DATES||'').split(',').filter(Boolean); const MODE=process.env.MODE||'real'; const OUT=process.env.OUT||'/tmp/work/road/cover'; fs.mkdirSync(OUT,{recursive:true});
const PORT=8100+Math.floor(Math.random()*500);
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const rows=[];
 for(const d of DATES){ const pg=await b.newPage({viewport:{width:800,height:450}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0,160)); });
  await pg.addInitScript(()=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality','medium'); });
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  try{ await pg.goto('http://localhost:'+PORT+'/index.html'+QS+'&d='+d); await pg.waitForTimeout(5000);
   const pm=await pg.evaluate((m)=>new Promise(res=>window.__tgkPrevMode(m,(ok,e)=>res([ok,e]))),MODE); await pg.waitForTimeout(4000);
   await pg.evaluate(()=>document.getElementById('startBtn').click()); for(let q=0;q<40;q++){ if(await pg.evaluate(()=>{const s=window.__tgk.simRef(); return s&&s.phase==='racing';})) break; await pg.waitForTimeout(500); } await pg.waitForTimeout(3000);
   const info=await pg.evaluate(()=>{ const t=window.__tgk.track(), s=window.__tgk.simRef(); return {date:new Date().toISOString().slice(0,10), biome:t.biome, theme:t.theme, look:t.look, t2:!!t.t2, rd2:!!t.rd2, air2:!!t.air2, c4:!!t.c4, N:t.N, width:t.width, cliffs:(t.cliffs||[]).length, water:(t.water||[]).length, ramps:(t.ramps||[]).length, sim:{x:s.x,y:s.y,v:s.v,phase:s.phase}, finite:[s.x,s.y,s.z,s.v].every(Number.isFinite), t2stats:(window.__t2Track&&window.__t2Track.t2&&window.__t2Track.t2.stats)||null, conflicts:window.__allinConflicts||null}; });
   await pg.screenshot({path:`${OUT}/${MODE}_${d}.jpg`,quality:70,type:'jpeg'}); rows.push({d,pm,...info,errs:errs.slice(0,3)}); }catch(e){ rows.push({d,fail:String(e).slice(0,200),errs}); }
  console.log(JSON.stringify(rows[rows.length-1]).slice(0,700)); await pg.close(); }
 fs.writeFileSync(`${OUT}/rows_${MODE}.json`,JSON.stringify(rows,null,1)); await b.close(); srv.close(); });
