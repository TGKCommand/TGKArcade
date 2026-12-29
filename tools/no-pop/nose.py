#!/usr/bin/env python3
"""IN THE AIR NOTHING SETTLES (looks only). Rally seats its wheels in the air by the same call as on the ground, so the part that settles the body onto its four tires (tools/ground-contact) went on in a jump: it pulled the nose 8 degrees down toward the ground just past the lip and let it back up. Off the ground it now lets go at once. usage: nose.py in.html out.html"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from build import core
def patch(s):
    c0 = core(s); a = "if (!on && Math.abs(Z[0]) + Math.abs(Z[1]) + Math.abs(Z[2]) < 1e-4) return false;"; assert s.count(a) == 1, s.count(a)
    s = s.replace(a, "if (car === carObj && sim && !sim.grounded) on = false; " + a); assert core(s) == c0; return s
if __name__ == '__main__':
    s = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); o = patch(s); pathlib.Path(sys.argv[2]).write_text(o, encoding='utf-8'); print(sys.argv[2], len(s), '->', len(o))
