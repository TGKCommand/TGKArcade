// Airborne / landing / cliff behaviour of the CURRENT GT3 physics (node, the same core the page and server run). Physics does not depend on the car model.
const C=require('/tmp/work/t2/c2.js'), I=C.internals, THR=1,BRK=2;
const AIR=process.env.AIR2==='1'; const G=(t2)=>{ const t=C.generateTrack('2026-12-12',{salt:'rstfprv'}); t.cuts=[]; t.real=true; t.mode='real'; if(t2) C.t2Enable(t); if(AIR) C.t2Air(t); return t; };
const T0=G(0), T1=G(1), half=T0.width/2;
function launch(t,i0,sg,lat0,v,thDeg,secs,brake){ const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<2000) s.step(0); for(let q=0;q<5;q++) s.step(0);
  s.lastCkIdx=i0; s.recover(); const rec0=s.recoveries; const TX=t.TX[i0],TZ=t.TZ[i0], th=thDeg*Math.PI/180*sg, c=Math.cos(th), sn=Math.sin(th);
  const lat=sg*(half+lat0); s.x=t.X[i0]+TZ*lat; s.z=t.Z[i0]-TX*lat; const g=C.groundAt(t,s.x,s.z,i0,{}); s.y=g.gy; s.gy=g.gy; s.grounded=true; s.yaw=Math.atan2(TX*c+TZ*sn, TZ*c-TX*sn); s.u=v;
  let air=0, airMax=0, run=0, hMax=0, y0=s.y, drop=0, lands=[], rolled=false, bounces=0, maxVy=0, vyMin=0, ev=[], rest=null, tumMax=0, firstAirTick=-1, uAtLaunch=null, uAtLand=null;
  for(let tick=0;tick<secs*120;tick++){ const b=brake&&tick>60?BRK:(s.u<v?THR:0); const wasG=s.grounded; s.step(b);
    if(!s.grounded){ if(wasG){ run=0; if(firstAirTick<0){firstAirTick=tick; uAtLaunch=+s.u.toFixed(1);} } air++; run++; airMax=Math.max(airMax,run); hMax=Math.max(hMax,s.y-s.gy); vyMin=Math.min(vyMin,s.vy); maxVy=Math.max(maxVy,s.vy); }
    else if(!wasG){ lands.push(+(s.events.land||0).toFixed(1)); if(uAtLand===null) uAtLand=+s.u.toFixed(1); }
    if(s.events.bounce) bounces++; if(s.rolled) rolled=true; tumMax=Math.max(tumMax, Math.abs(s.rollRate||0));
    drop=Math.max(drop, y0-s.y); }
  return {launch:s.aLaunch||null, last:s.aLast||null, airPhases:s.aStats||0, steepLeaves:s.aSteep||0, airTotal:+(air/120).toFixed(2), airLongest:+(airMax/120).toFixed(2), maxAboveGround:+hMax.toFixed(2), totalDrop:+drop.toFixed(1), launchVyUp:+maxVy.toFixed(2), impactVy:+vyMin.toFixed(1), landings:lands.slice(0,5), uLaunch:uAtLaunch, uLand:uAtLand, rolled, tumbleBounces:bounces, maxRollRate:+tumMax.toFixed(2), resets:s.recoveries-rec0, endSpeed:+Math.hypot(s.u,s.v).toFixed(1), endGrounded:s.grounded, endRolled:s.rolled, stuck:s.stuck };
}
const out={};
// crests: along the road over the sharpest crest and a dip, at rising speed
for(const [name,i] of [['crest st161',158],['dip st46',43]]) for(const v of [20,30,40,50]) out[`${name} ${v} m/s`]=launch(T0,i-8,1,-half,v,0,4);
// cliffs on this course: drop-offs beside the road (side +1 at samples 95-158, side -1 at 503-556)
for(const [i,sg] of [[120,1],[530,-1]]) for(const v of [8,18,30]) for(const a of [15,40,80]) out[`cliff st${i} v${v} angle${a}`]=launch(T0,i,sg,-1.5,v,a,8);
// terrain2 embankment (fill side) slow roll-off vs fast departure
for(const v of [4,12,30]) out[`t2 embankment st410 v${v}`]=launch(T1,410,1,-1,v,25,5);
require('fs').writeFileSync(process.env.OUT||'/tmp/work/rr/air.json',JSON.stringify(out,null,1));
for(const k in out) console.log(k.padEnd(30), JSON.stringify(out[k]));
