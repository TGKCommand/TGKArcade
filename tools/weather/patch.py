"""Puts the weather engine and its picture into index.html. python3 tools/weather/patch.py  (run once on a clean main; refuses to run twice)
Dormant: with no window.__wx set the game is drawn exactly as before. window.__wx is set by the staff page only."""
import os,re,sys
D=os.path.dirname(os.path.abspath(__file__));p=os.path.join(D,'../../index.html');s=open(p,encoding='utf8').read()
if 'var TGKWX = ' in s: sys.exit('already patched')
def r(a,b,n=1):
    global s
    if s.count(a)!=n: sys.exit('anchor %d times: %s'%(s.count(a),a[:110]))
    s=s.replace(a,b)
# 1 the engine and the tire rules, inside the physics core
sys.path.insert(0,D); import core_patch; s=core_patch.patch(s)
r("var VERSION = 'modes.14';","var VERSION = 'modes.15';")
r("physics: 'gt3-r5.1', next: [","physics: 'gt3-r5.1', next: [{ physics: 'gt3-r6.1', from: '2099-01-01' }, "); r("physics: 'drift-d6.1', next: [","physics: 'drift-d6.1', next: [{ physics: 'drift-d7.1', from: '2099-01-01' }, ")       # weather days, HELD
# 2 live weather in the renderer
r("    WX3 = (SURF3 && look2 && REAL() && mood === 'day' && typeof window !== 'undefined' && WXSET[window.__weather]) ? window.__weather : 'clear'; WET3 = WX3 === 'rain' ? 1 : 0;",
  "    WX3 = (SURF3 && look2 && REAL() && mood === 'day' && typeof window !== 'undefined' && WXSET[window.__weather]) ? window.__weather : 'clear'; WET3 = WX3 === 'rain' ? 1 : 0;\n    WXU = null; if (SURF3 && look2 && REAL() && mood === 'day' && typeof window !== 'undefined' && (window.__wx || track.wx === true) && TGKCore.WX) { WET3 = 1; wxStart(THREE, track); }       /* (weather engine) live weather: the wet and snowy shaders are built once and driven by the engine */")
r("if (WET3) root.add(rainMesh3(THREE, !!(q.scenery && q.scenery <= 200))); }","if (WET3) { var rM3 = rainMesh3(THREE, !!(q.scenery && q.scenery <= 200)); root.add(rM3); if (WXU) { WXU.rain = rM3; WXU.fall = fallMesh3(THREE, !!(q.scenery && q.scenery <= 200)); root.add(WXU.fall); } } }")
r("weather: WX3, wetRoad: WET3,","weather: WX3, wetRoad: WET3 && !WXU ? 1 : 0, wx: WXU ? wxBase(THREE, { sun: sun, hemi: hemi, fill: fill, ridges: ridges, pal: pal, water: water, track: track }) : null,")
# rain amount and wind
r("uVel: { value: new THREE.Vector3() }, uC: { value: new THREE.Color(0xc3ccd4) } }, last = null;","uVel: { value: new THREE.Vector3() }, uC: { value: new THREE.Color(0xc3ccd4) }, uAmt: { value: 1 }, uWnd: { value: new THREE.Vector2(2, 0) } }, last = null;")
r("attribute float aE; uniform float skT; uniform vec3 uCam; uniform vec3 uVel; varying float vA; void main(){ vec3 B = vec3(34.0, 18.0, 34.0); vec3 w = position * B; w.y -= skT * (20.0 + 5.0 * position.x); w.x += skT * 2.0;","attribute float aE; uniform float skT; uniform vec3 uCam; uniform vec3 uVel; uniform float uAmt; uniform vec2 uWnd; varying float vA; void main(){ vec3 B = vec3(34.0, 18.0, 34.0); vec3 w = position * B; w.y -= skT * (20.0 + 5.0 * position.x); w.xz += skT * uWnd;")
r("vec3 v = vec3(2.0, -22.0, 0.0) - uVel;","vec3 v = vec3(uWnd.x, -22.0, uWnd.y) - uVel;")
r("vA = (1.0 - aE * 0.7) * smoothstep(17.0, 9.0, length(w.xz))","vA = step(fract(position.x * 7.31 + position.z * 3.17), uAmt) * (0.6 + 0.4 * uAmt) * (1.0 - aE * 0.7) * smoothstep(17.0, 9.0, length(w.xz))")
r("U.uCam.value.copy(cam.position); }; return m; }","U.uCam.value.copy(cam.position); }; m.userData.U = U; return m; }")
# ground: wet darkening and snow cover from the engine
r("' s3c *= clamp(1.0 + s3h * uS3.y, 0.62, 1.38); diffuseColor.rgb = s3c' + (WET3 ? ' * 0.70' : '') + ';'",
  "' s3c *= clamp(1.0 + s3h * uS3.y, 0.62, 1.38); diffuseColor.rgb = s3c' + (WXU ? ' * (1.0 - 0.32 * uWxG.x)' : WET3 ? ' * 0.70' : '') + ';' + (WXU ? ' { float wxN = ' + (paved ? 'n2 * 0.5 + n1 * 0.5' : 'd1 * 0.5 + gA * 0.5') + '; float wxC = smoothstep(0.0, 1.0, uWxG.y * 1.55 - 0.55 * smoothstep(0.30, 0.70, wxN)) * smoothstep(0.55, 0.80, abs(normalize(vBmN).y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.85, 0.92) * (0.88 + 0.22 * wxN), clamp(wxC, 0.0, 0.96)); }' : '')")
