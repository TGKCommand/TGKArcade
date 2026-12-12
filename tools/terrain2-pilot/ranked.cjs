// Ranked re-drive comparison (no server, nothing submitted): the server's own Real-mode re-drive (submit-mode/modes.js redrive + track limits + penalties)
// run on the same input logs with the existing terrain and with terrain2. Logs: the GT3 reference lap, plus scripted laps on many lines (deep apexes to wide exits) at three paces.
const C=require('./c2.js'), M=require('./modes_srv.cjs'), I=C.internals, B=C.BITS;
const G=()=>{ const t=M.course(C,'real','2026-12-12','stfprv',0); return t; };
const t0=G(), t1=G(); C.t2Enable(t1); if(t0.courseId!==t1.courseId) throw 'course';
console.log('course', t0.courseId, t0.seedStr, 'physics label', M.physicsFor('real','2026-12-12'));
const half=t0.width/2, prof=I.speedProfile? null:null;
function record(t, edge, scale, vmul){ const P=I.gt3Plan(t, scale), N=t.N; const px=Float64Array.from(P.px), pz=Float64Array.from(P.pz), v=Float64Array.from(P.v);
  // push the line: at bends, 'edge' metres further toward the inside (+) or the outside (-) than the planned line; carry vmul more speed
  for(let i=0;i<N;i++){ const K=t.K[i], w=Math.min(1,Math.abs(K)*45), sg=K>0?1:-1, lat=(px[i]-t.X[i])*t.TZ[i]-(pz[i]-t.Z[i])*t.TX[i];
    let nl=lat+sg*w*edge; const lim=half+Math.max(0,edge)+0.5; nl=Math.max(-lim,Math.min(lim,nl)); px[i]+= (nl-lat)*t.TZ[i]; pz[i]+= -(nl-lat)*t.TX[i]; v[i]*=vmul; }
  const Q={px,pz,v}; for(const k in P) if(!(k in Q)) Q[k]=P[k];
  const s=new C.Sim(t); s.cdTicks=360; s.reset(); const st={ph:0,stuck:0}, log=[]; let last=-1;
  for(let k=1;k<360+120*200 && s.phase!=='finished';k++){ const bits=s.phase==='racing'?I.gt3Pilot(s,t,Q,st):0; if(bits!==last){ log.push([k,bits]); last=bits; } s.step(bits); }
  return {log, fin:s.phase==='finished'}; }
const runs=[]; const par=I.gt3Par(t0); runs.push({name:'GT3 reference lap', cd:par.cd, log:par.log});
for(const edge of [-2.5,-1.5,-0.8,0,0.6,1.2,2,3]) for(const scale of [1,0.94,0.88]) for(const vmul of [1,1.06]){ const r=record(t0,edge,scale,vmul); runs.push({name:`line ${edge>=0?'inside +':'outside '}${Math.abs(edge)} m, plan ${scale}, speed x${vmul}`, cd:360, log:r.log}); }
const out=[]; let same=0, changed=0, flips=0;
for(const r of runs){ const a=M.redrive(C,'real',t0,r.cd,r.log,120*400), b=M.redrive(C,'real',t1,r.cd,r.log,120*400); const eq=JSON.stringify(a)===JSON.stringify(b); if(eq) same++; else changed++; if(a.finished!==b.finished) flips++; out.push({name:r.name,base:a,t2:b,eq}); }
// how far off the tarmac each input log goes on the existing terrain (any wheel > 0.5 m past the edge is where terrain2 can act)
for(const o of out){ const r=runs.find(x=>x.name===o.name); const s=new C.Sim(t0); s.cdTicks=r.cd; s.reset(); let li=0,bits=0,maxOff=0,offT=0; for(let k=1;k<=r.cd+120*400&&s.phase!=='finished';k++){ while(li<r.log.length&&r.log[li][0]<=k){bits=r.log[li][1];li++;} s.step(bits); const al=Math.abs(s.lat)-half; if(al>maxOff) maxOff=al; if(al>-0.4) offT++; } o.maxOffEdge=+maxOff.toFixed(2); o.ticksNearOrPastEdge=offT; }
require('fs').writeFileSync('ranked.json',JSON.stringify(out));
console.log('logs',runs.length,'identical result',same,'different',changed,'finish/DNF flips',flips);
const pad=(x,n)=>String(x).padEnd(n);
for(const o of out){ const f=r=>r.finished?`${(r.ms/1000).toFixed(3)}s pen ${r.penaltyMs} off ${r.offTicks}${r.invalid?' INVALID':''}`:'DNF'; console.log(pad(o.name,34), pad('maxOff '+o.maxOffEdge,12), o.eq?'SAME   ':'CHANGED', pad(f(o.base),34), '->', f(o.t2)); }
