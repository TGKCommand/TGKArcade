#!/usr/bin/env python3
"""After a change to assets/cockpit/gt.js: python3 tools/cockpit/inline.py puts it into index.html and rally.html (the script with id tgkCockpit). The last line, which switches it on, stays."""
import os
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); js = open(R + '/assets/cockpit/gt.js', encoding='utf8').read()
for f in ('index.html', 'rally.html'):
    s = open(R + '/' + f, encoding='utf8').read(); i = s.index('<script id="tgkCockpit">') + 24; j = min(k for k in (s.find('\nTGKCk.on = ', i), s.find('\nTGKCk.lite = ', i)) if k > 0); s = s[:i] + js + s[j:]; open(R + '/' + f, 'w', encoding='utf8').write(s); print(f, 'ok')
