const {C,K,run}=require('./lib.js');
const f2=(x)=>(x===undefined||x===null||isNaN(x))?'n/a':x.toFixed(2);
// proportional digital steering: duty-cycle of the arrow keys so the steering ramp behaves like feathered keys. dir +1 = RIGHT (positive steer)
const ph=(t)=>Math.floor(t*120)%8;
const steerTo=(e,t,K)=>{ // e>0 means want MORE positive steer (RIGHT); returns bits
  const duty=Math.min(1,Math.abs(e)/0.25)*8; if(ph(t)<Math.ceil(duty-1e-9)&&Math.abs(e)>0.02) return e>0?K.RIGHT:K.LEFT; return 0; };
// hold slide angle 'bt' (rad, + = car travelling toward its left? sign as in the tests): beta above target => steer RIGHT (countersteer)
const holdBeta=(bt,s,t,K)=>steerTo(((s.dBeta||0)-bt),t,K);
const summ=(o,a,b)=>{const q=o.filter(x=>x.t>=a&&x.t<=b);const m=(k)=>q.reduce((p,x)=>p+x[k],0)/q.length;return{beta:m('beta'),mph:m('mph'),r:m('r'),rpm:m('rpm'),n:q.length,maxB:Math.max(...q.map(x=>Math.abs(x.beta))),minB:Math.min(...q.map(x=>Math.abs(x.beta)))};};
const R={};
// ---- A. handbrake initiation at 60 mph, left, then hold 0.5 rad with throttle on
for(const spd of [11,17.9,26.8,35,49]){ // 25,40,60,78,110 mph
  const r=run((t,s,K)=>{ if(t<0.3) return K.THR; if(t<0.65) return K.THR|K.LEFT|K.HB; const thr=(s.u>8?K.THR:0); return thr|holdBeta(0.5,s,t,K);},10,{u:spd,every:6}); const o=r.out;
  const reach=o.find(q=>q.t>0.3&&q.beta>0.3); const pk=Math.max(...o.map(q=>q.beta)); const hold=summ(o,3,10);
  const lost=o.some(q=>q.t>1&&(q.u<0)); const spun=Math.abs(o[o.length-1].yaw-o[0].yaw)>Math.PI*1.5;
  console.log(`A hb-init ${(spd*2.237).toFixed(0)}mph: t->0.3rad ${reach?(reach.t-0.3).toFixed(2)+'s':'never'} | peak beta ${f2(pk)} | t3-10s mean beta ${f2(hold.beta)} (min ${f2(hold.minB)} max ${f2(hold.maxB)}) speed ${hold.mph.toFixed(0)}mph rpm ${hold.rpm.toFixed(0)} | reversed:${lost} | >1.5 rev: ${spun}`); }
// ---- B. power-over initiation, no handbrake: steer left hard at speed with throttle, rear breakaway?
for(const spd of [17.9,26.8,35,49]){ const r=run((t,s,K)=>{ if(t<0.4) return K.THR; return K.THR|K.LEFT; },6,{u:spd,every:6}); const o=r.out; const pk=Math.max(...o.map(q=>q.beta)); const wsp=Math.max(...o.map(q=>q.wspin)); const q1=o.find(q=>q.beta>0.3);
  console.log(`B power-over(no HB, THR+LEFT) ${(spd*2.237).toFixed(0)}mph: peak beta ${f2(pk)} | wheelspin peak ${(wsp*2.237).toFixed(0)}mph | reaches 0.3rad: ${q1?q1.t.toFixed(2)+'s':'never'} | final mph ${o[o.length-1].mph.toFixed(0)} | yaw rate end ${f2(o[o.length-1].r)} `); }
// ---- C. standing start donut: full left + throttle
{ const r=run((t,s,K)=>K.THR|K.LEFT,12,{every:12}); const o=r.out; const e=summ(o,6,12); const R_=e.mph/2.237/Math.max(0.05,Math.abs(e.r));
  console.log(`C standing donut: after 6-12s beta ${f2(e.beta)} speed ${e.mph.toFixed(0)}mph yaw ${f2(e.r)} rad/s radius ${R_.toFixed(1)} m rpm ${e.rpm.toFixed(0)}; beta timeline `+o.filter((q,i)=>i%2==0).slice(0,12).map(q=>q.beta.toFixed(2)).join(' ')); }
