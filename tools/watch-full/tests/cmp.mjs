import {open} from './t.mjs';import fs from 'fs';
const {pg}=await open('',{init:()=>{localStorage.setItem('tgk.starterAck','1')},vp:{width:1000,height:700}});
await pg.waitForTimeout(6000);
const r=await pg.evaluate(async()=>{const R=window.__R(),T=window.__T,sg=R.sb().garage;const out=[];const v=(car,o)=>{const g=JSON.parse(JSON.stringify(sg));g.car=car;delete g.starter;Object.assign(g.acc,o);return g};
const tests=[['sentinel','#0b0c0e',sg],['vesper','#d01818',v('vesper',{roof:'xmas',wheels:'mesh',livery:'none',plate:'none'})]];const W=R.world.root,sc=new T.Scene();sc.background=new T.Color(0x9aa4aa);const hl=new T.HemisphereLight(0xffffff,0x667766,0.7),dl=new T.DirectionalLight(0xffffff,0.9);dl.position.set(4,8,6);sc.add(hl,dl);const gp=new T.Mesh(new T.PlaneGeometry(60,60).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x777a7c}));sc.add(gp);
const cam=new T.PerspectiveCamera(32,1000/700,.1,200);const imgs=[];
for(const [car,hex,g] of tests){const c=window.__cc(car,hex,g);W.remove(c.group);c.group.visible=true;c.beacon.visible=false;const run={car,hex,garage:g};const cw={packs:[]};const p={key:window.__wb.key(run),run,n:1,b:null};cw.packs.push(p);const t=performance.now();window.__wb.make(cw,p);out.push(car+' make '+(performance.now()-t).toFixed(0)+'ms '+(p.b?JSON.stringify(p.b.tri)+' sets '+p.b.sets.length:'FAILED '+window.__waBErr)+' '+(window.__waSErr||''));
sc.add(c.group);c.group.position.set(-4.2,0,0);c.group.rotation.y=.55;for(let l=0;l<3;l++){const L=p.lod[l];const m=new T.Matrix4().makeRotationY(.55);m.setPosition(-1.4+2.8*l,0,0);m.toArray(L.im.array,0);L.iA.array.fill(0);L.iC.array.fill(0);L.im.needsUpdate=L.iA.needsUpdate=L.iC.needsUpdate=true;L.ms.forEach(q=>{W.remove(q);sc.add(q);q.count=1;q.visible=true})}
for(const [px,py,pz] of [[1,3.2,15],[-2,4,-15]]){cam.position.set(px,py,pz);cam.lookAt(0,.6,0);const rt=R.renderer.getRenderTarget();R.renderer.setRenderTarget(null);R.renderer.info.reset();R.renderer.render(sc,cam);imgs.push(R.renderer.domElement.toDataURL('image/png'))}
sc.remove(c.group);p.lod.forEach(L=>L.ms.forEach(q=>sc.remove(q)))}
return {out,imgs}}).catch(e=>({out:[String(e.stack||e).slice(0,900)],imgs:[]}));
console.log(r.out.join('\n'));r.imgs.forEach((d,i)=>fs.writeFileSync('cmp'+i+'.png',Buffer.from(d.split(',')[1],'base64')));console.log(pg.errs);process.exit(0)
