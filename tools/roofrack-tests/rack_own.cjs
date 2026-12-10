const { chromium } = require('playwright'); const fs=require('fs'), http=require('http');
const WT=process.env.WT||'hood_wt'; const PORT=8500+Math.floor(Math.random()*300);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync(process.env.INDEX||'/tmp/work/hood_wt/index.html'))});
srv.listen(PORT, async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:1000,height:640}}); pg.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
 await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'})); await pg.route(/fonts\.g|supabase/,r=>r.abort());
 await pg.addInitScript(()=>{window.__fleet2=true;window.__starterLive=true;});
 await pg.goto('http://localhost:'+PORT+'/index.html'); await pg.waitForTimeout(4500);
 await pg.evaluate(()=>document.getElementById('startBtn')&&document.getElementById('startBtn').click()); await pg.waitForTimeout(2500);
 const R=await pg.evaluate(async()=>{
  const T=window.__tgk,A=T.garageApi(),S=T.shopRef(),sc=T.sceneRef(); const out=[];
  const snap=(lbl)=>{let tree=0,rack=0;sc.traverse(o=>{if(o.name==='garageTree'&&o.visible)tree++;if(o.name==='garageRack')rack++;});const g=T.garageRef();out.push(lbl+' | acc.roofrack='+g.acc.roofrack+' rackacc='+g.acc.rackacc+' car='+g.car+' | sceneRack='+rack+' sceneTree='+tree+' trying='+S.isTrying('rackacc:tree'));};
  const w=(ms)=>new Promise(r=>setTimeout(r,ms));
  // not-owned scenario: everything is a try-on
  A.setCar('sentinel'); await w(1200);
  A.setAcc('roofrack','low'); await w(800); snap('1 rack low (try)');
  A.toggleRackAcc('tree'); await w(1200); snap('2 +tree (try-on)');
  A.refreshGarage(); A.enforceLocks(); await w(800); snap('3 after enforceLocks/refresh');
  A.pickCar('kestrel'); await w(1500); snap('4 switched to kestrel');
  A.pickCar('sentinel'); await w(1500); snap('5 back to sentinel');
  A.setAcc('wing','none'); await w(600); snap('6 change another accessory');
  // owned scenario: pretend server says all owned
  S.setState({coins:5000,owned:['roofrack:low','roofrack:sport','rackacc:tree','rackacc:antenna','rackacc:led']}); await w(500);
  A.enforceLocks(); await w(1200); snap('7 owned (server state arrives): tree on');
  A.saveGarage(); const saved=localStorage.getItem('tgk.garage'); out.push('saved='+(saved||'').slice(0,240));
  A.reloadFrom(saved); await w(1500); snap('8 reload from saved');
  A.pickCar('kestrel'); await w(1500); snap('9 kestrel owned tree');
  return out;});
 console.log(R.join('\n')); await b.close(); srv.close();});