r("      sh.uniforms.uS3 = { value: new T3.Vector3(G[0], G[1], G[2]) };","      if (WXU) { sh.uniforms.uWxG = WXU.g; sh.fragmentShader = 'uniform vec4 uWxG;\\n' + sh.fragmentShader; } sh.uniforms.uS3 = { value: new T3.Vector3(G[0], G[1], G[2]) };")
r("(env === 'alps' ? 'A' : '') + (WET3 ? 'W' : '') +","(env === 'alps' ? 'A' : '') + (WXU ? 'X' : WET3 ? 'W' : '') +")
# rocks and leaves take snow on top
r("up * uTopA); diffuseColor.rgb = c; }'); };","up * uTopA);' + (WXU ? ' c *= 1.0 - 0.22 * uWxG.x; c = mix(c, vec3(0.80, 0.85, 0.92), smoothstep(0.0, 0.9, uWxG.y * 1.5 - 0.5 + 0.5 * rN.y) * smoothstep(0.20, 0.62, rN.y + (a1 - 0.5) * 0.5));' : '') + ' diffuseColor.rgb = c; }'); if (WXU) { sh.uniforms.uWxG = WXU.g; sh.fragmentShader = 'uniform vec4 uWxG;\\n' + sh.fragmentShader; } };")
r("return 'rock3' + (big ? 'B' : '') + (sand ? 'S' : ''); }","return 'rock3' + (big ? 'B' : '') + (sand ? 'S' : '') + (WXU ? 'X' : ''); }")
r("diffuseColor.rgb *= lfT.rgb * ' + (bright || 1.45).toFixed(2) + ';')","diffuseColor.rgb *= lfT.rgb * ' + (bright || 1.45).toFixed(2) + ';' + (WXU ? ' diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.16 * uWxG.x), vec3(0.74, 0.80, 0.86), uWxG.y * 0.78 * smoothstep(0.16, 0.46, lfT.g));' : ''))")
r("return (pk ? pk.call(mat) : '') + 'card3' + (bright || ''); }","return (pk ? pk.call(mat) : '') + 'card3' + (bright || '') + (WXU ? 'X' : ''); }")
r("vec3(0.34, 0.38, 0.22)'); };","vec3(0.34, 0.38, 0.22)'); if (WXU) { sh.uniforms.uWxG = WXU.g; sh.fragmentShader = 'uniform vec4 uWxG;\\n' + sh.fragmentShader; } };")
# road
r("    'float wPud = smoothstep(0.50, 0.66,","    '#ifdef R2_WX\\nvec4 wxT = wxAt(vRd.x, vRd.y); float wxE = vn(vW * 1.7) * 0.6 + vn(vW * 5.3) * 0.4; float wPud = smoothstep(0.07, 0.17, wxT.g + (wxE - 0.5) * 0.14) * (1.0 - 0.6 * erode); float wFilm = clamp(max(smoothstep(0.04, 0.62, wxT.r + (macroA - 0.5) * 0.30 * smoothstep(0.02, 0.2, wxT.r) + 0.06 * wt * wxT.r), wPud), 0.0, 1.0); asp *= mix(1.0, mix(0.62, 0.40, wPud), wFilm); float wSnow = smoothstep(0.10, 0.62, wxT.b * 1.5 - 0.34 * wt * (1.0 - smoothstep(0.55, 0.95, wxT.b)) + (wxE - 0.5) * 0.30 * smoothstep(0.02, 0.2, wxT.b)); float wIce = smoothstep(0.08, 0.5, wxT.a + (macroB - 0.5) * 0.25 * step(0.02, wxT.a)); asp = mix(asp, asp * 0.62 + vec3(0.13, 0.17, 0.20), wIce * 0.75); asp = mix(asp, mix(vec3(0.42, 0.44, 0.47), vec3(0.80, 0.85, 0.92), clamp(1.25 - 1.3 * wxT.r * (1.0 - wxT.b), 0.0, 1.0)) * (0.90 + 0.18 * wxE), wSnow); wFilm = max(wFilm, wIce) * (1.0 - wSnow); wPud = max(wPud * (1.0 - wIce * 0.4), wIce * 0.55) * (1.0 - wSnow);\\n#else\\nfloat wPud = smoothstep(0.50, 0.66,")
i=s.index("asp *= mix(0.80, 0.50, wFilm);");e=s.index("\n",i);line=s[i:e];assert line.rstrip().endswith("',"),line[-60:];s=s[:i]+line.replace("asp *= mix(0.80, 0.50, wFilm);","asp *= mix(0.80, 0.50, wFilm);\\n#endif")+s[e:]
r("(WET3 && SKYU3 ? '\\n#define R2_WET' : '')","(WET3 && SKYU3 ? '\\n#define R2_WET' + (WXU ? '\\n#define R2_WX' : '') : '')")
r("'#include <common>\\nvarying vec3 vWw;\\n' + SKY3_GLSL).replace('#include <envmap_fragment>', '#include <envmap_fragment>\\n{ vec3 wV = normalize(vWw - cameraPosition);","'#include <common>\\nvarying vec3 vWw;\\n' + (WXU ? '' : '') + SKY3_GLSL).replace('#include <envmap_fragment>', '#include <envmap_fragment>\\n{ vec3 wV = normalize(vWw - cameraPosition);")
r("rn = wPud * smoothstep(45.0, 8.0, r2D);","rn = wPud * smoothstep(45.0, 8.0, r2D)' + (WXU ? ' * uWxG.z' : '') + ';")
r("clamp(wF * mix(0.34, 0.90, wPud), 0.0, 0.85)); }'); }; }","clamp(' + (WXU ? '(wF + 0.05) * mix(0.62 * smoothstep(0.05, 0.6, wFilm), 1.25, wPud) + 0.10 * wPud' : 'wF * mix(0.34, 0.90, wPud)') + ', 0.0, 0.85)); }'); if (WXU) wxRoadU(sh); }; }")
r("return 'road2-asphalt-' + (ROAD3 ? 'r3-' : '') + level + (WET3 && SKYU3 ? 'W' : '');","return 'road2-asphalt-' + (ROAD3 ? 'r3-' : '') + level + (WXU ? 'X' : WET3 && SKYU3 ? 'W' : '');")
# painted lines sink under snow
r("var o = lat + (side ? w / 2 : -w / 2); pos.push(","var o = lat + (side ? w / 2 : -w / 2); if (WXU) aWx.push(o); pos.push(")
r("var N = track.N, half = track.width / 2, pos = [], aMk = [], idx = [], seed = road2Seed(track), ks = new Float32Array(N), i, j, W = 40;","var N = track.N, half = track.width / 2, pos = [], aMk = [], aWx = [], idx = [], seed = road2Seed(track), ks = new Float32Array(N), i, j, W = 40;")
r("geo.setAttribute('aMk', new THREE.BufferAttribute(new Float32Array(aMk), 3));","geo.setAttribute('aMk', new THREE.BufferAttribute(new Float32Array(aMk), 3)); if (WXU) geo.setAttribute('aWx', new THREE.BufferAttribute(new Float32Array(aWx), 1));")
r("sh.fragmentShader = sh.fragmentShader.replace('(bA * 0.76)', '(bA * 0.76 * r2Retro)'); };","sh.fragmentShader = sh.fragmentShader.replace('(bA * 0.76)', '(bA * 0.76 * r2Retro)'); if (WXU) { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nattribute float aWx; varying float vWxl;').replace('#include <begin_vertex>', '#include <begin_vertex>\\nvWxl = aWx;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nvarying float vWxl;').replace('float r2Retro', '{ vec4 wxT = wxAt(vWxl, vMk.y); diffuseColor.rgb *= 1.0 - 0.28 * smoothstep(0.05, 0.6, wxT.r); diffuseColor.a *= 1.0 - smoothstep(0.08, 0.40, wxT.b); }\\nfloat r2Retro'); wxRoadU(sh); } };")
r("mat.customProgramCacheKey = function () { return 'road2-marks-' + level; };","mat.customProgramCacheKey = function () { return 'road2-marks-' + level + (WXU ? 'X' : ''); };")
# 3 the part that turns the engine's numbers into light, haze, rain and road
r("  /* SKY3 BEGIN",open(os.path.join(D,'draw.js'),encoding='utf8').read()+"  /* SKY3 BEGIN")
r("    if (world) W.updateWater(world, dt);","    if (world) W.updateWater(world, dt); if (world && world.wx) try { W.wxFrame(THREE, world, scene, sim && sim.phase !== 'countdown' ? sim.raceTick | 0 : 0, camera, dt); } catch (eWX) { window.__wxErr = String(eWX.stack || eWX); }")
r("world && world.wetRoad && sim.grounded ? 0.30 * Math.min(1, au / 40) : 0)","world && world.wetRoad && sim.grounded ? 0.30 * Math.min(1, au / 40) : world && world.wx && sim.grounded ? world.wx.spray * Math.min(1, au / 40) : 0)")
r("if (rw3 > (world && world.wetRoad ? 0.04 : 0.2) && au > 3)","if (rw3 > (world && (world.wetRoad || world.wx) ? 0.04 : 0.2) && au > 3)")
m=re.search(r"updateWater: updateWater,",s);assert m;s=s[:m.start()]+"wxFrame: wxFrame, "+s[m.start():]
open(p,'w',encoding='utf8').write(s);print('patched',len(s))
