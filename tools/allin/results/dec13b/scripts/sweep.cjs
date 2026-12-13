const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8700+Math.floor(Math.random()*200);
const F=process.env.F||'/tmp/work/road/staff-allin6_sweep.html'; const MODE=process.env.MODE||'real'; const Q=process.env.Q||'low'; const OUT=process.env.OUT||'/tmp/work/road/sweep'; fs.mkdirSync(OUT,{recursive:true});
const DATES=(process.env.DATES||'2026-12-10').split(','), SALTS=(process.env.SALTS||'s1').split(','), ATTS=(process.env.ATTS||'0').split(',').map(Number);
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const res=[];
 for(const D of DATES) for(const S of SALTS) for(const A of ATTS){ const pg=await b.newPage({viewport:{width:800,height:450}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript((q)=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',q); },Q);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html?unlockall&t2all&d='+D); await pg.waitForTimeout(3500);
  await pg.evaluate(([s,a])=>{window.__prvSalt=s; window.__prvAtt=a;},[S,A]);
  const ok=await pg.evaluate((m)=>new Promise(r=>window.__tgkPrevMode(m,(o,e)=>r([o,e]))),MODE); await pg.waitForTimeout(2500);
  await pg.evaluate(()=>document.getElementById('startBtn').click()); for(let q=0;q<50;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(400); }
  const r=await pg.evaluate(()=>{ const g=window.__tgk, t=g.track(), sc=g.sceneRef(); const T=window.THREE||null; if(!T) return {err:'noTHREE'}; sc.updateMatrixWorld(true); const half=t.width/2, rc=new T.Raycaster(); const meshes=[]; sc.traverse(o=>{ if(o.isMesh&&o.visible&&!o.userData.noProbe) meshes.push(o); });
   const hit=(x,y,z)=>{ rc.set(new T.Vector3(x,y,z),new T.Vector3(0,-1,0)); const h=rc.intersectObjects(meshes,false); return h.length?{y:h[0].point.y,n:h[0].object.name||h[0].object.type}:null; };
   const bad=[], stats={n:0,buried:0,edgeStep:0,drop:0}; const P=t.rd2;
   for(let i=2;i<t.N-2;i+=3){ const lx=t.TZ[i], lz=-t.TX[i]; for(const sg of [1,-1]){ stats.n++; const ry=(lat)=>{ const a=Math.abs(lat); const s=sg>0?(P?P.sR[i]:0):(P?P.sL[i]:0); return t.Y[i]+ (P? s*Math.min(a,half):0); };
      const at=(lat)=>hit(-(t.X[i]+lx*sg*lat), t.Y[i]+40, t.Z[i]+lz*sg*lat);
      const un=(lat,y0)=>hit(-(t.X[i]+lx*sg*lat), y0-0.12, t.Z[i]+lz*sg*lat); const c=at(0.5), e0=at(half-0.3), e1=at(half+0.35), e2=at(half+1.2), e3=at(half+2.5);
      if(!c||!e0) continue; const dc=c.y-t.Y[i];
      if(dc>0.12){ stats.buried++; bad.push(['buried',i,sg,+dc.toFixed(2),c.n]); }
      if(e0&&e1&&e1.y-e0.y>0.3){ stats.edgeStep++; bad.push(['edgeUp',i,sg,+(e1.y-e0.y).toFixed(2),e1.n]); }
      if(e1&&/kerb|road/i.test(e1.n)){ const u=un(half+0.35,e1.y); const dep=u?e1.y-u.y:99; if(dep>1.0){ stats.float=(stats.float||0)+1; bad.push(['kerbFloat',i,sg,+dep.toFixed(2),e1.n+'>'+(u?u.n:'none')]); } }
      if(e1&&e2&&e1.y-e2.y>0.9){ stats.drop++; bad.push(['kerbDrop',i,sg,+(e1.y-e2.y).toFixed(2),e1.n+'>'+e2.n]); } } }
   return {biome:t.biome,look:t.look,N:t.N,stats,bad:bad.slice(0,40),nbad:bad.length}; });
  res.push({D,S,A,ok,errs:errs.slice(0,2),...r}); console.log(JSON.stringify({D,S,A,ok,biome:r.biome,look:r.look,stats:r.stats,nbad:r.nbad,err:r.err||null,first:(r.bad||[]).slice(0,6)})); await pg.close(); }
 fs.writeFileSync(OUT+'/sweep_'+MODE+'_'+Q+'.json',JSON.stringify(res)); await b.close(); srv.close(); });
