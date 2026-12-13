const { chromium } = require('playwright'); const fs=require('fs'), http=require('http');
const F=process.env.F||'/tmp/work/road/staff-allin-p3.html'; const OUT=process.env.OUT||'/tmp/work/road/matrix'; fs.mkdirSync(OUT,{recursive:true});
const DATES=(process.env.DATES||'2026-12-08,2026-12-09,2026-12-10,2026-12-11,2026-12-12,2026-12-13,2026-12-14,2026-12-15,2026-12-16,2026-12-17').split(','); const MODES=(process.env.MODES||'real,arcade,drift').split(','); const Q=process.env.Q||'low';
const PORT=8100+Math.floor(Math.random()*500);
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const rows=[];
 for(const mode of MODES) for(const d of DATES){ const pg=await b.newPage({viewport:{width:800,height:450}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0,140)); });
  await pg.addInitScript((Q)=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',Q); },Q);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  const row={mode,d}; try{
   await pg.goto('http://localhost:'+PORT+'/index.html?unlockall&t2all&d='+d); await pg.waitForTimeout(4500);
   row.pm=await pg.evaluate((m)=>new Promise(res=>window.__tgkPrevMode(m,(ok,e)=>res([ok,e]))),mode); await pg.waitForTimeout(3500);
   await pg.evaluate(()=>document.getElementById('startBtn').click()); let ok=false; for(let q=0;q<50;q++){ if(await pg.evaluate(()=>{const s=window.__tgk.simRef(); return s&&s.phase==='racing';})){ok=true;break;} await pg.waitForTimeout(500); } row.started=ok; await pg.waitForTimeout(1500);
   row.info=await pg.evaluate(()=>{ const t=window.__tgk.track(); return {biome:t.biome,look:t.look,theme:t.theme,t2:!!t.t2,rd2:!!t.rd2,air2:!!t.air2,c4:!!t.c4,drift:!!t.drift,gt3:!!t.gt3,arcB:!!t.arcB,N:t.N}; });
   await pg.screenshot({path:`${OUT}/${mode}_${d}_start.jpg`,quality:60,type:'jpeg'});
   const px=await pg.evaluate(()=>{ const c=document.querySelector('canvas'); try{ const x=document.createElement('canvas'); x.width=64;x.height=36; x.getContext('2d').drawImage(c,0,0,64,36); const dd=x.getContext('2d').getImageData(0,0,64,36).data; let m=0,mn=255,mx=0; for(let i=0;i<dd.length;i+=4){ const l=dd[i]+dd[i+1]+dd[i+2]; mn=Math.min(mn,l); mx=Math.max(mx,l); } return {range:mx-mn}; }catch(e){ return {err:String(e)}; } });
   row.px=px;
   const a=await pg.evaluate(()=>{ const s=window.__tgk.simRef(); return {idx:s.idx,u:s.u}; });
   await pg.keyboard.down('ArrowUp'); await pg.waitForTimeout(3000); await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(1200); await pg.keyboard.up('ArrowRight'); await pg.waitForTimeout(2500);
   const bb=await pg.evaluate(()=>{ const s=window.__tgk.simRef(); return {idx:s.idx,u:+(s.u||0).toFixed(1),grounded:s.grounded,rolled:!!s.rolled,finite:[s.x,s.y,s.z].every(Number.isFinite),rec:s.recoveries||0,ck:s.lastCkIdx}; });
   await pg.screenshot({path:`${OUT}/${mode}_${d}_drive.jpg`,quality:60,type:'jpeg'}); row.drive=bb; row.progress=bb.idx-a.idx;
   await pg.keyboard.up('ArrowUp');
   // recover via on-screen button
   await pg.evaluate(()=>{ const e=document.getElementById('tRec'); if(!e) return; for(const t of ['pointerdown','touchstart','mousedown']) { try{ e.dispatchEvent(new (t==='touchstart'?Event:PointerEvent)(t,{bubbles:true,pointerId:1,clientX:5,clientY:5})); }catch(x){} } setTimeout(()=>{ for(const t of ['pointerup','touchend','mouseup']) { try{ e.dispatchEvent(new (t==='touchend'?Event:PointerEvent)(t,{bubbles:true,pointerId:1})); }catch(x){} } },200); });
   await pg.waitForTimeout(1500);
   row.recover=await pg.evaluate(()=>{ const s=window.__tgk.simRef(); return {idx:s.idx,u:+(s.u||0).toFixed(1),rec:s.recoveries||0,ck:s.lastCkIdx,lat:+(s.lat||0).toFixed(1),rolled:!!s.rolled}; });
  }catch(e){ row.fail=String(e).slice(0,160); }
  row.errs=errs.slice(0,3); rows.push(row); console.log(JSON.stringify(row).slice(0,420)); await pg.close(); }
 fs.writeFileSync(`${OUT}/rows_${Q}_${MODES.join('-')}.json`,JSON.stringify(rows,null,1)); await b.close(); srv.close(); });
