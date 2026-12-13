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
   const rows=[]; for(const [i,sg] of [[71,-1],[68,-1],[26,1],[100,-1]]){ const lx=t.TZ[i], lz=-t.TX[i]; const line=[]; for(let lat=half-0.6; lat<=half+3.01; lat+=0.3){ const h=hit(-(t.X[i]+lx*sg*lat), t.Y[i]+3, t.Z[i]+lz*sg*lat); line.push((lat-half).toFixed(1)+':'+(h?(h.y-t.Y[i]).toFixed(2)+'/'+h.n:'-')); } rows.push(i+' sg'+sg+' '+line.join(' ')); }
   const bad=rows, stats={}; return {biome:t.biome,look:t.look,N:t.N,stats,bad:bad.slice(0,40),nbad:bad.length}; });
  res.push({D,S,A,ok,errs:errs.slice(0,2),...r}); console.log(JSON.stringify({D,S,A,ok,biome:r.biome,look:r.look,stats:r.stats,nbad:r.nbad,err:r.err||null,first:r.bad})); await pg.close(); }
 fs.writeFileSync(OUT+'/sweep_'+MODE+'_'+Q+'.json',JSON.stringify(res)); await b.close(); srv.close(); });
