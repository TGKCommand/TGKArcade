const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8300+Math.floor(Math.random()*500);
const FILE=process.env.FILE, QS=process.env.QS||'?unlockall', OUT=process.env.OUT||'/tmp/work/road/quick.jpg', MOOD=process.env.MOOD||'day', DATE=process.env.DATE||'2026-12-06';
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(FILE)); r.statusCode=404; r.end(); });
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:960,height:540}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(['error','warning'].includes(m.type())) errs.push(m.type()+': '+m.text().slice(0,400)); });
 await pg.addInitScript(([m,date])=>{ window.__mood=m; localStorage.setItem('tgk.starterAck','1'); if(window.__Q) localStorage.setItem('tgk.quality',window.__Q);
   const D=Date, n=D.now.bind(D), off=n()-D.parse(date+'T18:00:00Z'); class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; },[MOOD,DATE]);
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html'+QS); await pg.waitForTimeout(6000);
 await pg.evaluate(()=>document.getElementById('startBtn').click()); await pg.waitForTimeout(5000); for(let q=0;q<40;q++){ if(await pg.evaluate(()=>{ try{ return !!window.__tgk.track() && window.__tgk.simRef().cdTicks!==undefined; }catch(e){ return false; } })) break; await pg.waitForTimeout(500); }
 await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.step=function(){ return {}; }; s.u=0; s.v=0; });
 await pg.evaluate((o)=>{ Object.assign(window,o); },JSON.parse(process.env.CAM||'{}')); const d=await pg.evaluate(()=>{ const g=window.__tgk, t=g.track(), cm=g.camRef(), s=g.simRef(); cm.fov=55; cm.updateProjectionMatrix(); const k=+(window.__K||60), j=k+(+(window.__J||15)); s.x=t.X[k]+t.TZ[k]*40; s.z=t.Z[k]-t.TX[k]*40;
   return { look:t.look, w:t.width, img:g.shot([t.X[k]+t.TZ[k]*1.2, t.Y[k]+(+(window.__H||1.6)), t.Z[k]-t.TX[k]*1.2],[t.X[j], t.Y[j]+(+(window.__LY||0.3)), t.Z[j]]) }; });
 fs.writeFileSync(OUT,Buffer.from(d.img.split(',')[1],'base64')); console.log('look',d.look,'width',d.w,'errs',JSON.stringify(errs.slice(0,6))); await b.close(); srv.close(); });
