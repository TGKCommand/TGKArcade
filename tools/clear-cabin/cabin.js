/* NOTHING INSIDE THE CAR (tools/clear-cabin), looks only. Dust, smoke, spray, rain, snow, grass and branches are left out wherever they would be inside the car's own shape: the shape is measured from the car that is drawn (how high it is at 16 places from tail to nose, how wide, where its floor is). Never read by the driving. ?cab=0 = off */
window.TGKCab = (function () {
  var off = /[?&]cab=0/.test(location.search), U = { uCbI: { value: null }, uCbT: { value: new Float32Array(16) }, uCbD: { value: null }, uCbH: { value: 720 } }, car = null, T = null;
  function init() { if (!T && window.THREE) { T = window.THREE; U.uCbI.value = new T.Matrix4(); U.uCbD.value = new T.Vector4(0, 0, 0, 0); } return !!T && !off; }
  /* q: a point seen from the car (x out, y up, z ahead). Below 0: inside the car, by so many meters */
  var GL = 'uniform mat4 uCbI; uniform float uCbT[16]; uniform vec4 uCbD;\nvec3 cbCar(vec3 v) { return (uCbI * vec4((v - viewMatrix[3].xyz) * mat3(viewMatrix), 1.0)).xyz; }\nfloat cbTop(float z) { float f = clamp((z - uCbD.y) / (uCbD.z - uCbD.y), 0.0, 0.9999) * 15.0, a = 0.0, b = 0.0; int i0 = int(floor(f)); for (int i = 0; i < 16; i++) { if (i == i0) a = uCbT[i]; if (i == i0 + 1) b = uCbT[i]; } return mix(a, b, fract(f)); }\nfloat cbOut(vec3 q) { if (uCbD.x < 0.1) return 9.0; float t = cbTop(q.z), w = uCbD.x * (1.0 - 0.34 * smoothstep(0.90, 1.45, q.y)); return max(max(abs(q.x) - w, max(q.z - uCbD.z, uCbD.y - q.z)), max(q.y - t, uCbD.w - q.y)); }\n';
  function uni(sh) { sh.uniforms.uCbI = U.uCbI; sh.uniforms.uCbT = U.uCbT; sh.uniforms.uCbD = U.uCbD; sh.uniforms.uCbH = U.uCbH; }
  function end(s, add) { var k = s.lastIndexOf('}'); return s.slice(0, k) + add + s.slice(k); }
  function open(s, decl, first) { return s.replace(/void\s+main\s*\(\s*\)\s*\{/, function (m) { return decl + m + first; }); }
  return { U: U, GL: GL,
    /* soft round puffs: each pixel of the puff is tested, so a puff may hang over the hood and still stay out of the cabin */
    puffs: function (o) { if (!o || !o.material || !init()) return o; var m = o.material; if (m.userData.cab) return o; m.userData.cab = 1; uni(m);
      m.vertexShader = end(open(m.vertexShader, 'varying vec4 vCb; varying float vCbN; uniform float uCbH;\n' + GL, ''), ' vCb = vec4(gl_Position.x / projectionMatrix[0][0], gl_Position.y / projectionMatrix[1][1], -gl_Position.w, gl_PointSize / uCbH * 2.0 * gl_Position.w / projectionMatrix[1][1]); vec3 cq = cbCar(vCb.xyz); vCbN = uCbD.x > 0.1 && gl_Position.w > 0.0 && length(cq) < 3.4 + 0.75 * vCb.w ? 1.0 : 0.0; ');
      m.fragmentShader = end(open(m.fragmentShader, 'varying vec4 vCb; varying float vCbN;\n' + GL, ' float cbK = 1.0; if (vCbN > 0.5) { cbK = smoothstep(-0.02, 0.10, cbOut(cbCar(vCb.xyz + vec3(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y, 0.0) * vCb.w))); if (cbK < 0.01) discard; } '), ' gl_FragColor.a *= cbK; ');
      m.needsUpdate = true; return o; },
    /* rain: a streak whose drop is inside the car is not drawn. at: the drop's place in the world, as the shader writes it */
    drops: function (o, at) { if (!o || !init()) return o; var m = o.material; uni(m); m.vertexShader = end(open(m.vertexShader, GL, ''), ' if (cbOut((uCbI * vec4(' + at + ', 1.0)).xyz) < 0.06) gl_Position = vec4(9.0, 9.0, 9.0, 1.0); '); m.needsUpdate = true; return o; },
    /* grass, bushes, branches: pictures with holes, which already leave pixels out */
    leaves: function (sh) { if (!init() || sh.vertexShader.indexOf('#include <project_vertex>') < 0 || sh.fragmentShader.indexOf('vCbV') >= 0) return; uni(sh);
      sh.vertexShader = 'varying vec3 vCbV;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vCbV = mvPosition.xyz;');
      sh.fragmentShader = open(sh.fragmentShader, 'varying vec3 vCbV;\n' + GL, ' { vec3 cq = cbCar(vCbV); if (abs(cq.x) < 1.2 && abs(cq.z) < 3.4 && cbOut(cq) < 0.0) discard; } '); },
    /* the shape of the car that is drawn */
    fit: function (c) { if (!init() || !c || !c.body) return; var t0 = performance.now(), D = U.uCbD.value, G = new T.Matrix4(), M = new T.Matrix4(), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], best = null, n = 0; c.body.updateMatrixWorld(true); G.copy(c.body.matrixWorld).invert();
      c.body.traverse(function (o) { if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return; for (var q = o; q && q !== c.body; q = q.parent) if (q === c.cabinMesh || q === c.cockpit) return; var k = o.geometry.attributes.position.count; if (k > n && o.material !== c.glass) { n = k; best = o; } }); car = c; if (!best) return;
      var P = best.geometry.attributes.position, I = best.geometry.index, N = I ? I.count : P.count, st = Math.max(1, Math.floor(N / 3 / 9000)) * 3, z0 = 9, z1 = -9, W = 0, pts = [], i, j, k; M.multiplyMatrices(G, best.matrixWorld);
      for (i = 0; i + 2 < N; i += st) { for (j = 0; j < 3; j++) { v[j].fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(M); z0 = Math.min(z0, v[j].z); z1 = Math.max(z1, v[j].z); W = Math.max(W, Math.abs(v[j].x)); }
        if (Math.min(Math.abs(v[0].x), Math.abs(v[1].x), Math.abs(v[2].x)) < 0.5) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) { var q = v[(j + 1) % 3], f = k / 3; pts.push(v[j].z + (q.z - v[j].z) * f, v[j].y + (q.y - v[j].y) * f); } }
      var H = new Float32Array(16); for (i = 0; i < pts.length; i += 2) { var b = (pts[i] - z0) / (z1 - z0) * 15, lo = Math.max(0, Math.floor(b - 0.25)), hi = Math.min(15, Math.ceil(b + 0.25)); for (k = lo; k <= hi; k++) if (Math.abs(b - k) < 0.75 && pts[i + 1] > H[k]) H[k] = pts[i + 1]; }
      /* glass is its own piece: the roofline is drawn over the gap where the windshield and the rear window are */
      for (i = 1; i < 15; i++) { for (var l = i - 1; l > 0 && !H[l]; l--); } for (i = 0; i < 16; i++) { var a = 0, r = 0; for (k = 0; k < i; k++) a = Math.max(a, H[k]); for (k = i + 1; k < 16; k++) r = Math.max(r, H[k]); if (!H[i]) H[i] = Math.min(a, r); }
      if (!(z1 - z0 > 3 && z1 - z0 < 6.5 && W > 0.7 && W < 1.4)) { D.set(0, 0, 0, 0); return; } U.uCbT.value.set(H); D.set(Math.min(W, 1.02) - 0.03, z0 + 0.03, z1 - 0.03, 0.10); this.ms = performance.now() - t0; this.hull = { W: W, z0: z0, z1: z1, H: [].map.call(H, function (x) { return +x.toFixed(2); }), from: best.name }; },
    /* once a frame, after the car is placed */
    tick: function (c, h, on) { if (!init()) return; if (c !== car) { try { this.fit(c); } catch (e) { U.uCbD.value.set(0, 0, 0, 0); window.__cabErr = String(e && e.stack || e); } this.w = U.uCbD.value.x; } U.uCbD.value.x = on && c && c.group.visible ? this.w || 0 : 0; if (!c) return; c.body.updateWorldMatrix(true, false); U.uCbI.value.copy(c.body.matrixWorld).invert(); U.uCbH.value = h; } };
})();
