import subprocess,re,json
from car import *
src=open('/tmp/work/r4/s/bb.py').read();exec(src[src.index("def js(v)"):src.index("def bal(")])
s=open('/tmp/work/live_now.html',encoding='utf-8',newline='').read()
for t,v in(('vanta: {yb:',KV),('vanta: {z0:',RSXV)):
    assert s.count(t)==1,(t,s.count(t));i=s.index('{',s.index(t));d=0;j=i
    while 1:
        d+=(s[j]=='{')-(s[j]=='}');j+=1
        if not d:break
    s=s[:i]+obj(v)+s[j:]
a="if (K.mold && K.mold.ct) [1].forEach(";assert s.count(a)==1;s=s.replace(a,"if (K.mold && K.mold.ct && K.hoodC[3]) [1].forEach(")
a="for (var i = 0; i < L.length; i++) { var c = L[i], p = c.p, w = c.w, b = w * w, h = 0;";assert s.count(a)==1
s=s.replace(a,"for (var i = 0; i < L.length; i++) { var c = L[i], p = c.p, w = c.w, b = w * w, h = 0; if (c.q) { o += STPF(c, a, y); continue; }")
a="    var CRS = function (L, a, y) {";assert s.count(a)==1
s=s.replace(a,'''    /* a smooth stepped ridge along a path (Vanta's hood): q = its cross section as [distance, height], joined by a smooth curve; p = the path as [x, z, height] */
    var STPF = function (c, a, y) { var p = c.p, n = p.length - 1; if (y <= p[0][1] || y >= p[n][1]) return 0; var k = Math.min(n - 1, Math.floor((y - p[0][1]) / (p[1][1] - p[0][1]))), t = (y - p[k][1]) / (p[k + 1][1] - p[k][1]), u = (a - p[k][0] - t * (p[k + 1][0] - p[k][0])) * (c.sg || 1), h = p[k][2] + t * (p[k + 1][2] - p[k][2]), q = c.q, m = q.length - 1, i; if (u <= q[0][0] || u >= q[m][0]) return 0; if (!c.d) c.d = q.map(function (v, j) { if (j === 0 || j === m) return 0; var A = (v[1] - q[j - 1][1]) / (v[0] - q[j - 1][0]), B = (q[j + 1][1] - v[1]) / (q[j + 1][0] - v[0]); return A * B <= 0 ? 0 : 2 * A * B / (A + B); }); for (i = 1; q[i][0] < u; i++); var H = q[i][0] - q[i - 1][0], s = (u - q[i - 1][0]) / H, s2 = s * s, s3 = s2 * s; return h * ((2 * s3 - 3 * s2 + 1) * q[i - 1][1] + (s3 - 2 * s2 + s) * H * c.d[i - 1] + (3 * s2 - 2 * s3) * q[i][1] + (s3 - s2) * H * c.d[i]); };
'''+a)
i=s.index("K.mold.hc.forEach(function (c) { var P = c.p.map");a="return v[0] - RWA(P, v[1])[0]; }, [-0.0022, 0.0022]";j=s.index(a,i);assert j-i<400
s=s[:j]+"return (v[0] - RWA(P, v[1])[0]) * (c.sg || 1); }, c.m || [-0.0022, 0.0022]"+s[j+len(a):]
a="return nT(Math.max(0, ax), z); }, 0.0045)";assert s.count(a)==1
s=s.replace(a,"return nT(Math.max(0, ax), z); }, K.mold && K.mold.hc && K.mold.hc[0] && K.mold.hc[0].q ? 0.0001 : 0.0045)")
a="team(W * 0.5, H * 0.665, W * 0.36, H * 0.23, inkD, null); if (!S.van) txt(";assert s.count(a)==1;s=s.replace(a,"if (!S.van) team(W * 0.5, H * 0.665, W * 0.36, H * 0.23, inkD, null); if (!S.van) txt(")
a="if (!lite) honey(SB, 0.027, 1.12, 0.012);";assert s.count(a)==1;s=s.replace(a,"if (!lite && K.hnd.length) honey(SB, 0.027, 1.12, 0.012);")
# fuel cap: the panel over the wheel is thin on this body, so the cap goes on the quarter panel in front of the wheel
a="var U = RSW, KO = U.kitOut, z = -U.wz - 0.05, gA = U.cy + U.AR, gY = U.Yt(U.aOfZ(z)), rG";assert s.count(a)==1;s=s.replace(a,"var U = RSW, KO = U.kitOut, gV = car.carId === 'vanta' ? [-0.80, 0.670] : null, z = gV ? gV[0] : -U.wz - 0.05, gA = gV ? gV[1] - 0.08 : U.cy + U.AR, gY = gV ? gV[1] + 0.08 : U.Yt(U.aOfZ(z)), rG")
a="y = (function () { var y0 = gA + (gY - gA) * 0.50; if (!KO) return y0;";assert s.count(a)==1;s=s.replace(a,"y = (function () { var y0 = gA + (gY - gA) * 0.50; if (!KO || gV) return y0;")
import os;os.makedirs('/tmp/work/wt_va',exist_ok=True);open('/tmp/work/wt_va/index.html','w',encoding='utf-8',newline='').write(s);print('ok',len(s))
