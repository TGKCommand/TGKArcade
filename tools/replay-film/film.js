/* REPLAY FILM (looks only, a replay of one car seen from outside). The game draws its normal picture into a texture instead of straight to the screen, and one camera pass follows: dark contact under the car, a little blur from the
   camera's, the car's and the wheels' own movement, and a film grade. Nothing here is read by the driving. ?film=0 turns it off. */
window.TGKFilm = (function () {
  var F = { on: !/[?&]film=0\b/.test(location.search), q: 2, err: '' }, S = null, T3 = null, last = null;
  var VS = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  var POS = 'uniform highp sampler2D tD; uniform mat4 iP; vec3 vp(vec2 u) { vec4 p = iP * vec4(u * 2.0 - 1.0, texture2D(tD, u).x * 2.0 - 1.0, 1.0); return p.xyz / p.w; }\n' +
    'float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }\n';
  var CAR = 'uniform mat4 iC; uniform vec3 low; uniform vec4 wh[4]; uniform vec4 wa[4];\n' +       /* wh: a wheel's middle as the camera sees it, and its radius. wa: its axle, and how far it turns while the shutter is open */
    'int wheelAt(vec3 P) { for (int i = 0; i < 4; i++) { vec3 r = P - wh[i].xyz; float a = dot(r, wa[i].xyz); if (abs(a) < 0.15 && length(r - a * wa[i].xyz) < wh[i].w) return i; } return -1; }\n' +
    'float carAt(vec3 P) { vec3 q = (iC * vec4(P, 1.0)).xyz; if (abs(q.x) < 1.12 && q.y > low.x + low.y * q.x + low.z * q.z && q.y < 1.9 && abs(q.z) < 2.65) return 1.0; return wheelAt(P) >= 0 ? 1.0 : 0.0; }\n';
  /* half size: is it the car */
  var AO = POS + CAR + 'varying vec2 vU; void main() { float z = texture2D(tD, vU).x; gl_FragColor = vec4(0.0, z < 0.99999 ? carAt(vp(vU)) : 0.0, 0.0, 1.0); }';
  var FI = POS + CAR + 'varying vec2 vU; uniform sampler2D tC; uniform sampler2D tA; uniform mat4 P9; uniform mat4 pS; uniform mat4 pC; uniform vec4 wq[4]; uniform vec2 px; uniform float asp; uniform float ins;\n' +
    'vec2 pr(vec3 p) { vec4 c = P9 * vec4(p, 1.0); return c.xy / c.w * 0.5 + 0.5; } vec2 prv(mat4 m, vec3 p) { vec4 c = m * vec4(p, 1.0); return c.w < 0.05 ? vU : c.xy / c.w * 0.5 + 0.5; }\n' +
    'void main() { float z = texture2D(tD, vU).x; vec3 P = vp(vU), c = texture2D(tC, vU).rgb; bool sky = z >= 0.99999; int w = sky ? -1 : wheelAt(P); float car = sky ? 0.0 : w >= 0 ? 1.0 : carAt(P), n = 1.0, j = ign(gl_FragCoord.xy); vec2 v = vU - prv(car > 0.5 ? pC : pS, P); v *= min(1.0, 0.014 / max(1e-5, length(v * vec2(asp, 1.0))));\n' +
    ' if (w >= 0) { vec4 W = w == 0 ? wh[0] : w == 1 ? wh[1] : w == 2 ? wh[2] : wh[3], A = w == 0 ? wa[0] : w == 1 ? wa[1] : w == 2 ? wa[2] : wa[3]; vec3 r = P - W.xyz; float h = dot(r, A.xyz); vec3 rp = r - h * A.xyz, q = cross(A.xyz, rp); if (abs(A.w) > 0.01) for (int i = 0; i < 8; i++) { float t = (float(i) + j) / 8.0 - 0.5, an = t * A.w; vec2 u = pr(W.xyz + h * A.xyz + rp * cos(an) + q * sin(an)); if (texture2D(tA, u).g > 0.5) { c += texture2D(tC, u).rgb; n += 1.0; } } }\n' +
    ' else if (length(v / px) > 1.5) for (int i = 0; i < 6; i++) { vec2 u = clamp(vU + v * ((float(i) + j) / 6.0 - 0.5), vec2(0.001), vec2(0.999)); if (abs(texture2D(tA, u).g - car) < 0.5) { c += texture2D(tC, u).rgb; n += 1.0; } }\n' +
    ' c /= n;\n' +
    /* the ground under the car: little sky gets there, and least where a tire stands. Worked out from the car's own outline, so it is smooth and cannot flicker. It fades out with height instead of stopping at an edge, so a stone or a rut under the car is shaded like the rest */
    ' if (ins < 0.5 && !sky && w < 0) { vec3 q = (iC * vec4(P, 1.0)).xyz; float gy = q.y - (low.x + low.y * q.x + low.z * q.z), hi = 1.0 - smoothstep(0.0, 0.16, gy); if (hi > 0.0 && abs(q.x) < 2.0 && abs(q.z) < 3.5) { vec2 e = abs(q.xz) - vec2(0.62, 1.95); float sd = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0), u = 0.52 * (1.0 - smoothstep(-0.40, 0.62, sd)); for (int i = 0; i < 4; i++) { vec2 k = (q.xz - wq[i].xz) * vec2(1.0, 0.75); u = max(u, 0.68 * (1.0 - smoothstep(0.02, 0.36, length(k))) * (1.0 - smoothstep(0.05, 0.30, wq[i].y - q.y))); } c *= 1.0 - u * hi * (1.0 - smoothstep(0.15, 0.80, -gy)) * (1.0 - smoothstep(0.26, 0.46, dot(c, vec3(0.299, 0.587, 0.114)))); } }\n' +
    ' float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 0.95); c = pow(c, vec3(0.95)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.18); vec2 g = (vU - 0.5) * vec2(min(asp, 1.8) / 1.8, 1.0); c *= 1.0 - 0.16 * smoothstep(0.10, 0.62, dot(g, g) * 1.35); gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }';
  function mat(fs, u, def) { return new T3.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, defines: def || {}, depthTest: false, depthWrite: false, toneMapped: false, fog: false }); }
  function free() { if (!S) return; [S.main, S.ao].forEach(function (r) { if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } }); [S.mAo, S.mF].forEach(function (m) { m.dispose(); }); S.quad.geometry.dispose(); S = null; last = null; }
  function make(T, R, w, h, small) { T3 = T; var rt = function (a, b) { return new T.WebGLRenderTarget(Math.max(4, a | 0), Math.max(4, b | 0), { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false, stencilBuffer: false }); };
    var main = new T.WebGLMultisampleRenderTarget(w, h, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, stencilBuffer: false, format: T.RGBAFormat }); main.samples = small ? 2 : 4; main.texture.encoding = R.outputEncoding; main.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); main.depthTexture.minFilter = main.depthTexture.magFilter = T.NearestFilter;
    var V4 = function () { return [0, 1, 2, 3].map(function () { return new T.Vector4(0, -99, 0, 0); }); }, M = function () { return { value: new T.Matrix4() }; }, U = { tD: { value: main.depthTexture }, iP: M(), iC: M(), low: { value: new T.Vector3(0.13, 0, 0) }, wh: { value: V4() }, wa: { value: V4() }, wq: { value: V4() }, P9: M(), pS: M(), pC: M(), tC: { value: main.texture }, px: { value: new T.Vector2(1 / w, 1 / h) }, asp: { value: w / h }, ins: { value: 0 } };
    var ao = rt(w / 2, h / 2); U.tA = { value: ao.texture };
    var q = new T.Mesh(new T.PlaneGeometry(2, 2), null), sc = new T.Scene(); q.frustumCulled = false; sc.add(q);
    S = { w: w, h: h, R: R, main: main, ao: ao, U: U, quad: q, sc: sc, cam: new T.Camera(), mAo: mat(AO, U), mF: mat(FI, U),
      v: new T.Vector3(), a: new T.Vector3(), f: new T.Vector3(), d: new T.Vector3(), m: new T.Matrix4(), m2: new T.Matrix4(), ic: new T.Matrix4() }; }
  function pass(m, rt) { S.quad.material = m; S.R.setRenderTarget(rt); S.R.render(S.sc, S.cam); }
  /** o: { car, spin: [4 turning speeds, rad/s], speed: how fast the replay runs (0 while it stands still), dt, lens } . false: nothing was drawn, the game draws as always */
  F.draw = function (T, R, scene, cam, o) {
    if (!F.on || F.q < 1 || !o.car || !R.capabilities.isWebGL2 || !T.WebGLMultisampleRenderTarget) return false;
    var c = R.domElement, w = c.width, h = c.height, G = R.getContext(), ac = R.autoClear, su = R.shadowMap.autoUpdate;
    try {
      if (!S || S.w !== w || S.h !== h || S.R !== R) { free(); make(T, R, w, h, o.small); S.main.samples = o.small ? 2 : 4; }
      R.setRenderTarget(S.main); R.render(scene, cam);
      if (!F.ok) { R.setRenderTarget(S.main); if (G.checkFramebufferStatus(G.FRAMEBUFFER) !== G.FRAMEBUFFER_COMPLETE) throw new Error('film: buffer'); F.ok = true; }
      var U = S.U, car = o.car.group, vw = cam.matrixWorldInverse, i, k = o.speed > 0 && o.dt > 0 ? Math.min(1.5, (1 / 250) / o.dt) : 0, W = o.car.wheels || [], cp = S.v.setFromMatrixPosition(cam.matrixWorld);
      U.P9.value.copy(cam.projectionMatrix); U.iP.value.copy(cam.projectionMatrixInverse || S.m.copy(cam.projectionMatrix).invert()); S.ic.copy(car.matrixWorld).invert(); U.iC.value.multiplyMatrices(S.ic, cam.matrixWorld);
      var cut = !last || last.cam.distanceTo(cp) > 9 || Math.abs(last.fov - cam.fov) > 6; if (cut) last = { cam: new T.Vector3(), V: new T.Matrix4(), C: new T.Matrix4(), P: new T.Matrix4() };
      if (cut || !k) { U.pS.value.copy(cam.projectionMatrix); U.pC.value.copy(cam.projectionMatrix); }
      else { /* where this point of the world, and this point of the car, was when the shutter opened: a part k of the last frame's movement */ var mix = function (out, prev) { for (var e = 0; e < 16; e++) out.elements[e] = S.I.elements[e] + (prev.elements[e] - S.I.elements[e]) * k; return out.premultiply(cam.projectionMatrix); }; S.I = S.I || new T.Matrix4(); S.m.multiplyMatrices(last.V, cam.matrixWorld); U.pS.value.copy(mix(S.m2, S.m)); S.m.multiplyMatrices(last.C, S.ic).premultiply(last.V).multiply(cam.matrixWorld); U.pC.value.copy(mix(S.m2, S.m)); }
      last.cam.copy(cp); last.fov = cam.fov; last.V.copy(vw); last.C.copy(car.matrixWorld);
      S.f.set(0, 0, 1).transformDirection(car.matrixWorld); S.d.set(0, -1, 0).transformDirection(car.matrixWorld); var B = [];
      for (i = 0; i < 4; i++) { var wm = W[i]; if (!wm || o.inside) { U.wh.value[i].set(0, -999, 0, 0); U.wq.value[i].set(0, -999, 0, 0); continue; } var e = wm.matrixWorld.elements; S.v.set(e[12], e[13], e[14]); var p = S.a.copy(S.v).applyMatrix4(S.ic); U.wq.value[i].set(p.x, p.y - 0.36, p.z, 0); B.push([p.x, p.y - 0.3815, p.z]); S.v.applyMatrix4(vw); U.wh.value[i].set(S.v.x, S.v.y, S.v.z, 0.379);
        S.a.set(e[0], e[1], e[2]).normalize(); S.v.crossVectors(S.a, S.d); var sg = S.v.dot(S.f) > 0 ? -1 : 1; S.a.transformDirection(vw); U.wa.value[i].set(S.a.x, S.a.y, S.a.z, k ? Math.max(-1.1, Math.min(1.1, sg * (o.spin[i] || 0) * o.speed / 250)) : 0); }
      U.ins.value = o.inside ? 1 : 0; if (B.length === 4) { /* the plane the four tires stand on, which leans when the car does: what is lower is road */ var mx = 0, my = 0, mz = 0, xx = 1e-6, zz = 1e-6, xy = 0, zy = 0; B.forEach(function (b) { mx += b[0] / 4; my += b[1] / 4; mz += b[2] / 4; }); B.forEach(function (b) { xx += (b[0] - mx) * (b[0] - mx); xy += (b[0] - mx) * (b[1] - my); zz += (b[2] - mz) * (b[2] - mz); zy += (b[2] - mz) * (b[1] - my); }); U.low.value.set(my - xy / xx * mx - zy / zz * mz + o.low, xy / xx, zy / zz); } else U.low.value.set(o.low, 0, 0); 
      R.shadowMap.autoUpdate = false; var n9 = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false;
      pass(S.mAo, S.ao); pass(S.mF, null);
      R.shadowMap.needsUpdate = n9; R.shadowMap.autoUpdate = su; return true;
    } catch (x) { F.err = window.__filmErr = String(x && x.stack || x); F.on = false; R.shadowMap.autoUpdate = su; R.autoClear = ac; try { R.setRenderTarget(null); free(); } catch (y) { } return false; } };
  F.end = function () { free(); F.slow = 0; F.em = 16; F.n = 0; };
  /** the film pass is an extra: a device that draws the replay slower than about 25 pictures a second for a second or two goes back to the plain picture until the page is opened again. The sharpness is never touched */
  F.pace = function (ms) { F.n = (F.n || 0) + 1; if (F.n < 45) return; F.em = (F.em || 16) + (Math.min(ms, 80) - (F.em || 16)) * 0.08; F.slow = F.em > 40 ? (F.slow || 0) + 1 : 0; if (F.slow > 45 && F.q > 0) { F.q = 0; free(); } };
  return F;
})();
