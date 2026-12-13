// Cedar Touge road capture set (desktop Chromium + SwiftShader, NOT a phone): old (production look) vs new (?road=2), same seed (course), same car position, same cameras.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8300+Math.floor(Math.random()*500);
const OUTD=process.env.OUTD||'/tmp/work/road/shots'; fs.mkdirSync(OUTD,{recursive:true}); const DATE=process.env.DATE||'2026-12-06', QUAL=process.env.QUAL||'medium';
const VERS={old:['/tmp/work/road/main_par.html','?unlockall'], new:['/tmp/work/road/pilot_par.html','?unlockall&road=2']};
let FILE; const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(FILE)); r.statusCode=404; r.end(); });
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const meta={};
 for (const mood of (process.env.MOODS||'day,dusk,night').split(',')) for (const vn of ['old','new']) { FILE=VERS[vn][0];
  const pg=await b.newPage({viewport:{width:960,height:540}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0,300)); });
  await pg.addInitScript(([m,date,ql])=>{ window.__mood=m; localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',ql); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: 'sentinel', decals: [], customs: [], acc: {wing:'gt',splitter:'race',skirts:'race',roofrack:'sport'} }));
    const D=Date, n=D.now.bind(D), off=n()-D.parse(date+'T18:00:00Z'); class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; },[mood,DATE,QUAL]);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'+VERS[vn][1]); await pg.waitForTimeout(6000);
  await pg.evaluate(()=>new Promise(res=>window.__tgkPrevMode('real',()=>res(1)))); await pg.waitForTimeout(5000); await pg.evaluate(()=>document.getElementById('startBtn').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.step=function(){ return {}; }; s.u=0; s.v=0; });
  const spots=await pg.evaluate(()=>{ const t=window.__tgk.track(), N=t.N, ks=new Float64Array(N); for(let i=0;i<N;i++){ let a=0,n=0; for(let j=Math.max(0,i-12);j<=Math.min(N-1,i+12);j++){ a+=t.K[j]; n++; } ks[i]=a/n; }
    let bi=0,bv=0; for(let i=40;i<N-40;i++){ const v=(Math.abs(ks[i+12])-Math.abs(ks[i]))*90*(Math.abs(ks[i+12])>0.02?1:0); if(v>bv){ bv=v; bi=i; } }
    let si=0, sv=9; for(let i=40;i<N-60;i++){ let m=0; for(let j=i;j<i+30;j++) m=Math.max(m,Math.abs(t.K[j])); if(m<sv){ sv=m; si=i; } }
    return {brake:bi, straight:si, look:t.look, seed:t.seedStr, width:t.width}; }); meta[mood+'_'+vn]=spots;
  const CAMS={ cockpit:(c)=>({fov:72,from:[c.x+c.fx*0.2+c.rx*-0.32,c.y+1.12,c.z+c.fz*0.2+c.rz*-0.32],to:[c.x+c.fx*30,c.y+0.5,c.z+c.fz*30]}),
    chase:(c)=>({fov:60,from:[c.x-c.fx*6.5,c.y+2.3,c.z-c.fz*6.5],to:[c.x+c.fx*10,c.y+0.8,c.z+c.fz*10]}),
    roadside:(c)=>({fov:55,from:[c.x+c.rx*(c.half+2.2)-c.fx*6,c.y+0.45,c.z+c.rz*(c.half+2.2)-c.fz*6],to:[c.x+c.fx*14,c.y+0.1,c.z+c.fz*14]}),
    elevated:(c)=>({fov:55,from:[c.x-c.fx*12,c.y+14,c.z-c.fz*12],to:[c.x+c.fx*20,c.y,c.z+c.fz*20]}),
    distant:(c)=>({fov:45,from:[c.x-c.fx*95+c.rx*40,c.y+32,c.z-c.fz*95+c.rz*40],to:[c.x+c.fx*40,c.y,c.z+c.fz*40]}),
    macro:(c)=>({fov:55,from:[c.x+c.rx*1.0,c.y+0.5,c.z+c.rz*1.0],to:[c.x+c.fx*3,c.y+0.0,c.z+c.fz*3+c.rz*0.0]}) };
  for (const nm of ['straight']) { const i0=spots[nm];
   await pg.evaluate((i0)=>{ const g=window.__tgk, t=g.track(), s=g.simRef(); s.x=t.X[i0]; s.z=t.Z[i0]; s.yaw=Math.atan2(t.TX[i0],t.TZ[i0]); },i0); await pg.waitForTimeout(1500);
   for (const cn of Object.keys(CAMS)) { const src='('+CAMS[cn].toString()+')'; 
    const d=await pg.evaluate(([i0,src,cn])=>{ const g=window.__tgk, t=g.track(), s=g.simRef(), cm=g.camRef(); const k=i0, f=[t.TX[k],t.TZ[k]], c={x:t.X[k],y:t.Y[k],z:t.Z[k],fx:f[0],fz:f[1],rx:t.TZ[k],rz:-t.TX[k],half:t.width/2}; const o=eval(src)(c); cm.fov=o.fov; cm.updateProjectionMatrix(); const img=g.shot(o.from,o.to); return {img, info:window.__shotInfo}; },[i0,src,cn]);
    fs.writeFileSync(`${OUTD}/${QUAL}_${mood}_${nm}_${cn}_${vn}.jpg`,Buffer.from(d.img.split(',')[1],'base64')); meta[`${mood}_${vn}_${nm}_${cn}`]=d.info; } }
  console.log(mood, vn, spots.look, 'errs', JSON.stringify(errs.slice(0,3))); await pg.close(); }
 fs.writeFileSync(`${OUTD}/meta_${QUAL}.json`,JSON.stringify(meta,null,1)); await b.close(); srv.close(); });
