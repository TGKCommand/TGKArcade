// In-browser parity, release candidate vs LIVE production page (both run offline with the same test harness; desktop Chromium + SwiftShader, not a phone).
// For each mode (Real, Arcade, Drift) on courses covering every look (biome/theme) in the game: same course, same inputs (the game's own AI driver, or a fixed
// input script), the page running normally with all its drawing. Every simulation tick's full numeric state (position, speed, heading, damage, drift score
// fields, everything numeric on the sim) is hashed, and the two pages must agree tick by tick. Also: page errors, the look, and tire-to-ground contact.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const crypto=require('crypto');
const FILES=JSON.parse(process.env.FILES||'null')||{rc:'/tmp/work/road/pilot_par.html', live:'/tmp/work/road/main_par.html'}, QSF=JSON.parse(process.env.QSF||'null')||{rc:'?unlockall&road=2', live:'?unlockall'};
const CASES=JSON.parse(process.env.CASES||'[]'); const TICKS=+(process.env.TICKS||1500);
function serve(file){ return new Promise(res=>{ const PORT=8150+Math.floor(Math.random()*800); const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(file)); r.statusCode=404; r.end(); }); srv.listen(PORT,()=>res({srv,PORT})); }); }
(async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const out=[];
 for (const [mode,date,car] of CASES) { const row={mode,date,car};
  for (const [vn,file] of Object.entries(FILES)) { const {srv,PORT}=await serve(file); const pg=await b.newPage({viewport:{width:640,height:400}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
   await pg.addInitScript(([date,car])=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: car, decals: [], customs: [], acc: {wing:'gt',splitter:'race',skirts:'race',roofrack:'sport'} }));
     const D=Date, n=D.now.bind(D), off=n()-D.parse(date+'T18:00:00Z'); class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; },[date,car]);
   await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
   await pg.goto('http://localhost:'+PORT+'/index.html'+QSF[vn]); await pg.waitForTimeout(7000);
   const pm=await pg.evaluate((m)=>new Promise(res=>{ window.__tgkPrevMode(m,(ok,e)=>res([ok,e])); }), mode); await pg.waitForTimeout(6000);
   if(!pm[0]){ row[vn]={err:'mode '+pm[1]}; await pg.close(); srv.close(); continue; }
   await pg.evaluate(()=>document.getElementById('startBtn').click()); for(let q=0;q<80;q++){ if(await pg.evaluate(()=>{ const s=window.__tgk.simRef(); return s&&s.phase==='racing'; })) break; await pg.waitForTimeout(500); }
   await pg.evaluate(([mode,TICKS])=>{ const g=window.__tgk, s=g.simRef(), t=g.track(); const CC=(window.TGKCoreArcadeA && s instanceof window.TGKCoreArcadeA.Sim)?window.TGKCoreArcadeA:TGKCore, I=CC.internals, B=CC.BITS||TGKCore.BITS;
     const P=(mode==='real'&&I.gt3Plan)?I.gt3Plan(t,1):null, st={ph:0,stuck:0}; let k=0; window.__H=[]; window.__core=CC===TGKCore?'TGKCore':'Arcade'; window.__look=(t.look||t.biome)+'/'+(t.theme||'')+'/'+(t.courseId||'');
     s.reset();       /* the same starting state on both pages, whenever the hook goes in: back to the start of the countdown (deterministic from there) */
     const keys=Object.keys(s).filter(x=>typeof s[x]==='number'||typeof s[x]==='boolean').sort();
     const orig=s.step.bind(s); s.step=function(bits){ if(k>=TICKS) return orig(0); let bb;
       if(s.phase!=='racing') bb=0; else if(P) bb=I.gt3Pilot(s,t,P,st); else if(I.strongPilot) bb=I.strongPilot(s,t); else { const ph=Math.floor(k/90)%4; bb=(B.THR||1)|(ph===1?(B.LEFT||4):ph===3?(B.RIGHT||8):0); }
       const ev=orig(bb); k++; let str=''; for(const x of keys){ const v=s[x]; str+=x+'='+(typeof v==='number'?(isFinite(v)?v:String(v)):v)+';'; } if(ev) for(const x of Object.keys(ev).sort()){ const v=ev[x]; if(typeof v==='number'||typeof v==='boolean') str+='e.'+x+'='+v+';'; } window.__H.push(str); return ev; }; },[mode,TICKS]);
   let contact=[]; const t0=Date.now();
   while(Date.now()-t0<240000){ await pg.waitForTimeout(1500); const n=await pg.evaluate(()=>window.__H.length);
     const c=await pg.evaluate(()=>{ const g=window.__tgk, car=g.carRef(), sc=g.sceneRef(); if(!car||!car.holders) return null; if(!window.__gnd){ const L=[]; sc.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh) return; let p=o,inCar=false; while(p){ if(p===car.group){inCar=true;break;} p=p.parent; } if(inCar) return; const at=o.geometry&&o.geometry.attributes||{}; if(at.aMix||o.name==='kerb2'||(o.geometry&&o.geometry.userData&&o.geometry.userData.fine!==undefined)||at.aS) L.push(o); }); window.__gnd=L; window.__ray=new THREE.Raycaster(); }
       const ray=window.__ray, up=new THREE.Vector3(0,1,0).applyQuaternion(car.body.getWorldQuaternion(new THREE.Quaternion())), r0=car.tireR||0.3815, o=[]; for(const h of car.holders){ const cc=h.getWorldPosition(new THREE.Vector3()), bot=cc.clone().addScaledVector(up,-r0); ray.set(new THREE.Vector3(bot.x,cc.y+0.8,bot.z),new THREE.Vector3(0,-1,0)); const hs=ray.intersectObjects(window.__gnd,false).filter(q=>q.object.visible); if(hs.length) o.push(+(bot.y-hs[0].point.y).toFixed(4)); } const s=g.simRef(); return (s.grounded&&!s.rolled)?o:null; });
     if(c) contact=contact.concat(c); if(n>=TICKS) break; }
   if(vn==='rc' && process.env.DMG){       // part damage on this course: heavy front + rear hits and 3 rollovers, then a real restart (s.reset(), as at the next run)
     await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.step=function(){ return {}; }; s.u=0; s.v=0; });
     const cnt=()=>pg.evaluate(()=>{ const c=window.__tgk.carRef(), sc=window.__tgk.sceneRef(); let wings=0, wingsVis=0; sc.traverse(o=>{ if(o.name==='garageWing'){ wings++; let v=true,p=o; while(p){ if(!p.visible) v=false; p=p.parent; } if(v) wingsVis++; } }); return {parts:(c._pd||[]).length, off:(c._pd||[]).filter(p=>p.off).length, hidden:(c._pd||[]).filter(p=>!p.o.visible).length, drops:(c._pdDrops||[]).length, wings, wingsVis}; });
     const before=await cnt();
     await pg.evaluate(()=>{ const s=window.__tgk.simRef(), c=window.__tgk.carRef(); const box=new THREE.Box3().setFromObject(c.body), z=box.getSize(new THREE.Vector3()).z/2-0.1; s.dents=[{x:0,y:0.45,z:z,nx:0,nz:-1,m:0.99},{x:0,y:0.75,z:-z,nx:0,nz:1,m:0.95},{x:0.9,y:0.35,z:0.1,nx:-1,nz:0,m:0.7}]; s.damage=0.8; });
     await pg.waitForTimeout(1200); for(let r=0;r<3;r++){ await pg.evaluate(()=>{ window.__tgk.simRef().rolled=true; }); await pg.waitForTimeout(450); await pg.evaluate(()=>{ window.__tgk.simRef().rolled=false; }); await pg.waitForTimeout(450); }
     await pg.waitForTimeout(3500); const crashed=await cnt();
     const rest=await pg.evaluate(()=>{ const c=window.__tgk.carRef(), sc=window.__tgk.sceneRef(), D=c._pdDrops||[]; const ray=new THREE.Raycaster(); return D.map(q=>{ D.forEach(x=>{ if(x!==q) x.m.visible=false; }); const bb=new THREE.Box3().setFromObject(q.m); D.forEach(x=>x.m.visible=true); ray.set(new THREE.Vector3((bb.min.x+bb.max.x)/2,bb.max.y+3,(bb.min.z+bb.max.z)/2),new THREE.Vector3(0,-1,0)); const h=ray.intersectObjects(window.__gnd,false).filter(x=>x.object.visible); return {rest:!!q.rest, gap:h.length?+(bb.min.y-h[0].point.y).toFixed(3):null}; }); });
     await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.dents=[]; s.damage=0; s.rolled=false; s.reset(); }); await pg.waitForTimeout(2500); const restarted=await cnt();
     row.damage={before, crashed, rest, restarted};
   }
   const H=await pg.evaluate(()=>window.__H), info=await pg.evaluate(()=>({look:window.__look, core:window.__core}));
   const h=crypto.createHash('sha1'); H.forEach(x=>h.update(x)); row[vn]={ticks:H.length, hash:h.digest('hex').slice(0,16), look:info.look, core:info.core, errs:errs.slice(0,3), contact:contact.length?{n:contact.length, med:+contact.sort((a,b)=>a-b)[Math.floor(contact.length/2)].toFixed(4), min:contact[0], max:contact[contact.length-1], over15:contact.filter(x=>Math.abs(x)>0.015).length}:null};
   row[vn+'_H']=H; await pg.close(); srv.close(); }
  const A=row.rc_H||[], L=row.live_H||[]; let first=-1; for(let i=0;i<Math.min(A.length,L.length);i++) if(A[i]!==L[i]){ first=i; break; }
  row.sameTicks=Math.min(A.length,L.length); row.identical=first<0&&A.length===L.length&&A.length>0; row.firstDiff=first; if(first>=0){ const pa=Object.fromEntries(A[first].split(';').filter(Boolean).map(x=>x.split('='))), pl=Object.fromEntries(L[first].split(';').filter(Boolean).map(x=>x.split('='))); row.diffKeys=[...new Set([...Object.keys(pa),...Object.keys(pl)])].filter(k=>pa[k]!==pl[k]).map(k=>[k,pa[k],pl[k]]).slice(0,12); let last=-1; for(let i=first;i<Math.min(A.length,L.length);i++) if(A[i]!==L[i]) last=i; row.lastDiff=last; let nd=0; for(let i=0;i<Math.min(A.length,L.length);i++) if(A[i]!==L[i]) nd++; row.nDiffTicks=nd; }
  delete row.rc_H; delete row.live_H; out.push(row); console.log(JSON.stringify(row));
 }
 fs.writeFileSync(process.env.OUT||'/tmp/work/vis/modes_parity.json',JSON.stringify(out)); await b.close(); })();
