import sys
p='/home/claude/roadfx/index.html'; s=open('/tmp/mg/rf0.html').read()
def rp(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:120]); s=s.replace(a,b)
# ---------- road surface ----------
rp("  var ROAD2 = !/[?&]road=0(?:&|#|$)/","  var ROAD3 = !/[?&]road3=0\\b/.test(typeof location !== 'undefined' ? location.search : '');       /* (road 3, looks only) sun-bleached asphalt that keeps its grain in the middle distance, uneven light, tire marks, and the sky's shine toward the horizon. ?road3=0 = before */\n  var ROAD2 = !/[?&]road=0(?:&|#|$)/")
R3 = r"""
    '#ifdef R3',
    /* coarse grain that stays visible to about 80 m, and slow drifts in tone as on a road laid in several goes and aged in the sun */
    'float g3 = 1.0 - smoothstep(22.0, 95.0, r2D); vec2 p3 = vec2(a, l); float n3a = vn(p3 * 6.1), n3c = vn(vec2(a * 1.3 + l * 0.4, l * 1.7 - a * 0.3)); float clump = 0.5 + (n3a - 0.5) * 0.30 * (1.0 - smoothstep(18.0, 60.0, r2D)) + (n3c - 0.5) * 0.20;',
    '#if R2_LEVEL >= 1',
    'clump += (vn(p3 * 15.7 + 9.0) - 0.5) * 0.42 * (1.0 - smoothstep(8.0, 26.0, r2D));',
    '#endif',
    'float sunB = smoothstep(0.30, 0.72, texture2D(uAgg, vec2(a * 0.0061, l * 0.021) + uSeed.xy).b);',
    'asp *= 1.0 + (1.0 - uAs.y * 0.35) * (0.16 + 0.22 * sunB) * (1.0 - 0.65 * wt) * (1.0 - clamp(patchIn + seal, 0.0, 1.0) * 0.7);',
    'asp *= 1.0 + (clump - 0.5) * 0.42 * g3 * (1.0 - 0.45 * wt);',
    'asp *= 1.0 + (vn(vec2(a * 0.13, l * 11.0)) - 0.5) * 0.09 * (1.0 - smoothstep(30.0, 120.0, r2D));',       /* the paver's fine lengthwise lines */
    /* tire marks: pairs of dark lines with a soft start, a streaky middle and a hard end, most of them where cars brake */
    'float skid = 0.0; for (int k = 0; k < R3_NSKID; k++) { float fk = float(k); float L = 47.0 + fk * 19.0; float id = floor(a / L); float x = a - id * L; vec2 q = vec2(id, 503.0 + fk * 23.0);',
    '  if (hs(q) < (0.16 + 0.62 * vBrk) * (0.55 + 0.45 * uAs.y)) { float ln = 7.0 + 22.0 * hs(q + 1.0); float x0 = (L - ln) * hs(q + 2.0); float u3 = (x - x0) / ln; if (u3 > 0.0 && u3 < 1.0) {',
    '    float c = (hs(q + 3.0) - 0.5) * 1.5 * (uHalf - 1.6) + (hs(q + 4.0) - 0.5) * 2.6 * u3 * u3; float dw = abs(abs(l - c) - 0.78); float wd = 0.085 + 0.05 * hs(q + 5.0);',
    '    float ed = 1.0 - smoothstep(wd * 0.55, wd + aa, dw); float side3 = l > c ? 1.0 : 0.45 + 0.55 * hs(q + 6.0); float tex3 = 0.45 + 0.55 * vn(vec2(a * 2.6, l * 38.0)); skid = max(skid, ed * side3 * tex3 * smoothstep(0.0, 0.35, u3) * (1.0 - smoothstep(0.965, 1.0, u3)) * (0.45 + 0.5 * hs(q + 7.0))); } } }',
    'asp *= 1.0 - 0.62 * skid * (0.35 + 0.65 * smoothstep(150.0, 60.0, r2D)); r2Skid = skid;',
    '#endif',
"""
rp("    'diffuseColor.rgb = asp;',\n    'float r2Spec = ", R3.lstrip('\n')+"    'diffuseColor.rgb = asp;',\n    'float r2Spec = ")
rp("    'float oil = exp(-pow(dl / 0.24, 2.0)) * smoothstep(0.58, 0.82, vn(vec2(a * 0.9, l * 3.0 + 40.0))) * 0.7;',",
"""    '#ifdef R3',
    'float r2Skid = 0.0; float oil = exp(-pow(dl / 0.20, 2.0)) * (0.16 * vn(vec2(a * 0.07, sgn * 21.0)) + 0.55 * smoothstep(0.70, 0.84, vn(vec2(a * 3.1, l * 6.0 + 40.0))) * smoothstep(0.45, 0.7, vn(vec2(a * 0.11, 90.0)))) * (0.5 + 0.5 * midAmt);',       /* a faint drip line down the lane with small drops on it, not large floating smudges */
    '#else',
    'float oil = exp(-pow(dl / 0.24, 2.0)) * smoothstep(0.58, 0.82, vn(vec2(a * 0.9, l * 3.0 + 40.0))) * 0.7;',
    '#endif',""")
