#!/usr/bin/env python3
"""Kerbs without gaps, looks only (Jon 2026-12-30 14:00, video: pieces of kerb missing in the middle of a corner).
The course plan ends a kerb wherever a bend straightens for a moment and starts a new one a few meters on. What is DRAWN now closes such a gap (up to 14 samples, 42 m, on the same side, with no turn the other way in it) with flat kerb.
The plan the car is driven on (track.surf) is not touched: in the closed stretches a wheel still has the grip of the ground there. ?kerbgap=0: as before. Run once on a clean index.html."""
import re, sys
p = sys.argv[1] if len(sys.argv) > 1 else 'index.html'; L = open(p, encoding='utf-8').read().split('\n')
a = next(i for i, l in enumerate(L) if l.startswith('  function kerbPal(track)'))
b = next(i for i, l in enumerate(L) if l.startswith('  window.__bioX = {'))
g0 = next(i for i, l in enumerate(L) if "var KERB4 = !/[?&]kerb4=0" in l and i > 20000)
end = next(i for i, l in enumerate(L) if i > a and 'var lip3 = edgeLip3(' in l)
n = 0
for lo, hi, w in ((b, end, 'kbSurf(track)'), (g0 - 90, g0 + 25, 'window.__kbSurf(track)')):
    for i in range(lo, hi):
        L[i], k = re.subn(r'(?<![\w.])track\.surf\b(?!\s*=[^=])', lambda m: w, L[i]); n += k
fn = r'''  /* (tools/kerb-gaps) the kerbs as they are DRAWN: the course's own plan, with the gaps in the middle of a turn closed by flat kerb. The driving never reads this */
  var KBGAP = !/[?&]kerbgap=0\b/.test(typeof location !== 'undefined' ? location.search : '');
  function kbSurf(t) { var P = t && t.surf; if (!P || !P.kL || !KBGAP) return P; if (t._kbSf && t._kbSf.of === P) return t._kbSf; var D = Object.assign({}, P), N = t.N, K = t.K; D.of = P; D.closed = 0;
    [['kL', 'eL'], ['kR', 'eR']].forEach(function (q) { var A = D[q[0]] = Array.prototype.slice.call(P[q[0]]), E = D[q[1]] = Array.prototype.slice.call(P[q[1]]), i = 1, j, m, lo, hi; while (i < N) { if (A[i] || !A[i - 1]) { i++; continue; } j = i; while (j < N && !A[j]) j++; if (j < N && j - i <= 14) { lo = hi = 0; for (m = i - 1; m <= j; m++) { lo = Math.min(lo, K[m]); hi = Math.max(hi, K[m]); }
      if (lo > -1 / 400 || hi < 1 / 400) { D.closed++; for (m = i; m < j; m++) { A[m] = m < (i + j) / 2 ? A[i - 1] : P[q[0]][j]; E[m] = 0; } } } i = j + 1; } }); t._kbSf = D; return D; }
  window.__kbSurf = kbSurf;
  /** is (x, z) on a stretch of kerb that is drawn but not in the plan? */
  window.__kbFill = function (t, k, x, z) { var D = kbSurf(t); if (!D || !D.closed || !(k >= 0) || k >= t.N) return false; var la = (x - t.X[k]) * t.TZ[k] - (z - t.Z[k]) * t.TX[k], A = la > 0 ? D.kL : D.kR, B = la > 0 ? D.of.kL : D.of.kR, u = Math.abs(la) - t.width / 2; return !!A[k] && !B[k] && u > -0.1 && u < C.internals.KERB[A[k]].w + 0.1; };'''
L.insert(b, fn)
q = [i for i, l in enumerate(L) if 'o.z = s.z + fz * X[i] + rz * Y[i]; o.wvx = ' in l]; assert len(q) == 1
L[q[0]] = L[q[0]].replace('o.wvx = ', "if (o.kind >= 10 && o.kind !== 13 && window.__kbFill && window.__kbFill(track, s.idx, o.x, o.z)) o.kind = 1; o.wvx = ", 1)       # a tire on such a stretch marks it like a kerb: no rut and no sand cloud
open(p, 'w', encoding='utf-8').write('\n'.join(L)); print('kerb-gaps ok', n, 'places')
