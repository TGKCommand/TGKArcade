const {C,K,run}=require('./lib.js');
const ph=(t)=>Math.floor(t*120)%8;
const steerTo=(e,t,K,gain)=>{ const duty=Math.min(1,Math.abs(e)/(gain||0.25))*8; if(ph(t)<Math.ceil(duty-1e-9)&&Math.abs(e)>0.015) return e>0?K.RIGHT:K.LEFT; return 0; };
let prev=0; 
function pd(bt,kd,gain){ let pb=0,pt=-1; return (s,t,K)=>{ const b=s.dBeta||0; const bd=pt<0?0:(b-pb)*120; pb=b; pt=t; return steerTo((b-bt)+kd*bd,t,K,gain); }; }
for(const tap of [0.08,0.12,0.18,0.25,0.35]) for(const spd of [17.9,26.8,35]) { for(const kd of [0,0.12,0.25]){
  const ctl=pd(0.5,kd,0.25); const r=run((t,s,K)=>{ if(t<0.3) return K.THR; if(t<0.3+tap) return K.THR|K.LEFT|K.HB; return (s.u>6?K.THR:0)|ctl(s,t,K);},10,{u:spd,every:6}); const o=r.out.filter(q=>q.t>0.3+tap);
  const pk=Math.max(...o.map(q=>q.beta)); const ok=o.filter(q=>q.t>3&&q.t<10); const inband=ok.filter(q=>Math.abs(q.beta-0.5)<0.15).length/ok.length; const rev=o.some(q=>q.u<-1);
  console.log(`tap ${tap}s ${(spd*2.237).toFixed(0)}mph kd ${kd}: peak beta ${pk.toFixed(2)} | in 0.35-0.65 band 3-10s: ${(inband*100).toFixed(0)}% | min speed ${Math.min(...ok.map(q=>q.mph)).toFixed(0)}mph end ${r.out[r.out.length-1].mph.toFixed(0)}mph | reversed ${rev}`); } }
