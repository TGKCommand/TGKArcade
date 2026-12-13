const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8700+Math.floor(Math.random()*300); const F='/tmp/work/road/carlook_dbg.html';
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for(const c of (process.env.CARS||'sentinel,bastion,kestrel').split(',')){ const pg=await b.newPage({viewport:{width:640,height:360}});
  await pg.addInitScript((CARX)=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality','low'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: CARX, decals: [], customs: [], acc: {} })); },c);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html?unlockall'); await pg.waitForTimeout(4000);
  await pg.evaluate(()=>new Promise(res=>window.__tgkPrevMode('real',()=>res(1)))); await pg.waitForTimeout(3000); await pg.evaluate(()=>document.getElementById('startBtn').click());
  for(let q=0;q<40;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(5000);
  const r=await pg.evaluate(()=>{ const g=window.__tgk, car=g.carRef(), s=g.simRef(); car.group.updateMatrixWorld(true); const res=[]; for(let i=0;i<4;i++){ const h=car.holders[i]; const cw=new THREE.Vector3(); h.getWorldPosition(cw); let rmax=0, lowest=1e9, rad=[]; h.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.attributes.position){ const p=o.geometry.attributes.position, v=new THREE.Vector3(); for(let k=0;k<p.count;k++){ v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld); lowest=Math.min(lowest,v.y); const dy=v.y-cw.y, dz=(v.z-cw.z); } } });
 /* radial extent in car-local wheel plane */ const inv=new THREE.Matrix4().copy(car.group.matrixWorld).invert(); const c2=cw.clone().applyMatrix4(inv); let rr=[]; h.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.attributes.position){ const p=o.geometry.attributes.position, v=new THREE.Vector3(); let m=0; for(let k=0;k<p.count;k++){ v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).applyMatrix4(inv); m=Math.max(m,Math.hypot(v.y-c2.y,v.z-c2.z)); } rr.push(+m.toFixed(3)); }});
 const gy=window.__glowY(cw.x,cw.z,s.idx); res.push({centerY:+cw.y.toFixed(3),glow:+gy.toFixed(3),radii:rr,lowest:+lowest.toFixed(3),centerAboveGround:+(cw.y-gy).toFixed(3)}); } return {tireR:car.tireR,res}; });
  console.log(c,JSON.stringify(r)); await pg.close(); }
 await b.close(); srv.close(); });
