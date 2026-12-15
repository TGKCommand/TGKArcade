'use strict';
// Real generated drift courses (crown, kerbs, t.surf patches, collisions all ON). Player-visible inputs only:
// where the car is on the road, the road ahead (a preview), speed, slide angle. Never writes to the Sim.
const fs=require('fs'), path=require('path'); const R=require('./rig.js'); const {C,K,HZ,MPH}=R; const G=require('./gains.json');
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
function roadAhead(t,idx,dist){ const j=Math.min(t.N-2,idx+Math.max(1,Math.round(dist/C.DS))); return j; }
function headDiff(t,i,j){ return Math.atan2(t.TX[i]*t.TZ[j]-t.TZ[i]*t.TX[j], t.TX[i]*t.TX[j]+t.TZ[i]*t.TZ[j]); }   // road heading change i->j, + = right turn (matches yaw +)
function runCourse(date,mode,secs){ const t=C.generateTrack(date,{drift:1}); for(const f of (process.env.FLAGS||'').split(',').filter(Boolean)) t[f]=true; const s=new C.Sim(t); s.reset(); for(let n=0;n<C.COUNTDOWN_TICKS;n++) s.step(0);
  const d=new R.Driver(C,{dir:1,aT:0.5,vT:22,init:'none',t0:-1,gains:G['0.61'],profile:'pro'}); d._done=true; d.o.init='none';
  const rows=[]; let drifting=0,steerOut=0,thrOut=0,hbT=0,off=0,maxIdx=s.idx,rec=0,tPrev=0;
  for(let n=0;n<secs*HZ;n++){ const tm=n/HZ, sp=Math.hypot(s.u,s.v), idx=s.idx;
    const jL=roadAhead(t,idx,Math.max(10,sp*0.7)), jF=roadAhead(t,idx,Math.max(25,sp*1.6)); const turnL=headDiff(t,idx,jL), turnF=headDiff(t,idx,jF);
    const yawRoad=Math.atan2(t.TX[idx],t.TZ[idx]); let he=Math.atan2(Math.sin(yawRoad-s.yaw),Math.cos(yawRoad-s.yaw));   // road heading minus car heading
    const hL=Math.atan2(t.TX[jL],t.TZ[jL]); let heL=Math.atan2(Math.sin(hL-s.yaw),Math.cos(hL-s.yaw)); const lat=s.lat||0;
    let bits;
    if(mode==='grip'){ const vT=clamp(30/(1+8*Math.abs(turnF)),10,30); let st=clamp(1.6*heL-0.05*lat,-1,1); let th=clamp(0.5+0.12*(vT-sp),0,1), br=sp>vT+5?clamp(0.1*(sp-vT-5),0,1):0; if(br>0) th=0;
      steerOut+=clamp(st-steerOut,-4/HZ,4/HZ); thrOut+=clamp(th-thrOut,-8/HZ,8/HZ);
      bits=64|(clamp(Math.round((steerOut+1)*15),0,30)<<7)|(clamp(Math.round(thrOut*15),0,15)<<12)|(clamp(Math.round(br*15),0,15)<<16); }
    else { // drift attempt: in a corner use the slide-hold loop aimed at the corner's direction; on straights pursue the road
      const corner=Math.abs(turnF)>0.30&&sp>13; if(corner){ const dir=turnF>0?1:-1; if(dir!==d.dir) d.switchDir(dir); d.aT=clamp(0.35+0.5*Math.abs(turnF),0.35,0.75)*1; d.o.vT=clamp(24-8*Math.abs(turnF),14,24);
        const a=dir*Math.atan2(-s.v,Math.max(Math.abs(s.u),1)); const needInit=a<0.12&&(tm-hbT)>1.2; if(needInit){ hbT=tm; d.o.init='handbrake'; d.o.t0=d.t+0.0; d.o.hbTime=0.25; d.o.initLen=0.5; d.o.steerIn=0.35; d._done=false; }
        bits=d.step(s); drifting=1; }
      else { d.buf.length=0; drifting=0; const vT=clamp(28/(1+8*Math.abs(turnF)),12,28); let st=clamp(1.6*heL-0.05*lat,-1,1); let th=clamp(0.5+0.12*(vT-sp),0,1), br=sp>vT+5?clamp(0.1*(sp-vT-5),0,1):0; if(br>0) th=0;
        steerOut+=clamp(st-steerOut,-4/HZ,4/HZ); thrOut+=clamp(th-thrOut,-8/HZ,8/HZ); d.steerOut=steerOut; d.thrOut=thrOut;
        bits=64|(clamp(Math.round((steerOut+1)*15),0,30)<<7)|(clamp(Math.round(thrOut*15),0,15)<<12)|(clamp(Math.round(br*15),0,15)<<16); } }
    s.step(bits); if(mode==='grip'){ const dg=Math.abs(s.gx-(runCourse._pg||0)); runCourse._maxDg=Math.max(runCourse._maxDg||0,dg); runCourse._pg=s.gx; runCourse._maxZ=Math.max(runCourse._maxZ||0,Math.abs(s.sZ||0)); } maxIdx=Math.max(maxIdx,s.idx); if(s.phase==='finished'){ rows.push({t:tm}); break; } if(n%6===0) rows.push(R.sample(s,d,tm)); }
  const fin=s.phase==='finished'; const dr=rows.filter(x=>x.drift).length/Math.max(1,rows.length);
  return {date,mode,finished:fin,progressPct:100*(maxIdx-t.startIdx)/(t.finishIdx-t.startIdx),recoveries:s.recoveries,crashes:s.crashes||0,rolled:!!s.rolled,driftScore:Math.round(s.dScore||0),pctTimeDrifting:+(100*dr).toFixed(1),seconds:rows.length?rows[rows.length-1].t:0,hasSurf:!!t.surf,maxGxJumpPerTick:+(runCourse._maxDg||0).toFixed(4),maxBodyHeaveM:+(runCourse._maxZ||0).toFixed(4),roadProfile:t.rd2&&t.rd2.pr&&t.rd2.pr.name||'none'}; }
const dates=['2026-12-15','2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-20'];
const res=[]; for(const date of dates) for(const mode of (process.env.MODES||'grip,drift').split(',')){ try{ res.push(runCourse(date,mode,150)); }catch(e){ res.push({date,mode,error:String(e).slice(0,80)}); } }
const OUT=process.argv[2]||path.join(__dirname,'out'); fs.mkdirSync(OUT,{recursive:true}); fs.writeFileSync(path.join(OUT,'course.json'),JSON.stringify(res,null,1));
for(const r of res) console.log(JSON.stringify(r));
