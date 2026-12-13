// Is the drawn road the driven road? Rays straight down onto the road mesh vs TGKCore.groundAt (+3 cm drawing lift), flat road vs RD2.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync('/tmp/work/t2/staff-terrain2.html'))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for (const qs of ['?unlockall','?unlockall&rd2']) { const pg=await b.newPage({viewport:{width:640,height:400}}); await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.addInitScript(()=>{ localStorage.setItem('tgk.starterAck','1'); }); await pg.goto('http://localhost:'+PORT+'/index.html'+qs); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(9000);
  const r=await pg.evaluate(()=>{ const g=window.__tgk, t=g.track(), sc=g.sceneRef(); let road=null, kerbs=[]; sc.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.aMix) road=o; if(o.name==='kerb2') kerbs.push(o); });
    const root=road.parent, ray=new THREE.Raycaster(), half=t.width/2, tmp={}, E=[]; let n=0;
    for(let i=3;i<t.N-3;i+=2) for(let q=0;q<7;q++){ const lat=(-1+q/3)*(half-0.15), f=0.37, x=t.X[i]+(t.X[i+1]-t.X[i])*f+t.TZ[i]*lat, z=t.Z[i]+(t.Z[i+1]-t.Z[i])*f-t.TX[i]*lat; const gy=TGKCore.groundAt(t,x,z,i,tmp).gy;
      const o=root.localToWorld(new THREE.Vector3(x,gy+5,z)); ray.set(o,new THREE.Vector3(0,-1,0)); const h=ray.intersectObject(road,false); if(!h.length) continue; n++; E.push(root.worldToLocal(h[0].point.clone()).y-(gy+0.03)); }
    E.sort((a,b)=>a-b); const ab=E.map(Math.abs).sort((a,b)=>a-b); return {rd2:!!t.rd2, n, p50:+ab[Math.floor(n/2)].toFixed(4), p99:+ab[Math.floor(n*0.99)].toFixed(4), max:+ab[n-1].toFixed(4), min:+E[0].toFixed(4), maxs:+E[n-1].toFixed(4), roadTris: road.geometry.index.count/3}; });
  console.log(JSON.stringify(r)); await pg.close(); }
 await b.close(); srv.close(); });
