import json,re,subprocess
R='/tmp/work/wt_wx/';J=json.load(open('/tmp/work/grey/fit.json'));o=J['o']
s=subprocess.run(['git','-C',R,'show','origin/main:index.html'],capture_output=True).stdout.decode('utf-8')
def r(a,b,n=1):
    global s
    c=s.count(a);assert c==n,(c,a[:110]);s=s.replace(a,b)
js=lambda v:json.dumps(v,separators=(',',':')).replace('"','')
def obj(d):return '{'+', '.join(k+': '+(obj(v) if isinstance(v,dict) else ("'%s'"%v if isinstance(v,str) else json.dumps(v))) for k,v in d.items())+'}'
exec(open('/tmp/work/grey/s/car.py').read())
# --- engine: a skin measured all the way round (mold.g), top edge as one curve (YT), a measured deck (mold.k)
r("RO = function (A, z, n) { return 0.055","RO = function (A, z, n) { if (K.mold && K.mold.ro) return K.mold.ro; return 0.055")
r("var MOLD = function (A, y, d, roll, rk) { var M = K.mold, w, e, q, t,","var MOLD = function (A, y, d, roll, rk) { var M = K.mold, w, e, q, t; if (M.g) return MEV(M.g, A, M.wc ? y - M.wp(A) * M.wb(y) : y) - roll; var")
r("Yt9 = function (a) { return Yt0(a)","YTc = K.YT ? sp(K.YT) : null, Yt9 = function (a) { return YTc ? YTc(fold(a)) : Yt0(a)")
r("    if (K.mold) { var me = K.mold.e,","    if (K.mold && K.mold.e) { var me = K.mold.e,")
r("if (z < zTl + 0.12) y = E[1] + (y - E[1]) * sm(zTl, zTl + 0.12, z); return y; }","if (K.mold && K.mold.k && z < -1.30) { var mk9 = K.mold.k, wk = sm(-1.30, -1.62, z); y += (MEV(mk9, ax, z) + (E[1] - MEV(mk9, E[0], z)) * Math.pow(r, 7) - y) * wk; var tp = sm(0, 0.012, z - zTl); y = E[1] + (y - E[1]) * tp; } else if (z < zTl + 0.12) y = E[1] + (y - E[1]) * sm(zTl, zTl + 0.12, z); return y; }")
r("    var MOLD = function (A, y, d, roll, rk) {","    if (K.mold && K.mold.wc && !K.mold.wp) (function (M) { var c = M.wc, q = M.wy, cl = function (t) { return Math.max(0, Math.min(1, t)); }; var s3 = function (t) { t = cl(t); return t * t * (3 - 2 * t); }; M.wp = function (a) { var u = Math.max(1.8, Math.min(3.8, a)) - 2.8; return ((c[0] * u + c[1]) * u + c[2]) * s3((a - 1.6) / 0.5) * s3((4.1 - a) / 0.5); }; M.wb = function (y) { var t = cl(y < q[1] ? (y - q[0]) / (q[1] - q[0]) : (q[2] - y) / (q[2] - q[1])); return t * t * (3 - 2 * t); }; })(K.mold);       /* (the ridge low in the doors climbs toward the rear wheel: the measured rows follow it) */\n    var MOLD = function (A, y, d, roll, rk) {")
r("    var RED1 = K.mold ? GLB : [0.62, 0.030, 0.036]; blade([[","    var RED1 = K.mold ? GLB : [0.62, 0.030, 0.036]; if (!NOL) blade([[")
r("    blade(rv([[0, K.t.diff[0][1] + 0.012]","    if (!NOL) blade(rv([[0, K.t.diff[0][1] + 0.012]")
r("0.010, RED1); (function () { var P = K.t.out,","0.010, RED1); if (!NOL) (function () { var P = K.t.out,")
r("return [p[0] - n[0] * q[0], yb + q[1], p[2] - n[1] * q[0]]; }); if (pr) for (var t = 0; t < 3; t++) quad('trim', pr[t], pr[t + 1], o[t + 1], o[t], [0.035","return [p[0] - n[0] * q[0], yb + q[1] * (NOL ? 0.3 : 1), p[2] - n[1] * q[0]]; }); if (pr) for (var t = 0; t < 3; t++) quad('trim', pr[t], pr[t + 1], o[t + 1], o[t], [0.035")
r("if (CB) delete B.apil; if (K.rsp || K.wg) delete B.wing;","if (CB) delete B.apil; if (K.rsp || K.wg || NOL) delete B.wing;")
r("for (ah = -0.03; ah < hc[0] - 0.02; ah += 0.03)","for (ah = K.mold && K.mold.g ? 0 : -0.03; ah < hc[0] - 0.02; ah += 0.03)")
r("y += (MEV(mg, ax, z) + (E[1] - MEV(mg, E[0], z)) * Math.pow(r, 5) - y) * wh; } }","y += (MEV(mg, ax, z) + (E[1] - MEV(mg, E[0], z)) * Math.pow(r, 5) - y) * wh; if (K.mold.g) y = E[1] + (y - E[1]) * sm(0, 0.008, zc0 - z); } }")
r("seg = lite ? [1, 2, 2, 2, 1, 2] : [2, 4, 5, 5, 3, 4]","seg = lite ? [1, 2, 2, 2, 1, 2] : K.mold && K.mold.g ? [3, 5, 13, 5, 3, 4] : [2, 4, 5, 5, 3, 4]")
r("[a1 + (u ? 0.012 : 0.0), rr + (yt9 - rr) * 0.85], [a1 + (u ? 0.012 : -0.01), yt9]]","[a1 + (K.mold && K.mold.g ? 0 : u ? 0.012 : 0.0), rr + (yt9 - rr) * 0.85], [a1 + (K.mold && K.mold.g ? 0 : u ? 0.012 : -0.01), yt9]]")
r("sz.forEach(function (z, u) { var rr","sz.forEach(function (z, u) { if (K.seamR && u === 2) { var p9 = K.seamR.map(function (p) { return [aOfZ(p[0]), p[1]]; }); p9.push([p9[p9.length - 1][0] - 0.03, Yt(p9[p9.length - 1][0]) - 0.004]); sG(p9); return; } var rr")
r("    if (K.hv && !lite) (function () { var V = K.hv.p,","    if (K.deckL && !lite) gap(K.deckL, 0.0052).forEach(function (Q) { var r = cutP(TD, Q); TD = r[1]; var c9 = [(Q[0][0] + Q[3][0]) / 2, (Q[0][1] + Q[3][1]) / 2], e9 = [(Q[1][0] + Q[2][0]) / 2, (Q[1][1] + Q[2][1]) / 2], w = [[c9[0] - 0.012, c9[1]], [e9[0] - 0.012, e9[1]], [e9[0] + 0.012, e9[1]], [c9[0] + 0.012, c9[1]]].map(function (v) { return [v[0], HT(v[0], v[1]) - 0.012, v[1]]; }); quad('trim', w[0], w[1], w[2], w[3], [0.010, 0.010, 0.011]); quad('trim', w[3], w[2], w[1], w[0], [0.010, 0.010, 0.011]); });       /* the trunk lid's shut line over the deck */\n    if (K.hv && !lite) (function () { var V = K.hv.p,")
r("side1(T, nS, 0.0052), WHT","side1(T, nS, K.mold && K.mold.g ? 0 : 0.0052), WHT")
r("Math.min(p[1], Yt(p[0]) - 0.012)]; }); var Pd","Math.min(p[1], Yt(p[0]) - (K.mold && K.mold.g ? 0.001 : 0.012))]; }); var Pd")
r("    var zC = K.zC, zT = K.zcR - 0.30,","    var NOL = !!(K.mold && K.mold.g), zC = K.zC, zT = K.zcR - 0.30,")
r("Yt = function (a) { var w = K.mold ? sm","Yt = function (a) { var w = K.mold && !NOL ? sm")
r("HT = function (x, z) { var w = K.mold ? sm","HT = function (x, z) { var w = K.mold && !NOL ? sm")
def rep(k,new,which):
    global s
    m=[x for x in re.finditer(r'\n    starter: \{',s)];a=m[which].start()+1;b=s.index('\n',a);old=s[a:b];s=s[:a]+new+old[len(old.rstrip('} ;')) and len(re.sub(r'\}+[ ;]*$','',old)):] if 0 else s[:a]+new+s[b:]
