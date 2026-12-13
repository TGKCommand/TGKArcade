const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync(process.env.FILE||'/tmp/work/t2/staff-terrain2.html'))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for (const mode of (process.env.MODES||'real,arcade,drift').split(',')) { const pg=await b.newPage({viewport:{width:1000,height:600}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{ localStorage.setItem('tgk.starterAck','1'); });
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html'); await pg.waitForTimeout(8000);
 await pg.evaluate((m)=>document.querySelector('#demoPick [data-m="'+m+'"]').click(), mode); await pg.waitForTimeout(8000);
 await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<40;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); } await pg.waitForTimeout(2500);
 const r=await pg.evaluate(()=>{ const vis=e=>{ const cs=getComputedStyle(e); return e.offsetParent!==null && cs.display!=='none' && cs.visibility!=='hidden' && +cs.opacity>0; }; const ov=[...document.querySelectorAll('body *')].filter(e=>/crash|c4|fprof|meter|fell|lab/i.test((e.id||'')+' '+(typeof e.className==='string'?e.className:''))&&vis(e)).map(e=>e.id||e.className).slice(0,20);
   const t=window.__tgk.track(); return {mode:t.mode, theme:t.theme, t2:!!t.t2, c4:!!t.c4, phase:window.__tgk.simRef().phase, crashOverlaysVisible:ov}; });
 await pg.screenshot({path:`/tmp/work/t2/smoke_${mode}.jpg`,type:'jpeg',quality:70}); console.log(JSON.stringify(r),'errs',errs.length,errs.slice(0,2)); await pg.close(); }
 await b.close(); srv.close(); });
