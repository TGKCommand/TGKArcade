/* DRIVING TESTS: page only, never in the game or on the server. Named test conditions that are the same every time, for the staff weather page.
   Two kinds: "weather" runs the real weather engine with a fixed plan; "fixed" lays the same water, snow or ice on the same stretch of road every time. The tires and the picture both read the same squares. */
(function(){
var P=[
 /* id, name, group, sky plan, temperature C, fixed road */
 {id:'dry',n:'Dry',g:'Dry',plan:'clear',T:20,d:'Weather physics on, nothing on the road.'},
 {id:'drylive',n:'Dry, live physics',g:'Dry',plan:'clear',T:20,feel:0,d:"Today's live physics, to compare. Should feel identical to Dry."},
 {id:'light',n:'Light rain',g:'Rain',plan:'lightrain',T:14,d:'Steady light rain. Road already wet.'},
 {id:'heavy',n:'Heavy rain',g:'Rain',plan:'heavyrain',T:14,d:'Steady heavy rain. Puddles grow in the low spots.'},
 {id:'puddles',n:'Puddles 4 mm',g:'Water',plan:'cloudy',T:14,fix:'puddles',d:'Damp road. A 4 mm puddle every 120 m: full width, then left side, then right side.'},
 {id:'deep',n:'Deep water 10 mm',g:'Water',plan:'cloudy',T:14,fix:'deep',d:'Wet road. 30 m of 10 mm water across the whole road every 150 m.'},
 {id:'snow',n:'Packed snow',g:'Cold',plan:'cloudy',T:-5,fix:'snow',d:'The whole road under 9 mm of packed snow.'},
 {id:'heavysnow',n:'Heavy snowfall',g:'Cold',plan:'heavysnow',T:-5,d:'It keeps snowing and gets deeper.'},
 {id:'slush',n:'Slush',g:'Cold',plan:'cloudy',T:1,fix:'slush',d:'12 mm of half-melted snow with 4 mm of water in it.'},
 {id:'ice',n:'Ice',g:'Cold',plan:'clear',T:-8,fix:'ice',d:'The whole road is bare ice.'},
 {id:'icepatch',n:'Ice patches',g:'Cold',plan:'clear',T:-4,fix:'icepatch',d:'Dry road. 24 m of ice every 120 m: left side, right side, then full width.'},
 {id:'split',n:'Ice on the left side',g:'Cold',plan:'clear',T:-4,fix:'split',d:'Left half ice, right half dry, the whole way.'},
 {id:'drywet',n:'Dry and wet stretches',g:'Changing',plan:'cloudy',T:14,fix:'drywet',d:'60 m dry, 60 m wet, all the way round.'},
 {id:'arrives',n:'Rain arrives',g:'Changing',plan:[['clear',-120,1],['heavyrain',8,10]],T:14,d:'Dry start. Heavy rain sweeps in from about 8 seconds and the road floods bit by bit.'},
 {id:'drying',n:'Rain stops',g:'Changing',plan:[['heavyrain',-120,1],['clear',5,6]],T:18,d:'Wet start. The rain stops at about 5 seconds, then the road slowly dries. The puddles go last.'},
 {id:'mud',n:'Muddy shoulders',g:'Changing',plan:'cloudy',T:14,fix:'mud',d:'Dry road, soaked ground beside it. Put two wheels off.'},
 {id:'day',n:"The day's own weather",g:'Changing',d:'What this race day would really bring.'}];
/* what lies at a square: x metres past the start line, c column (0 and 9 are the shoulders, 1..4 left half, 5..8 right half) -> [water mm, snow mm, ice 0..1] */
var m=function(a,b){return((a%b)+b)%b},side=function(k,c){return k===0||(k===1?c<=4:c>=5)};
var FIX={
 puddles:function(x,c){var y=x-90,k=Math.floor(y/120);return[y>=0&&m(y,120)<24&&side(m(k,3),c)?4:0.12,0,0]},
 deep:function(x,c){var y=x-120;return[y>=0&&m(y,150)<30?10:0.5,0,0]},
 snow:function(){return[0,9,0]},slush:function(){return[4,12,0]},ice:function(){return[0,0,1]},
 icepatch:function(x,c){var y=x-90,k=Math.floor(y/120);return[0,0,y>=0&&m(y,120)<24&&side([1,2,0][m(k,3)],c)?1:0]},
 split:function(x,c){return[0,0,x>30&&c<=4?1:0]},
 drywet:function(x,c){return[m(x-60,120)<60&&x>=60?0.6:0,0,0]},
 mud:function(x,c){return[c===0||c===9?3.5:0,0,0]}};
window.__wxFixed=function(t,name){var base=TGKCore.wxFor(t),f=FIX[name],R=base.rows,N=10,RL=base.rowLen,S0=base.s0,H=base.half,st=t.S[t.startIdx||0],W=new Float64Array(R*N),S=new Float64Array(R*N),I=new Float64Array(R*N),i,c,k,v;
 for(i=0;i<R;i++)for(c=0;c<N;c++){v=f(S0+i*RL-st,c);k=i*N+c;W[k]=v[0];S[k]=v[1];I[k]=v[2]}
 var cl=function(x,a,b){return x<a?a:x>b?b:x};
 function wheel(s,l,o){var fr=cl((s-S0)/RL,0,R-1),a=Math.min(R-2,Math.floor(fr)),u=fr-a,fc=cl((l+H)/(2*H)*8+0.5,0,N-1),b,w,q;if(l>=H+0.75)fc=N-1;else if(l<=-H-0.75)fc=0;b=Math.min(N-2,Math.floor(fc));w=fc-b;q=a*N+b;var g=function(A){return(A[q]*(1-w)+A[q+1]*w)*(1-u)+(A[q+N]*(1-w)+A[q+N+1]*w)*u};o.water=g(W);o.snow=g(S);o.ice=g(I);o.dust=0;return o}
 function kind(o){return o.snow>1.5?(o.water>0.5?'slush':'packed snow'):o.ice>0.12?'ice':o.off?(o.water>1.2?'mud':'dry dirt'):o.water>8?'deep water':o.water>2.5?'puddle':o.water>0.22?'wet asphalt':o.water>0.04?'damp asphalt':'dry asphalt'}
 function fork(){var B=base.fork(),at=0,tex=new Uint8Array(R*N*4);var E={to:function(n){at=Math.floor(Math.max(0,n)/60);return at},tick:function(){return at*60},wheel:wheel,road:function(s,l,o){o=wheel(s,l,o||{});o.off=Math.abs(l)>H;o.kind=kind(o);return o},
  paint:function(){for(var k=0;k<R*N;k++){tex[k*4]=255*cl(W[k]/0.9,0,1);tex[k*4+1]=255*cl((W[k]-0.9)/11,0,1);tex[k*4+2]=255*cl(Math.max(S[k]/16,I[k]*0.42),0,1)/* frost on the ice, picture only, so you can see where it starts */;tex[k*4+3]=255*cl(I[k],0,1)}return tex},
  sum:function(a,b){var o={water:0,snow:0,ice:0,maxWater:0,wet:0,puddle:0,n:0},i,c,k;for(i=Math.max(0,a===undefined?0:a);i<Math.min(R,b===undefined?R:b);i++)for(c=1;c<9;c++){k=i*N+c;o.water+=W[k];o.snow+=S[k];o.ice+=I[k];o.maxWater=Math.max(o.maxWater,W[k]);if(W[k]>0.22)o.wet++;if(W[k]>2.5)o.puddle++;o.n++}['water','snow','ice','wet','puddle'].forEach(function(f){o[f]/=Math.max(1,o.n)});return o},
  air:B.air,flash:B.flash,plan:B.plan,biome:B.biome,temp0:B.temp0,wind0:B.wind0,dir:B.dir,rows:R,cols:N,rowLen:RL,s0:S0,half:H,force:null,fork:fork,fixed:true};return E}
 return fork()};
window.__wxTests=P;
/* settings come in the address, or, where the page sits in a frame without one, in the frame's name */
window.__wxQ=function(){return location.search.length>1?location.search:(/^wx\?/.test(window.name)?window.name.slice(2):'')};
var q=new URLSearchParams(window.__wxQ()),t=P.filter(function(x){return x.id===q.get('test')})[0]||(q.get('wx')?null:P[0]);window.__wxT=t;
window.__wxSetup=function(){if(!t)return;var w={};if(t.plan)w.plan=typeof t.plan==='string'?[{t:-120,over:1,kind:t.plan}]:t.plan.map(function(e){return{t:e[1],over:e[2],kind:e[0],lag:0.12}});if(t.T!==undefined)w.temp=t.T;if(t.plan){w.wind=3;w.dir=0.15}window.__wx=w;window.__wxFix=t.fix||null;if(t.feel===0)window.__wxFeel=false};
window.__wxPar=q.get('par')==='1';
})();
