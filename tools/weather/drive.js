/* DRIVING TESTS: page only, never in the game or on the server. Named test conditions that are the same every time, for the staff weather page.
   Two kinds: "weather" runs the real weather engine with a fixed plan; "fixed" lays the same water, snow or ice on the same stretch of road every time. The tires and the picture both read the same squares. */
(function(){
var P=[
 /* id, name, group, sky plan, temperature C, fixed road */
 {id:'dry',n:'Dry',g:'Dry',plan:'clear',T:20,d:'Weather physics on, nothing on the road.'},
 {id:'drylive',n:'Dry, live physics',g:'Dry',plan:'clear',T:20,feel:0,d:"Today's live physics, to compare. Should feel identical to Dry."},
 {id:'drizzle',n:'Drizzle',g:'Rain',plan:'drizzle',T:14,w:3,d:'Level 1. A fine drizzle, damp road.'},
 {id:'light',n:'Light rain',g:'Rain',plan:'lightrain',T:14,d:'Level 2. Steady light rain. Road already wet.'},
 {id:'rain',n:'Rain',g:'Rain',plan:'rain',T:14,w:4,d:'Level 3. Proper rain, first puddles.'},
 {id:'rainlive',n:'Rain, live physics',g:'Rain',plan:'rain',T:14,w:4,feel:0,d:"The same rain with today's live physics, to compare."},
 {id:'heavy',n:'Heavy rain',g:'Rain',plan:'heavyrain',T:14,w:4,d:'Level 4. Steady heavy rain. Puddles grow in the low spots.'},
 {id:'storm',n:'Thunderstorm',g:'Rain',plan:'storm',T:16,w:6,d:'Level 5. A downpour in strong wind, with lightning.'},
 {id:'sleet',n:'Sleet',g:'Rain',plan:'rain',T:4.8,w:5,d:'Rain and snow mixed, just above freezing.'},
 {id:'flurries',n:'Flurries',g:'Snowfall',plan:'flurries',T:-3,w:4,d:'Level 1. A few flakes, a dusting on the road.'},
 {id:'snowfall',n:'Snow',g:'Snowfall',plan:'snow',T:-4,w:5,d:'Level 2. Steady snow that settles.'},
 {id:'heavysnow',n:'Heavy snow',g:'Snowfall',plan:'heavysnow',T:-5,w:6,d:'Level 3. Near-blizzard: driving snow, short sight, deep road.'},
 {id:'blizzard',n:'Blizzard',g:'Snowfall',plan:'blizzard',T:-6,w:6.5,d:'Level 4. White-out in a gale.'},
 {id:'dusty',n:'Dusty',g:'Dust and fog',plan:'dusty',T:32,w:5,day:'Desert',d:'Level 1. Dust in the air and on the road.'},
 {id:'blowdust',n:'Blowing dust',g:'Dust and fog',plan:'blowdust',T:32,w:6,day:'Desert',d:'Level 2. Sand streams across the road.'},
 {id:'duststorm',n:'Dust storm',g:'Dust and fog',plan:'duststorm',T:32,w:6.5,day:'Desert',d:'Level 3. You can barely see the next corner.'},
 {id:'dustwall',n:'Dust storm rolls in',g:'Dust and fog',ahead:1,plan:[['dusty',-120,1],['duststorm',16,7]],T:34,w:6.5,day:'Desert',d:'A wall of dust comes from upwind and swallows the road at about 16 seconds.'},
 {id:'mist',n:'Mist',g:'Dust and fog',plan:'mist',T:9,w:2,d:'Light fog.'},
 {id:'fog',n:'Thick fog',g:'Dust and fog',plan:'fog',T:8,w:1,d:'Very short sight, damp road.'},
 {id:'puddles',n:'Puddles 4 mm',g:'Water',plan:'cloudy',T:14,fix:'puddles',d:'Damp road. A 4 mm puddle every 120 m: full width, then left side, then right side.'},
 {id:'deep',n:'Deep water 10 mm',g:'Water',plan:'cloudy',T:14,fix:'deep',d:'Wet road. 30 m of 10 mm water across the whole road every 150 m.'},
 {id:'snow',n:'Packed snow',g:'Cold',plan:'cloudy',T:-5,fix:'snow',d:'The whole road under 9 mm of packed snow.'},
 {id:'slush',n:'Slush',g:'Cold',plan:'cloudy',T:1,fix:'slush',d:'12 mm of half-melted snow with 4 mm of water in it.'},
 {id:'ice',n:'Ice',g:'Cold',plan:'clear',T:-8,fix:'ice',d:'The whole road is bare ice.'},
 {id:'icepatch',n:'Ice patches',g:'Cold',plan:'clear',T:-4,fix:'icepatch',d:'Dry road. 24 m of ice every 120 m: left side, right side, then full width.'},
 {id:'split',n:'Ice on the left side',g:'Cold',plan:'clear',T:-4,fix:'split',d:'Left half ice, right half dry, the whole way.'},
 {id:'drywet',n:'Dry and wet stretches',g:'Changing',plan:'cloudy',T:14,fix:'drywet',d:'60 m dry, 60 m wet, all the way round.'},
 {id:'arrives',n:'Rain arrives',g:'Changing',plan:[['clear',-120,1],['heavyrain',8,10]],T:14,d:'Dry start. Heavy rain sweeps in from about 8 seconds and the road floods bit by bit.'},
 {id:'drying',n:'Rain stops',g:'Changing',plan:[['heavyrain',-120,1],['clear',5,6]],T:18,d:'Wet start. The rain stops at about 5 seconds, then the road slowly dries. The puddles go last.'},
 {id:'mud',n:'Muddy shoulders',g:'Changing',plan:'cloudy',T:14,fix:'mud',d:'Dry road, soaked ground beside it. Put two wheels off.'},
 {id:'day',n:"The day's own weather",g:'Changing',d:'Exactly what this race day would bring: the pattern, the timing and the strength all come from the course.'},
 {id:'random',n:'Random weather',g:'-',roll:1,d:'A new throw of the dice for this biome.'}];
/* what lies at a point: x metres past the start line, u across the road (-1 left edge .. 1 right edge, beyond = shoulder) -> [water mm, snow mm, ice 0..1]. Puddles and ice have uneven, rounded shapes; the middle always has the full depth, so a test stays a test. */
var m=function(a,b){return((a%b)+b)%b},ss=function(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},
 blob=function(x,u,x0,u0,rx,ru,k){var dx=(x-x0)/rx,du=(u-u0)/ru,a=Math.atan2(du,dx),r=Math.sqrt(dx*dx+du*du)*(1+0.13*Math.sin(3*a+k*1.7)+0.09*Math.sin(5*a+k*2.9)+0.05*Math.sin(9*a+k));return 1-ss(0.72,1.02,r)},
 row=function(x,u,first,gap,rx,sides){var k=Math.max(0,Math.round((x-first)/gap)),s=sides[m(k,sides.length)],x0=first+k*gap,b=blob(x,u,x0,s*0.5,rx,s===0?1.12:0.52,k+1);b=Math.max(b,0.75*blob(x,u,x0+rx*1.45,s===0?-0.45:s*0.62,rx*0.34,0.24,k+4),0.7*blob(x,u,x0-rx*1.4,s===0?0.5:s*0.3,rx*0.28,0.2,k+7));return b};
var FIX={
 puddles:function(x,u){return[0.12+3.88*row(x,u,102,120,13,[0,-1,1]),0,0]},
 deep:function(x,u){return[0.5+9.5*row(x,u,135,150,18,[0]),0,0]},
 snow:function(){return[0,9,0]},slush:function(){return[4,12,0]},ice:function(){return[0,0,1]},
 icepatch:function(x,u){return[0,0,row(x,u,102,120,13,[-1,1,0])]},
 split:function(x,u){return[0,0,ss(24,34,x)*(1-ss(-0.10,0.06,u+0.07*Math.sin(x/11)+0.04*Math.sin(x/3.9)))]},
 drywet:function(x,u){var y=m(x-60+5*Math.sin(u*2.3+x/90)+2*Math.sin(u*7),120);return[x>=40?0.6*ss(0,7,y)*(1-ss(56,64,y)):0,0,0]},
 mud:function(x,u){return[Math.abs(u)>1.02?3.5:0,0,0]}};
window.__wxFixed=function(t,name){var base=TGKCore.wxFor(t),f=FIX[name],RL=1.5,R=Math.min(2040,Math.ceil((t.S[t.N-1]-t.S[0])/1.5)+1),N=10,S0=base.s0,H=base.half,st=t.S[t.startIdx||0],W=new Float64Array(R*N),S=new Float64Array(R*N),I=new Float64Array(R*N),i,c,k,v;
 for(i=0;i<R;i++)for(c=0;c<N;c++){v=f(S0+i*RL-st,c===0?-1.25:c===9?1.25:(c-0.5)/4-1);k=i*N+c;W[k]=v[0];S[k]=v[1];I[k]=v[2]}
 var cl=function(x,a,b){return x<a?a:x>b?b:x};
 function wheel(s,l,o){var fr=cl((s-S0)/RL,0,R-1),a=Math.min(R-2,Math.floor(fr)),u=fr-a,fc=cl((l+H)/(2*H)*8+0.5,0,N-1),b,w,q;if(l>=H+0.75)fc=N-1;else if(l<=-H-0.75)fc=0;b=Math.min(N-2,Math.floor(fc));w=fc-b;q=a*N+b;var g=function(A){return(A[q]*(1-w)+A[q+1]*w)*(1-u)+(A[q+N]*(1-w)+A[q+N+1]*w)*u};o.water=g(W);o.snow=g(S);o.ice=g(I);o.dust=0;return o}
 function kind(o){return o.snow>1.5?(o.water>0.5?'slush':'packed snow'):o.ice>0.12?'ice':o.off?(o.water>1.2?'mud':'dry dirt'):o.water>8?'deep water':o.water>2.5?'puddle':o.water>0.22?'wet asphalt':o.water>0.04?'damp asphalt':'dry asphalt'}
 function fork(){var B=base.fork(),at=0,tex=new Uint8Array(R*N*4);var E={to:function(n){at=Math.floor(Math.max(0,n)/60);return at},tick:function(){return at*60},wheel:wheel,road:function(s,l,o){o=wheel(s,l,o||{});o.off=Math.abs(l)>H;o.kind=kind(o);return o},
  paint:function(){for(var k=0;k<R*N;k++){tex[k*4]=255*cl(W[k]/0.9,0,1);tex[k*4+1]=255*cl((W[k]-0.9)/11,0,1);tex[k*4+2]=255*cl(S[k]/16,0,1);tex[k*4+3]=255*cl(I[k],0,1)}return tex},
  sum:function(a,b){var o={water:0,snow:0,ice:0,maxWater:0,wet:0,puddle:0,n:0},i,c,k;for(i=Math.max(0,a===undefined?0:a);i<Math.min(R,b===undefined?R:b);i++)for(c=1;c<9;c++){k=i*N+c;o.water+=W[k];o.snow+=S[k];o.ice+=I[k];o.maxWater=Math.max(o.maxWater,W[k]);if(W[k]>0.22)o.wet++;if(W[k]>2.5)o.puddle++;o.n++}['water','snow','ice','wet','puddle'].forEach(function(f){o[f]/=Math.max(1,o.n)});return o},
  air:B.air,flash:B.flash,plan:B.plan,biome:B.biome,temp0:B.temp0,wind0:B.wind0,dir:B.dir,rows:R,cols:N,rowLen:RL,s0:S0,half:H,force:null,fork:fork,fixed:true};return E}
 return fork()};
window.__wxTests=P;
/* settings come in the address, or, where the page sits in a frame without one, in the frame's name */
window.__wxQ=function(){return location.search.length>1?location.search:(/^wx\?/.test(window.name)?window.name.slice(2):'')};
var q=new URLSearchParams(window.__wxQ()),t=P.filter(function(x){return x.id===q.get('test')})[0]||(q.get('wx')?null:P.filter(function(x){return x.id==='random'})[0]);window.__wxT=t;
window.__wxSetup=function(){if(!t)return;var w={};if(t.roll)w.roll=q.get('roll')||'1';if(t.plan)w.plan=typeof t.plan==='string'?[{t:-120,over:1,kind:t.plan}]:t.plan.map(function(e){return{t:e[1],over:e[2],kind:e[0],lag:0.12}});if(t.T!==undefined)w.temp=t.T;if(t.plan){w.wind=t.w||3;w.dir=0.15;w.ahead=t.ahead||0}window.__wx=w;window.__wxFix=t.fix||null;if(t.feel===0)window.__wxFeel=false};
window.__wxInto=function(t) { var i = t.startIdx || 0, j = i, b = 0, bd = 9, k; while (j < t.N - 1 && t.S[j] < t.S[i] + 400) j++; var dx = t.X[j] - t.X[i], dz = t.Z[j] - t.Z[i], l = Math.sqrt(dx * dx + dz * dz) || 1; for (k = 0; k < 64; k++) { var a = k / 64, q = Math.floor(a * 4) % 4, f = a * 4 - Math.floor(a * 4), x = [1 - f, -f, f - 1, f][q], z = [f, 1 - f, -f, f - 1][q], n = Math.sqrt(x * x + z * z), c = (x * dx + z * dz) / n / l; if (c < bd) { bd = c; b = a; } } return b; };
window.__wxPar=q.get('par')==='1';
})();
