// AIR2 experiment (ISOLATED; not in the visual-only build): obstacles during falls. Node, the staff experiment core (terrain2 + AIR2), CRASH4 on as in the staff demo.
// Every cliff sample on Cedar Touge, launched off the edge at several speeds and angles, coasting. For each fall we log: trees/rocks met while airborne
// (existing collide(): felled trees, rock hits/pops, bounces), terrain impacts (AIR2 landing class), several obstacles in one fall, how the car comes to rest,
// whether recovery happens and when, and safety checks (NaN, a car passing through a standing obstacle it should have met, endless airborne).
const C=require('/tmp/work/t2/c2.js'), I=C.internals, M=require('/tmp/work/t2/modes_srv.cjs');
const mk=()=>{ const t=M.course(C,'real','2026-12-12','stfprv',0); t.c4=true; C.t2Enable(t); C.t2Air(t); return t; };
const T=mk(), half=T.width/2, P=T.props;
const CLIFFS=[[95,158,1],[503,556,-1]];
function fall(i0,sg,v,thDeg){ const t=T; const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<2000) s.step(0); for(let q=0;q<5;q++) s.step(0);
  s.lastCkIdx=i0; s.recover(); const rec0=s.recoveries||0; const TX=t.TX[i0],TZ=t.TZ[i0], th=thDeg*Math.PI/180*sg, c=Math.cos(th), sn=Math.sin(th);
  const lat=sg*(half-0.8); s.x=t.X[i0]+TZ*lat; s.z=t.Z[i0]-TX*lat; const g=C.groundAt(t,s.x,s.z,i0,{}); s.y=g.gy; s.gy=g.gy; s.grounded=true; s.yaw=Math.atan2(TX*c+TZ*sn, TZ*c-TX*sn); s.u=v;
  const near=[]; for(let p=0;p<P.x.length;p++){ if(Math.hypot(P.x[p]-s.x,P.z[p]-s.z)<120) near.push(p); }
  const felled0=Object.keys(s.felled||{}).length; let airT=0, wasAir=false, launched=false, airHits=0, airObj=new Set(), groundHits=0, pops=0, lands=[], nan=false, pass=0, restTick=-1, recTick=-1, maxAir=0, cur=0, fellEv=false;
  for(let tick=0;tick<40*120;tick++){ const ev=s.step(tick<20?1:0)||{};
    if(!isFinite(s.x)||!isFinite(s.y)||!isFinite(s.z)||!isFinite(s.u)){ nan=true; break; }
    const air=!s.grounded; if(air){ airT++; cur++; maxAir=Math.max(maxAir,cur); if(cur>30) launched=true; } else cur=0;
    const hit=(ev.hit||0)>0||(ev.crash||0)>0&&!ev.land, popped=(ev.pop||0)>0; if(popped) pops++;
    if(hit){ if(air) airHits++; else groundHits++; }
    // which obstacles are touching now (same circles and heights as collide())
    const fx=Math.sin(s.yaw), fz=Math.cos(s.yaw);
    for(const off of [1.8,0.45,-0.95,-2.15]){ const cx=s.x+fx*off, cz=s.z+fz*off; for(const p of near){ const dx=cx-P.x[p], dz=cz-P.z[p], rr=0.98+P.r[p]; if(dx*dx+dz*dz<rr*rr*0.36 && s.y<P.y[p]+P.h[p]-0.3 && s.y>P.y[p]-0.5 && !(s.felled&&s.felled[p])) pass++; if(dx*dx+dz*dz<rr*rr && s.y<=P.y[p]+P.h[p] && air) airObj.add(p); } }
    if(wasAir&&!air&&s.aLast) lands.push(Object.assign({tick},s.aLast));
    wasAir=air; if(ev.fell) fellEv=true;
    if((s.recoveries||0)>rec0&&recTick<0){ recTick=tick; break; }
    if(restTick<0&&launched&&s.grounded&&Math.abs(s.u)<0.3&&Math.abs(s.v||0)<0.3) restTick=tick;
  }
  const felled=Object.keys(s.felled||{}).length-felled0;
  return {i0,sg,v,th:thDeg, launched, airS:+(airT/120).toFixed(2), maxAirS:+(maxAir/120).toFixed(2), obstaclesTouchedInAir:airObj.size, airHits, groundHits, felled, pops, lands:lands.slice(0,4), restS:restTick<0?null:+(restTick/120).toFixed(2), recoveredS:recTick<0?null:+(recTick/120).toFixed(2), fellEv, nan, passThroughTicks:pass, drop:+(g.gy-s.y).toFixed(1), damage:+(s.damage||0).toFixed(2)}; }
const rows=[]; for(const [a,b,sg] of CLIFFS) for(let i=a;i<=b;i+=3) for(const v of [8,15,22,30]) for(const th of [25,50]) rows.push(fall(i,sg,v,th));
require('fs').writeFileSync('/tmp/work/vis/air_obs.json',JSON.stringify(rows));
const L=rows.filter(r=>r.launched); const sum=(f)=>L.filter(f).length;
console.log('falls', rows.length, 'left the ground for >0.25 s', L.length);
console.log('met a tree/rock while airborne', sum(r=>r.obstaclesTouchedInAir>0), '| 2+ obstacles in one fall', sum(r=>r.obstaclesTouchedInAir>=2), '| airborne hit events', L.reduce((a,r)=>a+r.airHits,0), '| trees felled during falls', L.reduce((a,r)=>a+r.felled,0), '| rock pops', L.reduce((a,r)=>a+r.pops,0));
const cls={}; L.forEach(r=>r.lands.forEach(l=>{ const k=Math.abs(l.dR)>0.75||l.iv>24?'tumble':(l.dP<-0.85&&l.iv>8?'nose-in':l.iv>14?'hard':l.iv>7?'firm':'clean'); cls[k]=(cls[k]||0)+1; }));
console.log('terrain impacts by class (from AIR2 landing values)', JSON.stringify(cls));
console.log('came to rest', sum(r=>r.restS!==null), '| recovered (reset to road)', sum(r=>r.recoveredS!==null), 'median recovery s', (()=>{ const a=L.filter(r=>r.recoveredS!==null).map(r=>r.recoveredS).sort((x,y)=>x-y); return a.length?a[Math.floor(a.length/2)]:null; })(), '| neither in 40 s', sum(r=>r.restS===null&&r.recoveredS===null));
console.log('NaN', sum(r=>r.nan), '| runs with a pass-through of a standing obstacle', sum(r=>r.passThroughTicks>0), '| fell-rule resets', sum(r=>r.fellEv), '| longest airborne s', Math.max(...L.map(r=>r.maxAirS)));
