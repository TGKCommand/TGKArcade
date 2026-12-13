// Android LAYOUT check by EMULATION only (Playwright's Pixel 7 profile: 412x915 CSS px, DPR 2.625, touch, Android Chrome user agent) on desktop Chromium + SwiftShader.
// This is NOT a real device: it says nothing about frame rate, heat or GPU behaviour. Shots: menu, Real race HUD, a damaged car, in portrait and landscape.
const { chromium, devices } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*800);
const FILE=process.env.FILE||'/tmp/work/vis/rc_test.html', OUTD='/tmp/work/vis/mobile'; fs.mkdirSync(OUTD,{recursive:true});
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(FILE)); r.statusCode=404; r.end(); });
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const res=[];
 for (const [on,vp] of [['portrait',{width:412,height:915}],['landscape',{width:915,height:412}]]) {
  const ctx=await b.newContext({...devices['Pixel 7'], viewport:vp}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{ window.__mood='day'; localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: 'sentinel', decals: [], customs: [], acc: {wing:'gt',splitter:'race',skirts:'race',roofrack:'sport'} }));
    const D=Date, n=D.now.bind(D), off=n()-D.parse('2026-12-06T18:00:00Z'); class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; });
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'); await pg.waitForTimeout(8000); await pg.screenshot({path:`${OUTD}/${on}_menu.jpg`,type:'jpeg',quality:70});
  const ov1=await pg.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
  await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  await pg.waitForTimeout(2500); await pg.screenshot({path:`${OUTD}/${on}_race.jpg`,type:'jpeg',quality:70});
  await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.step=function(){ return {}; }; s.u=0; const c=window.__tgk.carRef(); const box=new THREE.Box3().setFromObject(c.body), z=box.getSize(new THREE.Vector3()).z/2-0.1; s.dents=[{x:0.3,y:0.45,z:z,nx:0,nz:-1,m:0.85},{x:-0.2,y:0.75,z:-z,nx:0,nz:1,m:0.9}]; s.damage=0.6; });
  await pg.waitForTimeout(2500); await pg.screenshot({path:`${OUTD}/${on}_damaged.jpg`,type:'jpeg',quality:70});
  const ov2=await pg.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
  res.push({on, menuOverflowPx:ov1, raceOverflowPx:ov2, errs}); await ctx.close(); }
 console.log(JSON.stringify(res)); await b.close(); srv.close(); });
