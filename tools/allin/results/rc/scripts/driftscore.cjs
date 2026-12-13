const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8800+Math.floor(Math.random()*150);
const F=process.env.F||'/tmp/work/road/staff-rc1.html', URLQ=process.env.URLQ||'?unlockall';
const DATES=(process.env.DATES||'2026-12-08,2026-12-09,2026-12-10,2026-12-11,2026-12-12,2026-12-13,2026-12-14,2026-12-15,2026-12-16,2026-12-17').split(',');
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for(const d of DATES){ const pg=await b.newPage({viewport:{width:480,height:270}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality','low'); });
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'+URLQ+'&d='+d); await pg.waitForTimeout(3500);
  const r=await pg.evaluate(()=>{ const g=window.__tgk; const ok=g.setDriftTest(); const t=g.track(); const res=g.ghostSmokeTest(); return {ok, look:t.look, zones:(t.dzones||[]).length, t2:!!t.t2, res:typeof res==='string'?res:{ms:res.ms,score:res.score,slid:res.slidTicks}}; });
  console.log(d, JSON.stringify(r), errs.length?errs[0]:''); await pg.close(); }
 await b.close(); srv.close(); });
