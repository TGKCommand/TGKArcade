const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=9900+Math.floor(Math.random()*90);
const F=process.env.F, URLQ=process.env.URLQ||'?unlockall', Q=process.env.Q||'low';
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc']}); const pg=await b.newPage({viewport:{width:960,height:540}});
 await pg.addInitScript((q)=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',q); },Q);
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 const out=[];
 await pg.goto('http://localhost:'+PORT+'/index.html'+URLQ+'&d=2026-12-12'); await pg.waitForTimeout(4000);
 for(const [i,d] of ['2026-12-12','2026-12-15','2026-12-10','2026-12-12','2026-12-15','2026-12-10'].entries()){
  await pg.evaluate((d)=>window.__tgk.pvTest(d),d); await pg.waitForTimeout(2500);
  await pg.evaluate(()=>new Promise(r=>window.__tgkPrevMode('real',()=>r(1)))); await pg.waitForTimeout(2500);
  const m=await pg.evaluate(()=>{ try{ window.gc&&window.gc(); }catch(e){} const R=window.__tgk; let geo=0,tex=0; try{ const sc=R.sceneRef(); const gs=new Set(), ts=new Set(); sc.traverse(o=>{ if(o.geometry) gs.add(o.geometry.uuid); const mm=o.material; (Array.isArray(mm)?mm:[mm]).forEach(x=>{ if(x) for(const k in x){ const v=x[k]; if(v&&v.isTexture) ts.add(v.uuid); } }); }); geo=gs.size; tex=ts.size; }catch(e){}
    return {heapMB:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null, sceneGeos:geo, sceneTex:tex}; });
  out.push({i,d,...m}); console.log(JSON.stringify(out[out.length-1])); }
 await b.close(); srv.close(); });
