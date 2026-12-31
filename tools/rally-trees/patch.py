"""TREES DO NOT CHANGE IN VIEW (31 Dec 2026, Jon: "Trees are loading then reloading", on the staff page: "Trees are fixed"). Looks only, assets/rally/world.js. Run once: python3 -B tools/rally-trees/patch.py
1. a tree changes from its picture to its branches 13 m from the camera, beside it, not 17 to 32 m ahead. 2. each distant tree keeps one of its three pictures. 3. in the evergreen woods the branches wear the picture's color."""
import pathlib
p = pathlib.Path('assets/rally/world.js'); s = p.read_bytes().decode()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
rep("NEAR: lo ? 17 : hi ? 32 : 25 }", "NEAR: 13 }")
rep("float az = atan(di.x, di.y) - iQ.x, vw", "float az = iQ.x * 2.7, vw")
rep("vC = aC.x * iB;", "vC = aC.x * iB;' + (EVG ? ' vNk = mix(vec3(1.18, 1.02, 0.82), vec3(0.88, 0.84, 0.98), step(0.0005, aC.y)) * mix(vec3(0.62, 0.66, 0.66), vec3(1.0), smoothstep(0.05, 0.75, position.y / 14.0));' : ' vNk = vec3(1.0);') + '") if s.count("vC = aC.x * iB;") == 1 else None
rep("uniform float uNear; varying float vC; varying float vFd;'", "uniform float uNear; varying float vC; varying float vFd; varying vec3 vNk;'")
rep("varying float vC; varying float vFd; uniform vec3 uTc;", "varying float vC; varying float vFd; varying vec3 vNk; uniform vec3 uTc;")
rep("diffuseColor.rgb *= vC * uTc *", "diffuseColor.rgb *= vNk * vC * uTc *")
rep("    var brM = new T.MeshLambertMaterial(", "    var EVG = !WARM && !CY.snow;\n    var brM = new T.MeshLambertMaterial(")
p.write_bytes(s.encode()); print('patched')
# the page asks for the new file by its stamp, or phones keep the old one
import hashlib, re
r = pathlib.Path('rally.html'); t = r.read_bytes().decode(); t, n = re.subn(r'world\.js\?v=[0-9a-f]{8}', 'world.js?v=' + hashlib.sha256(p.read_bytes()).hexdigest()[:8], t); assert n == 1; r.write_bytes(t.encode())
