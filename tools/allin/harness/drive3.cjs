const C=require(process.env.CORE||'./core_allin_p.js'); const I=C.internals; const THR=1,BRK=2;
const MK=(date,salt,mode)=>{ const t=C.generateTrack(date,{salt:salt||'rstfprv'}); t.cuts=[]; t.shortcutCount=0; t.real=true; t.mode='real'; if(mode){ if(C.rdEnable) C.rdEnable(t); C.t2Enable(t); if(C.t2Air) C.t2Air(t); } t.props={n:0,x:[],z:[],y:[],r:[],h:[],kind:[],sc:[],rot:[],grid:{}}; return t; };
function run(t, i0, sg, v, thDeg, mode, tr, pilot){ const pst={};
  const s=new C.Sim(t); let k=0; while(s.cdTicks>0 && k++<2000) s.step(0); for(let q=0;q<5;q++) s.step(0);
  s.lastCkIdx=i0; s.recover(); const rec0=s.recoveries, cr0=s.crashes||0; const th=thDeg*Math.PI/180, TX=t.TX[i0], TZ=t.TZ[i0], c=Math.cos(th), sn=Math.sin(th)*sg;
  s.yaw=Math.atan2(TX*c+TZ*sn, TZ*c-TX*sn); s.u=v; s.y=s.gy; s.grounded=true;
  const sT=t.S[i0]+220; let wAir=0, wAirMax=0, wH=0, wLand=0, wRoll=0, wStop=null, tick=0, tEdge=-1, air=0, airRun=0, airMax=0, hMax=0, land=0, rolled=false, stuckT=0, stuck=false, latMax=0, yMin=1e9, rollMax=0, done=false, tBack=-1, stopU=null;
  while(tick<120*30){ let b;
    if(tEdge<0) b = s.u<v?THR:(s.u>v+1?BRK:0);
    else if(mode==='brake') b=BRK; else b = tick-tEdge<48 ? (s.u<v?THR:0) : (pilot==='t2' ? C.t2Pilot(s,t,pst) : I.strongPilot(s,t));
    s.step(b); tick++; const al=Math.abs(s.lat)-t.width/2;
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

const DATES=(process.env.DATES||'2026-12-08,2026-12-09,2026-12-10,2026-12-11,2026-12-12,2026-12-13,2026-12-14,2026-12-15,2026-12-16,2026-12-17').split(',');
const half0=0; var half;
const res=[]; const t0=Date.now();
for(const d of DATES){ const tb=MK(d,null,0), tn=MK(d,null,1); half=tn.width/2; const N=tn.N; const info={date:d,biome:tn.biome,look:tn.look||tn.theme,t2:!!tn.t2,rd2:!!tn.rd2,air2:!!tn.air2,N};
  const spots=[]; for(let q=1;q<=6;q++) spots.push(Math.floor(N*q/7));
  for(const i of spots) for(const sg of [1,-1]) for(const v of [15,30]) for(const a of [10,25]) for(const mode of ['brake','recover']){
    let b,n; try{ b=run(tb,i,sg,v,a,mode); n=run(tn,i,sg,v,a,mode,null,'t2'); }catch(e){ b={err:e.message}; n={err:e.message}; }
    res.push({...info,i,sg,v,a,mode,base:b,t2:n}); }
  process.stderr.write(d+' '+((Date.now()-t0)/1000|0)+'s\n'); }
require('fs').writeFileSync(process.env.OUT||'drive3.json',JSON.stringify(res)); console.log('runs',res.length);
