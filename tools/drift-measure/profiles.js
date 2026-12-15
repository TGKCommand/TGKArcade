// How much of the result is the human limits? 35 deg hold (case 06) across driver profiles and key vs analog input.
const fs=require('fs'),path=require('path'); const R=require('./rig.js'); const G=require('./gains.json')['0.61']; const out={};
for(const [name,opt] of [['pro_analog',{profile:'pro'}],['average_analog',{profile:'average'}],['novice_analog',{profile:'novice'}],['pro_keys',{profile:'pro',keys:true}],['average_keys',{profile:'average',keys:true}]]){
  const r=R.runDrv(Object.assign({dir:1,aT:0.611,vT:26,init:'handbrake',t0:0.3,gains:G,initLen:G.initLen,steerIn:G.steerIn,hbTime:G.hbTime},opt),8,null,{u0:28,x0:-62,dir:1}); const st=R.stats(r.out,1.2,8,0.611);
  out[name]={meanAngleDeg:st.meanAngleDeg,sdAngleDeg:st.sdAngleDeg,pctInBand:st.pctInBand,minMph:st.minMph,spin:st.spin,respawnedAtS:r.respawnedAt}; }
const D=process.argv[2]||path.join(__dirname,'results'); fs.mkdirSync(D,{recursive:true}); fs.writeFileSync(path.join(D,'profiles.json'),JSON.stringify(out,null,1)); for(const k in out) console.log(k.padEnd(16),JSON.stringify(out[k],(a,v)=>typeof v==='number'?+v.toFixed(1):v));
