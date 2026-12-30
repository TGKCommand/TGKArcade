"""No spectators (Jon, 30 Dec, 09:42: "remove the crowd/spectators, they look fake anywauys"). Looks only.
  python3 tools/no-crowd/patch.py rally.html index.html
Takes out the people beside the rally stages, code and models (2.2 MB), and the people on the race circuit's grandstands (seats stay). The stakes and tape stay: the car can hit those. The random numbers are still drawn, so nothing else in the scenery moves."""
import re, sys, pathlib
def patch(p):
    if 'TGKRallyCrowd(T, S, track' in p:
        p = p.replace("  TGKRallyCrowd(T, S, track, C, qn, G, at, gy, rnd);\n", "  S.gy = gy;       /* torn tape is laid on the ground with it */\n", 1)
        i = p.index("/* the crowd dresses for the stage:"); j = p.index("window.TGKRallyPlacesStep = function"); p = p[:i] + p[j:]
        i = p.index("/* (RALLY 4, STAFF PREVIEW ONLY) real-looking people beside the stage"); k = p.index("window.TGKPeople = {"); e = p.index("\n", k); p = p[:i] + p[e + 1:]
        assert 'TGKPeople' not in p and 'TGKRealCrowd' not in p and 'TGKRallyCrowd' not in p
    a = "if (rng() < 0.74) f.box(-25 + T * 2 + rng(), k * 1.1 + 0.5, -k * 1.5, 0.62, 0.5, 0.25, ["; n = p.count(a); assert n <= 1
    if n:
        i = p.index(a); e = p.index("[Math.floor(rng() * 6)]); }", i); p = p[:i] + "if (rng() < 0.74) { rng(); rng(); } }" + p[e + len("[Math.floor(rng() * 6)]); }"):]
    return p
if __name__ == '__main__':
    for f in sys.argv[1:]:
        q = pathlib.Path(f); s = q.read_text(encoding='utf-8'); t = patch(s); q.write_text(t, encoding='utf-8'); print(f, len(s), '->', len(t))
