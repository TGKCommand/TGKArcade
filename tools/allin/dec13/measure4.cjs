const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8300+Math.floor(Math.random()*500);
const VERS={old:['/tmp/work/road/main_par.html','?unlockall'], prev:['/tmp/work/road/staff-allin2.html','?unlockall&t2all'], new:['/tmp/work/road/staff-allin-p3.html','?unlockall'], new:['/tmp/work/road/staff-allin-p3.html','?unlockall&t2all']}; let FILE;
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(FILE)); r.statusCode=404; r.end(); });
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const out=[];
 for (const ql of (process.env.QUALS||'low,medium,high').split(',')) for (const vn of ['old','prev','new']) { FILE=VERS[vn][0];
  const pg=await b.newPage({viewport:{width:960,height:540}}); await pg.addInitScript(([ql])=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',ql);
    const D=Date, n=D.now.bind(D), off=n()-D.parse('2026-12-12T18:00:00Z'); class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; },[ql]);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'+VERS[vn][1]); await pg.waitForTimeout(5000);
  const t0=Date.now(); await pg.evaluate(()=>new Promise(res=>window.__tgkPrevMode('real',()=>res(1)))); const loadMs=Date.now()-t0; await pg.waitForTimeout(4000);
  await pg.evaluate(()=>document.getElementById('startBtn').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.step=function(){ return {}; }; });
  const r=await pg.evaluate(async()=>{ const g=window.__tgk, t=g.track(), sc=g.sceneRef(), k=60, c={x:t.X[k],y:t.Y[k],z:t.Z[k],fx:t.TX[k],fz:t.TZ[k]}; g.camRef().fov=55; g.camRef().updateProjectionMatrix();
    g.shot([c.x-c.fx*12,c.y+14,c.z-c.fz*12],[c.x+c.fx*20,c.y,c.z+c.fz*20]); const info=window.__shotInfo; let road=0,roadTris=0,texSet=new Set(),rocks=0; sc.traverse(o=>{ if(o.isMesh&&o.material){ const m=o.material; if(m.map) texSet.add(m.map.uuid); if(o.userData&&o.userData.road2==='rocks') rocks=o.count; } });
    const n=240; let last=performance.now(), ds=[]; await new Promise(res=>{ function f(){ const now=performance.now(); ds.push(now-last); last=now; if(ds.length<40) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); }); ds.shift(); ds.sort((a,b)=>a-b);
    return { calls:info.calls, tris:info.tris, rocks, frameMedMs:+ds[Math.floor(ds.length/2)].toFixed(1), frameP95Ms:+ds[Math.floor(ds.length*0.95)].toFixed(1) }; });
  r.q=ql; r.v=vn; r.loadMs=loadMs; out.push(r); console.log(JSON.stringify(r)); await pg.close(); }
 fs.writeFileSync('/tmp/work/road/measure2.json',JSON.stringify(out,null,1)); await b.close(); srv.close(); });
