const C=require(process.env.CORE||'./core_p3.js'); const THR=1,BRK=2,REC=32;
const MK=(d,m)=>{ const t=C.generateTrack(d,{salt:'rstfprv'}); t.cuts=[]; t.shortcutCount=0; t.real=true; t.mode='real'; if(m){ C.rdEnable(t); C.t2Enable(t); C.t2Air(t);} t.props={n:0,x:[],z:[],y:[],r:[],h:[],kind:[],sc:[],rot:[],grid:{}}; return t; };
function start(t,i0,sg,v,thDeg){ const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<2000) s.step(0); for(let q=0;q<5;q++) s.step(0); s.lastCkIdx=i0; s.recover(); s.recoveries=0; const th=thDeg*Math.PI/180, TX=t.TX[i0], TZ=t.TZ[i0], c=Math.cos(th), sn=Math.sin(th)*sg; s.yaw=Math.atan2(TX*c+TZ*sn, TZ*c-TX*sn); s.u=v; s.y=s.gy; s.grounded=true; return s; }
function check(s,t,ck){ // let it settle 360 ticks after the recover, report validity
  const half=t.width/2; for(let q=0;q<360;q++) s.step(0); const lat=Math.abs(s.lat); const o=C.groundAt(t,s.x,s.z,s.idx,{}); return { atIdx:s.idx, ck, dIdx:s.idx-ck, lat:+lat.toFixed(2), onRoad:lat<half, hAbove:+(s.y-o.gy).toFixed(2), grounded:!!s.grounded, rolled:!!s.rolled, u:+s.u.toFixed(2), belowGround:(s.y<o.gy-0.05) }; }
const rows=[];
function sc(name,d,i0,sg,v,th,ckIdx,prep,waitTicks){ for(const m of [0,1]){ const t=MK(d,m); const s=start(t,i0,sg,v,th); s.lastCkIdx=ckIdx; const pre={}; for(let q=0;q<(waitTicks||900);q++){ s.step(q<48?THR:0); if(prep && prep(s,t,q)) break; } pre.idx=s.idx; pre.y=+(s.y-t.Y[s.idx]).toFixed(1); pre.rolled=!!s.rolled; pre.grounded=!!s.grounded; pre.u=+s.u.toFixed(1); const s0=s.s;
    s.step(REC); s.step(0); const r=check(s,t,ckIdx); rows.push({name,date:d,phys:m?'t2+rd2+air2':'base',pre,post:r,rec:s.recoveries,progressGained:+(s.s-s0).toFixed(0)}); } }
// 1 major fall (mountain cliffs), 2 short fall/ditch (forest), 3 upside down, 4 trapped against bank (hit embankment), 5 recover mid-air, 6 spam recover x5
sc('major fall 42m (12-10 idx85 R)','2026-12-10',85,-1,20,10,60,null,1800);
sc('major fall 50m (12-10 idx255 L)','2026-12-10',255,1,20,10,230,null,1800);
sc('cliff fall touge','2026-12-12',121,1,22,12,100,null,1800);
sc('short fall ditch forest','2026-12-15',200,1,15,15,180,null,900);
sc('upside down forest','2026-12-15',300,1,12,10,280,(s,t,q)=>{ if(q===60){ s.rolled=true; s.rollAng=Math.PI; s.rollRate=0; s.restAng=Math.PI; s.u=0; } return false; },300);
sc('trapped canyon bank','2026-12-17',400,1,14,35,380,null,900);
sc('mid-air press (mountain jump)','2026-12-10',85,-1,25,10,60,(s,t,q)=>{ return !s.grounded && q>200; },1800);
console.log(JSON.stringify(rows.map(r=>({n:r.name,phys:r.phys,pre:r.pre,post:r.post,rec:r.rec,prog:r.progressGained})),null,0).replace(/\},\{"n"/g,'},\n{"n"'));