// ---- D. throttle modulation in a sustained drift (hold 0.5 rad with throttle duty x)
for(const duty of [1,0.7,0.5,0.3,0]){ const r=run((t,s,K)=>{ if(t<0.3) return K.THR; if(t<0.65) return K.THR|K.LEFT|K.HB; const thr=(ph(t*1.0)/8<duty && (Math.floor(t*10)%10)/10<duty)?K.THR:0; return thr|holdBeta(0.5,s,t,K);},10,{u:26.8,every:6}); const e=summ(r.out,5,10);
  console.log(`D throttle duty ${duty}: beta ${f2(e.beta)} (min ${f2(e.minB)}, max ${f2(e.maxB)}) speed ${e.mph.toFixed(0)}mph rpm ${e.rpm.toFixed(0)} reversed:${r.out.some(q=>q.t>1.5&&q.u<0)}`); }
// ---- E. transition: left drift (beta +0.5) then right (-0.5)
const trans=(sign,opt)=>{ const L=sign; // sign=+1: start left-drift, go right. mirror=-1 does it the other way
  const bits=(k)=>L>0?k:(k===K.LEFT?K.RIGHT:k===K.RIGHT?K.LEFT:k);
  return run((t,s,K)=>{ const mir=(b)=>{ if(L>0) return b; let o=b&~(K.LEFT|K.RIGHT); if(b&K.LEFT) o|=K.RIGHT; if(b&K.RIGHT) o|=K.LEFT; return o; };
    if(t<0.3) return K.THR; if(t<0.65) return mir(K.THR|K.LEFT|K.HB);
    const tb=t<3.5?0.5*L:-0.5*L; const b2=(s.dBeta||0)*L; const e=(b2-(tb*L));
    let b= (t<3.5||true)? (steerTo(e,t,K)):0; let o=(b===K.RIGHT?(L>0?K.RIGHT:K.LEFT):b===K.LEFT?(L>0?K.LEFT:K.RIGHT):0);
    let thr=(s.u>8?K.THR:0); if(opt&&opt.lift&&t>=3.5&&t<3.9) thr=0; if(opt&&opt.hb&&t>=3.5&&t<3.75) thr|=K.HB; return thr|o; },9,{u:26.8,every:3}); };
for(const [name,opt] of [['plain throttle-on',{}],['lift 0.4s',{lift:1}],['handbrake tap 0.25s',{hb:1}]]){ for(const L of [1,-1]){ const r=trans(L,opt),o=r.out.map(q=>({...q,b:q.beta*L})); const t0=3.5; const c0=o.find(q=>q.t>=t0&&q.b<=0); const c1=o.find(q=>q.t>=t0&&q.b<=-0.35); const pre=summ(o.map(q=>({...q,beta:q.b})),2.5,3.5);
  console.log(`E transition ${L>0?'L->R':'R->L'} [${name}]: pre-flip beta ${f2(pre.beta)} ${pre.mph.toFixed(0)}mph | cross zero in ${c0?(c0.t-t0).toFixed(2)+'s':'never'} | to -0.35 in ${c1?(c1.t-t0).toFixed(2)+'s':'never'} | min beta ${f2(Math.min(...o.filter(q=>q.t>t0).map(q=>q.b)))} | speed end ${o[o.length-1].mph.toFixed(0)}mph`); } }
