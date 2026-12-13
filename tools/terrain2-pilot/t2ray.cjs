// Desktop Chromium + SwiftShader: is what you SEE the ground the car drives on? Rays straight down onto the drawn corridor vs the physics ground (TGKCore.groundAt).
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync(process.env.FILE||'/tmp/work/t2/staff-terrain2.html'))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:800,height:500}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript((q)=>{ localStorage.setItem('tgk.starterAck','1'); if(q) localStorage.setItem('tgk.quality',q); }, process.env.Q||'');
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html'); await pg.waitForTimeout(8000);
 await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(9000);
 const r=await pg.evaluate((LV)=>{ const g=window.__tgk, t=g.track(), sc=g.sceneRef(), T3=window.THREE; let strip=null, terr=null, root=null;
   sc.traverse(o=>{ if(o.name==='t2Strip'){ strip=o; root=o.parent; } if(o.isMesh && o.geometry && o.geometry.userData && o.geometry.userData.fine!==undefined) terr=o; });
   sc.traverse(o=>{ if(o.isLOD && LV>=0){ o.autoUpdate=false; o.levels.forEach((l,ii)=>{ l.object.visible = (ii===LV); }); } });
   const ray=new T3.Raycaster(), half=t.width/2, tmp={}; let rng=12345; const R=()=>{ rng=(rng*1103515245+12345)%2147483648; return rng/2147483648; };
   const errS=[], poke=[], below=[]; let hitStrip=0, hitTerr=0, n=0; const A=t.t2.side;
   for(let q=0;q<4000;q++){ const i=Math.floor(R()*t.N), sd=R()<0.5?0:1, sg=sd?-1:1; if(A[sd].en[i]<0.9) continue; const u=0.4+R()*Math.min(25,A[sd].ue[i]-0.5), al=R()*3;
     const k=Math.min(t.N-1,i+(al>1.5?1:0)), f=al%1.5/3; const x=t.X[i]+(t.X[k]-t.X[i])*f*2+t.TZ[i]*sg*(half+u), z=t.Z[i]+(t.Z[k]-t.Z[i])*f*2-t.TX[i]*sg*(half+u);
     const gy=TGKCore.groundAt(t,x,z,i,tmp).gy; const o=root.localToWorld(new T3.Vector3(x,gy+40,z)); ray.set(o,new T3.Vector3(0,-1,0)); const hs=ray.intersectObjects([strip,terr],true).filter(h=>h.object.visible); if(!hs.length) continue; n++;
     const h=hs[0], yl=root.worldToLocal(h.point.clone()).y; if(/^t2Strip/.test(h.object.name)){ hitStrip++; errS.push(yl-gy); if(Math.abs(yl-gy)>0.12) (window.__big=window.__big||[]).push([i,sg,+u.toFixed(2),+(yl-gy).toFixed(2),h.object.name]); } else { hitTerr++; poke.push(yl-gy); (window.__pk=window.__pk||[]).push([+u.toFixed(1),+(yl-gy).toFixed(2),i,sg,+A[sd].en[i].toFixed(2),+A[sd].ue[i].toFixed(1)]); }
     const hs2=ray.intersectObject(terr,false); if(hs2.length){ const y2=root.worldToLocal(hs2[0].point.clone()).y; below.push(y2-gy); } }
   const st=a=>{ if(!a.length) return null; const s=a.slice().sort((p,q)=>p-q), m=s.map(Math.abs).sort((p,q)=>p-q); return {n:a.length, p50abs:+m[Math.floor(m.length*0.5)].toFixed(3), p99abs:+m[Math.floor(m.length*0.99)].toFixed(3), maxAbs:+m[m.length-1].toFixed(3), min:+s[0].toFixed(3), max:+s[s.length-1].toFixed(3)}; };
   // props on the new ground: base of every tree/rock vs physics ground
   const P=t.props, pe=[]; for(let k=0;k<P.x.length;k++){ pe.push(P.y[k]-TGKCore.terrainH(t,P.x[k],P.z[k])); }
   return {big:(window.__big||[]).slice(0,30), stripInfo: window.__t2Strip, quality: localStorage.getItem('tgk.quality'), clampRuns: window.__t2clamp, terrName: terr && terr.name, nFine: (()=>{let c=0; sc.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.userData&&o.geometry.userData.fine!==undefined) c++; }); return c;})(), rays:n, hitStrip, hitTerrainAboveStrip:hitTerr, stripVsPhysics:st(errS), terrainWhereItShowsThrough:st(poke), gridVsPhysicsUnderStrip:st(below), propsBaseVsGround:st(pe), level:LV, pk:(window.__pk||[]).sort((a,b)=>b[1]-a[1]).slice(0,25), pkU:(window.__pk||[]).reduce((h,p)=>{const b=Math.floor(p[0]/2)*2; h[b]=(h[b]||0)+1; return h;},{})}; }, +(process.env.LV||-1));
 console.log(JSON.stringify(r,null,1), 'errs', errs); await b.close(); srv.close(); });
