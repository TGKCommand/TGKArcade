// Desktop Chromium + SwiftShader (software rendering, so frame times are only comparable with each other): base vs terrain2 on the same course and cameras.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync('/tmp/work/t2/staff-terrain2.html'))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const out={};
 for (const q of ['high','low']) for (const v of ['base','t2']) { const pg=await b.newPage({viewport:{width:900,height:600}});
  await pg.addInitScript((q)=>{ window.__mood='day'; localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',q); },q);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html?terrain2'+(v==='base'?'&t2off':'')); await pg.waitForTimeout(7000);
  const t0=Date.now(); await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click());
  for(let k=0;k<60;k++){ if(await pg.evaluate(()=>{ const t=window.__tgk.track(); return t && t.mode==='real' && !!window.__tgk.sceneRef(); })) break; await pg.waitForTimeout(250); } await pg.waitForTimeout(4000);
  out[q+'_'+v]=await pg.evaluate(()=>{ const g=window.__tgk, t=g.track(), cm=g.camRef(), half=t.width/2; const r=[]; cm.fov=60; cm.updateProjectionMatrix();
    for (const i of [40,280,410,610]) { const k=Math.max(0,i-4); const views=[[[t.X[k],t.Y[k]+2.4,t.Z[k]],[t.X[i+6],t.Y[i+6]+1,t.Z[i+6]]],[[t.X[i]+t.TZ[i]*30,t.Y[i]+40,t.Z[i]-t.TX[i]*30],[t.X[i],t.Y[i],t.Z[i]]]];
      for (const vw of views){ g.shot(vw[0],vw[1]); const inf=g.rinfo(); const T0=performance.now(); for(let n=0;n<5;n++) g.shot(vw[0],vw[1]); r.push([inf.calls,inf.tris,+((performance.now()-T0)/5).toFixed(1)]); } }
    let strip=0; g.sceneRef().traverse(o=>{ if(o.name==='t2Strip') strip=o.geometry.index.count/3; });
    return {views:r, stripTris:strip, heap: performance.memory? Math.round(performance.memory.usedJSHeapSize/1048576):null}; });
  await pg.close(); }
 const sum=(a)=>a.reduce((x,y)=>x+y,0);
 for (const q of ['high','low']) { const a=out[q+'_base'], c=out[q+'_t2']; console.log(q, 'calls base',sum(a.views.map(x=>x[0])),'t2',sum(c.views.map(x=>x[0])),'| tris base',sum(a.views.map(x=>x[1])),'t2',sum(c.views.map(x=>x[1])),'| shot ms base',sum(a.views.map(x=>x[2])).toFixed(0),'t2',sum(c.views.map(x=>x[2])).toFixed(0),'| strip tris',c.stripTris,'| heap MB',a.heap,c.heap); console.log(JSON.stringify(a.views),'\n',JSON.stringify(c.views)); }
 await b.close(); srv.close(); });
