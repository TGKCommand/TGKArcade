// Road surface review shots (desktop Chromium + SwiftShader; not a phone): new road surface vs ?roadold, three lights (day, dusk, night), three camera distances.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*90);
const FILE=process.env.FILE||'/tmp/work/vis/staff-visual.html'; const OUTD='/tmp/work/vis/road'; fs.mkdirSync(OUTD,{recursive:true});
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync(FILE))});
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for (const mood of (process.env.MOODS||'day,dusk,night').split(',')) for (const [vn,qs] of [['new','?unlockall'],['old','?unlockall&roadold']]) {
  const pg=await b.newPage({viewport:{width:960,height:540}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript((m)=>{ window.__mood=m; localStorage.setItem('tgk.starterAck','1'); }, mood);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'+qs); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.__orig=s.step.bind(s); s.step=function(){ return {}; }; s.u=0; s.v=0; });
  const spots=await pg.evaluate(()=>{ const t=window.__tgk.track(), N=t.N, ks=new Float64Array(N); for(let i=0;i<N;i++){ let a=0,n=0; for(let j=Math.max(0,i-12);j<=Math.min(N-1,i+12);j++){ a+=t.K[j]; n++; } ks[i]=a/n; }
    let bi=0,bv=0; for(let i=40;i<N-40;i++){ const v=(Math.abs(ks[i+12])-Math.abs(ks[i]))*90*(Math.abs(ks[i+12])>0.02?1:0); if(v>bv){ bv=v; bi=i; } }
    let si=0, sv=9; for(let i=40;i<N-60;i++){ let m=0; for(let j=i;j<i+30;j++) m=Math.max(m,Math.abs(t.K[j])); if(m<sv){ sv=m; si=i; } }
    return {brake:bi, straight:si, kerb:169}; });
  for (const [nm,i0] of Object.entries(spots)) for (const [dn,back,h,ahead] of [['near',7,1.6,8],['mid',22,4,18],['far',60,12,40]]) {
   const d=await pg.evaluate(([i0,back,h,ahead])=>{ const g=window.__tgk, t=g.track(), cm=g.camRef(); cm.fov=55; cm.updateProjectionMatrix(); const k=Math.max(0,i0-Math.round(back/ (t.S[1]-t.S[0]||2))), j=Math.min(t.N-1,i0+Math.round(ahead/(t.S[1]-t.S[0]||2)));
     const s=g.simRef(); s.x=t.X[k]+t.TZ[k]*40; s.z=t.Z[k]-t.TX[k]*40;       /* park the car out of the frame */
     return g.shot([t.X[k]+t.TZ[k]*(-1.2), t.Y[k]+h, t.Z[k]-t.TX[k]*(-1.2)],[t.X[j], t.Y[j]+0.3, t.Z[j]]); },[i0,back,h,ahead]);
   fs.writeFileSync(`${OUTD}/${mood}_${nm}_${dn}_${vn}.jpg`,Buffer.from(d.split(',')[1],'base64')); }
  console.log(mood, vn, JSON.stringify(spots), 'errs', errs.length); await pg.close(); }
 await b.close(); srv.close(); });
