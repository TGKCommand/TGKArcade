// Recovery test: the car starts stopped in the ditch / on the bank / down the embankment and a simple driver (aim at the road, back up if it stalls) tries to get back on the tarmac.
const C=require('./c2.js'); const D=require('./drive2.cjs'); const THR=1,BRK=2,L=4,R=8;
const {T,A,N,half}=D;
function esc(t,i0,sg,u0,phiDeg,st3){ const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<2000) s.step(0); for(let q=0;q<5;q++) s.step(0);
  s.lastCkIdx=i0; s.recover(); const TX=t.TX[i0],TZ=t.TZ[i0],nx=TZ,nz=-TX; s.x=t.X[i0]+nx*sg*(half+u0); s.z=t.Z[i0]+nz*sg*(half+u0);
  const ph=phiDeg*Math.PI/180*sg, c=Math.cos(ph), sn=Math.sin(ph); s.yaw=Math.atan2(TX*c+TZ*sn, TZ*c-TX*sn); s.u=0;
  const g=C.groundAt(t,s.x,s.z,i0,{}); s.y=g.gy; s.gy=g.gy; s.idx=i0; s.grounded=true;
  let tick=0, slow=0, rev=0, revs=0, ok=-1, air=0, rolled=false;
  while(tick<120*20){ let b=0; const j=Math.min(t.N-1,s.idx+5), dx=t.X[j]-s.x, dz=t.Z[j]-s.z, fx=Math.sin(s.yaw), fz=Math.cos(s.yaw), ang=Math.atan2(dx*fz-dz*fx, dx*fx+dz*fz);
    if(st3 && rev===0 && Math.abs(ang)>1.25 && Math.abs(s.u)<3) { rev=200; revs++; }       // pointing well away from the road: back up, turning, as a driver would (a three-point turn)
    if(rev>0){ rev--; b=BRK|(ang>0?L:R); if(Math.abs(ang)<0.85 && rev>20) rev=20; } else { b=THR|(ang>0.04?R:ang<-0.04?L:0); }
    if(rev===0 && Math.abs(s.u)<0.35) { if(++slow>150){ rev=180; revs++; slow=0; } } else if(rev===0) slow=0;
    s.step(b); tick++; if(!s.grounded) air++; if(s.rolled) rolled=true;
    if(Math.abs(s.lat)<half-0.5 && Math.abs(ang)<0.6 && s.u>1){ ok=tick/120; break; } }
  return {ok, revs, air:+(air/120).toFixed(2), rolled, resets:s.recoveries-1};
}
const out=[]; const sets=require('./drive2.json').sets;
for(const st of sets){ const sd=st.sg>0?0:1, us=A[sd].us[st.i];
  const places = st.kind==='uphill' ? [['ditch',us+1.3],['bank',us+3.6]] : [['embank',4.2],['toe',8]];
  for(const [pn,u0] of places) for(const phi of [0,45,-45,-90]){ const best=(t)=>{ const a=esc(t,st.i,st.sg,u0,phi,0), b=esc(t,st.i,st.sg,u0,phi,1); const A2=a.ok>=0?a.ok:1e9, B2=b.ok>=0?b.ok:1e9; const w=A2<=B2?a:b; return {...w, ok:Math.min(A2,B2)<1e9?Math.min(A2,B2):-1, simple:a.ok, threePoint:b.ok, rolled:a.rolled||b.rolled}; };
    out.push({...st,place:pn,phi,t2:best(T.n0),base:best(T.b0)}); } }
require('fs').writeFileSync('escape.json',JSON.stringify(out));
const S=(a)=>a.slice().sort((x,y)=>x-y), med=a=>a.length?S(a)[Math.floor(a.length/2)]:null;
for(const pn of ['ditch','bank','embank','toe']) for(const phi of [0,45,-45,-90]){ const rr=out.filter(r=>r.place===pn&&r.phi===phi); if(!rr.length) continue;
  const f=(k)=>{ const ok=rr.filter(r=>r[k].ok>=0); return `${ok.length}/${rr.length} out, median ${med(ok.map(r=>r[k].ok))?.toFixed(2)}s, max ${ok.length?Math.max(...ok.map(r=>r[k].ok)).toFixed(2):'-'}s, rolled ${rr.filter(r=>r[k].rolled).length}`; };
  console.log(`${pn.padEnd(6)} heading ${String(phi).padStart(3)}  t2: ${f('t2')}  |  base: ${f('base')}`); }