ls=[x.start()+1 for x in re.finditer(r'\n    starter: \{',s)]
i=[p for p in ls if s[p:].startswith('    starter: {z0: -2.1, z1: 2.115')][0];e=s.index('\n',i);print('RSX tail',s[e-12:e]);s=s[:i]+'    starter: '+obj(RSXV)+' };'+s[e:]
i=s.index('\n    starter: {yb: 0.155, len: 4.22')+1;e=s.index('\n',i);print('RSB tail',s[e-12:e]);s=s[:i]+'    starter: '+obj(KV)+s[e:]
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
s=open(R+'index.html',encoding='utf-8',newline='').read()
r("starter: [0.159, 0.82, -1.15, 1.645, -1.875, 0.72, 0.551] };","starter: [0.159, 0.82, -1.15, 1.73, -1.96, 0.72, 0.551] };")
r("starter: [0.17, 0.92, 1.34, [1.36, 1.32, 1.46], [-0.38, 1.04, 0.94], [-2.00, 0.26, 1.30]","starter: [0.17, 0.92, 1.34, [1.36, 1.32, 1.46], [-0.38, 1.04, 0.94], [-1.90, 0.22, 1.24]")
r("if (bodyId === 'vanta') { var gS9","if (bodyId === 'vanta' || bodyId === 'starter') { var gS9")
r("(id === 'vanta' ? 0.225 : 0.08)","(id === 'vanta' || id === 'starter' ? 0.225 : 0.08)")
r("P.push([id === 'vanta' ? [x, e[0] - 0.004","P.push([id === 'vanta' || id === 'starter' ? [x, e[0] - 0.004")
r("starter:  { gt3: 1, rec: 0.22, hip: 0.690, wd: 0.400, elb: 0.84,","starter:  { gt3: 1, rec: 0.22, hip: 0.690, wd: 0.384, elb: 0.55, shw: 0.178,")
r("var zq9 = pz1 - CB.sf * 0.95 - 0.10; (window","var zq9 = NOL ? 0.72 : pz1 - CB.sf * 0.95 - 0.10; (window")
r("oval: [both([0]), Math.min(0.120, wO - 0.075), Math.min(0.066, hO - 0.036)","oval: [both([0]), car.carId === 'starter' ? 0.100 : Math.min(0.120, wO - 0.075), car.carId === 'starter' ? 0.060 : Math.min(0.066, hO - 0.036)")
r("if (!(car.carId === 'vanta' && a.skirts && a.skirts !== 'none')) [-1, 1]","if (!((car.carId === 'vanta' || car.carId === 'starter') && a.skirts && a.skirts !== 'none')) [-1, 1]")
r("dkL = { street: 1, step: 1, ground: 1, race: 1, motor: 1 }[a.skirts]; [-1, 1]","dkL = { street: 1, step: 1, ground: 1, race: 1, motor: 1 }[a.skirts], fol = car.carId === 'starter', nT = 0; if (fol) { var S9 = []; SK.forEach(function (q, i9) { var p9 = SK[i9 - 1]; if (p9 && i9 < SK.length - 2) for (var v9 = 1; v9 < 5; v9++) S9.push([p9[0] + (q[0] - p9[0]) * v9 / 5, p9[1] + (q[1] - p9[1]) * v9 / 5]); S9.push(q); }); SK = S9; if (kt9) { SK.unshift([-9, SK[0][1] + 0.016]); nT = 1; } }       /* (Vesper: the skirt follows the sill's own bulge between its edges and never dips behind the paint; on a widebody its top closes against the door) */ [-1, 1]")
r("p = atS(z, aS, Math.max(yb + 0.002, yb + h), q[0] > 0 ? q[0] * e - (kt9 ? 0.022 * (1 - e) : 0) : q[0]); return","p = q[0] === -9 ? at(aS, yb + h, -0.003) : atS(z, aS, Math.max(yb + 0.002, yb + h), fol && q[0] > -0.04 ? Math.max(0.0035, q[0] * e) : q[0] > 0 ? q[0] * e - (kt9 ? 0.022 * (1 - e) : 0) : q[0]); return")
open(R+'index.html','w',encoding='utf-8',newline='').write(s)
