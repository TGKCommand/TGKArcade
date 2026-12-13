// Staff part-damage check (desktop Chromium + SwiftShader, scripted; not a phone): fitted parts, injected hits and rollovers, close-up shots.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync('/tmp/work/t2/staff-terrain2.html'))});
const HITS=JSON.parse(process.env.HITS||'[{"x":-0.5,"y":0.7,"z":-2.2,"nx":0,"nz":1,"m":0.95},{"x":0.7,"y":0.55,"z":2.1,"nx":0,"nz":-1,"m":0.7}]'), CAR=process.env.CAR||'sentinel', ACC=JSON.parse(process.env.ACC||'{"wing":"gt","roofrack":"sport","rackacc":"led,box","splitter":"lip","canards":"single"}');
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const pg=await b.newPage({viewport:{width:900,height:560}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(([c,a])=>{ window.__mood='day'; localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: c, decals: [], customs: [], acc: a })); },[CAR,ACC]);
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html?unlockall'+(process.env.QS||'')); await pg.waitForTimeout(7000);
 await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(7000);
 await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
 await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.__orig=s.step.bind(s); s.step=function(){ return {}; }; s.u=0; s.v=0; });
 const acc=await pg.evaluate(()=>JSON.stringify(window.__tgk.garage().acc));
 const shot=async(name)=>{ const d=await pg.evaluate(()=>{ const g=window.__tgk, s=g.simRef(), cm=g.camRef(), fx=Math.sin(s.yaw), fz=Math.cos(s.yaw), rx=fz, rz=-fx; const P=(f,r,h)=>[s.x+fx*f+rx*r, s.y+h, s.z+fz*f+rz*r]; cm.fov=50; cm.updateProjectionMatrix();
    return [g.shot(P(-5.5,3.2,2.6),P(-0.6,0,0.9)), g.shot(P(4.8,-3.0,1.9),P(0.6,0,0.6))]; }); d.forEach((x,k)=>fs.writeFileSync(`/tmp/work/pd/${CAR}_${name}_${k}.jpg`,Buffer.from(x.split(',')[1],'base64'))); };
 const info=async()=>pg.evaluate(()=>{ const c=window.__tgk.carRef(); return (c._pd||[]).map(p=>({kind:p.kind, name:p.o.name||p.o.type, sev:+p.sev.toFixed(2), off:p.off, vis:p.o.visible})).concat([{rollN:c._rollN||0, drops:(c._pdDrops||[]).length}]); });
 await pg.waitForTimeout(1500); await shot('0_new');
 // a hard hit to the rear-left, then the front-right
 await pg.evaluate((HITS)=>{ const s=window.__tgk.simRef(); s.dents=(s.dents||[]).concat(HITS); s.damage=0.6; }, HITS);
 await pg.waitForTimeout(3000); const i1=await info(); await shot('1_hits');
 // three rollovers
 for(let r=0;r<3;r++){ await pg.evaluate(()=>{ window.__tgk.simRef().rolled=true; }); await pg.waitForTimeout(700); await pg.evaluate(()=>{ window.__tgk.simRef().rolled=false; }); await pg.waitForTimeout(700); }
 await pg.waitForTimeout(2500); const i2=await info(); await shot('2_rolls');
 // repair
 await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.dents=[]; s.damage=0; }); await pg.waitForTimeout(3000); const i3=await info(); await shot('3_repaired');
 console.log(JSON.stringify({car:CAR, acc, hits:i1, rolls:i2, repaired:i3, errs}));
 await b.close(); srv.close(); });
