// Desktop Chromium + SwiftShader, scripted (no hand driving, not a phone). For each car and each Cedar Touge reference section: the car is placed before the
// section and driven through it by the game's own GT3 driver (gt3Pilot) while the page renders; every frame each drawn tire's lowest point is compared with
// the drawn ground straight below it (raycast onto the road, kerbs, corridor strip, shoulders, terrain).
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const FILE=process.env.FILE||'/tmp/work/t2/staff-terrain2.html', Q=process.env.QS||'', CARS=(process.env.CARS||'sentinel,kestrel,phantom,bastion,ember,drover,corvid,starter').split(',');
const SECT=JSON.parse(process.env.SECT||'[["flat straight",549,0,22],["uphill straight",413,0,18],["downhill straight",32,0,22],["tight uphill corner",123,0,14],["tight downhill corner",335,0,14],["crest",161,0,22],["dip",46,0,22],["kerb entry",169,0,16],["terrain2 shoulder (cut side)",40,1.2,10]]');
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync(FILE))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const all={};
 for (const car of CARS) { const pg=await b.newPage({viewport:{width:640,height:400}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript((c)=>{ window.__mood='day'; localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: c, decals: [], customs: [], acc: {} })); }, car);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'+Q); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  const carName=await pg.evaluate(()=>window.__tgk.carRef().carId);
  all[car]={car:carName, errs, sections:[]};
  for (const [name,i0,lat0,v0] of SECT) {
   await pg.evaluate(([i0,lat0,v0])=>{ const g=window.__tgk, s=g.simRef(), t=g.track(), C=TGKCore, I=C.internals; const half=t.width/2, k=Math.max(0,i0-12), sg=lat0>0?1:(lat0<0?-1:0);
     if(!s.__orig) s.__orig=s.step.bind(s); const P=window.__gplan||(window.__gplan=I.gt3Plan(t,1)); const Q2={}; for(const kk in P) Q2[kk]=P[kk];
     if(lat0){ Q2.px=Float64Array.from(P.px); Q2.pz=Float64Array.from(P.pz); for(let i=0;i<t.N;i++){ const lat=(P.px[i]-t.X[i])*t.TZ[i]-(P.pz[i]-t.Z[i])*t.TX[i], d=sg*(half+lat0)-lat; Q2.px[i]+=d*t.TZ[i]; Q2.pz[i]-=d*t.TX[i]; } Q2.v=Float64Array.from(P.v).map(x=>Math.min(x,v0)); }
     const st={ph:0,stuck:0}; s.step=function(){ return s.__orig(I.gt3Pilot(s,t,Q2,st)); };
     s.lastCkIdx=k; s.recover(); const lat=sg*(half+(lat0||0)); s.x=t.X[k]+t.TZ[k]*lat; s.z=t.Z[k]-t.TX[k]*lat; const gq=C.groundAt(t,s.x,s.z,k,{}); s.y=gq.gy; s.gy=gq.gy; s.grounded=true; s.u=v0; window.__sect={i0, n:0}; },[i0,lat0,v0]);
   await pg.waitForTimeout(1500);
   const samples=[];
   for (let f=0; f<48; f++) { await pg.waitForTimeout(120);
    const r=await pg.evaluate(()=>{ const g=window.__tgk, s=g.simRef(), t=g.track(), car=g.carRef(), sc=g.sceneRef(); if(!car||!car.holders) return null;
      if(!window.__gnd){ const L=[]; sc.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh) return; let p=o, inCar=false; while(p){ if(p===car.group){inCar=true;break;} p=p.parent; } if(inCar) return; const at=o.geometry&&o.geometry.attributes||{};
          if(at.aMix||o.name==='kerb2'||/^t2Strip/.test(o.name)||o.name==='roadsideWorks'||(o.geometry&&o.geometry.userData&&o.geometry.userData.fine!==undefined)||at.aS) L.push(o); }); window.__gnd=L; window.__ray=new THREE.Raycaster(); }
      const ray=window.__ray, up=new THREE.Vector3(0,1,0).applyQuaternion(car.body.getWorldQuaternion(new THREE.Quaternion())), r0=car.tireR||0.3815, out=[];
      for(let w=0;w<car.holders.length;w++){ const h=car.holders[w], c=h.getWorldPosition(new THREE.Vector3()), bot=c.clone().addScaledVector(up,-r0); ray.set(new THREE.Vector3(bot.x,c.y+0.8,bot.z), new THREE.Vector3(0,-1,0));
        const hits=ray.intersectObjects(window.__gnd,false).filter(q=>q.object.visible && (q.object.parent? q.object.parent.visible!==false:true)); const gy=hits.length?hits[0].point.y:null;
        const so=h.userData.susOff||0; out.push([gy===null?null:+(bot.y-gy).toFixed(4), +so.toFixed(4), hits.length?(hits[0].object.name||(hits[0].object.geometry.attributes.aMix?'road':'terrain')):'none']); }
      const half=t.width/2; const gq=TGKCore.groundAt(t,s.x,s.z,s.idx,{}); const dbg={simY:+(s.y-gq.gy).toFixed(3), gY:+(car.group.position.y-gq.gy).toFixed(3), bodyY:+car.body.position.y.toFixed(3), hy:car.holders.map(h=>+(h.position.y-(h.userData.susOff||0)).toFixed(3)), offroad:+(s.offroad||0).toFixed(2), sD:s.sD?s.sD.map(x=>+x.toFixed(3)):null}; return {dbg, tick:s.raceTick, idx:s.idx, lat:+(Math.abs(s.lat)-half).toFixed(2), u:+s.u.toFixed(1), grounded:s.grounded, w:out, i0:window.__sect.i0}; });
    if(r) samples.push(r); }
   all[car].sections.push({name,i0,lat0,v0,samples});
  }
  await pg.evaluate(()=>{ const s=window.__tgk.simRef(); if(s.__orig) s.step=s.__orig; });
  await pg.close(); console.log(car, carName, 'errs', errs.length); }
 fs.writeFileSync(process.env.OUT||'/tmp/work/rr/contact.json', JSON.stringify(all)); await b.close(); srv.close(); });
