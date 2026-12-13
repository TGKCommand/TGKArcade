// Cliff departure frames (desktop Chromium + SwiftShader, scripted): AIR2 experiment vs current physics (?air2off), same start.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync('/tmp/work/t2/staff-terrain2.html'))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for (const [vname,qs] of [['current','?unlockall&air2off'],['air2','?unlockall']]) { const pg=await b.newPage({viewport:{width:640,height:400}});
  await pg.addInitScript(()=>{ window.__mood='day'; localStorage.setItem('tgk.starterAck','1'); });
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'+qs); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  await pg.evaluate(()=>{ const g=window.__tgk, s=g.simRef(), t=g.track(), C=TGKCore, i0=530, sg=-1, half=t.width/2, th=40*Math.PI/180*sg, TX=t.TX[i0], TZ=t.TZ[i0];
    s.__orig=s.step.bind(s); s.step=function(){ return s.__orig(s.u<18?1:0); }; s.lastCkIdx=i0; s.recover(); const lat=sg*(half-1.5); s.x=t.X[i0]+TZ*lat; s.z=t.Z[i0]-TX*lat; const gq=C.groundAt(t,s.x,s.z,i0,{}); s.y=gq.gy; s.gy=gq.gy; s.grounded=true; s.yaw=Math.atan2(TX*Math.cos(th)+TZ*Math.sin(th), TZ*Math.cos(th)-TX*Math.sin(th)); s.u=18;
    window.__cam0={x:t.X[i0+6]+TZ*sg*45, y:t.Y[i0]-8, z:t.Z[i0+6]-TX*sg*45}; });
  const log=[];
  for(let f=0;f<14;f++){ await pg.waitForTimeout(450); const r=await pg.evaluate((f)=>{ const g=window.__tgk, s=g.simRef(), c=window.__cam0, cm=g.camRef(); cm.fov=55; cm.updateProjectionMatrix();
     const img=g.shot([c.x,c.y,c.z],[s.x,s.y,s.z]); return {img, tick:s.raceTick, y:+s.y.toFixed(1), grounded:s.grounded, rolled:s.rolled, aP:s.aP!==undefined?+s.aP.toFixed(2):null, last:s.aLast||null, rec:s.recoveries}; },f);
    fs.writeFileSync(`/tmp/work/rr/shots/fall_${vname}_${String(f).padStart(2,'0')}.jpg`,Buffer.from(r.img.split(',')[1],'base64')); delete r.img; log.push(r); }
  console.log(vname, JSON.stringify(log)); await pg.close(); }
 await b.close(); srv.close(); });
