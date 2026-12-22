import json,os
p='/tmp/snd/game.html'; exec(open('/tmp/snd/game.py').read().replace("print(seg);","")); 
G=json.load(open('/tmp/snd/gains.json')) if os.path.exists('/tmp/snd/gains.json') else {}
def rp2(a,b):
    rp(a,b)
# valve noise can no longer spike far above the engine
rp("y += hiss * jl * 0.25 *","var bo = hiss * jl * 0.25; y += bo / (1 + Math.abs(bo) * 0.45) *")
# engines 2: bite above the pipe note, and its own character per engine
rp("d = this.tone2.p(this.tone.p(d)) * (cfg.gain || 1) * 1.4;","if (cfg.grit) { var hh = d - this.gLP.p(d); d += cfg.grit * hh / (1 + Math.abs(hh) * 5) * (0.35 + 0.65 * load); }       /* (engines 2) the bark over the note, with the throttle */ d = this.tone2.p(this.tone.p(d)) * (cfg.gain || 1) * 1.4;")
rp("this.popQ = 0; this.popN = 0; this.popA = 0; this.cutT = 0;","this.gLP = new LP(900); this.popQ = 0; this.popN = 0; this.popA = 0; this.cutT = 0;")
i=s.index("TGKDSP.CARS = (function () {"); j=s.index("TGKDSP.PROC",i); c=s[i:j]
E2={
 'sentinel':"{ runners: [0.62, 0.86, 0.74, 0.98, 0.70, 0.92, 0.66, 0.82], collector: 1.25, tail: 0.6, outLP: 6000, grit: 2.0, mix: [0.34, 0.42, 1.0], cyc: 0.17, burble: 1.5",
 'kestrel':"{ runners: [0.50, 0.34, 0.22, 0.38, 0.56], collector: 0.85, outLP: 6600, grit: 2.6, mix: [0.42, 0.46, 1.0], cyc: 0.09",
 'bastion':"{ runners: [0.80, 1.18, 0.92, 1.32, 0.86, 1.24, 0.78, 1.10], outLP: 4800, blockLP: 170, grit: 1.6, mix: [0.24, 0.62, 1.0], cyc: 0.26, burble: 1.6",
 'ember':"{ runners: [0.42, 0.56, 0.50, 0.38], collector: 0.68, tail: 0.4, outLP: 6600, grit: 2.6, mix: [0.42, 0.40, 1.0], burble: 1.6",
 'drover':"{ runners: [0.74, 1.02, 0.82, 1.12, 0.78, 1.06, 0.72, 0.96], collector: 1.5, tail: 0.75, outLP: 5200, blockLP: 160, grit: 1.7, mix: [0.28, 0.52, 1.0], cyc: 0.19, burble: 1.5",
 'corvid':"{ outLP: 8600, collector: 0.68, tail: 0.4, grit: 2.8, mix: [0.44, 0.30, 1.0], pipeR: 0.08",
 'starter':"{ runners: [0.50, 0.62, 0.55, 0.66, 0.52, 0.60], outLP: 6600, collector: 0.85, grit: 2.5, mix: [0.42, 0.38, 1.0]",
 'rotary':"{ outLP: 8800, grit: 2.4, mix: [0.42, 0.40, 1.0], cyc: 0.10, burble: 2.0",
 'phantom':"{ runners: [0.40, 0.47, 0.43, 0.50, 0.41, 0.48, 0.44, 0.51, 0.42, 0.46], outLP: 8600, collector: 0.6, tail: 0.3, grit: 2.8, mix: [0.46, 0.32, 1.0]"}
add="".join("  (function (o, n) { for (var k in n) o[k] = n[k]; })(R.%s, %s%s });\n"%(k,v,", gain: %.3f"%G[k] if k in G else "") for k,v in E2.items())
a="  return {\n    sentinel:"; assert c.count(a)==1; c=c.replace(a,"  var R = {\n    sentinel:"); a="  };\n})();"; assert c.count(a)==1; c=c.replace(a,"  };\n  /* (engines 2, 2026-12-22) more bite, uneven header lengths for the lumpy V8s and the five, and every engine at about the same loudness */\n"+add+"  return R;\n})();"); s=s[:i]+c+s[j:]
open(p,'w').write(s); print('built')
