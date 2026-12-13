const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=9500+Math.floor(Math.random()*200);
const F=process.env.F, OUT=process.env.OUT||'/tmp/work/road/lamp'; fs.mkdirSync(OUT,{recursive:true}); const CAR=process.env.CAR||'';
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const pg=await b.newPage({viewport:{width:800,height:450}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality','low'); });
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html?unlockall&d=2026-12-13'); await pg.waitForTimeout(3500);
 if(CAR) await pg.evaluate((c)=>window.__tgk.garageApi().setCar(c),CAR); await pg.waitForTimeout(800);
 await pg.evaluate(()=>new Promise(r=>window.__tgkPrevMode('real',()=>r(1)))); await pg.waitForTimeout(2500);
 await pg.evaluate(()=>document.getElementById('startBtn').click()); for(let q=0;q<50;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(400); }
 await pg.evaluate(()=>{ window.__cxLampOut(true,0.6); window.__cxLampOut(false,-0.6); }); await pg.waitForTimeout(300);
 const r=await pg.evaluate(()=>{ const g=window.__tgk, s=g.simRef(); s.step=function(){return {};}; let lamp=0,box=0; g.sceneRef().traverse(o=>{ if(o.name==='lampOut') lamp++; if(o.name==='crashExtras') o.traverse(q=>{ if(q.isMesh&&q.geometry.type==='BoxGeometry') box++; }); }); const c=s, fx=Math.sin(c.yaw), fz=Math.cos(c.yaw);
   const a=g.shot([c.x+fx*5+1.5,c.y+1.3,c.z+fz*5],[c.x,c.y+0.5,c.z]); const bb=g.shot([c.x-fx*5+1.5,c.y+1.3,c.z-fz*5],[c.x,c.y+0.5,c.z]); return {lamp,box,a,bb,car:g.carRef().carId}; });
 fs.writeFileSync(`${OUT}/${r.car}_front.png`,Buffer.from(r.a.split(',')[1],'base64')); fs.writeFileSync(`${OUT}/${r.car}_rear.png`,Buffer.from(r.bb.split(',')[1],'base64'));
 console.log(r.car,'lampOut',r.lamp,'boxes',r.box,'errs',errs.slice(0,2)); await b.close(); srv.close(); });
