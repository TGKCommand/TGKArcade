// Physics parity, Node (no browser, no server): the PRODUCTION game core (origin/main index.html) vs the core inside the visual-only staff build.
// Many input logs (the GT3 reference lap + scripted laps on many lines and paces); each is driven tick by tick on both cores and every tick's full state is compared,
// then the server's own Real-mode re-drive (time, penalties, off-track ticks, valid/invalid) is compared.
const P=require('./core_prod.js'), V=require('./core_vis.js'), M=require('/tmp/work/t2/modes_srv.cjs'), crypto=require('crypto');
const I=P.internals; const DAY=process.env.DAY||'2026-12-12';
const course=(C)=>M.course(C,'real',DAY,'stfprv',0);
const t0=course(P), t1=course(V); console.log('course', t0.courseId, t1.courseId, 'physics', M.physicsFor('real',DAY));
const half=t0.width/2;
function record(t, edge, scale, vmul){ const Pl=I.gt3Plan(t, scale), N=t.N; const px=Float64Array.from(Pl.px), pz=Float64Array.from(Pl.pz), v=Float64Array.from(Pl.v);
  for(let i=0;i<N;i++){ const K=t.K[i], w=Math.min(1,Math.abs(K)*45), sg=K>0?1:-1, lat=(px[i]-t.X[i])*t.TZ[i]-(pz[i]-t.Z[i])*t.TX[i]; let nl=lat+sg*w*edge; const lim=half+Math.max(0,edge)+0.5; nl=Math.max(-lim,Math.min(lim,nl)); px[i]+=(nl-lat)*t.TZ[i]; pz[i]+=-(nl-lat)*t.TX[i]; v[i]*=vmul; }
  const Q={px,pz,v}; for(const k in Pl) if(!(k in Q)) Q[k]=Pl[k];
  const s=new P.Sim(t); s.cdTicks=360; s.reset(); const st={ph:0,stuck:0}, log=[]; let last=-1;
  for(let k=1;k<360+120*200 && s.phase!=='finished';k++){ const bits=s.phase==='racing'?I.gt3Pilot(s,t,Q,st):0; if(bits!==last){ log.push([k,bits]); last=bits; } s.step(bits); }
  return log; }
function trace(C,t,cd,log,max){ const s=new C.Sim(t); s.cdTicks=cd; s.reset(); let li=0,bits=0; const h=crypto.createHash('sha1'); let n=0, offT=0;
  for(let k=1;k<=cd+max && s.phase!=='finished';k++){ while(li<log.length&&log[li][0]<=k){bits=log[li][1];li++;} s.step(bits); n++; h.update([s.x,s.y,s.z,s.u,s.v||0,s.yaw,s.r||0,s.idx,s.lat,s.grounded?1:0,s.offroad||0,s.damage||0,s.raceTick||0].join(',')); if(Math.abs(s.lat)-half>-0.4) offT++; }
  return {hash:h.digest('hex').slice(0,16), ticks:n, fin:s.phase==='finished', offT}; }
const runs=[]; const par=I.gt3Par(t0); runs.push({name:'GT3 reference lap', cd:par.cd, log:par.log});
for(const edge of [-3,-2.5,-1.5,-0.8,0,0.6,1.2,2,3,4]) for(const scale of [1,0.94,0.88]) for(const vmul of [1,1.06,1.12]) runs.push({name:`line ${edge} m, plan ${scale}, speed x${vmul}`, cd:360, log:record(t0,edge,scale,vmul)});
let sameTrace=0, sameResult=0, offRoadRuns=0; const rows=[];
for(const r of runs){ const a=trace(P,t0,r.cd,r.log,120*300), b=trace(V,t1,r.cd,r.log,120*300); const ra=M.redrive(P,'real',t0,r.cd,r.log,120*400), rb=M.redrive(V,'real',t1,r.cd,r.log,120*400);
  const eqT=a.hash===b.hash&&a.ticks===b.ticks, eqR=JSON.stringify(ra)===JSON.stringify(rb); if(eqT) sameTrace++; if(eqR) sameResult++; if(a.offT>0) offRoadRuns++;
  rows.push({name:r.name, trace:eqT, result:eqR, ms:ra.ms, fin:ra.finished, pen:ra.penaltyMs, offTicks:a.offT}); }
require('fs').writeFileSync('/tmp/work/vis/parity_'+DAY+'.json',JSON.stringify(rows));
console.log('logs',runs.length,'identical tick-by-tick traces',sameTrace,'identical server re-drive results',sameResult,'logs that go near/off the edge',offRoadRuns);
console.log('reference lap', JSON.stringify(rows[0]));
const fins=rows.filter(r=>r.fin).map(r=>r.ms); console.log('finished laps', fins.length, 'fastest', Math.min(...fins)/1000, 'slowest', Math.max(...fins)/1000);
