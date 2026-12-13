// Bastion wing after a heavy rear hit + 3 rolls + scripted repair: with part damage on and with ?pdoff (base game), is the wing visible again?
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync('/tmp/work/vis/staff-visual.html'))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for (const qs of ['?unlockall','?unlockall&pdoff']) { const pg=await b.newPage({viewport:{width:640,height:400}});
  await pg.addInitScript(()=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: 'bastion', decals: [], customs: [], acc: {wing:'gt',roofrack:'sport'} })); });
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'+qs); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.__orig=s.step.bind(s); s.step=function(){ return {}; }; s.u=0; });
  const W=()=>pg.evaluate(()=>{ const r=[]; window.__tgk.carRef().group.traverse(o=>{ if(o.name==='garageWing'){ let v=true,p=o; while(p){ if(!p.visible) v=false; p=p.parent; } r.push(v); } }); return r; });
  const w0=await W();
  await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.dents=[{x:0,y:0.75,z:-2.6,nx:0,nz:1,m:0.95}]; s.damage=0.8; }); await pg.waitForTimeout(1500); const w1=await W();
  for(let r=0;r<3;r++){ await pg.evaluate(()=>{ window.__tgk.simRef().rolled=true; }); await pg.waitForTimeout(500); await pg.evaluate(()=>{ window.__tgk.simRef().rolled=false; }); await pg.waitForTimeout(500); }
  const w2=await W(); await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.dents=[]; s.damage=0; }); await pg.waitForTimeout(2000); const w3=await W();
  console.log(qs, 'wing visible: new', JSON.stringify(w0), 'after hit', JSON.stringify(w1), 'after rolls', JSON.stringify(w2), 'after scripted repair', JSON.stringify(w3)); await pg.close(); }
 await b.close(); srv.close(); });
