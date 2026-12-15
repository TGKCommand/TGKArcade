'use strict';
// DSLOPE5 acceptance: central-difference ground slope. Compares one-sided (off) vs central (on) on the same core.
//  usage: CORE=core_drift2.js node slope_test.js [outfile]
const fs=require('fs'); const {C,K,flat,HZ,CD,DATE}=require('./lib.js');
const ORI={ '+z':{fx:0,fz:1}, '+x':{fx:1,fz:0}, '-x':{fx:-1,fz:0}, '-z':{fx:0,fz:-1} };
function rig(h,crown,on){ const t=flat(DATE),ds=C.DS; const p=t.rd2; if(!crown) t.rd2=null; for(let i=0;i<t.N;i++){ const d=(i-t.startIdx)*ds; t.X[i]=h.fx*d; t.Z[i]=h.fz*d; t.TX[i]=h.fx; t.TZ[i]=h.fz; } t.dslope5=!!on; t.checkpoints=[t.finishIdx]; return t; }
function run(h,crown,on,dir,secs,straight){ const t=rig(h,crown,on), s=new C.Sim(t); s.reset(); for(let n=0;n<CD;n++) s.step(0); const y0=s.yaw; let maxV=0,gxs=[];
  for(let n=0;n<secs*HZ;n++){ let b=K.THR; if(!straight&&n/HZ>0.5) b|=dir>0?K.RIGHT:K.LEFT; s.step(b); maxV=Math.max(maxV,Math.abs(s.v)); if(n%60===0) gxs.push(s.gx); } return {yaw:s.yaw-y0,v:s.v,maxAbsV:maxV,gx:s.gx,gz:s.gz}; }
const res={};
for(const on of [false,true]) for(const crown of [false,true]) for(const o in ORI){ const R=run(ORI[o],crown,on,1,1.5), L=run(ORI[o],crown,on,-1,1.5), S=run(ORI[o],crown,on,0,3,true);
  res[(on?'central':'one-sided')+'|'+(crown?'crowned':'symmetric flat')+'|'+o]={turnInDiffPct:+(100*(Math.abs(R.yaw)-Math.abs(L.yaw))/Math.abs(L.yaw)).toFixed(3),straightMaxAbsLateralVelMs:+S.maxAbsV.toExponential(2),straightGx:+S.gx.toFixed(4),straightGz:+S.gz.toFixed(4)}; }
console.log('mode|surface|road axis -> turn-in diff % (right vs left), straight-line max |v| m/s, gx at end');
for(const k in res) console.log(k.padEnd(36),JSON.stringify(res[k]));
if(process.argv[2]) fs.writeFileSync(process.argv[2],JSON.stringify(res,null,1));
