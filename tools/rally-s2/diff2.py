"""S2: dot by dot, with a map. python3 diff2.py A.png B.png [map.png]"""
import sys, numpy as np
from PIL import Image
A, B = [np.asarray(Image.open(f).convert('RGB')).astype(int) for f in sys.argv[1:3]]; d = np.abs(A - B).max(2)
print('%s: %.3f%% differ, over 4: %d, over 16: %d, largest %d, mean %.3f' % (sys.argv[2].split('/')[-1], 100 * (d > 0).mean(), (d > 4).sum(), (d > 16).sum(), d.max(), d.mean()))
if len(sys.argv) > 3: Image.fromarray(np.hstack([A, B, np.repeat(np.clip(d * 6, 0, 255)[:, :, None], 3, 2)]).astype('uint8')).save(sys.argv[3])
