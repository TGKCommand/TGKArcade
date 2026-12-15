'use strict';
// TGK Drift Phase 1 benchmark suite. Measurement only. node bench.js [outdir]
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const R=require('./rig.js'); const {C,K,HZ,MPH}=R; const G=require(process.env.GAINS||'./gains.json');
const OUT=process.argv[2]||path.join(__dirname,'out'); fs.mkdirSync(OUT,{recursive:true});
const D=Math.PI/180, results={}, tel={};
const gk=(a)=>{ const k=a<0.5?'0.35':a<0.7?'0.61':a<0.9?'0.79':'1.05'; return G[k]; };
const drv=(o)=>{ const g=gk(o.aT||0.61); return Object.assign({dir:1,aT:0.61,vT:26,init:'handbrake',t0:0.3,gains:g,initLen:g.initLen,steerIn:g.steerIn,hbTime:g.hbTime},o); };
let LAST=null; const _run=R.runDrv; R.runDrv=function(){ LAST=_run.apply(R,arguments); return LAST; };
const rec=(name,res,rows)=>{ if(LAST&&LAST.respawnedAt!==null&&LAST.respawnedAt!==undefined&&rows) res.respawnedAtS=LAST.respawnedAt; results[name]=res; if(rows) tel[name]=rows; };
const M=(x)=>x/MPH;

// 1 standing start: 0-60/0-100/top (full throttle, straight; analog bit 64)
{ const {s}=R.newSim(); const row={}; let t60,t100,top=0; for(let n=0;n<40*HZ;n++){ s.step(64|(15<<7)|(15<<12)); const mph=s.u*MPH; if(!t60&&mph>=60) t60=n/HZ; if(!t100&&mph>=100) t100=n/HZ; top=Math.max(top,mph); }
  rec('01_standing_start',{zero60_s:t60,zero100_s:t100,topMph:top}); }

// 2-4: initiation comparison at 40/60/80 mph entry, 0.61 rad target. angle reached within 1.5 s, speed change
for(const [name,init] of [['02_power_over','power'],['03_clutch_substitute_liftoff','lift'],['04_handbrake','handbrake'],['04b_feint','feint']]){ const res={};
  for(const mph of [40,60,80]){ const u0=M(mph); const r=R.runDrv(drv({init,aT:0.61,vT:u0,vEntry:0}),4,null,{u0,x0:-62,dir:1}); const w=r.out.filter(x=>x.t>0.3&&x.t<2.0); const peak=Math.max(...w.map(x=>Math.abs(x.beta))); const last=r.out.filter(x=>x.t>3)[0];
    res[mph+'mph']={peakAngleDeg:peak*57.2958,angleAt3sDeg:Math.abs(last.beta)*57.2958,speedAt3sMph:last.mph,reached35deg:peak>0.61?1:0}; }
  if(init==='lift') res.note='the Sim has no clutch input (bits: THR BRK LEFT RIGHT HB RECOVER); a lift-off + stab is the nearest existing-input equivalent';
  rec(name,res); }

// 5-8 sustained drifts: 20/35/45/60 deg at 60 mph entry, handbrake initiation, window 1.2-8 s
for(const [name,aT] of [['05_sustain_20deg',0.349],['06_sustain_35deg',0.611],['07_sustain_45deg',0.785],['08_sustain_60deg',1.047]]){
  const r=R.runDrv(drv({aT,vT:26}),8,null,{u0:28,x0:-62,dir:1}); const st=R.stats(r.out,1.2,8,aT); const hold=firstEnd(r.out,aT);
  rec(name,Object.assign({targetDeg:aT*57.2958,holdSeconds:hold,speedLossPct:100*(28*MPH-r.out[r.out.length-1].mph)/(28*MPH)},st),r.out); }
function firstEnd(rows,aT){ let low=0; for(const x of rows){ if(x.t<=1.2) continue; if(Math.abs(x.beta)>1.75||x.mph<24) return x.t-1.2; low=Math.abs(x.beta)<0.15?low+1:0; if(low>=10) return x.t-1.2-0.5; } return rows[rows.length-1].t-1.2; }   // loss of drift = slide angle under 8.6 deg for 0.5 s

// 9/10 L<->R transition: hold 0.61 rad for 3 s one way, then retarget the other way
function trans(dir,name){ const r=R.runDrv(drv({dir,aT:0.61,vT:26}),9,(d,s,tm)=>{ if(tm>3.0&&d.dir===dir){ d.switchDir(-dir,0.61); } },{u0:28,x0:-62,dir:dir});
  const rows=r.out, s0=dir; let t1=null,t2=null,minA=9,peakR=0,minMph=1e9; for(const x of rows){ if(x.t<3) continue; const a=x.beta*s0; if(t1===null&&a<0.3) t1=x.t; if(t2===null&&a<-0.3) t2=x.t; if(t2===null||x.t<(t2+0.5)){ peakR=Math.max(peakR,Math.abs(x.r)); minMph=Math.min(minMph,x.mph); } }
  const after=R.stats(rows,(t2||9)+0.8,9,0.61*-dir); rec(name,{commandedAt:3.0,crossed30pctSeconds:t1&&t1-3,crossedOppositeSeconds:t2&&t2-3,peakYawRateDegS:peakR*57.2958,minMphDuringTransition:minMph,reHeldPctInBand:after&&after.pctInBand,mphAfter:after&&after.meanMph,spin:rows.some(x=>x.spinning)?1:0},rows); }
trans(1,'09_transition_R_to_L'); trans(-1,'10_transition_L_to_R');

