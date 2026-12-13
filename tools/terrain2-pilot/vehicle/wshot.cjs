// Close-up wheel/tire and chase shots with the car placed by script (desktop Chromium + SwiftShader, not a phone).
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync('/tmp/work/t2/staff-terrain2.html'))});
const SPOTS=[['shoulder',40,1.3,6],['kerb',169,0.3,10],['road crest',161,-3,14],['uphill road',413,-3,10]];
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for (const [vname,qs] of [['before','?unlockall&leanold&glowold'],['after','?unlockall']]) { const pg=await b.newPage({viewport:{width:900,height:560}});
  await pg.addInitScript(()=>{ window.__mood='day'; localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: 'kestrel', decals: [], customs: [], acc: {} })); });
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'+qs); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  for (const [name,i0,lat0,v0] of SPOTS) {
   await pg.evaluate(([i0,lat0,v0])=>{ const g=window.__tgk, s=g.simRef(), t=g.track(), C=TGKCore, I=C.internals, half=t.width/2, k=Math.max(0,i0-6), sg=lat0>=0?1:-1;
     if(!s.__orig) s.__orig=s.step.bind(s); const P=I.gt3Plan(t,1), Q2={}; for(const kk in P) Q2[kk]=P[kk]; Q2.px=Float64Array.from(P.px); Q2.pz=Float64Array.from(P.pz); Q2.v=Float64Array.from(P.v).map(x=>Math.min(x,v0));
     for(let i=0;i<t.N;i++){ const lat=(P.px[i]-t.X[i])*t.TZ[i]-(P.pz[i]-t.Z[i])*t.TX[i], d=sg*(half+lat0)-lat; Q2.px[i]+=d*t.TZ[i]; Q2.pz[i]-=d*t.TX[i]; }
     const st={ph:0,stuck:0}; s.step=function(){ return s.__orig(I.gt3Pilot(s,t,Q2,st)); }; s.lastCkIdx=k; s.recover(); const lat=sg*(half+lat0); s.x=t.X[k]+t.TZ[k]*lat; s.z=t.Z[k]-t.TX[k]*lat; const gq=C.groundAt(t,s.x,s.z,k,{}); s.y=gq.gy; s.gy=gq.gy; s.grounded=true; s.u=v0; },[i0,lat0,v0]);
   await pg.waitForTimeout(3500);
   const shots=await pg.evaluate(()=>{ const g=window.__tgk, s=g.simRef(), cm=g.camRef(), fx=Math.sin(s.yaw), fz=Math.cos(s.yaw), rx=fz, rz=-fx; s.step=()=>({}); const out=[];
     const P=(f,r,h)=>[s.x+fx*f+rx*r, s.y+h, s.z+fz*f+rz*r]; cm.fov=40; cm.updateProjectionMatrix();
     out.push(['tire_right', g.shot(P(1.2,3.2,0.45),P(1.2,0.6,0.25))]); out.push(['tire_left', g.shot(P(1.2,-3.2,0.45),P(1.2,-0.6,0.25))]);
     cm.fov=60; cm.updateProjectionMatrix(); out.push(['chase', g.shot(P(-7,0,2.3),P(10,0,0.8))]); out.push(['trackside', g.shot(P(4,7,1.2),P(0,0,0.5))]); out.push(['cockpit', g.shot(P(0.1,-0.35,1.05),P(20,-0.35,0.9))]);
     s.step=s.__orig2||s.step; return out; });
   shots.forEach(([k,d])=>fs.writeFileSync(`/tmp/work/rr/shots/${vname}_${name.replace(/ /g,'_')}_${k}.jpg`,Buffer.from(d.split(',')[1],'base64')));
   await pg.evaluate(()=>{ const s=window.__tgk.simRef(); if(s.__orig) s.step=s.__orig; });
  }
  await pg.close(); }
 await b.close(); srv.close(); console.log('done'); });
