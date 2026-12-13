// Recovery AI (staff preview only): strongPilot vs t2Pilot after a departure, existing terrain and terrain2. Same stations, speeds and angles as drive2.
const D=require('./drive2.cjs'); const {T}=D; const sets=require('./drive2.json').sets; const res=[];
for(const st of sets) for(const v of [12,22,32]) for(const a of [6,12,20,30]) for(const trees of (process.env.TREES||'0,1').split(',').map(Number)){ const tb=trees?T.b1:T.b0, tn=trees?T.n1:T.n0;
  res.push({...st,v,a,trees, sp_base:D.run(tb,st.i,st.sg,v,a,'recover',null,'sp'), sp_t2:D.run(tn,st.i,st.sg,v,a,'recover',null,'sp'), rp_base:D.run(tb,st.i,st.sg,v,a,'recover',null,'t2'), rp_t2:D.run(tn,st.i,st.sg,v,a,'recover',null,'t2')}); }
require('fs').writeFileSync('ai.json',JSON.stringify(res));
const S=a=>a.slice().sort((x,y)=>x-y), med=a=>a.length?S(a)[Math.floor(a.length/2)]:null;
for(const trees of (process.env.TREES||'0,1').split(',').map(Number)) for(const kind of ['uphill','downhill']){ const rr=res.filter(r=>r.trees===trees&&r.kind===kind);
  const f=k=>`unfinished ${rr.filter(r=>!r[k].T).length}/${rr.length}, stuck ${rr.filter(r=>r[k].stuck).length}, rolled ${rr.filter(r=>r[k].rolled).length}, resets ${rr.reduce((x,r)=>x+r[k].resets,0)}, reversals ${rr.reduce((x,r)=>x+(r[k].tries||0),0)}`;
  console.log(`trees=${trees} ${kind}\n  strongPilot  existing: ${f('sp_base')}\n  strongPilot  terrain2: ${f('sp_t2')}\n  t2Pilot      existing: ${f('rp_base')}\n  t2Pilot      terrain2: ${f('rp_t2')}`);
  const worse=rr.filter(r=>r.sp_t2.T && (!r.rp_t2.T || r.rp_t2.T>r.sp_t2.T+0.5)).length, better=rr.filter(r=>(!r.sp_t2.T && r.rp_t2.T) || (r.sp_t2.T && r.rp_t2.T && r.rp_t2.T<r.sp_t2.T-0.5)).length, same=rr.filter(r=>JSON.stringify(r.sp_t2)===JSON.stringify({...r.rp_t2,tries:0})||(r.sp_t2.T===r.rp_t2.T)).length;
  console.log(`  t2Pilot vs strongPilot on terrain2: better ${better}, worse ${worse}, identical/same time ${same}`); }
