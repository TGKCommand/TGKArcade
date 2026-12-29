"""Camber and wheel offset are the owner's choice, exactly (Jon, 29 Dec 2026: "How come camber and offset isnt working").
The fitting step used to lean a low car's wheels in by up to 10 degrees, and pull them in, until the tire cleared the arch. On a low car with arches every camber looked the same and Deep poke stood where Poke did.
That step is taken out. What is up inside the bodywork is still not drawn, and the wheel is never made smaller. Looks only. fix(text) -> text; run as a script it patches the page named"""
import sys, pathlib
A = "a.th = 0; a.dx = 0; if (out9 && a.top) {"; B = "a.Wo = a.Wa + a.R * a.th;"
def fix(s):
    assert s.count(A) == 1 and s.count(B) == 1, (s.count(A), s.count(B)); i = s.index(A); j = s.index(B); assert 500 < j - i < 4000
    c = s.rfind("          /* FIT (Jon, 2026-12-26", 0, i); assert 0 < i - c < 900
    return s[:c] + "          /* FIT (Jon, 2026-12-29): camber and offset are exactly what the owner chose. The wheel used to be leaned in and pulled in until it cleared the arch, which made every camber look the same on a low car (tools/wheel-fit) */\n          a.th = 0; a.dx = 0; " + s[j:]
if __name__ == '__main__': p = pathlib.Path(sys.argv[1]); p.write_text(fix(p.read_text(encoding='utf-8')), encoding='utf-8')