// 11 linked: R-L-R-L, 2.5 s each
{ const r=R.runDrv(drv({dir:1,aT:0.61,vT:26}),13,(d,s,tm)=>{ const k=Math.floor((tm-0.3)/2.5); if(tm>2.9){ const want=(k%2===0)?1:-1; if(want!==d.dir) d.switchDir(want,0.61); } },{u0:28,x0:-62,dir:1});
  const mph=r.out.filter(x=>x.t>1).map(x=>x.mph); let lost=0; for(const x of r.out) if(x.t>3&&Math.abs(x.beta)<0.15) lost++;
  rec('11_linked_RLRL',{minMph:Math.min(...mph),endMph:mph[mph.length-1],momentumRetainedPct:100*mph[mph.length-1]/mph[0],pctTimeBelow9degSlide:100*lost/r.out.filter(x=>x.t>3).length,spin:r.out.some(x=>x.spinning)?1:0,seconds:13},r.out); }

// 12 high speed entry 90 mph / 13 low speed technical 29 mph
for(const [name,mph] of [['12_high_speed_entry_90mph',90],['13_low_speed_29mph',29]]){ const u0=M(mph); const r=R.runDrv(drv({aT:0.61,vT:u0-1}),7,null,{u0,x0:-62,dir:1}); rec(name,R.stats(r.out,1.2,7,0.61),r.out); }

// 14 throttle modulation: hold with steering loop active, then command angle 0.45 -> 0.70 -> 0.45 (throttle is the main angle lever)
{ const r=R.runDrv(drv({aT:0.45,vT:26}),12,(d,s,tm)=>{ d.setTarget(tm<4?0.45:tm<8?0.70:0.45); },{u0:28,x0:-62,dir:1});
  const seg=(a,b)=>R.stats(r.out,a,b,0.6); const t4=r.out.filter(x=>x.t>3.5&&x.t<4).map(x=>x.thr), t8=r.out.filter(x=>x.t>7.5&&x.t<8).map(x=>x.thr);
  rec('14_throttle_modulation',{seg_0p45_deg:seg(2.5,4).meanAngleDeg,seg_0p70_deg:seg(6.5,8).meanAngleDeg,seg_0p45again_deg:seg(10.5,12).meanAngleDeg,thrAt0p45:t4.reduce((a,b)=>a+b,0)/t4.length,thrAt0p70:t8.reduce((a,b)=>a+b,0)/t8.length,note:'angle commanded; driver moves throttle and wheel together'},r.out); }

// 15 countersteer: sustained 0.61 rad then a 0.3 s forced wheel-off disturbance is NOT injected (no state forcing); instead: driver releases the loop (hands-off steering centred) for 0.5 s, then recovers
{ const r=R.runDrv(drv({aT:0.61,vT:26}),9,(d,s,tm)=>{ d.g.ff=(tm>4&&tm<4.5)?0:G['0.61'].ff; d.g.kp=(tm>4&&tm<4.5)?0:G['0.61'].kp; d.g.kd=(tm>4&&tm<4.5)?0:G['0.61'].kd; },{u0:28,x0:-62,dir:1});
  const pk=Math.max(...r.out.filter(x=>x.t>4&&x.t<7).map(x=>Math.abs(x.beta))), rec2=r.out.filter(x=>x.t>7&&x.t<9); const st=R.stats(r.out,7,9,0.61);
  rec('15_countersteer_release_test',{peakAngleDeg:pk*57.2958,spin:r.out.some(x=>x.spinning)?1:0,regainedPctInBand:st.pctInBand,note:'wheel released to neutral for 0.5 s (a player letting go of the slide)'},r.out); }

// 16 spin recovery: entry with a large handbrake pull, then driver tries to catch it
{ const r=R.runDrv(drv({init:'handbrake',hbTime:0.9,aT:0.5,vT:26,initLen:1.2}),8,null,{u0:28,x0:-62,dir:1}); const pk=Math.max(...r.out.map(x=>Math.abs(x.beta))); const endA=Math.abs(r.out[r.out.length-1].beta);
  rec('16_spin_recovery',{peakAngleDeg:pk*57.2958,endAngleDeg:endA*57.2958,endMph:r.out[r.out.length-1].mph,spun:r.out.some(x=>x.spinning)?1:0,note:'long handbrake pull (0.9 s) then the normal catch loop'},r.out); }

// 17 grip recovery: hold 0.61 rad 4 s then target 0 (straighten and drive away)
{ const r=R.runDrv(drv({aT:0.61,vT:26}),9,(d,s,tm)=>{ if(tm>4) { d.setTarget(0.02); d.o.vT=26; } },{u0:28,x0:-62,dir:1}); const t=r.out.find(x=>x.t>4&&Math.abs(x.beta)<0.1);
  rec('17_grip_recovery',{secondsToBelow6deg:t?t.t-4:null,mphAt9s:r.out[r.out.length-1].mph,angleAt9sDeg:Math.abs(r.out[r.out.length-1].beta)*57.2958},r.out); }

// 18 (surfaces) see course.js: real courses carry t.surf; the flat rig has none.
fs.writeFileSync(path.join(OUT,'results.json'),JSON.stringify(results,null,1));
fs.writeFileSync(path.join(OUT,'telemetry.json'),JSON.stringify(tel));
console.log('hash(results)',crypto.createHash('md5').update(JSON.stringify(results)).digest('hex'),'hash(telemetry)',crypto.createHash('md5').update(JSON.stringify(tel)).digest('hex'));
for(const k in results) console.log(k.padEnd(34),JSON.stringify(results[k],(kk,v)=>typeof v==='number'?+v.toFixed(2):v).slice(0,330));
