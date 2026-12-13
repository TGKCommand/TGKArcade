const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8100+Math.floor(Math.random()*500); const F=process.env.F||'/tmp/work/road/staff-allin6.html'; const MODE=process.env.MODE||'real', D=process.env.D||'2026-12-10', OUT=process.env.OUT||'/tmp/work/road/hz'; fs.mkdirSync(OUT,{recursive:true});
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const pg=await b.newPage({viewport:{width:800,height:450}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality','low'); });
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html?unlockall&t2all&d='+D); await pg.waitForTimeout(4500);
 console.log(await pg.evaluate((m)=>new Promise(res=>window.__tgkPrevMode(m,(ok,e)=>res([ok,e]))),MODE)); await pg.waitForTimeout(3500);
 await pg.evaluate(()=>document.getElementById('startBtn').click()); for(let q=0;q<50;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
 await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.step=function(){return {};}; });
 const info=await pg.evaluate(()=>({hm:window.__hazardMarkers&&{posts:window.__hazardMarkers.posts,runs:window.__hazardMarkers.runs},biome:window.__tgk.track().biome,look:window.__tgk.track().look}));
 console.log(JSON.stringify(info));
 const spots=(process.env.SPOTS||'').split(',').filter(Boolean).map(Number);
 for(const k of spots){ for(const [nm,fn] of [['edge',(t,k,sg,half)=>{ const lx=t.TZ[k],lz=-t.TX[k]; return [[t.X[k]+lx*sg*(half+7)-t.TX[k]*10,t.Y[k]-1.0,t.Z[k]+lz*sg*(half+7)-t.TZ[k]*10],[t.X[k+8]+lx*sg*half,t.Y[k+8],t.Z[k+8]+lz*sg*half]]; }],['road',(t,k,sg,half)=>{ const lx=t.TZ[k],lz=-t.TX[k]; return [[t.X[k]-t.TX[k]*8+lx*sg*(half*0.2),t.Y[k]+1.6,t.Z[k]-t.TZ[k]*8+lz*sg*(half*0.2)],[t.X[k+10]+lx*sg*(half+2.5),t.Y[k+10]-1.5,t.Z[k+10]+lz*sg*(half+2.5)]]; }]]){ const png=await pg.evaluate(([k,nm,sgv,src])=>{ const g=window.__tgk,t=g.track(); const half=t.width/2; const fn=eval('('+src+')'); const [f,to]=fn(t,k,sgv,half); return g.shot(f,to); },[k,nm,Number(process.env.SG||-1),fn.toString()]); fs.writeFileSync(`${OUT}/${MODE}_${D}_${k}_${nm}.png`,Buffer.from(png.split(',')[1],'base64')); } }
console.log('errs',errs.slice(0,3)); await b.close(); srv.close(); });
