"""Reads names.json and writes the collision lists.   python3 tools/rally-s1/collide.py names.json"""
import json, sys
R = json.load(open(sys.argv[1]))
def U(p, f):
    o = {}
    for k in R:
        if k.startswith(p): o.update(R[k][f])
    return o
I, Y = U('index', 'own'), U('rally', 'own'); both = sorted(set(I) & set(Y)); diff = [k for k in both if I[k] != Y[k]]
print('GLOBAL NAMES: main', len(I), '| rally', len(Y), '| in both', len(both), '| same', len(both) - len(diff), '| different', len(diff), '| only rally', len(set(Y) - set(I)), '| only main', len(set(I) - set(Y)))
for k in diff: print('  DIFFERENT', k, '| main:', I[k][0], I[k][1][:70], '| rally:', Y[k][0], Y[k][1][:70])
pi, py = U('index', 'prog'), U('rally', 'prog'); c = [k for k in py if k in pi]; d = [k for k in c if pi[k][0] != py[k][0]]
print('SHADERS: main', len(pi), '| rally', len(py), '| same key', len(c), '| same key but DIFFERENT code', len(d), '| only rally', len(py) - len(c))
for k in d: print('  SHADER', py[k][1], k[:60], '...', k[-90:])
for f, n in (('chunk', 'SHADER PARTS'), ('pro', 'THREE METHODS')):
    a, b = U('index', f), U('rally', f); print(n, len(a), len(b), 'different:', [k for k in b if a.get(k) != b[k]][:40], 'only main:', [k for k in a if k not in b][:20])
print('SCRIPTS only rally', [x for x in R['rally back']['scr'] if x.split('?')[0] not in [y.split('?')[0] for y in R['index drift']['scr']]], 'only main', [x for x in R['index drift']['scr'] if x.split('?')[0] not in [y.split('?')[0] for y in R['rally back']['scr']]])
