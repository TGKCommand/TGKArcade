import sys, numpy as np, scipy.io.wavfile as wf, scipy.signal as sg
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fs_ = sys.argv[1:]; fig, ax = plt.subplots(len(fs_), 1, figsize=(11, 3.2 * len(fs_)), squeeze=False)
for a, f in zip(ax[:, 0], fs_):
    sr, d = wf.read(f); d = d.astype(float) / 32768; 
    if d.ndim > 1: d = d.mean(axis=1)
    fmax = 6000 if 'tire' not in f else 9000
    F, T, S = sg.spectrogram(d, sr, nperseg=4096, noverlap=3584); m = F < fmax
    a.pcolormesh(T, F[m], 10 * np.log10(S[m] + 1e-12), vmin=-110, vmax=-35, cmap='magma'); a.set_title(f.split('/')[-1]); a.set_ylabel('Hz')
plt.tight_layout(); plt.savefig('/tmp/work/aud/spec.png', dpi=70)
