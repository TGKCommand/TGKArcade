// node export.mjs <folder with Jon's GLB files> <out folder>: his Tripo models (racer, helmet, shifter with handbrake, wheel, seat), about 2.5 million triangles each, cut down for the game.
// Needs meshoptimizer and sharp. Writes set.bin (one file: header + arrays) and the pictures.
import {MeshoptDecoder as D,MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';await D.ready;await S.ready;const [,,IN,OUT]=process.argv;
const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
async function load(f){const b=fs.readFileSync(IN+'/'+f),jl=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+jl)),bin=b.subarray(20+jl+8);
 const view=i=>{const v=j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;if(!e)return{d:bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),s:v.byteStride};const o=new Uint8Array(e.count*e.byteStride);D.decodeGltfBuffer(o,e.count,e.byteStride,bin.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),e.mode,e.filter);return{d:Buffer.from(o.buffer),s:e.byteStride}};
 const acc=(i,c)=>{const a=j.accessors[i],v=view(a.bufferView),T={5126:[4,'readFloatLE',1],5123:[2,'readUInt16LE',65535],5122:[2,'readInt16LE',32767],5121:[1,'readUInt8',255],5120:[1,'readInt8',127]}[a.componentType],st=v.s||T[0]*c,o=new Float32Array(a.count*c);for(let k=0;k<a.count;k++)for(let q=0;q<c;q++){let x=v.d[T[1]]((a.byteOffset||0)+k*st+q*T[0]);if(a.normalized)x/=T[2];o[k*c+q]=x}return o};
 const p=j.meshes[0].primitives[0],P=acc(p.attributes.POSITION,3),N=acc(p.attributes.NORMAL,3),U=acc(p.attributes.TEXCOORD_0,2),ia=j.accessors[p.indices],iv=view(ia.bufferView),I=new Uint32Array(ia.count);for(let k=0;k<ia.count;k++)I[k]=ia.componentType===5125?iv.d.readUInt32LE((ia.byteOffset||0)+k*4):iv.d.readUInt16LE((ia.byteOffset||0)+k*2);
 const m=j.materials[0],im=x=>{const t=j.textures[x.index],q=j.images[t.source??Object.values(t.extensions)[0].source];return view(q.bufferView).d};return{P,N,U,I,c:im(m.pbrMetallicRoughness.baseColorTexture),n:im(m.normalTexture),o:im(m.pbrMetallicRoughness.metallicRoughnessTexture)}}
// turn: [x,y,z] -> the game's: x his right, y up, z ahead (the car is drawn mirrored, so this frame is left-handed on purpose: triangles are turned round)
function frame(M,f){for(const A of[M.P,M.N])for(let k=0;k<A.length;k+=3){const q=f(A[k],A[k+1],A[k+2]);A[k]=q[0];A[k+1]=q[1];A[k+2]=q[2]}}
const face=(x,y,z)=>[z,y,x];   // his front was +x; (x,y,z)->(-z,y,x) is the turn, and x is mirrored
function cut(M,keep,tris,err){const{P,I}=M,K=[];for(let k=0;k<I.length;k+=3){const c=[0,1,2].map(q=>(P[I[k]*3+q]+P[I[k+1]*3+q]+P[I[k+2]*3+q])/3);if(keep(...c))K.push(I[k],I[k+2],I[k+1])}
 const nv=P.length/3,at=new Float32Array(nv*5);for(let k=0;k<nv;k++){at.set([M.N[k*3],M.N[k*3+1],M.N[k*3+2],M.U[k*2],M.U[k*2+1]],k*5)}
 const[R,e]=S.simplifyWithAttributes(new Uint32Array(K),P,3,at,5,[.3,.3,.3,1.5,1.5],null,tris*3,err,['Prune']),mp=new Map(),p=[],n=[],u=[],i=[];R.forEach(v=>{let q=mp.get(v);if(q===undefined){q=mp.size;mp.set(v,q);p.push(P[v*3],P[v*3+1],P[v*3+2]);n.push(M.N[v*3],M.N[v*3+1],M.N[v*3+2]);u.push(M.U[v*2],M.U[v*2+1])}i.push(q)});console.log('  ',K.length/3|0,'->',R.length/3,'error',e.toFixed(4));return{p,n,u,i}}
