// Day / dusk / night review shots (desktop Chromium + SwiftShader, not a phone): Touge road surface (new vs ?roadold) near and mid distance at a braking zone and
// a straight, and a damaged car close-up (heavy front + rear + 3 rollovers) — release-candidate test page.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=8150+Math.floor(Math.random()*800);
const FILE=process.env.FILE||'/tmp/work/vis/rc_test.html', DATE=process.env.DATE||'2026-12-06', OUTD='/tmp/work/vis/looks'; fs.mkdirSync(OUTD,{recursive:true});
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(FILE)); r.statusCode=404; r.end(); });
srv.listen(PORT, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for (const mood of ['day','dusk','night']) for (const [vn,qs] of [['new','?unlockall'],['old','?unlockall&roadold&pdoff']]) {
  const pg=await b.newPage({viewport:{width:800,height:450}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(([m,date])=>{ window.__mood=m; localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: 'sentinel', decals: [], customs: [], acc: {wing:'gt',splitter:'race',skirts:'race',roofrack:'sport',rackacc:'led'} }));
    const D=Date, n=D.now.bind(D), off=n()-D.parse(date+'T18:00:00Z'); class F extends D { constructor(...a){ if(a.length) super(...a); else super(n()-off); } static now(){ return n()-off; } } window.Date=F; },[mood,DATE]);
  await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.goto('http://localhost:'+PORT+'/index.html'+qs); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.querySelector('#demoPick [data-m="real"]').click()); await pg.waitForTimeout(7000);
  await pg.evaluate(()=>document.getElementById('demoGo').click()); for(let q=0;q<60;q++){ if(await pg.evaluate(()=>window.__tgk.simRef().phase==='racing')) break; await pg.waitForTimeout(500); }
  await pg.evaluate(()=>{ const s=window.__tgk.simRef(); s.step=function(){ return {}; }; s.u=0; s.v=0; });
  const spots=await pg.evaluate(()=>{ const t=window.__tgk.track(), N=t.N, ks=new Float64Array(N); for(let i=0;i<N;i++){ let a=0,n=0; for(let j=Math.max(0,i-12);j<=Math.min(N-1,i+12);j++){ a+=t.K[j]; n++; } ks[i]=a/n; }
    let bi=0,bv=0; for(let i=40;i<N-40;i++){ const v=(Math.abs(ks[i+12])-Math.abs(ks[i]))*(Math.abs(ks[i+12])>0.02?1:0); if(v>bv){ bv=v; bi=i; } } let si=0,sv=9; for(let i=40;i<N-60;i++){ let m=0; for(let j=i;j<i+30;j++) m=Math.max(m,Math.abs(t.K[j])); if(m<sv){ sv=m; si=i; } } return {brake:bi, straight:si, look:(t.look||t.biome)}; });
  for (const nm of ['brake','straight']) for (const [dn,back,h,ahead] of [['near',3,1.5,6],['mid',8,3.5,10]]) {
   const d=await pg.evaluate(([i0,back,h,ahead])=>{ const g=window.__tgk, t=g.track(), cm=g.camRef(), s=g.simRef(); cm.fov=55; cm.updateProjectionMatrix(); const k=Math.max(0,i0-back), j=Math.min(t.N-1,i0+ahead); s.x=t.X[k]+t.TZ[k]*40; s.z=t.Z[k]-t.TX[k]*40;
     return g.shot([t.X[k]+t.TZ[k]*(-1.0), t.Y[k]+h, t.Z[k]-t.TX[k]*(-1.0)],[t.X[j], t.Y[j]+0.2, t.Z[j]]); },[spots[nm],back,h,ahead]);
   fs.writeFileSync(`${OUTD}/${mood}_${nm}_${dn}_${vn}.jpg`,Buffer.from(d.split(',')[1],'base64')); }
  if (vn==='new') { // damaged car close-up
   await pg.evaluate((i0)=>{ const g=window.__tgk, t=g.track(), s=g.simRef(); const k=i0; s.x=t.X[k]; s.z=t.Z[k]; s.yaw=Math.atan2(t.TX[k],t.TZ[k]); const c=g.carRef(); const box=new THREE.Box3().setFromObject(c.body), z=box.getSize(new THREE.Vector3()).z/2-0.1; s.dents=[{x:0.3,y:0.45,z:z,nx:0,nz:-1,m:0.8},{x:-0.2,y:0.75,z:-z,nx:0,nz:1,m:0.8},{x:0.9,y:0.35,z:0.1,nx:-1,nz:0,m:0.7}]; s.damage=0.6; },spots.straight);
   await pg.waitForTimeout(1200); for(let r=0;r<2;r++){ await pg.evaluate(()=>{ window.__tgk.simRef().rolled=true; }); await pg.waitForTimeout(450); await pg.evaluate(()=>{ window.__tgk.simRef().rolled=false; }); await pg.waitForTimeout(450); } await pg.waitForTimeout(1500);
   const d=await pg.evaluate(()=>{ const g=window.__tgk, s=g.simRef(), fx=Math.sin(s.yaw), fz=Math.cos(s.yaw), rx=fz, rz=-fx; const P=(f,r,h)=>[s.x+fx*f+rx*r, s.y+h, s.z+fz*f+rz*r]; g.camRef().fov=50; g.camRef().updateProjectionMatrix(); return [g.shot(P(4.8,-3.2,1.8),P(0.4,0,0.6)), g.shot(P(-5,3.0,2.4),P(-0.5,0,0.8))]; });
   d.forEach((x,k)=>fs.writeFileSync(`${OUTD}/${mood}_damage_${k}.jpg`,Buffer.from(x.split(',')[1],'base64'))); }
  console.log(mood, vn, JSON.stringify(spots), 'errs', errs.length); await pg.close(); }
 await b.close(); srv.close(); });
