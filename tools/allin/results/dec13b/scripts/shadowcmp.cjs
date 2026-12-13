const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=9000+Math.floor(Math.random()*200);
const F=process.env.F, OUT=process.env.OUT, Q=process.env.Q||'high', URLQ=process.env.URLQ||'?unlockall&t2all&d=2026-12-10';
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const pg=await b.newPage({viewport:{width:800,height:450}});
 await pg.addInitScript((q)=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',q); },Q);
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html'+URLQ); await pg.waitForTimeout(4000);
 await pg.evaluate(()=>new Promise(r=>window.__tgkPrevMode('real',()=>r(1)))); await pg.waitForTimeout(3500);
 await pg.evaluate(()=>document.getElementById('startBtn').click()); for(let q=0;q<50;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(400); }
 const info=await pg.evaluate(()=>{ const g=window.__tgk; const sc=g.sceneRef(); let sh=null; sc.traverse(o=>{ if(o.isLight&&o.castShadow) sh=1; }); let rs={},cs=0; const car=g.carRef(); car.group.traverse(o=>{ if(o.isMesh&&o.castShadow) cs++; }); sc.traverse(o=>{ if(o.isMesh&&o.name&&/t2Strip|road|kerb/.test(o.name)){ rs[o.name]=(rs[o.name]||0)+(o.receiveShadow?1:0)+'/'; } }); return {sunShadow:sh,carCast:cs,rs}; });
 console.log(JSON.stringify(info));
 const png=await pg.evaluate(()=>{ const g=window.__tgk; const c=g.simRef(); return g.shot([c.x-Math.sin(c.yaw)*7+3,c.y+4,c.z-Math.cos(c.yaw)*7],[c.x,c.y,c.z]); }); fs.writeFileSync(OUT,Buffer.from(png.split(',')[1],'base64')); await b.close(); srv.close(); });
