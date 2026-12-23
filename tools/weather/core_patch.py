"""Puts the weather engine and the tire rules into a copy of the physics core (the text of TGKCore). Used for the game page and for both server files, so all of them hold the same text."""
import os,re,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import looks7
D=os.path.dirname(os.path.abspath(__file__)); rd=lambda f:open(os.path.join(D,f),encoding='utf8').read()
def span(s):
    i=s.index('var TGKCore = (function () {'); e=re.search(r"\n\}\)\(\);",s[i:]); return i,i+e.end()
def patch(s):
    i,j=span(s); c=s[i:j]
    if 'var TGKWX = ' in c: sys.exit('core already patched')
    def r(a,b):
        nonlocal c
        if c.count(a)!=1: sys.exit('core anchor %d times: %s'%(c.count(a),a[:120]))
        c=c.replace(a,b)
    block=''.join('  '+l+'\n' if l else '\n' for l in rd('wx.js').rstrip('\n').split('\n'))+rd('tires.js')
    r("  var DSHAPE_B = 2.6418;",block+"  var DSHAPE_B = 2.6418;")
    # each wheel, right after its dry surface has been read
    r("else if (this.dWat) this.dWat[wi2] = 0;       /* (v43) WATER under THIS wheel","else if (this.dWat) this.dWat[wi2] = 0; if (t.wx === true) wxWheel(this, t, wi2, t.S[kI] + (this.x + wdx - t.X[kI]) * t.TX[kI] + (this.z + wdz - t.Z[kI]) * t.TZ[kI], this.lat + wdx * t.TZ[kI] - wdz * t.TX[kI], sf2.kind);       /* (v43) WATER under THIS wheel")
    r("      for (wi2 = 0; wi2 < 4; wi2++) { var wdx = fx0 * WXs[wi2]","      if (t.wx === true && sf2) wxCar(this, t);\n      for (wi2 = 0; wi2 < 4; wi2++) { var wdx = fx0 * WXs[wi2]")
    r("var sx = sr / D.srPeak, sy = sa / (front ? D.saPeakF : D.saPeakR),","var pkw = s.dPk ? s.dPk[i] : 1, sx = sr / (D.srPeak * pkw), sy = sa / ((front ? D.saPeakF : D.saPeakR) * pkw),")
    # the par driver
    r("    v[N - 1] = Math.min(v[N - 1], vTop);\n","    var wL = t.wx === true ? wxLine(t, off, v) : null; if (wL) for (i = 0; i < N; i++) { var kw = Math.max(kp[i], 1e-4), cw = ca * wL.m[i]; v[i] = Math.min(wL.cap[i], kw > cw * 1.05 ? Math.min(vTop, Math.sqrt(g0 * wL.m[i] / (kw - cw))) : vTop); }\n    v[N - 1] = Math.min(v[N - 1], vTop);\n")
    r("/ D.mass) * 0.62 * scale; v[i] = Math.min(","/ D.mass) * 0.62 * scale * (wL ? wL.m[i] : 1); v[i] = Math.min(")
    # the par driver on a slippery road: it judges its throttle and its slides by the grip its tires have, tries more paces, and keeps the quickest clean lap instead of the first. On a dry road every line below is what it was
    r("    return (t[key] = { px: px, pz: pz, v: v, kp: kp });","    var wet = false; if (wL) for (i = 0; i < N; i++) if (wL.m[i] < 0.97) { wet = true; break; }\n    return (t[key] = { px: px, pz: pz, v: v, kp: kp, wet: wet });")
    r("beta = s.dBeta || 0, sliding = Math.abs(beta) > 0.10;","beta = s.dBeta || 0, sliding = Math.abs(beta) > 0.10 + 0.10 * (1 - mg);")
    r("ang = DM.atan2(dx * fz - dz * fx, dx * fx + dz * fz), dist = Math.max(3,","mg = P.wet && s.wMu ? clamp((s.wMu[0] + s.wMu[1] + s.wMu[2] + s.wMu[3]) / 4, 0.15, 1) : 1, ang = DM.atan2(dx * fz - dz * fx, dx * fx + dz * fz) - (mg < 1 ? Math.min(1, (1 - mg) / 0.4) * (0.01 * (s.dBeta || 0) + 0.15 * ((s.r || 0) - s.u * t.K[Math.min(N - 1, s.idx + 2)])) : 0), dist = Math.max(3,")       # it steers against the car turning more than the road does, before that becomes a slide
    r("var load = Math.abs(s.dAyF || 0), duty = sliding","var load = Math.abs(s.dAyF || 0) / mg, duty = sliding")
    r("var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si;","var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si; if (t.wx === true && gt3Plan(t, 1).wet) scales = [0.96, 0.90, 0.84, 0.78, 0.72, 0.65, 0.57, 0.5];       /* (WEATHER) one lucky or unlucky lap no longer sets the par of a wet day */")
    r("      if (clean) break;\n","      if (scales.length === 8 ? best && best.clean && best !== run : clean) break;\n")
    # which days
    a="{ tk.land4 = true; tk.dmg2 = true; } return tk; }"; r(a,"{ tk.land4 = true; tk.dmg2 = true; } if (tk && typeof d === 'string' && (d.slice(0, 10) >= WEATHER.from || (h && (h.wx === 1 || (d.slice(0, 10) === WEATHER.redo && new7On(d, h.salt))))) && tk.gt3r5 === true) tk.wx = true;       /* (WEATHER) under the tires in Realistic only. Drift is always dry; Arcade shows the weather but its handling does not change */ return tk; }")
    r("    DM: DM, canary: canary,","    WX: TGKWX, wxFor: wxFor, wxBiome: wxBiome, wxTire: wxTire, WEATHER: WEATHER,\n    DM: DM, canary: canary,")
    c=looks7.looks(c)
    return s[:i]+c+s[j:]
