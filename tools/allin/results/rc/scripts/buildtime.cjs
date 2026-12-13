const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8600+Math.floor(Math.random()*150);
const F=process.env.F, Q=process.env.Q||'low';
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const pg=await b.newPage({viewport:{width:412,height:860}});
 await pg.addInitScript((q)=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',q); },Q);
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 const t0=Date.now(); await pg.goto('http://localhost:'+PORT+'/index.html?unlockall&d=2026-12-12',{timeout:90000}); await pg.waitForFunction(()=>window.__tgk&&window.__tgk.track&&window.__tgk.track(),null,{timeout:60000}); const first=Date.now()-t0; await pg.waitForTimeout(1500);
 const out=[]; for(const d of ['2026-12-10','2026-12-15','2026-12-12','2026-12-17']){ const ms=await pg.evaluate((d)=>{ const a=performance.now(); window.__tgk.pvTest(d); return Math.round(performance.now()-a); },d); const seat=await pg.evaluate(()=>window.__seat||null); out.push([d,ms,seat&&seat.ms]); await pg.waitForTimeout(500); }
 console.log(F.split('/').pop(),Q,'firstLoadMs',first,'courseChange(ms, seatMs):',JSON.stringify(out)); await b.close(); srv.close(); });
