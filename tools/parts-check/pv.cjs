// node pv.cjs <WT> <outdir> <car> <slot> : one tile per option of a part, close up
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const fs=require('fs'), http=require('http'); const [,,WT,OUT,CARS,SLOTS]=process.argv;
const HK="  window.__T = { get car() { return carObj; }, get state() { return state; }, camera: camera, scene: scene, renderer: renderer };\n  window.__tgk = { thumbDebug:";
const html=fs.readFileSync(WT+'/index.html','utf8').replace("  window.__tgk = { thumbDebug:",HK);
const srv=http.createServer((q,r)=>{r.end(html)}); fs.mkdirSync(OUT,{recursive:true});
srv.listen(0, async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const pg=await b.newPage({viewport:{width:500,height:320}}); pg.on('pageerror',e=>console.log('ERR',e.message));
 await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'})); await pg.route(/fonts\.g|supabase/,r=>r.abort());
 await pg.goto('http://localhost:'+srv.address().port+'/index.html?unlockall'); await pg.waitForTimeout(4000);
 for(const car of CARS.split(','))for(const slot of SLOTS.split(',')){
  const opts=await pg.evaluate(s=>Object.keys((TGKGarage.ACC||TGKGarage.ACC_ALL||{})[s].opts),slot); const T=[];
  for(const o of opts){ const d=await pg.evaluate(async([car,slot,o])=>{const T=__T,w=ms=>new Promise(r=>setTimeout(r,ms));const G=TGKGarage.defaults();G.car=car;G.acc[slot]=o;for(let k=0;k<8;k++){__tgk.fitTest(G,'#9aa0a8');await w(k?500:60);if(T.car.carId===car&&k)break}
    const c=T.car.group;c.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(T.car.body||c),z=bx.getSize(new THREE.Vector3()),V={grille:[[1.5,1.05,4.3],[.1,.55,1.7],26],louvres:[[1.6,2.7,-3.9],[0,1.05,-1.3],28],exhaust:[[1.5,.75,-4.6],[.1,.38,-2.0],26],towhooks:[[1.5,1.05,4.3],[.1,.45,1.7],26]}[slot];
    const cam=new THREE.PerspectiveCamera(V[2],1.6,.1,400);cam.position.copy(c.localToWorld(new THREE.Vector3(...V[0])));cam.lookAt(c.localToWorld(new THREE.Vector3(...V[1])));const R=T.renderer,sz=new THREE.Vector2();R.getSize(sz);const pr=R.getPixelRatio();R.setPixelRatio(1);R.setSize(560,350,false);R.render(T.scene,cam);const u=R.domElement.toDataURL('image/jpeg',.9);R.setPixelRatio(pr);R.setSize(sz.x,sz.y,false);return u},[car,slot,o]);
   const f=`${OUT}/${car}_${slot}_${o}.jpg`;fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));T.push([o,f]) }
  fs.writeFileSync(`${OUT}/${car}_${slot}.json`,JSON.stringify(T)); console.log(car,slot,opts.length) }
 await b.close(); srv.close();});