// ---- F. mirror symmetry (exact): same script left vs mirrored right. report max |state difference| in mirrored frame
{ const scr=(L)=>run((t,s,K)=>{ const mir=(b)=>{ if(L>0) return b; let o=b&~(K.LEFT|K.RIGHT); if(b&K.LEFT) o|=K.RIGHT; if(b&K.RIGHT) o|=K.LEFT; return o; }; if(t<0.3) return K.THR; if(t<0.65) return mir(K.THR|K.LEFT|K.HB); if(t<2) return K.THR|mir(K.RIGHT*((Math.floor(t*10)%2)?1:0)); return K.THR|mir((Math.floor(t*6)%3)?K.RIGHT:K.LEFT);},8,{u:26.8,every:12});
  const a=scr(1).out,b=scr(-1).out; let dv=0,dr=0,du=0; a.forEach((q,i)=>{ du=Math.max(du,Math.abs(q.u-b[i].u)); dv=Math.max(dv,Math.abs(q.v+b[i].v)); dr=Math.max(dr,Math.abs(q.r+b[i].r)); });
  console.log(`F left/right mirror test: max |du| ${du.toFixed(3)} m/s, |dv| ${dv.toFixed(3)} m/s, |dr| ${dr.toFixed(3)} rad/s (0 = perfectly symmetric)`); }
// ---- G. spin recovery
for(const rec of ['hands off, throttle off','throttle on + countersteer','brake','hands off, throttle on']){ const r=run((t,s,K)=>{ if(t<0.2) return K.THR; if(t<1.1) return K.THR|K.LEFT|K.HB; let b=0; if(rec==='hands off, throttle off') b=0; else if(rec==='throttle on + countersteer') b=K.THR|steerTo(((s.dBeta||0)-0),t,K); else if(rec==='brake') b=K.BRK; else b=K.THR; return b; },12,{u:22.4,every:6}); const o=r.out; const tot=Math.abs(o[o.length-1].yaw-o[0].yaw)/(2*Math.PI);
  const rc=o.find(q=>q.t>1.2&&Math.abs(q.beta)<0.2&&Math.abs(q.r)<0.35&&q.u>3);
  console.log(`G spin from 50mph (HB+LEFT 0.9s) then ${rec}: total rotation ${tot.toFixed(2)} rev | stable (|beta|<0.2,|yaw|<0.35) at ${rc?(rc.t-1.1).toFixed(2)+'s after release':'never within 11s'} | end speed ${o[o.length-1].mph.toFixed(0)}mph`); }
// ---- H. front grip at depth: sustained 0.7 rad slide, front slip angle & usage
{ const r=run((t,s,K)=>{ if(t<0.3) return K.THR; if(t<0.65) return K.THR|K.LEFT|K.HB; return (s.u>8?K.THR:0)|holdBeta(0.7,s,t,K);},10,{u:26.8,every:6}); const o=r.out.filter(q=>q.t>4); const m=(f)=>o.reduce((p,q)=>p+f(q),0)/o.length;
  console.log(`H sustained 0.7 rad attempt: mean beta ${f2(m(q=>q.beta))} (range ${f2(Math.min(...o.map(q=>q.beta)))}..${f2(Math.max(...o.map(q=>q.beta)))}) speed ${m(q=>q.mph).toFixed(0)}mph | front wheel angle ${f2(m(q=>Math.abs(q.del)))} rad (lock 1.05) | front slip angle (fl) ${f2(m(q=>Math.abs(q.sa[0])))} vs peak 0.15 | front tyre use ${f2(m(q=>q.use[0]))} rear use ${f2(m(q=>q.use[2]))} | rear wheelspin ${(m(q=>q.wspin)*2.237).toFixed(0)}mph | lat g ${f2(m(q=>Math.abs(q.ay))/9.81)}`); }
// ---- I. surfaces: sustained 0.5 rad drift with per-wheel mu scale
for(const [nm,mu,wet] of [['dry tarmac',1,0],['wet (0.5)',1,0.5],['run-off grass/apron mu 0.6',0.6,0],['gravel 0.52',0.52,0],['kerb 0.9',0.9,0]]){ const r=run((t,s,K)=>{ s.dMuW=[mu,mu,mu,mu]; s.wet=wet; if(t<0.3) return K.THR; if(t<0.65) return K.THR|K.LEFT|K.HB; return (s.u>8?K.THR:0)|holdBeta(0.5,s,t,K);},10,{u:26.8,every:6}); const e=summ(r.out,4,10);
  console.log(`I surface ${nm}: beta ${f2(e.beta)} (${f2(e.minB)}..${f2(e.maxB)}) speed ${e.mph.toFixed(0)}mph yaw ${f2(e.r)}`); }
