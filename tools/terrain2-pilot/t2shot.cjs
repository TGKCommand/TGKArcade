// Desktop Chromium + SwiftShader (scripted, not hand-driven): opens the pilot build, picks Realistic, checks terrain2 is on (or off), takes matched views.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync(process.env.FILE||'/tmp/work/t2/staff-terrain2.html'))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const res={};
 for (const variant of (process.env.VAR||'t2,base,noflag').split(',')) {
  const pg=await b.newPage({viewport:{width:1000,height:600}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{ window.__mood='day'; localStorage.setItem('tgk.starterAck','1'); });
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  const q=variant==="t2"?"":variant==="base"?"?t2off":"";
  await pg.goto('http://localhost:'+PORT+'/index.html'+q); await pg.waitForTimeout(8000);
  await pg.evaluate(()=>{ const b=document.querySelector('#demoPick [data-m="real"]'); b.click(); }); await pg.waitForTimeout(9000);
  const info=await pg.evaluate(()=>{ const t=window.__tgk.track(); let strip=window.__t2Strip||null; if(!strip) window.__tgk.sceneRef().traverse(o=>{ if(o.name==='t2Strip'&&o.geometry) strip={tris:o.geometry.index.count/3}; });
    return {seed:t.seedStr, mode:t.mode, theme:t.theme, raceDate:t.raceDate, t2:!!t.t2, stats:t.t2?t.t2.stats:null, strip, ban:(document.getElementById('t2Ban')||{}).textContent, shift:window.__t2Shift||0, sig:t.sig, phys: window.__tgk.track().physics||null}; });
  res[variant]={info, errs}; console.log(variant, JSON.stringify(info), 'errs', errs.length, errs.slice(0,3));
  if (process.env.SHOTS && variant!=='noflag') {
   const SP=JSON.parse(process.env.SHOTS);
   const shots=await pg.evaluate((SP)=>{ const g=window.__tgk,t=g.track(),cm=g.camRef(),half=t.width/2,tmp={}, G=(x,z,i)=>TGKCore.groundAt(t,x,z,i,tmp).gy; const out=[];
     for(const [si,kind] of SP){ const sd=si<0?-1:1, i=Math.abs(si), k=Math.max(0,i-9), nx=t.TZ[i], nz=-t.TX[i], nk=[t.TZ[k],-t.TX[k]];
       cm.fov=62; cm.updateProjectionMatrix(); const cx=t.X[k]+nk[0]*sd*(half-2.2), cz=t.Z[k]+nk[1]*sd*(half-2.2);
       out.push(['drive',si,g.shot([cx,t.Y[k]+1.15,cz],[t.X[i]+nx*sd*(half+4),t.Y[i]+0.6,t.Z[i]+nz*sd*(half+4)])]);
       cm.fov=50; cm.updateProjectionMatrix(); out.push(['aerial',si,g.shot([t.X[i]-nx*sd*12,t.Y[i]+15,t.Z[i]-nz*sd*12],[t.X[i]+nx*sd*(half+5),t.Y[i],t.Z[i]+nz*sd*(half+5)])]);
       const j=Math.min(t.N-1,i+3); out.push(['across',si,g.shot([t.X[j]+nx*sd*(half+0.5)-t.TX[j]*14, t.Y[j]+1.6, t.Z[j]+nz*sd*(half+0.5)-t.TZ[j]*14],[t.X[i]+nx*sd*(half+3)+t.TX[i]*8,t.Y[i]+0.2,t.Z[i]+nz*sd*(half+3)+t.TZ[i]*8])]); }
     cm.fov=60; cm.updateProjectionMatrix(); return out; }, SP);
   shots.forEach(([kind,si,d])=>fs.writeFileSync((process.env.OUTD||'/tmp/work/t2/shots')+`/${variant}_${kind}_${si}.jpg`,Buffer.from(d.split(',')[1],'base64')));
  }
  await pg.close(); }
 fs.writeFileSync(''+(process.env.OUTD||'/tmp/work/t2/shots')+'/info.json',JSON.stringify(res)); await b.close(); srv.close(); });
