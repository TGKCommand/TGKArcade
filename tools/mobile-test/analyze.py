#!/usr/bin/env python3
"""Reads a TGKPerf .csv and prints: frames, average FPS, 1% low FPS (and 0.1% low), frame-time percentiles, spikes (>2x median and >50 ms), long tasks, JS heap start/end/peak.
usage: analyze.py run.csv [run2.csv ...]   Prints numbers only from the file given; invents nothing."""
import sys, json, statistics as st
def load(p):
    meta, fr = {}, []
    for ln in open(p):
        ln = ln.strip()
        if ln.startswith('#'): k, _, v = ln[1:].strip().partition('='); meta[k] = v
        elif ln and not ln.startswith('t_ms'): t, f = ln.split(','); fr.append((float(t), float(f)))
    return meta, fr
for p in sys.argv[1:]:
    meta, fr = load(p); ft = [f for _, f in fr]
    if len(ft) < 30: print(p, 'too few frames'); continue
    s = sorted(ft); n = len(s); pct = lambda q: s[min(n - 1, int(q * n))]; med = st.median(ft); dur = fr[-1][0] / 1000
    worst1 = s[int(n * 0.99):]; worst01 = s[int(n * 0.999):] or s[-1:]
    spikes = [(t, f) for t, f in fr if f > max(50, 2 * med)]
    heap = json.loads(meta.get('heap(t_ms,used,total)', '[]') or '[]'); lt = json.loads(meta.get('longtasks', '[]') or '[]')
    print('==', p, '| label', meta.get('label'), '| dpr', meta.get('dpr'), '| screen', meta.get('screen'))
    print(f'  frames {n} over {dur:.1f}s | avg FPS {n / dur:.1f} | 1% low FPS {1000 / (sum(worst1) / len(worst1)):.1f} | 0.1% low FPS {1000 / (sum(worst01) / len(worst01)):.1f}')
    print(f'  frame ms: median {med:.1f}  p95 {pct(0.95):.1f}  p99 {pct(0.99):.1f}  max {s[-1]:.1f} | spikes (>50ms and >2x median) {len(spikes)} | long tasks {len(lt)}')
    if heap: print(f'  JS heap MB: start {heap[0][1] / 1e6:.1f}  end {heap[-1][1] / 1e6:.1f}  peak {max(h[1] for h in heap) / 1e6:.1f}')
