// node rack_render.cjs car tag accJSON zc y [views]
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http');
const [car,tag,accS,zcS,yS,vS]=process.argv.slice(2); const acc=JSON.parse(accS), zc=+zcS, y=+yS, WT=process.env.WT||'hood_wt';
const PORT=8700+Math.floor(Math.random()*200);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync(process.env.INDEX||'/tmp/work/hood_wt/index.html'))});
srv.listen(PORT, async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:1000,height:640}}); pg.on('pageerror',e=>console.log('ERR',e.message));
 await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'})); await pg.route(/fonts\.g|supabase/,r=>r.abort());
 const a=Object.assign({},acc);
 await pg.addInitScript(([c,a])=>{window.__fleet2=true;window.__mood='day';window.__starterLive=true;localStorage.setItem('tgk.garage',JSON.stringify({v:1,car:c,decals:[],customs:[],acc:a}));},[car,a]);
 await pg.goto('http://localhost:'+PORT+'/index.html?unlockall'); await pg.waitForTimeout(4500); await pg.evaluate(()=>document.getElementById('startBtn').click()); await pg.waitForTimeout(3000);
 const V={q34:[[zc+2.6,2.4,y+1.0],[zc,0,y-0.1],34],front:[[zc+4,0,y+0.7],[zc,0,y-0.1],26],side:[[zc,3.6,y+0.3],[zc,0,y-0.15],28],q34r:[[zc-2.6,-2.4,y+1.0],[zc,0,y-0.1],34],rear:[[zc-4,0,y+0.7],[zc,0,y-0.1],26],topF:[[zc+1.2,0.4,y+2.2],[zc,0,y-0.2],34],topR:[[zc-1.2,-0.4,y+2.2],[zc,0,y-0.2],34],top:[[zc,0,y+3.4],[zc,0,y-0.1],24],feet:[[zc+0.2,1.3,y+0.55],[zc-0.1,0.5,y-0.15],22]};
 for(const k of (vS||'q34,front,side,q34r,rear,topF,topR,feet').split(',')){
  const d=await pg.evaluate(([c0,l0,fv])=>{const g=window.__tgk,s=g.simRef();const cm=g.camRef();cm.fov=fv;cm.updateProjectionMatrix();const f=[Math.sin(s.yaw),Math.cos(s.yaw)],r=[Math.cos(s.yaw),-Math.sin(s.yaw)];const P=(fw,rt,up)=>[s.x+f[0]*fw+r[0]*rt,s.y+up,s.z+f[1]*fw+r[1]*rt];return g.shot(P(...c0),P(...l0));},V[k]);
  fs.writeFileSync('/tmp/work/rack/'+tag+'_'+car+'_'+k+'.jpg',Buffer.from(d.split(',')[1],'base64'));}
 console.log(car,'done'); await b.close(); srv.close();});
