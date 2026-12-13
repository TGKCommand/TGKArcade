const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8100+Math.floor(Math.random()*500);
const FILE=process.env.F||'/tmp/work/road/staff-allin.html'; const OUT=process.env.OUT||'/tmp/work/road/kerbshots'; fs.mkdirSync(OUT,{recursive:true});
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(FILE)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const pg=await b.newPage({viewport:{width:900,height:500}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript((CARX)=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality','low'); if(CARX) localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: CARX, decals: [], customs: [], acc: {} })); }, process.env.CAR||'');
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html?unlockall'+(process.env.QS||'')); await pg.waitForTimeout(5000);
 await pg.evaluate(()=>new Promise(res=>window.__tgkPrevMode('arcade',()=>res(1)))); await pg.waitForTimeout(4000); await pg.evaluate(()=>document.getElementById('startBtn').click()); await pg.waitForTimeout(5000);
 const rows=await pg.evaluate(()=>{ const t=window.__tgk.track(), out=[]; for(const [nm,arr,sd] of [['L',t.surf.kL,1],['R',t.surf.kR,-1]]) for(let i=5;i<t.N-5;i++) if(arr[i]>=2&&arr[i-1]===arr[i]&&arr[i+1]===arr[i]) out.push([nm,i,arr[i],sd]); return out; });
 const want={2:[],3:[],4:[]}; for(const r of rows){ if(want[r[2]].length<2 && (want[r[2]].length===0 || r[1]-want[r[2]][0][1]>60)) want[r[2]].push(r); }
 console.log('kerb samples',JSON.stringify(want));
 await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.step=function(){ return {}; }; });
 for(const k of [2,3,4]) for(const [nm,i0,kind,sd] of want[k].slice(0,process.env.ALL?9:1)) { for(const off of [0.2]) {
  const d=await pg.evaluate(([i0,sd,off])=>{ const g=window.__tgk, t=g.track(), s=g.simRef(), half=t.width/2; const lat=sd*(half+off); const rx=t.TZ[i0], rz=-t.TX[i0]; s.x=t.X[i0]+rx*lat*1; s.z=t.Z[i0]+rz*lat*1; s.yaw=Math.atan2(t.TX[i0],t.TZ[i0]); s.u=0; s.v=0; s.lat=lat; return {lat,half}; },[i0,sd,off]);
  await pg.waitForTimeout(1500);
  const info=await pg.evaluate(()=>{ const g=window.__tgk, c=g.carRef(), s=g.simRef(); return {bx:c.body.rotation.x, bz:c.body.rotation.z, by:c.body.position.y, gy:c.group.position.y, simy:s.y, sgy:s.gy, rolled:s.rolled, lean:s.lean, lat:s.lat}; });
  console.log(nm,i0,'kind',kind,'off',off,JSON.stringify(info));
  if(process.env.SHOT){ const img=await pg.screenshot(); fs.writeFileSync(`${OUT}/${process.env.CAR||'def'}_k${kind}_${nm}${i0}.png`,img);}  } }
 console.log('errs',JSON.stringify(errs)); await b.close(); srv.close(); });
