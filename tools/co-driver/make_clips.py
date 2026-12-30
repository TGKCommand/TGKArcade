"""Records the co-driver's calls (voice A, "bm_george", picked by Jon 30 Dec 2026) with Kokoro 1.0 (Apache-2.0) into ONE sound file plus a table of where each call starts.
python3 tools/co-driver/make_clips.py <folder with k.onnx and voices.bin>; needs kokoro-onnx, soundfile, ffmpeg. Then run patch.py."""
import json, subprocess, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
D = sys.argv[1]; k = Kokoro(D + '/k.onnx', D + '/voices.bin'); R = 24000; W = {}
N = ['', 'one', 'two', 'three', 'four', 'five', 'six']; M = {'': '', 'LONG': ', long', 'TIGHTENS': ', tightens', 'OPENS': ', opens'}
for d, dn in (('L', 'left'), ('R', 'right')):
    for s in range(1, 7):
        for m, mt in M.items():
            w = ('hairpin ' + dn if s == 1 else dn + ' ' + N[s]) + mt; W[d + str(s) + m[:1]] = w + ','; W['>' + d + str(s) + m[:1]] = 'into ' + w + ','
for key, a, b in (('JUMP', 'jump', 'into jump'), ('CREST', 'crest', 'over crest'), ('BUMPS', 'bumps', 'into bumps'), ('WATER', 'water splash, slow', 'into water splash, slow'), ('NARROWS', 'road narrows', 'into narrows'), ('ASPHALT', 'onto asphalt', 'onto asphalt'), ('WET ASPHALT', 'onto wet asphalt', 'onto wet asphalt'), ('ICE', 'ice, slippery', 'onto ice, slippery'), ('SNOW', 'onto snow', 'onto snow'), ('MUD', 'onto mud', 'onto mud'), ('DIRT', 'onto dirt', 'onto dirt'), ('GRAVEL', 'onto gravel', 'onto gravel'), ('SAND', 'onto sand', 'onto sand')): W[key] = a + ','; W['>' + key] = b + ','
for n, t in ((30, 'thirty'), (40, 'forty'), (50, 'fifty'), (60, 'sixty'), (70, 'seventy'), (80, 'eighty'), (100, 'one hundred'), (120, 'one twenty'), (150, 'one fifty'), (200, 'two hundred'), (250, 'two fifty'), (300, 'three hundred')): W[str(n)] = t + '.'
W['FIN'] = 'to the finish!'
out, tab, t = [], {}, 0.0
for key, text in W.items():
    a, _ = k.create(text[0].upper() + text[1:], voice='bm_george', speed=1.18, lang='en-gb'); a = np.asarray(a, dtype=np.float32); q = np.where(np.abs(a) > 0.012)[0]; a = a[max(0, q[0] - 240):min(len(a), q[-1] + 720)].copy()
    a *= 0.17 / np.sqrt(np.mean(a[np.abs(a) > 0.01] ** 2)); f = np.linspace(0, 1, 120, dtype=np.float32); a[:120] *= f; a[-120:] *= f[::-1]
    g = np.zeros(int(R * 0.12), np.float32); tab[key] = [round(t, 3), round(len(a) / R, 3)]; out += [a, g]; t += (len(a) + len(g)) / R
sf.write('/tmp/cd.wav', np.clip(np.concatenate(out), -1, 1), R)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/cd.wav', '-af', 'highpass=f=280,lowpass=f=4200,acompressor=threshold=-22dB:ratio=5:attack=4:release=90:makeup=4,alimiter=limit=0.9', '-ac', '1', '-b:a', '40k', 'assets/codriver/a.mp3'], check=True)
json.dump(tab, open('tools/co-driver/a.json', 'w'), separators=(',', ':')); print(len(tab), 'calls', round(t), 's')
