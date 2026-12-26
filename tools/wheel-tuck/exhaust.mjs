import {open} from './t2.mjs';import fs from 'fs';const T=process.argv[2];
const {pg}=await open('',{vp:{width:900,height:640}});for(let i=0;i<150;i++){await pg.waitForTimeout(400);if(await pg.evaluate(()=>{try{return !!(__R().car&&__R().car.group)&&document.getElementById('loading').classList.contains('hidden')}catch(e){return false}}))break}await pg.waitForTimeout(5000);
await pg.evaluate(()=>{window.__full=true});const cars=(process.argv[3]||'vesper').split(','),cf=JSON.parse(process.argv[5]);
for(const car of cars)for(let k=0;k<cf.length;k++){const c=cf[k];const u=await pg.evaluate(async([car,c,cs])=>{const R=__R(),r=R.renderer,W=R.car.group;const acc=c;const id=car==='vesper'?'starter':car;
const o=await window.__cc(id,'#d8201a',{v:1,car:id,decals:[],customs:[],acc});TGKGarage.build(THREE,o,TGKGarage.sanitize({v:1,car:id,decals:[],customs:[],acc},()=>true),{bodyHex:0xd8201a});const g=o.group;g.position.copy(W.position);g.rotation.copy(W.rotation);(W.parent).add(g);W.visible=false;g.visible=true;g.updateMatrixWorld(true);
(o.frontPivots||[]).forEach(p=>p.rotation.y=cs);if(o.wfit){o.holders.forEach((h,i)=>o.wfit.at(h,i,cs,false,true));o.wfit.upd()}g.updateMatrixWorld(true);
const cam=new THREE.PerspectiveCamera(33,1.5,.1,500),out=[];const q=g.getWorldQuaternion(new THREE.Quaternion()),oo=g.getWorldPosition(new THREE.Vector3()),s=r.getSize(new THREE.Vector2()),pr=r.getPixelRatio();r.setPixelRatio(1);r.setSize(780,520,false);
for(const v of [[1.5,1.15,-4.6]]){const p=new THREE.Vector3(...v).applyQuaternion(q).add(oo),t=new THREE.Vector3(0,.5,-2.0).applyQuaternion(q).add(oo);cam.position.copy(p);cam.lookAt(t);cam.updateMatrixWorld(true);r.render(R.scene,cam);out.push(r.domElement.toDataURL('image/png'))}
r.setPixelRatio(pr);r.setSize(s.x,s.y,false);W.parent.remove(g);W.visible=true;return [out,o.wfit?[o.wfit.cut,o.wfit.room]:null,id]},[car,c,+(process.argv[4]||0.35)]);
u[0].forEach((d,j)=>fs.writeFileSync(`ex_${T}_${car}_${k}.png`,Buffer.from(d.split(',')[1],'base64')));console.log(T,car,JSON.stringify(c),u[2],JSON.stringify(u[1]))}
console.log(T,'done',JSON.stringify(pg.errs));process.exit(0)
