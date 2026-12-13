// Full aftermarket part-damage regression (desktop Chromium + SwiftShader, scripted; not a phone). One car per run (env CAR).
// A full kit is fitted; each damage category is exercised in its own stage from a repaired car, with a severity readout for EVERY fitted part so we can see
// that damage lands where the hit was (and nowhere else). Then: dropped parts settle on the drawn ground and are cleaned up; repair restores the exact
// original part state (positions, rotations, materials, visibility); 12 hit/roll/repair cycles check that nothing piles up (scene objects, materials, JS heap).
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const FILE=process.env.FILE||'/tmp/work/vis/staff-visual.html', CAR=process.env.CAR||'sentinel';
const ACC=JSON.parse(process.env.ACC||'{"wing":"gt","splitter":"race","canards":"single","skirts":"race","diffuser":"race","roofrack":"sport","rackacc":"led,spot","headsig":"bar"}');
const OUTD='/tmp/work/vis/pd'; fs.mkdirSync(OUTD,{recursive:true});
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync(FILE))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc']});
 const pg=await b.newPage({viewport:{width:900,height:560}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(([c,a])=>{ window.__mood='day'; localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: c, decals: [], customs: [], acc: a })); },[CAR,ACC]);
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html?unlockall'); await pg.waitForTimeout(7000);
 await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(7000);
 await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
 await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.__orig=s.step.bind(s); s.step=function(){ return {}; }; s.u=0; s.v=0; });
 const acc=await pg.evaluate(()=>JSON.stringify(window.__tgk.garage().acc));
 const wait=ms=>pg.waitForTimeout(ms);
 const DROPCHK=()=>{ const c=window.__tgk.carRef(), t=window.__tgk.track(), sc=window.__tgk.sceneRef(); const D=c._pdDrops||[]; const L=[]; sc.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh) return; let p=o, inCar=false; while(p){ if(p===c.group){inCar=true;break;} p=p.parent; } if(inCar) return; const at=o.geometry&&o.geometry.attributes||{}; if(at.aMix||o.name==='kerb2'||(o.geometry&&o.geometry.userData&&o.geometry.userData.fine!==undefined)||at.aS||/shoulder/i.test(o.name||'')) L.push(o); });
   const ray=new THREE.Raycaster(); return D.map(q=>{ D.forEach(x=>{ if(x!==q) x.m.visible=false; }); const bb=new THREE.Box3().setFromObject(q.m), cx=(bb.min.x+bb.max.x)/2, cz=(bb.min.z+bb.max.z)/2; D.forEach(x=>x.m.visible=true); ray.set(new THREE.Vector3(cx,bb.max.y+3,cz),new THREE.Vector3(0,-1,0)); const h=ray.intersectObjects(L,false); const gy=h.length?h[0].point.y:null; return {rest:!!q.rest, t:+q.t.toFixed(1), bottomMinusDrawnGround: gy===null?null:+(bb.min.y-gy).toFixed(3), hit:h.length?(h[0].object.name||'ground'):'none', speed:+Math.hypot(q.v.x,q.v.y,q.v.z).toFixed(2)}; }); };

 const info=()=>pg.evaluate(()=>{ const c=window.__tgk.carRef(); return (c._pd||[]).map((p,k)=>({k, kind:p.kind, name:p.o.name||p.o.type, side:p.side, sev:+p.sev.toFixed(2), off:p.off, vis:p.o.visible, lamp:!!p.lampHit, own:!!p.own})); });
 const snap=()=>pg.evaluate(()=>{ const c=window.__tgk.carRef(); return (c._pd||[]).map(p=>{ const mats=[]; p.o.traverse(o=>{ if(o.isMesh&&o.material) mats.push(o.material.type+':'+(o.material.color?o.material.color.getHexString():'')+':'+(o.material.roughness!==undefined?o.material.roughness.toFixed(3):'')+':'+(o.material.emissive?o.material.emissive.getHexString():'')); }); const bb=p.bb; return {kind:p.kind, bb:[bb.min.x,bb.min.y,bb.min.z,bb.max.x,bb.max.y,bb.max.z].map(x=>+x.toFixed(2)), pos:p.o.position.toArray().map(x=>+x.toFixed(5)), rot:[p.o.rotation.x,p.o.rotation.y,p.o.rotation.z].map(x=>+x.toFixed(5)), vis:p.o.visible, mats:mats.join(',')}; }); });
 const setDents=(D,dmg)=>pg.evaluate(([D,dmg])=>{ const s=window.__tgk.simRef(); s.dents=D; s.damage=dmg; },[D,dmg]);
 const repair=async()=>{ await setDents([],0); await pg.evaluate(()=>{ window.__tgk.simRef().rolled=false; }); await wait(1500); };
 const roll=async(n)=>{ await pg.evaluate(()=>{ const s=window.__tgk.simRef(); if(!(s.damage>0)) s.damage=0.3; if(!(s.dents&&s.dents.length)) s.dents=[{x:0.3,y:1.25,z:0.2,nx:-1,nz:0,m:0.3}]; }); for(let r=0;r<n;r++){ await pg.evaluate(()=>{ window.__tgk.simRef().rolled=true; }); await wait(500); await pg.evaluate(()=>{ window.__tgk.simRef().rolled=false; }); await wait(500); } };
 const geo=await pg.evaluate(()=>{ const c=window.__tgk.carRef(); const P=c._pd||[]; return null; });
 await wait(1500); await setDents([],0); await wait(800);
 // force classification and read the car's geometry anchors
 await setDents([{x:0,y:0.5,z:0,nx:1,nz:0,m:0.001}],0.01); await wait(800); await repair();
 const orig=await snap(); const parts=await info(); const names=await pg.evaluate(()=>(window.__tgk.carRef()._pd||[]).map(p=>{ const n=[]; p.o.traverse(o=>{ if(o.name) n.push(o.name); }); return n.slice(0,6).join("/")+" #"+p.meshes.length; }));
 const W=await pg.evaluate(()=>{ const c=window.__tgk.carRef(), sc=window.__tgk.sceneRef(); const box=new THREE.Box3().setFromObject(c.body); const s=box.getSize(new THREE.Vector3()); return {len:+s.z.toFixed(2), wid:+s.x.toFixed(2)}; });
 const hz=W.len/2-0.1, hx=W.wid/2-0.05;
 const H={ front:[{x:0,y:0.45,z:hz,nx:0,nz:-1,m:0.6}], frontHeavy:[{x:0,y:0.45,z:hz,nx:0,nz:-1,m:0.99}], rear:[{x:0,y:0.7,z:-hz,nx:0,nz:1,m:0.6}], rearHeavy:[{x:0,y:0.75,z:-hz,nx:0,nz:1,m:0.95}],
   left:[{x:hx,y:0.35,z:0.1,nx:-1,nz:0,m:0.7}], right:[{x:-hx,y:0.35,z:0.1,nx:1,nz:0,m:0.7}] };
 const R={car:CAR, acc, dims:W, parts:parts.map(p=>p.kind+':'+p.name), names, orig, stages:{}};
 for(const k of ['front','frontHeavy','rear','rearHeavy','left','right']){ await setDents(H[k],0.5); await wait(1200); R.stages[k]=await info(); if(k==='frontHeavy'||k==='rearHeavy') R.stages[k+'_drops']=await pg.evaluate(()=>(window.__tgk.carRef()._pdDrops||[]).length);
   await pg.evaluate((n)=>{ const g=window.__tgk, s=g.simRef(), cm=g.camRef(), fx=Math.sin(s.yaw), fz=Math.cos(s.yaw), rx=fz, rz=-fx; const P=(f,r,h)=>[s.x+fx*f+rx*r, s.y+h, s.z+fz*f+rz*r]; cm.fov=50; cm.updateProjectionMatrix(); window.__shotN=n; }, k);
   if(['frontHeavy','rearHeavy','left'].includes(k)){ const d=await pg.evaluate((k)=>{ const g=window.__tgk, s=g.simRef(), fx=Math.sin(s.yaw), fz=Math.cos(s.yaw), rx=fz, rz=-fx; const P=(f,r,h)=>[s.x+fx*f+rx*r, s.y+h, s.z+fz*f+rz*r]; return k==='frontHeavy'?g.shot(P(5.5,2.5,1.6),P(0.5,0,0.5)):k==='rearHeavy'?g.shot(P(-5.5,2.5,2.0),P(-0.5,0,0.8)):g.shot(P(0.3,4.8,1.2),P(0,0,0.4)); }, k); fs.writeFileSync(`${OUTD}/${CAR}_${k}.jpg`,Buffer.from(d.split(',')[1],'base64')); }
   if(k==='rearHeavy'){ await wait(4000); R.dropsAfterRearHit=await pg.evaluate(DROPCHK); }
   await repair(); }
 // rollovers: 1, 2 (bent, still on), 3 (comes off)
 await roll(1); R.stages.roll1=await info(); await roll(1); R.stages.roll2=await info(); await roll(1); R.stages.roll3=await info(); R.stages.roll3_drops=await pg.evaluate(()=>(window.__tgk.carRef()._pdDrops||[]).length);
 // dropped parts: wait, then how they rest on the drawn ground
 await wait(4000);
 R.drops=await pg.evaluate(DROPCHK);

 // cleanup at 25 s (the clock is moved on rather than waited out)
 await pg.evaluate(()=>{ (window.__tgk.carRef()._pdDrops||[]).forEach(q=>{ q.t=24.8; }); }); await wait(1000);
 R.dropsAfter25s=await pg.evaluate(()=>(window.__tgk.carRef()._pdDrops||[]).length);
 // the 6-part cap: heavy front + rear + 3 rolls on a fresh car, twice without repair
 await repair(); await setDents(H.frontHeavy.concat(H.rearHeavy),0.8); await wait(800); await roll(3); await wait(500); await pg.evaluate(()=>{ const c=window.__tgk.carRef(); const P=c._pd||[]; c._pdOut=(c._pdOut||[]); for(let q=0;q<9;q++) c._pdOut.push(P[q%P.length]); }); await wait(600); R.dropsCapCheck=await pg.evaluate(()=>({drops:(window.__tgk.carRef()._pdDrops||[]).length, sceneChildren:window.__tgk.carRef().group.parent.children.length}));
 // repair restores the original
 await repair(); await wait(500); const after=await snap();
 R.repair={partsSame:JSON.stringify(after)===JSON.stringify(orig), diffs:orig.map((o,k)=>JSON.stringify(o)===JSON.stringify(after[k])?null:{k, before:o, after:after[k]}).filter(Boolean).slice(0,4), drops:await pg.evaluate(()=>(window.__tgk.carRef()._pdDrops||[]).length)};
 // leak check: 12 full cycles
 const meas=()=>pg.evaluate(()=>{ if(window.gc) window.gc(); const sc=window.__tgk.sceneRef(); let n=0; const mats=new Set(); sc.traverse(o=>{ n++; if(o.material) (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m.uuid)); }); return {objects:n, materials:mats.size, heapMB: performance.memory? +(performance.memory.usedJSHeapSize/1048576).toFixed(1):null}; });
 const m0=await meas(); for(let c=0;c<12;c++){ await setDents(H.frontHeavy.concat(H.rearHeavy,H.left,H.right),0.9); await wait(400); await roll(3); await repair(); }
 await wait(1000); const m1=await meas(); R.leak={before:m0, after12cycles:m1};
 R.errs=errs; console.log(JSON.stringify(R)); fs.writeFileSync(`${OUTD}/${CAR}.json`,JSON.stringify(R));
 await b.close(); srv.close(); });
