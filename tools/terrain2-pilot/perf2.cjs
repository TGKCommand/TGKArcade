// Desktop Chromium + SwiftShader (software rendering): triangles, draw calls and render time for the same course and cameras.
// existing terrain (?t2off) vs terrain2 v1 (single strip, as published at 9ec09f1) vs terrain2 v3 (chunked + LOD + Low version). Not phone performance.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const FILES={'/before.html':'/tmp/work/t2/before.html','/after.html':'/tmp/work/t2/staff-terrain2.html'};
const srv=http.createServer((q,r)=>{ const p=q.url.split('?')[0]; r.end(fs.readFileSync(FILES[p]||FILES['/after.html'])); });
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const out={};
 const VAR=[['existing','/after.html?t2off'],['v1','/before.html'],['v3','/after.html']];
 for (const q of ['high','low']) for (const [v,url] of VAR) { const pg=await b.newPage({viewport:{width:900,height:600}});
  await pg.addInitScript((q)=>{ window.__mood='day'; localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',q); },q);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+url); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click());
  for(let k=0;k<60;k++){ if(await pg.evaluate(()=>{ const t=window.__tgk.track(); return t && t.mode==='real'; })) break; await pg.waitForTimeout(250); } await pg.waitForTimeout(5000);
  const heap0=await pg.evaluate(()=>performance.memory?performance.memory.usedJSHeapSize:0);
  out[q+'_'+v]=await pg.evaluate(()=>{ const g=window.__tgk, t=g.track(), cm=g.camRef(); const r=[]; cm.fov=60; cm.updateProjectionMatrix();
    for (const i of [40,150,280,410,520,610]) { const k=Math.max(0,i-4); const j=Math.min(t.N-1,i+6); const views=[[[t.X[k],t.Y[k]+1.4,t.Z[k]],[t.X[j],t.Y[j]+0.8,t.Z[j]]],[[t.X[i]+t.TZ[i]*30,t.Y[i]+40,t.Z[i]-t.TX[i]*30],[t.X[i],t.Y[i],t.Z[i]]]];
      for (const vw of views){ g.shot(vw[0],vw[1]); const inf=g.rinfo(); const T0=performance.now(); for(let n=0;n<4;n++) g.shot(vw[0],vw[1]); r.push([inf.calls,inf.tris,+((performance.now()-T0)/4).toFixed(1)]); } }
    let sv=0; g.sceneRef().traverse(o=>{ if(o.isMesh && /^t2Strip/.test(o.name)) sv+=o.geometry.attributes.position.count; });
    return {views:r, strip:window.__t2Strip||null, stripVerts:sv, heapMB: performance.memory? +(performance.memory.usedJSHeapSize/1048576).toFixed(1):null}; });
  await pg.close(); }
 fs.writeFileSync('/tmp/work/t2/perf2.json',JSON.stringify(out));
 const sum=a=>a.reduce((x,y)=>x+y,0), avg=a=>sum(a)/a.length;
 for (const q of ['high','low']) for (const [v] of VAR){ const o=out[q+'_'+v], D=o.views.filter((x,k)=>k%2==0), Ae=o.views.filter((x,k)=>k%2==1);
   console.log(`${q.padEnd(4)} ${v.padEnd(8)} driving views: calls ${avg(D.map(x=>x[0])).toFixed(0)}, tris ${avg(D.map(x=>x[1])).toFixed(0)}, render ${avg(D.map(x=>x[2])).toFixed(0)} ms | aerial: calls ${avg(Ae.map(x=>x[0])).toFixed(0)}, tris ${avg(Ae.map(x=>x[1])).toFixed(0)}, render ${avg(Ae.map(x=>x[2])).toFixed(0)} ms | strip ${JSON.stringify(o.strip)} stripVerts ${o.stripVerts} | JS heap ${o.heapMB} MB`); }
 await b.close(); srv.close(); });
