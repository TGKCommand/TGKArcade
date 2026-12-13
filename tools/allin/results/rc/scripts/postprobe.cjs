const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8100+Math.floor(Math.random()*200);
const F=process.env.F||'/tmp/work/road/staff-rc1.html', D=process.env.D||'2026-12-09';
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const pg=await b.newPage({viewport:{width:480,height:270}});
 await pg.addInitScript(()=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality','high'); });
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html?unlockall&d='+D,{timeout:90000}); await pg.waitForTimeout(3500);
 await pg.evaluate(()=>new Promise(r=>window.__tgkPrevMode('real',()=>r(1)))); await pg.waitForTimeout(2500);
 const r=await pg.evaluate(()=>{ const T=window.THREE,g=window.__tgk,sc=g.sceneRef(),t=g.track(); sc.updateMatrixWorld(true); let P=null; sc.traverse(o=>{ if(o.isInstancedMesh&&o.material&&o.material.color&&o.material.color.getHexString()==='e8e8e8'&&o.geometry.attributes.position.count===24) P=o; });
  const ms=[]; sc.traverse(o=>{ if(o.isMesh&&!o.isInstancedMesh) ms.push(o); }); const rc=new T.Raycaster(), m=new T.Matrix4(), v=new T.Vector3(); const out=[]; const hist={};
  for(let n=0;n<P.count;n+=1){ P.getMatrixAt(n,m); m.premultiply(P.matrixWorld); v.setFromMatrixPosition(m); rc.set(new T.Vector3(v.x,v.y+3,v.z),new T.Vector3(0,-1,0)); const h=rc.intersectObjects(ms,false).filter(q=>!/hazard|gate/.test(q.object.name||'')); const top=h[0]; if(!top) continue; const gap=v.y-top.point.y; const key=(top.object.name||'?')+':'+top.object.geometry.attributes.position.count; const b=gap>0.15?'float':gap<-0.3?'sunk':'ok'; hist[key+' '+b]=(hist[key+' '+b]||0)+1; if(b!=='ok'&&out.length<5) out.push({gap:+gap.toFixed(2),key}); }
  const info=[]; ms.forEach(o=>{ const c=o.geometry.attributes.position.count; if(c===25877||c===59730) info.push({c,ud:Object.keys(o.userData),par:o.parent?o.parent.name:null,mat:o.material.type,ro:o.renderOrder,po:o.material.polygonOffset}); }); return {t2:!!t.t2,hist,out,info}; });
 console.log(D,JSON.stringify(r)); await b.close(); srv.close(); });
