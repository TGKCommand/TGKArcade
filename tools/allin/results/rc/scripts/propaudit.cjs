const { chromium } = require('playwright'); const fs=require('fs'), http=require('http'); const PORT=9200+Math.floor(Math.random()*500);
const F=process.env.F||'/tmp/work/road/staff-rc1.html', Q=process.env.Q||'high', MODE=process.env.MODE||'real', OUT=process.env.OUT||'/tmp/work/road/audit';
const DATES=(process.env.DATES||'2026-12-08,2026-12-09,2026-12-10,2026-12-11,2026-12-12,2026-12-13,2026-12-14,2026-12-15,2026-12-16,2026-12-17').split(',');
fs.mkdirSync(OUT,{recursive:true});
const srv=http.createServer((q,r)=>{ if(q.url.startsWith('/index.html')) return r.end(fs.readFileSync(F)); r.statusCode=404; r.end(); });
srv.listen(PORT,async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}); const all=[];
 for(const D of DATES){ const pg=await b.newPage({viewport:{width:480,height:270}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript((q)=>{ localStorage.setItem('tgk.starterAck','1'); localStorage.setItem('tgk.quality',q); },Q);
 await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort()); await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
 await pg.goto('http://localhost:'+PORT+'/index.html?unlockall&d='+D,{timeout:90000}); await pg.waitForTimeout(3500);
 await pg.evaluate((m)=>new Promise(r=>window.__tgkPrevMode(m,()=>r(1))),MODE); await pg.waitForTimeout(2500);
 const r=await pg.evaluate(()=>{ const T=window.THREE, g=window.__tgk, sc=g.sceneRef(), t=g.track(); sc.updateMatrixWorld(true);
  const car=(g.carRef()||{}).group; const inCar=o=>{ let p=o; while(p){ if(p===car) return true; p=p.parent; } return false; };
  const T0=t.terrain; let grid=null; const ground=[]; const props=[];
  sc.traverse(o=>{ if(!o.isMesh||inCar(o)||!o.visible) return; const nm=o.name||''; if(/contactShade|suspension/.test(nm)) return;
    const pc=o.geometry&&o.geometry.attributes.position?o.geometry.attributes.position.count:0;
    if(!o.isInstancedMesh&&T0&&pc===T0.nx*T0.nz){ grid=o; return; }
    if(/t2Strip|road|kerb|cliffSkirt/.test(nm)||(o.userData&&o.userData.road2)) { ground.push(o); return; }
    if(o.isInstancedMesh) props.push(o); });
  let tm=null, tmc=0; sc.traverse(o=>{ if(o.isMesh&&!o.isInstancedMesh&&!inCar(o)&&o.geometry.index&&o.geometry.index.count>tmc&&!/kerb|t2Strip/.test(o.name||'')){ tmc=o.geometry.index.count; tm=o; } }); if(tm) ground.push(tm);
  sc.traverse(o=>{ if(o.isMesh&&!o.isInstancedMesh&&o.userData&&o.userData.road2&&ground.indexOf(o)<0) ground.push(o); });
  sc.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh||inCar(o)||ground.indexOf(o)>=0) return; const ud=o.userData||{}; if(ud.cell||ud.baked||/hazard|gate|water|pond|sky/i.test(o.name||'')) return; const g2=o.geometry; if(!g2.boundingBox) g2.computeBoundingBox(); const sz=new T.Vector3(); g2.boundingBox.getSize(sz); if(g2.attributes.position.count>1000&&sz.y<0.25*Math.max(sz.x,sz.z)) ground.push(o); });
  const GP=grid?grid.geometry.attributes.position.array:null, gm=grid?grid.matrixWorld:null;
  const gridH=(x,z)=>{ if(!GP) return -1e9; // grid is in root space (mirrored x): world x = -local x
    const lx=-x, i=(lx-T0.x0)/T0.cell, j=(z-T0.z0)/T0.cell, i0=Math.floor(i), j0=Math.floor(j); if(i0<0||j0<0||i0>=T0.nx-1||j0>=T0.nz-1) return -1e9; const fx=i-i0, fz=j-j0, h=(a,b)=>GP[((j0+b)*T0.nx+(i0+a))*3+1]; return h(0,0)*(1-fx)*(1-fz)+h(1,0)*fx*(1-fz)+h(0,1)*(1-fx)*fz+h(1,1)*fx*fz; };
  const rc=new T.Raycaster(); const down=new T.Vector3(0,-1,0);
  const gAt=(x,z,y0)=>{ let best=-1e9; rc.set(new T.Vector3(x,y0+60,z),down); const h=rc.intersectObjects(ground,false); if(h.length&&h[0].point.y>best) best=h[0].point.y; return best; };
  const m4=new T.Matrix4(), v=new T.Vector3(); const tops=[]; for(const im of props){ const geo=im.geometry; if(!geo.boundingBox) geo.computeBoundingBox(); const bb=geo.boundingBox; for(let k=0;k<im.count;k++){ im.getMatrixAt(k,m4); m4.premultiply(im.matrixWorld); v.set((bb.min.x+bb.max.x)/2,bb.max.y,(bb.min.z+bb.max.z)/2).applyMatrix4(m4); const ty=v.y; v.set((bb.min.x+bb.max.x)/2,bb.min.y,(bb.min.z+bb.max.z)/2).applyMatrix4(m4); tops.push([v.x,ty,v.z,v.y]); } } const stacked=(x,y,z)=>tops.some(q=>Math.abs(q[0]-x)<0.6&&Math.abs(q[2]-z)<0.6&&q[1]>y-0.35&&q[3]<y-0.05); const res={floating:0,buried:0,checked:0,ex:[]}; const byMesh={};
  for(const im of props){ const geo=im.geometry; if(!geo.boundingBox) geo.computeBoundingBox(); const bb=geo.boundingBox; const H=bb.max.y-bb.min.y; if(H<0.08) continue;
    const key=(im.name||'anon')+':'+geo.attributes.position.count+':'+(im.material&&im.material.color?im.material.color.getHexString():'');
    for(let k=0;k<im.count;k++){ im.getMatrixAt(k,m4); m4.premultiply(im.matrixWorld);
      const pts=[[ (bb.min.x+bb.max.x)/2, bb.min.y,(bb.min.z+bb.max.z)/2]]; const sx=(bb.max.x-bb.min.x)*0.35, sz=(bb.max.z-bb.min.z)*0.35, cx=(bb.min.x+bb.max.x)/2, cz=(bb.min.z+bb.max.z)/2; pts.push([cx-sx,bb.min.y,cz-sz],[cx+sx,bb.min.y,cz-sz],[cx-sx,bb.min.y,cz+sz],[cx+sx,bb.min.y,cz+sz]);
      let minGap=1e9, maxG=-1e9, minG=1e9, wy=0, wx=0, wz=0, topY; v.set(cx,bb.max.y,cz).applyMatrix4(m4); topY=v.y;
      for(const p of pts){ v.set(p[0],p[1],p[2]).applyMatrix4(m4); const gy=gAt(v.x,v.z,v.y); if(gy<-1e8) continue; minGap=Math.min(minGap,v.y-gy); maxG=Math.max(maxG,gy); minG=Math.min(minG,gy); wx=v.x; wz=v.z; wy=v.y; }
      if(minGap>1e8) continue; res.checked++; v.set(0,H,0).applyMatrix4(m4); const sc2=new T.Vector3(); m4.decompose(new T.Vector3(),new T.Quaternion(),sc2); const Hw=H*Math.abs(sc2.y);
      v.set(cx,bb.min.y,cz).applyMatrix4(m4); const fl=minGap>Math.max(0.15,0.12*Hw)&&!stacked(v.x,v.y,v.z), bu=topY<minG-0.05;
      if(fl||bu){ fl?res.floating++:res.buried++; byMesh[key]=byMesh[key]||{fl:0,bu:0,n:im.count}; fl?byMesh[key].fl++:byMesh[key].bu++; if(res.ex.length<400) res.ex.push({key,fl,gap:+minGap.toFixed(2),Hw:+Hw.toFixed(2),x:+wx.toFixed(1),z:+wz.toFixed(1),y:+wy.toFixed(1),lat:+window.TGKCore.groundAt(t,wx,wz,0,{}).lat.toFixed(1)}); } } }
  return {tm:tm?[tm.name,tm.geometry.index.count,tm.visible]:null,look:t.look,props:props.length,ground:ground.length,grid:!!grid,...res,byMesh}; });
 r.errs=errs.slice(0,2); r.d=D; all.push(r); console.log(D,r.look,'checked',r.checked,'floating',r.floating,'buried',r.buried,'ground',r.ground,'tm',JSON.stringify(r.tm), JSON.stringify(Object.entries(r.byMesh).sort((a,b)=>(b[1].fl+b[1].bu)-(a[1].fl+a[1].bu)).slice(0,6))); await pg.close(); }
 fs.writeFileSync(OUT+'/audit_'+MODE+'_'+Q+'.json',JSON.stringify(all)); await b.close(); srv.close(); });
