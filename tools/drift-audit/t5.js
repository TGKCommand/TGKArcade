const {C,K,run}=require('./lib.js');
const mirror=(b)=>{ let o=b&~(K.LEFT|K.RIGHT); if(b&K.LEFT) o|=K.RIGHT; if(b&K.RIGHT) o|=K.LEFT; return o; };
function sym(name,f,secs,u0){ const a=run((t,s,K)=>f(t,K),secs,{u:u0,every:6}).out, b=run((t,s,K)=>mirror(f(t,K)),secs,{u:u0,every:6}).out; let first=null,mx=0; a.forEach((q,i)=>{ const d=Math.max(Math.abs(q.u-b[i].u),Math.abs(q.v+b[i].v),Math.abs(q.r+b[i].r)*0.3); mx=Math.max(mx,d); if(first===null&&d>0.05) first=q.t; });
  console.log(`${name}: max mirrored-state difference ${mx.toExponential(2)} (m/s-ish); first exceeds 0.05 at ${first===null?'never':first.toFixed(2)+'s'}`); }
sym('gentle weave 60mph (no HB)',(t,K)=>K.THR|((Math.floor(t*0.8)%2)?K.LEFT:K.RIGHT),8,26.8);
sym('hard weave 60mph (THR, no HB)',(t,K)=>K.THR|((Math.floor(t*1.5)%2)?K.LEFT:K.RIGHT),8,26.8);
sym('HB tap 0.12s then hands off',(t,K)=>t<0.3?K.THR:t<0.42?K.THR|K.LEFT|K.HB:K.THR,3,26.8);
sym('brake + left',(t,K)=>t<0.3?K.THR:K.BRK|K.LEFT,3,35);
// raw HB kick with hands off: peak beta and yaw rate vs tap length
for(const tap of [0.05,0.10,0.15,0.25]) for(const spd of [17.9,26.8,40]){ const o=run((t,s,K)=>t<0.3?K.THR:t<0.3+tap?K.THR|K.LEFT|K.HB:K.THR,4,{u:spd,every:3}).out; const q=o.filter(x=>x.t>0.3);
  console.log(`HB tap ${tap}s steer LEFT during tap, then throttle hands-off @${(spd*2.237).toFixed(0)}mph: peak yaw ${Math.max(...q.map(x=>Math.abs(x.r))).toFixed(2)} rad/s | peak beta ${Math.max(...q.map(x=>Math.abs(x.beta))).toFixed(2)} | beta at +1.0s ${(q.find(x=>x.t>=1.3+tap-0.3)||{beta:NaN}).beta.toFixed(2)} | min speed ${Math.min(...q.map(x=>x.mph)).toFixed(0)}mph`); }
// HB straight (no steer)
{ const o=run((t,s,K)=>t<0.3?K.THR:t<0.5?K.THR|K.HB:K.THR,4,{u:26.8,every:6}).out; console.log('HB tap 0.2s straight, no steering, 60mph: peak |beta|',Math.max(...o.map(x=>Math.abs(x.beta))).toFixed(2),'peak yaw',Math.max(...o.map(x=>Math.abs(x.r))).toFixed(2)); }
