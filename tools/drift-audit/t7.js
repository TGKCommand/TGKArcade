const {C}=require('./lib.js'); const I=C.internals, D0=I.DRIFT.CAR, step=I.DRIFT.step, init=I.DRIFT.init;
const cfg=Object.freeze(Object.assign({},D0,{tcSlip:0.18,pwr:1.10,gearHold:1}));
function go(sg,secs){ const s={dCfg:cfg}; let u=26.8,v=0,r=0; init(s,u); const out=[]; for(let n=0;n<secs*120;n++){ step(s,u,v,r,sg*1.0,1,0,0,1,0,0,0,1/120,false); u=s.dU;v=s.dV;r=s.dR; if(n%24===23) out.push([u,v,r,s.dw[2],s.dw[3],s.sPh,s.dFz.join(',')]); } return out; }
const a=go(1,1.2),b=go(-1,1.2);
a.forEach((q,i)=>console.log('R steer: u',q[0].toFixed(3),'v',q[1].toFixed(3),'r',q[2].toFixed(3),'roll',q[5].toFixed(4),'| L steer: u',b[i][0].toFixed(3),'v',b[i][1].toFixed(3),'r',b[i][2].toFixed(3),'roll',b[i][5].toFixed(4)));
console.log('wheel speeds rear (R steer):',a[4][3].toFixed(2),a[4][4].toFixed(2),' (L steer):',b[4][3].toFixed(2),b[4][4].toFixed(2));
console.log('loads R steer',a[4][6],' L steer',b[4][6]);
