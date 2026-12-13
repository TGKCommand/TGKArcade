// AIR2 (isolated experiment) with obstacles PLACED in the fall path (the cliffs on Cedar Touge have no trees or rocks of their own).
// For each fall: (1) run it clear to get the path; (2) a tree where the car is 0.5-4 m above the ground on the way down; (3) a rock where it first lands;
// (4) tree + rock + a second tree on the slide/roll-out path. Same core, same collide() the game uses; CRASH4 on as in the staff demo.
const C=require('/tmp/work/t2/c2.js'), M=require('/tmp/work/t2/modes_srv.cjs'); const PCELL=24;
function mk(extra){ const t=M.course(C,'real','2026-12-12','stfprv',0); t.c4=true; C.t2Enable(t); C.t2Air(t); const P=t.props;
  for(const e of extra){ const gy=C.groundAt(t,e.x,e.z,e.i,{}).gy; const p=P.x.length; P.x.push(e.x); P.z.push(e.z); P.y.push(gy); P.r.push(e.r); P.h.push(e.h); P.kind.push(e.kind); P.sc.push(1); P.rot.push(0); const key=Math.floor(e.x/PCELL)+','+Math.floor(e.z/PCELL); (P.grid[key]=P.grid[key]||[]).push(p); P.n=P.x.length; }
  return t; }
function run(t,i0,sg,v,thDeg,track){ const half=t.width/2; const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<2000) s.step(0); for(let q=0;q<5;q++) s.step(0);
  s.lastCkIdx=i0; s.recover(); const rec0=s.recoveries; const TX=t.TX[i0],TZ=t.TZ[i0], th=thDeg*Math.PI/180*sg, c=Math.cos(th), sn=Math.sin(th);
  const lat=sg*(half-0.8); s.x=t.X[i0]+TZ*lat; s.z=t.Z[i0]-TX*lat; const g=C.groundAt(t,s.x,s.z,i0,{}); s.y=g.gy; s.gy=g.gy; s.grounded=true; s.yaw=Math.atan2(TX*c+TZ*sn, TZ*c-TX*sn); s.u=v;
  const path=[]; let hits=0, airHits=0, pops=0, nan=false, firstLand=null, lands=[], wasAir=false, rest=-1, rec=-1, n0=t.props.x.length, maxPen=0;
  for(let tick=0;tick<30*120;tick++){ const ev=s.step(tick<20?1:0)||{}; if(!isFinite(s.x+s.y+s.z+s.u)){ nan=true; break; }
    const gq=C.groundAt(t,s.x,s.z,s.idx,{}); if(track) path.push({x:s.x,z:s.z,y:s.y,gy:gq.gy,i:s.idx,air:!s.grounded});
    if((ev.hit||0)>0){ hits++; if(!s.grounded) airHits++; } if((ev.pop||0)>0) pops++;
    if(wasAir&&s.grounded){ if(!firstLand) firstLand={x:s.x,z:s.z,i:s.idx,tick}; if(s.aLast) lands.push(s.aLast.out||'?'); } wasAir=!s.grounded;
    // deepest overlap with any placed obstacle that is still standing (centre circle vs its radius, below its top)
    const P=t.props; for(let p=n0-(t.__added||0);p<P.x.length;p++){ if(s.felled&&s.felled[p]) continue; const d=Math.hypot(s.x-P.x[p],s.z-P.z[p]); if(s.y<P.y[p]+P.h[p]) maxPen=Math.max(maxPen,(P.r[p]+0.98)-d); }
    if(s.recoveries>rec0&&rec<0){ rec=tick; break; } if(rest<0&&tick>60&&s.grounded&&Math.hypot(s.u,s.v||0)<0.3) rest=tick; }
  return {path, hits, airHits, pops, nan, firstLand, lands, rest, rec, felled:Object.keys(s.felled||{}).length, damage:+(s.damage||0).toFixed(2), maxPen:+maxPen.toFixed(2)}; }
const rows=[]; const cases=[];
for(const [a,b,sg] of [[95,158,1],[503,556,-1]]) for(let i=a+2;i<=b-2;i+=6) for(const v of [15,22]) for(const th of [25,50]) cases.push([i,sg,v,th]);
for(const [i,sg,v,th] of cases){ const base=run(mk([]),i,sg,v,th,true); if(!base.firstLand) { rows.push({i,sg,v,th,skip:'no landing'}); continue; }
  // the point on the way down where the car is 0.5-4 m above the ground
  const p=base.path, L=base.firstLand.tick; let q=-1; for(let k=Math.max(0,L-60);k<L;k++) if(p[k].air&&p[k].y-p[k].gy<4&&p[k].y-p[k].gy>0.5){ q=k; break; }
  const tree=q>=0?{x:p[q].x,z:p[q].z,i:p[q].i,r:0.45,h:9,kind:0}:null, rock={x:base.firstLand.x,z:base.firstLand.z,i:base.firstLand.i,r:1.4,h:1.6,kind:1};
  const after=p[Math.min(p.length-1,L+90)], tree2={x:after.x,z:after.z,i:after.i,r:0.5,h:9,kind:0};
  const R={i,sg,v,th, clear:{lands:base.lands.slice(0,3), rest:base.rest, rec:base.rec}};
  for(const [name,ex] of [['tree on the way down',tree?[tree]:null],['rock at the landing point',[rock]],['tree + rock + second tree',(tree?[tree]:[]).concat([rock,tree2])]]){ if(!ex){ R[name]='no point 0.5-4 m above ground'; continue; } const t=mk(ex); t.__added=ex.length; const r=run(t,i,sg,v,th,false); delete r.path; R[name]=r; }
  rows.push(R); }
require('fs').writeFileSync('/tmp/work/vis/air_obs2.json',JSON.stringify(rows));
const sum=(name,f)=>rows.filter(r=>r[name]&&typeof r[name]==='object').filter(f).length, tot=(name)=>rows.filter(r=>r[name]&&typeof r[name]==='object').length;
for(const name of ['tree on the way down','rock at the landing point','tree + rock + second tree']){
  console.log(name+':', 'falls', tot(name), '| obstacle met (hit event)', sum(name,r=>r[name].hits>0), '| hit while airborne', sum(name,r=>r[name].airHits>0), '| trees felled', rows.reduce((a,r)=>a+((r[name]&&r[name].felled)||0),0), '| rock pops', rows.reduce((a,r)=>a+((r[name]&&r[name].pops)||0),0),
   '| NaN', sum(name,r=>r[name].nan), '| deepest overlap with a standing obstacle (m, car circle 0.98 + obstacle r)', Math.max(...rows.filter(r=>r[name]&&typeof r[name]==='object').map(r=>r[name].maxPen)),
   '| came to rest', sum(name,r=>r[name].rest>=0), '| recovered', sum(name,r=>r[name].rec>=0), '| neither in 30 s', sum(name,r=>r[name].rest<0&&r[name].rec<0)); }
console.log('skipped (no landing in 30 s on the clear run)', rows.filter(r=>r.skip).length, 'of', rows.length);
