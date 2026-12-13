const C=require('./c2.js'); const I=C.internals; const THR=1,BRK=2;
const G=()=>{ const t=C.generateTrack('2026-12-12',{salt:'rstfprv'}); t.cuts=[]; t.shortcutCount=0; t.real=true; t.mode='real'; return t; };
const mk=(t2,trees)=>{ const t=G(); if(t2) C.t2Enable(t); if(!trees) t.props={n:0,x:[],z:[],y:[],r:[],h:[],kind:[],sc:[],rot:[],grid:{}}; return t; };
const T={b1:mk(0,1),n1:mk(1,1),b0:mk(0,0),n0:mk(1,0)}; const t1=T.n1, half=t1.width/2, N=t1.N, A=t1.t2.side;
function run(t, i0, sg, v, thDeg, mode, tr, pilot){ const pst={};
  const s=new C.Sim(t); let k=0; while(s.cdTicks>0 && k++<2000) s.step(0); for(let q=0;q<5;q++) s.step(0);
  s.lastCkIdx=i0; s.recover(); const rec0=s.recoveries, cr0=s.crashes||0; const th=thDeg*Math.PI/180, TX=t.TX[i0], TZ=t.TZ[i0], c=Math.cos(th), sn=Math.sin(th)*sg;
  s.yaw=Math.atan2(TX*c+TZ*sn, TZ*c-TX*sn); s.u=v; s.y=s.gy; s.grounded=true;
  const sT=t.S[i0]+220; let wAir=0, wAirMax=0, wH=0, wLand=0, wRoll=0, wStop=null, tick=0, tEdge=-1, air=0, airRun=0, airMax=0, hMax=0, land=0, rolled=false, stuckT=0, stuck=false, latMax=0, yMin=1e9, rollMax=0, done=false, tBack=-1, stopU=null;
  while(tick<120*30){ let b;
    if(tEdge<0) b = s.u<v?THR:(s.u>v+1?BRK:0);
    else if(mode==='brake') b=BRK; else b = tick-tEdge<48 ? (s.u<v?THR:0) : (pilot==='t2' ? C.t2Pilot(s,t,pst) : I.strongPilot(s,t));
    s.step(b); tick++; const al=Math.abs(s.lat)-half;
    if(al>0 && tEdge<0) tEdge=tick;
    if(tr) tr.push([tick,+al.toFixed(2),+(s.y-t.Y[s.idx]).toFixed(2),+(s.gy-t.Y[s.idx]).toFixed(2),s.grounded?1:0,+s.vy.toFixed(2),+s.u.toFixed(1)]);
    if(tEdge>=0 && tick-tEdge<=300 && al<28){ if(!s.grounded){ wAir++; wAirMax=Math.max(wAirMax,wAir); wH=Math.max(wH, s.y-s.gy); } else wAir=0; if(s.events.land) wLand=Math.max(wLand, s.events.land); wRoll=Math.max(wRoll, Math.abs(s.lean||0), Math.abs(s.rollAng||0)); }
    if(tEdge>=0){ latMax=Math.max(latMax, al); if(al>0) yMin=Math.min(yMin, s.gy-t.Y[s.idx]);
      if(!s.grounded){ air++; airRun++; airMax=Math.max(airMax,airRun); hMax=Math.max(hMax, s.y-s.gy); } else airRun=0;
      if(s.events.land) land=Math.max(land, s.events.land); if(s.rolled) rolled=true; rollMax=Math.max(rollMax, Math.abs(s.lean||0), Math.abs(s.rollAng||0));
      if(mode==='brake'){ if(Math.abs(s.u)<0.4 && s.grounded){ stopU=al; done=true; break; } if(tick-tEdge>120*8) break; }
      else { if(al<-1 && tBack<0) tBack=(tick-tEdge)/120; if(Math.abs(s.u)<0.7){ if(++stuckT>240) stuck=true; } else stuckT=0; if(s.s>=sT){ done=true; break; } } } }
  return { tries: pst.tries||0, T: done&&mode!=='brake'? +(tick/120).toFixed(3):null, stopAt: stopU===null?null:+stopU.toFixed(2), tBack:+tBack.toFixed(2), airMax:+(airMax/120).toFixed(2), hMax:+hMax.toFixed(2), land:+land.toFixed(2), rolled, stuck, resets:s.recoveries-rec0, latMax:+latMax.toFixed(1), yMin:yMin<1e8?+yMin.toFixed(2):null, rollDeg:+(rollMax*57.3).toFixed(0), crash:(s.crashes||0)-cr0, wAir:+(wAirMax/120).toFixed(2), wH:+wH.toFixed(2), wLand:+wLand.toFixed(2), wRoll:+(wRoll*57.3).toFixed(0), dmg:+(s.damage||0).toFixed(2) };
}
module.exports={run,T,A,N,half};
if(require.main===module){
 const pick=(sd,pred)=>{ const L=[]; for(let i=20;i<N-80;i++) if(A[sd].en[i]>0.97 && pred(A[sd].c[i]) && A[sd].en[Math.min(N-1,i+10)]>0.97) L.push(i); const out=[]; const step=Math.max(1,Math.floor(L.length/10)); for(let k=0;k<L.length && out.length<10;k+=step) out.push(L[k]); return out; };
 const sets=[]; for(const sd of [0,1]){ const sg=sd===0?1:-1; pick(sd,c=>c>0.6).forEach(i=>sets.push({i,sg,kind:'uphill'})); pick(sd,c=>c<-0.6).forEach(i=>sets.push({i,sg,kind:'downhill'})); }
 const res=[]; let t0=Date.now();
 for(const st of sets) for(const v of [12,22,32]) for(const a of [6,12,20,30]) for(const mode of ['brake','recover']) for(const trees of [0,1]){
   const b=run(trees?T.b1:T.b0,st.i,st.sg,v,a,mode), n=run(trees?T.n1:T.n0,st.i,st.sg,v,a,mode), n2=run(trees?T.n1:T.n0,st.i,st.sg,v,a,mode);
   res.push({...st,v,a,mode,trees,base:b,t2:n,rep:JSON.stringify(n)===JSON.stringify(n2)}); }
 require('fs').writeFileSync('drive2.json',JSON.stringify({sets,res})); console.log('runs',res.length*3,'s',(Date.now()-t0)/1000);
}