# uneven light: the normal rocks slowly, as a real road is never flat; the skid and wheel tracks are smoother
rp("""  var R2_GLSL_BUMP = [
""","""  var R2_GLSL_BUMP = [
    '#if defined(R3) && R2_LEVEL >= 1',
    '{ vec3 Tn = normalize(vTanV - normal * dot(vTanV, normal)); vec3 Bn = cross(normal, Tn); float w3 = 1.0 - smoothstep(35.0, 140.0, r2D); vec2 pa = vec2(a * 0.34, l * 0.62), pb = vec2(a * 1.7, l * 2.3); float e3 = 0.35;',
    '  float ha = vn(pa) * 0.9 + vn(pb) * 0.22; float hx3 = vn(pa + vec2(e3 * 0.34, 0.0)) * 0.9 + vn(pb + vec2(e3 * 1.7, 0.0)) * 0.22; float hy3 = vn(pa + vec2(0.0, e3 * 0.62)) * 0.9 + vn(pb + vec2(0.0, e3 * 2.3)) * 0.22;',
    '  normal = normalize(normal - (Tn * (hx3 - ha) + Bn * (hy3 - ha)) * 0.17 * w3); }',
    '#endif',
""")
rp("sh.fragmentShader = '#define R2_FULL ' + (SURF3 ? 0 : 1)","if (ROAD3) sh.uniforms.uSky3 = { value: new THREE.Color(pal.horizon) }; sh.fragmentShader = (ROAD3 ? '#define R3\\nuniform vec3 uSky3;\\n#define R3_NSKID ' + (level === 2 ? 2 : 1) + '\\n' : '') + '#define R2_FULL ' + (SURF3 ? 0 : 1)")
rp("        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\\n' + R2_GLSL_BUMP);","        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\\n' + R2_GLSL_BUMP).replace('#include <envmap_fragment>', '#ifdef R3\\n{ float g3v = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); float sh3 = pow(g3v, 9.0) * (0.42 + 0.30 * wt + 0.25 * r2Skid + 0.25 * clamp(seal + ring, 0.0, 1.0)) * (0.55 + 0.45 * uAs.z); float l3 = dot(outgoingLight, vec3(0.3333)); outgoingLight = mix(outgoingLight, uSky3 * clamp(l3 * 3.6, 0.0, 0.92), clamp(sh3, 0.0, 0.55)); }\\n#endif\\n#include <envmap_fragment>');")
rp("return 'road2-asphalt-' + level +","return 'road2-asphalt-' + (ROAD3 ? 'r3-' : '') + level +")
# ---------- sparks ----------
SP = r"""
  /* (sparks, looks only) hot metal: thin streaks drawn along the way each spark flies, white hot at first, then orange, then dull red. They fall, bounce off the road and lose speed. One pool, one draw call; idle sparks cost nothing. */
  function Sparks(THREE, parent, N) {
    this.N = N; this.i = 0; this.live = 0; var g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.h = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N); this.g0 = new Float32Array(N);
    this.aP = new THREE.InstancedBufferAttribute(this.p, 3); this.aV = new THREE.InstancedBufferAttribute(this.v, 3); this.aH = new THREE.InstancedBufferAttribute(this.h, 3); [this.aP, this.aV, this.aH].forEach(function (a) { a.setUsage(THREE.DynamicDrawUsage); });
    g.setAttribute('iP', this.aP); g.setAttribute('iV', this.aV); g.setAttribute('iH', this.aH); g.instanceCount = N;       /* iH: heat 1..0, width in metres, streak length in seconds */
    var mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 iP; attribute vec3 iV; attribute vec3 iH; varying float vH; varying vec2 vQ; void main(){ vH = iH.x; vQ = position.xy; if (iH.x <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 A = modelViewMatrix * vec4(iP, 1.0), B = modelViewMatrix * vec4(iP - iV * iH.z, 1.0); vec2 d = A.xy / max(0.1, -A.z) - B.xy / max(0.1, -B.z); float L = length(d); d = L > 1e-5 ? d / L : vec2(0.0, 1.0); vec4 m = mix(B, A, position.y); float w = max(iH.y, -m.z * 0.0011); m.xy += vec2(-d.y, d.x) * position.x * w + d * (position.y - 0.5) * 2.0 * w; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying float vH; varying vec2 vQ; void main(){ float c = 1.0 - abs(vQ.x), e = smoothstep(0.0, 0.35, vQ.y) * (1.0 - smoothstep(0.94, 1.0, vQ.y)); vec3 k = mix(vec3(0.85, 0.16, 0.02), vec3(1.0, 0.55, 0.12), smoothstep(0.05, 0.45, vH)); k = mix(k, vec3(1.0, 0.93, 0.74), smoothstep(0.55, 0.95, vH) * c); gl_FragColor = vec4(k * (0.7 + 1.5 * c), c * (0.25 + 0.75 * e) * smoothstep(0.0, 0.18, vH)); }' });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false; this.mesh.name = 'sparks3'; parent.add(this.mesh);
  }
  Sparks.prototype.clear = function () { for (var k = 0; k < this.N; k++) { this.life[k] = 0; this.h[k * 3] = 0; } this.live = 0; this.mesh.visible = false; this.aH.needsUpdate = true; };
  /** x,y,z: where; vx,vy,vz: speed (m/s); life (s); w: width (m); gy: height of the ground under it */
  Sparks.prototype.emit = function (x, y, z, vx, vy, vz, life, w, gy) { var k = this.i, o = k * 3; this.i = (k + 1) % this.N; this.p[o] = x; this.p[o + 1] = y; this.p[o + 2] = z; this.v[o] = vx; this.v[o + 1] = vy; this.v[o + 2] = vz; this.life[k] = this.max[k] = life; this.g0[k] = gy; this.h[o] = 1; this.h[o + 1] = w; this.h[o + 2] = 0.022 + 0.014 * Math.random(); this.live = 1; };
  Sparks.prototype.update = function (dt) {
    if (!this.live) { if (this.mesh.visible) this.mesh.visible = false; return; } var n = 0, k, o, dr = Math.pow(0.45, dt);
    for (k = 0; k < this.N; k++) { if (this.life[k] <= 0) continue; o = k * 3; this.life[k] -= dt; if (this.life[k] <= 0) { this.h[o] = 0; continue; } n++;
      this.v[o] *= dr; this.v[o + 2] *= dr; this.v[o + 1] -= 9.8 * dt; this.p[o] += this.v[o] * dt; this.p[o + 1] += this.v[o + 1] * dt; this.p[o + 2] += this.v[o + 2] * dt;
      if (this.p[o + 1] < this.g0[k] + 0.015 && this.v[o + 1] < 0) { this.p[o + 1] = this.g0[k] + 0.015; this.v[o + 1] *= -(0.25 + 0.3 * Math.random()); this.v[o] = this.v[o] * 0.72 + (Math.random() - 0.5) * 1.2; this.v[o + 2] = this.v[o + 2] * 0.72 + (Math.random() - 0.5) * 1.2; this.life[k] *= 0.85; }
      this.h[o] = Math.max(0.001, this.life[k] / this.max[k]); }
    this.live = n; this.mesh.visible = n > 0; this.aP.needsUpdate = this.aV.needsUpdate = this.aH.needsUpdate = true;
  };
"""
rp("  return { Trails: Trails, Smoke: Smoke, Smoke2: Smoke2 };", SP.lstrip('\n')+"  return { Trails: Trails, Smoke: Smoke, Smoke2: Smoke2, Sparks: Sparks };")
rp("smoke: new TGKFX.Smoke(THREE, world.root), smoke2: new","smoke: new TGKFX.Smoke(THREE, world.root), sparks: SPK3 ? new TGKFX.Sparks(THREE, world.root, qName === 'low' ? 140 : qName === 'high' ? 420 : 260) : null, smoke2: new")
rp("FX.trails.reset(); FX.smoke.clear(); if (FX.smoke2) FX.smoke2.clear();","FX.trails.reset(); FX.smoke.clear(); if (FX.sparks) FX.sparks.clear(); if (FX.smoke2) FX.smoke2.clear();")
rp("catch (e) { } FX.smoke.update(dt, scale); if (FX.smoke2)","catch (e) { } FX.smoke.update(dt, scale); if (FX.sparks) FX.sparks.update(dt); if (FX.smoke2)")
FXC = r"""
  /* (sparks, looks only) what flies off depends on what was hit: steel and concrete throw sparks, a boulder throws stone chips, dust and a few sparks, a tree throws bark, splinters and needles */
  var SPK3 = !/[?&]sparks3=0\b/.test(location.search), hitLi = null, WOOD3 = [[0.62, 0.46, 0.28], [0.36, 0.26, 0.18], [0.74, 0.60, 0.40]], STONE3 = [[0.52, 0.51, 0.49], [0.40, 0.39, 0.38], [0.64, 0.62, 0.58]], LEAF3 = [[0.16, 0.32, 0.14], [0.22, 0.40, 0.18]];
  function hitKind() { var li = sim.lastImpact; if (li && li !== hitLi) { hitLi = li; return li.rock ? (track.biome === 'industrial' ? 'steel' : 'stone') : (track.biome === 'industrial' ? 'steel' : 'wood'); } return 'wall'; }
  /** where the car touches a wall beside the road: the point, and the way out of the wall */
  function wallTouch() { var i = sim.idx, nx = track.TZ[i], nz = -track.TX[i], lat = (sim.x - track.X[i]) * nx + (sim.z - track.Z[i]) * nz, sd = lat >= 0 ? 1 : -1, R = track.rail && track.rail[sd] && track.rail[sd][i], out = R && Math.abs(lat) > R ? -1 : 1, fx = Math.sin(sim.yaw), fz = Math.cos(sim.yaw), f = (fx * nx + fz * nz) * sd * out, s = (fz * nx - fx * nz) * sd * out, lx = Math.abs(s) < 0.1 ? 0 : s > 0 ? 0.95 : -0.95, lz = Math.abs(f) < 0.06 ? 0 : f > 0 ? 2.1 : -2.1; return { x: sim.x + fz * lx + fx * lz, z: sim.z - fx * lx + fz * lz, nx: -nx * sd * out, nz: -nz * sd * out }; }
  function sparkBurst3(x, y, z, nx, nz, vx, vz, n, pow) { if (!FX || !FX.sparks) return; if (CX_LITE) n = Math.ceil(n * 0.45); for (var i = 0; i < n; i++) { var a = Math.random(), f = 0.25 + 0.6 * Math.random(), b = pow * (0.3 + a * a), t = (Math.random() - 0.5) * pow * 1.1; FX.sparks.emit(x + (Math.random() - 0.5) * 0.35, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.35, vx * f + nx * b - nz * t, 0.6 + Math.random() * pow * 0.55, vz * f + nz * b + nx * t, 0.25 + Math.random() * 0.75, 0.006 + Math.random() * 0.009, sim.y); } }
  function chips3(p, vx, vz, n, C) { if (CX_LITE) n = Math.ceil(n * 0.5); for (var i = 0; i < n; i++) FX.smoke.emit(p.x, sim.y + 0.3 + Math.random() * 0.8, p.z, vx, vz, 0.6 + Math.random() * 0.4, 'debris', C[Math.floor(Math.random() * C.length)]); }
  function impactFx3(mag, p, li, vx, vz) {
    var k = hitKind(), nx = 0, nz = 0, i; if (k === 'wall') { if (!track.rail) return false; var w = wallTouch(); p.x = w.x; p.z = w.z; nx = w.nx; nz = w.nz; } else { var c = Math.cos(sim.yaw), s = Math.sin(sim.yaw); nx = li.nx * c + li.nz * s; nz = -li.nx * s + li.nz * c; }
    if (k === 'steel' || k === 'wall') sparkBurst3(p.x, sim.y + 0.35, p.z, nx, nz, vx, vz, Math.min(90, 14 + mag * 5), 3 + mag * 0.35);
    else if (k === 'stone') { sparkBurst3(p.x, sim.y + 0.3, p.z, nx, nz, vx, vz, Math.min(34, 5 + mag * 1.8), 2.5 + mag * 0.25); chips3(p, vx * 0.25, vz * 0.25, Math.min(22, 4 + mag), STONE3); }
    else { chips3(p, vx * 0.3, vz * 0.3, Math.min(24, 5 + mag), WOOD3); if (track.biome !== 'desert') chips3(p, vx * 0.15, vz * 0.15, Math.min(14, 2 + mag * 0.6), LEAF3); }
    for (i = 0; i < Math.min(9, 2 + Math.round(mag * 0.35)); i++) FX.smoke.emit(p.x, sim.y + 0.3, p.z, vx * 0.12, vz * 0.12, 0.8, k === 'wood' ? 'dust' : 'smoke', k === 'wood' ? undefined : k === 'stone' || k === 'wall' ? [0.66, 0.64, 0.60] : [0.55, 0.55, 0.56]);
    return true;
  }
  /** a streak of sparks while metal drags: along a wall or container, or the roof, sill or floor on the road */
  function dragSparks3(sp) {
    var sx = Math.sin(sim.yaw), cz = Math.cos(sim.yaw), wvx = sim.u * sx + sim.v * cz, wvz = sim.u * cz - sim.v * sx, tar = Math.abs(sim.lat || 0) < track.width / 2 + 1, x = sim.x, z = sim.z, y = sim.y + 0.08, nx = 0, nz = 0, n = Math.min(12, 2 + sp * 0.22);
    if (!sim.rolled && track.rail && sim.rIn !== undefined && sim.lastImpact === hitLi) { var w = wallTouch(); x = w.x; z = w.z; nx = w.nx; nz = w.nz; y = sim.y + 0.5; } else if (!sim.rolled && sim.lastImpact) { var q = worldPt(sim.lastImpact.x, sim.lastImpact.z); x = q.x; z = q.z; y = sim.y + 0.5; if (track.biome !== 'industrial') n = Math.ceil(n * 0.25); } else if (!tar) return;
    if (CX_LITE) n = Math.ceil(n * 0.5); for (var i = 0; i < n; i++) { var f = 0.35 + 0.5 * Math.random(); FX.sparks.emit(x + (Math.random() - 0.5) * (nx || nz ? 0.3 : 1.5), y, z + (Math.random() - 0.5) * (nx || nz ? 0.3 : 1.5), wvx * f + nx * Math.random() * 3 + (Math.random() - 0.5) * 2, 0.4 + Math.random() * 2.4, wvz * f + nz * Math.random() * 3 + (Math.random() - 0.5) * 2, 0.2 + Math.random() * 0.6, 0.005 + Math.random() * 0.008, sim.y); }
  }
"""
rp("  function onCrash(mag) {\n", FXC.lstrip('\n')+"  function onCrash(mag) {\n")
rp("    if (FX && mag > 3) {\n      var n = Math.min(26,","    if (FX && mag > 1 && FX.sparks && impactFx3(mag, p, li || { nx: 0, nz: 1 }, vx, vz)) { } else if (FX && mag > 3) {\n      var n = Math.min(26,")
rp("    if (!FX) return; var sx = Math.sin(sim.yaw), cz = Math.cos(sim.yaw), tarmac =","    if (!FX) return; if (FX.sparks) dragSparks3(sp); var sx = Math.sin(sim.yaw), cz = Math.cos(sim.yaw), tarmac =")
rp("1, tarmac ? 'spark' : 'dust');\n    if (Math.random() < 0.6)","1, tarmac ? (FX.sparks ? 'smoke' : 'spark') : 'dust');\n    if (Math.random() < 0.6)")
rp("sfx('land', ev.land); }","sfx('land', ev.land); if (FX && FX.sparks && ev.land > 5 && !sim.rolled && Math.abs(sim.lat || 0) < track.width / 2 + 1) { var lsx = Math.sin(sim.yaw), lcz = Math.cos(sim.yaw); for (var ls = 0; ls < 2; ls++) sparkBurst3(sim.x + lsx * (ls ? 1.7 : -1.7), sim.y + 0.04, sim.z + lcz * (ls ? 1.7 : -1.7), 0, 0, sim.u * lsx * 0.8, sim.u * lcz * 0.8, Math.min(26, ev.land * 2), 1.6); } }       /* the floor meets the road after a big drop */")
open(p,'w').write(s); open('/tmp/mg/rf1.html','w').write(s); print('ok',len(s))
