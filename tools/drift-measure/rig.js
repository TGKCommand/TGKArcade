'use strict';
// Shared rig: telemetry recorder + helpers. Reads the Sim; never writes to it (except the documented optional initial-state preset).
const {C,K,flat,HZ,CD,DATE}=require('./lib.js'); const {Driver}=require('./driver.js');
const DC=C.internals.DRIFT.CAR, MPH=2.23694;
function newSim(o){ o=o||{}; const t=flat(o.date||DATE); t.rd2=o.crown?t.rd2:null;   // default rig: no road crown (see asymmetry finding)
  t.checkpoints=[t.finishIdx];   // rig: one gate at the end; a drift travels sideways and would 'miss' the original mid-course gates and respawn the car
  const s=new C.Sim(t); s.reset(); for(let n=0;n<CD;n++) s.step(0);
  if(o.x0){ s.x=o.x0*(o.dir||1); }   // PRESET (documented): start offset across the 400 m wide pad so a circling hold stays inside the game's out-of-bounds limit
  if(o.u0){ s.u=o.u0; const w=o.u0/DC.wheelR; s.dw=[w,w,w,w]; }   // PRESET (documented): entry speed, as a player would carry in
  return {t,s}; }
function sample(s,d,tm){ const w=s.dw||[0,0,0,0], Tl=Math.max(-DC.diffMax,Math.min(DC.diffMax,DC.diffLock*(w[2]-w[3])));
  const sp=Math.hypot(s.u,s.v), al=Math.atan2(-s.v,Math.max(Math.abs(s.u),1)), U=s.dUse||[0,0,0,0], SR=s.dSr||[0,0,0,0], SA=s.dSa||[0,0,0,0];
  return {t:+tm.toFixed(3),mph:sp*MPH,beta:al,r:s.r,steerCmd:d?d.steerOut:0,wheelAng:s.dDelta||0,thr:d?d.thrOut:0,brk:d?d.brkOut:0,hb:d&&d.hb?1:0,
   wspin:s.wspin||0,slipRearRatio:-(SR[2]+SR[3])/2,utilF:Math.max(U[0],U[1]),utilR:Math.max(U[2],U[3]),slipAngF:Math.max(Math.abs(SA[0]),Math.abs(SA[1])),slipAngR:Math.max(Math.abs(SA[2]),Math.abs(SA[3])),
   gear:s.dGear,rpm:s.dRpm,diffT:Tl,spinning:(Math.abs(al)>1.75||s.rolled)?1:0,drift:s.drift?1:0,score:s.dScore||0}; }
// run a driver script. onTick(d,s,tm) may retarget the driver. returns samples @ every ticks
function runDrv(opt,secs,onTick,sOpt){ const {t,s}=newSim(sOpt); const d=new Driver(C,opt); const out=[]; const N=Math.round(secs*HZ);
  let respawnedAt=null; for(let n=0;n<N;n++){ const tm=n/HZ; if(onTick) onTick(d,s,tm); const b=d.step(s); s.step(b); if(s.recoveries>0){ respawnedAt=tm; break; } if(n%6===0) out.push(sample(s,d,tm)); } return {out,s,d,t,respawnedAt}; }
function stats(rows,t0,t1,aT){ const r=rows.filter(x=>x.t>=t0&&x.t<=t1); if(!r.length) return null; const m=(f)=>r.reduce((a,x)=>a+f(x),0)/r.length;
  const dirS=Math.sign(aT||1)||1; const inBand=r.filter(x=>Math.abs(x.beta*dirS-Math.abs(aT))<0.07).length/r.length;
  const ang=r.map(x=>Math.abs(x.beta)); const mean=ang.reduce((a,b)=>a+b,0)/ang.length; const sd=Math.sqrt(ang.reduce((a,b)=>a+(b-mean)**2,0)/ang.length);
  return {meanAngleDeg:mean*57.2958,sdAngleDeg:sd*57.2958,pctInBand:inBand*100,meanMph:m(x=>x.mph),minMph:Math.min(...r.map(x=>x.mph)),maxMph:Math.max(...r.map(x=>x.mph)),utilF:m(x=>x.utilF),utilR:m(x=>x.utilR),maxSlipAngF:Math.max(...r.map(x=>x.slipAngF)),meanThr:m(x=>x.thr),spin:r.some(x=>x.spinning)?1:0}; }
module.exports={C,K,HZ,DC,MPH,newSim,sample,runDrv,stats,Driver};