const head={parts:{}},bufs=[];let off=0;const put=(a)=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=off;bufs.push(b);off+=b.length;const pad=(4-off%4)%4;if(pad){bufs.push(Buffer.alloc(pad));off+=pad}return[o,a.length]};
function part(name,g,x){const nv=g.p.length/3,lo=[9,9,9],hi=[-9,-9,-9];g.p.forEach((v,k)=>{lo[k%3]=Math.min(lo[k%3],v);hi[k%3]=Math.max(hi[k%3],v)});const q=new Uint16Array(nv*4);for(let k=0;k<nv;k++)for(let a=0;a<3;a++)q[k*4+a]=Math.round((g.p[k*3+a]-lo[a])/(hi[a]-lo[a]||1)*65535);
 head.parts[name]={lo,hi,p:put(q),n:put(Int8Array.from({length:nv*4},(_,k)=>k%4<3?Math.round(Math.max(-1,Math.min(1,g.n[(k>>2)*3+k%4]))*127):0)),u:put(Uint16Array.from(g.u,v=>Math.round(Math.max(0,Math.min(1,v))*65535))),i:put(Uint16Array.from(g.i)),...(x||{})};if(nv>65535)throw'too many points'}
const pic=async(b,n,s,q)=>{await sharp(b).resize(s,s,{kernel:'lanczos3'}).jpeg({quality:q,chromaSubsampling:n.endsWith('n')?'4:4:4':'4:2:0',mozjpeg:true}).toFile(OUT+'/'+n+'.jpg')};
/* roughness and metal as they are in the picture, read at each point: no third picture to keep in memory */
async function rough(M,g){const{data,info}=await sharp(M.o).resize(512,512).raw().toBuffer({resolveWithObject:true}),a=new Uint8Array(g.p.length/3*4);for(let k=0;k<a.length/4;k++){const x=Math.min(511,g.u[k*2]*512|0),y=Math.min(511,g.u[k*2+1]*512|0),o=(y*512+x)*info.channels;a[k*4]=data[o+1];a[k*4+1]=data[o+2]}return a}
const F=Object.fromEntries(fs.readdirSync(IN).map(f=>[/racer/.test(f)?'racer':/helm/.test(f)?'helmet':/shifter/.test(f)?'shifter':/steering/.test(f)?'wheel':/seat/.test(f)?'seat':/mirror/.test(f)?'mirror':'-',f]));
{/* THE RACER, arms out. 1.80 m. Head above the collar and the hands go: the helmet and the jointed gloves take their place */
 console.log('racer');const M=await load(F.racer);frame(M,(x,y,z)=>{const q=face(x,y,z);return q});for(let k=0;k<M.P.length;k+=3){M.P[k]*=1.836;M.P[k+1]=(M.P[k+1]+.4905)*1.836;M.P[k+2]*=1.836}
 /* the gauntlet narrows to the wrist of the jointed glove */for(let k=0;k<M.P.length;k+=3){const a=Math.abs(M.P[k]);if(a>.56&&M.P[k+1]>1.2){const f=1-.36*sm((a-.585)/.10),cy=1.362-.017*(a-.46)/.24-.004,cz=-.045;M.P[k+1]=cy+(M.P[k+1]-cy)*f;M.P[k+2]=cz+(M.P[k+2]-cz)*f}}
 const g=cut(M,(x,y,z)=>(y<1.525||(y<1.60&&z<.045-(y-1.525)*.5))&&Math.abs(x)<.706,20000,.004),nv=g.p.length/3,si=new Uint8Array(nv*4),sw=new Uint8Array(nv*4),ex=await rough(M,g);
 /* bones: 0 hips 1 chest 2 head 3 left upper arm 4 left forearm 5 right upper arm 6 right forearm 7,8 left shin, foot 9,10 right shin, foot 11,12 left, right thigh. Left is minus x */
 for(let v=0;v<nv;v++){const x=g.p[v*3],y=g.p[v*3+1],z=g.p[v*3+2],s=x<0?0:1,ax=Math.abs(x),w={},ad=(b,q)=>{if(q>.002)w[b]=(w[b]||0)+q};
  if(y>1.2&&ax>.10){const a=sm((ax-.115)/.115)*sm((y-1.235)/.07),e=sm((ax-.405)/.11);ad(1,1-a);ad(3+s*2,a*(1-e));ad(4+s*2,a*e)}
  else if(y>.93){const h=sm((y-1.535)/.05),c=sm((y-.93)/.16);ad(2,h);ad(1,(1-h)*c);ad(0,(1-h)*(1-c))}
  else{const t=sm((.985-y)/.125),R=sm((x+.022)/.044),k=sm((.565-y)/.13),f=sm((.150-y)/.06);ad(0,1-t);for(const q of[0,1]){const r=t*(q?R:1-R);ad(11+q,r*(1-k));ad(7+q*2,r*k*(1-f));ad(8+q*2,r*k*f)}}
  const L=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4),T=L.reduce((a,b)=>a+b[1],0);let left=255;L.forEach(([b,q],k)=>{si[v*4+k]=+b;const r=k===L.length-1?left:Math.round(q/T*255);sw[v*4+k]=Math.max(0,Math.min(left,r));left-=sw[v*4+k]});
  /* ex: roughness, metal, -, and what is painted black: the boots (their stripe looks like a shoe maker's) and the neck under the helmet */
  ex[v*4+2]=0;ex[v*4+3]=y<.155||(y>1.545&&ax<.09)?255:0}
 part('racer',g,{si:put(si),sw:put(sw),ex:put(ex)});await pic(M.c,'racer-c',2048,82);await pic(M.n,'racer-n',1024,84)}
{console.log('helmet');const M=await load(F.helmet);frame(M,face);const g=cut(M,()=>true,8000,.02);part('helmet',g,{ex:put(await rough(M,g))});await pic(M.c,'helmet-c',512,84);await pic(M.n,'helmet-n',512,86)}
{console.log('seat');const M=await load(F.seat);frame(M,face);const g=cut(M,()=>true,9000,.02);part('seat',g,{ex:put(await rough(M,g))});await pic(M.c,'seat-c',1024,82);await pic(M.n,'seat-n',512,84)}
{/* the inside mirror; glass: [left, bottom, right, top, depth] of its painted glass, which the game's live picture covers */
 console.log('mirror');const M=await load(F.mirror);frame(M,(x,y,z)=>[-z,y,-x]);const g=cut(M,()=>true,5000,.01),z=[];for(let k=0;k<M.P.length;k+=3)if(M.N[k+2]<-.97&&M.P[k+1]>-.2&&M.P[k+1]<-.04&&Math.abs(M.P[k])<.4)z.push(M.P[k+2]);z.sort((a,b)=>a-b);const G=[-.467,-.223,.467,-.017,z[z.length>>1]];console.log(G);part('mirror',g,{glass:G,ex:put(await rough(M,g))});await pic(M.c,'mirror-c',512,84);await pic(M.n,'mirror-n',512,84)}
{/* the shifter file: a ball lever ahead and a handbrake behind it, each with its base */
 console.log('levers');const M=await load(F.shifter);frame(M,(x,y,z)=>[x,y,-z]);const hb=(x,y,z)=>z<-.11&&y>-.13&&(z<-.15||y>-.03),sh=(x,y,z)=>z>.06&&x>.01&&y>-.165&&z<.22&&y<.30,base=(x,y,z)=>!hb(x,y,z)&&!sh(x,y,z);
 for(const[n,f,t]of[['hbLever',hb,3200],['hbBase',(x,y,z)=>base(x,y,z)&&z<0,4200],['shLever',sh,1800],['shBase',(x,y,z)=>base(x,y,z)&&z>=0,3400]]){const g=cut(M,f,t,.03);part(n,g,{ex:put(await rough(M,g))});console.log(n,head.parts[n].lo.map(v=>v.toFixed(3)),head.parts[n].hi.map(v=>v.toFixed(3)))}
 await pic(M.c,'levers-c',1024,86);await pic(M.n,'levers-n',512,86)}
let h=Buffer.from(JSON.stringify(head));h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]);const z=Buffer.alloc(4);z.writeUInt32LE(h.length);fs.writeFileSync(OUT+'/set.bin',Buffer.concat([z,h,...bufs]));
