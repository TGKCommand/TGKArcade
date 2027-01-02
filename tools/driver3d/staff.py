#!/usr/bin/env python3
"""staff.py: staff-cockpit.html and staff-cockpit-rally.html from this branch's index.html and rally.html. Nothing is saved or sent (the head of staff-smooth.html)."""
import os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); hd = open(R + '/staff-smooth.html', encoding='utf8').read(); hd = hd[hd.index('<meta name="robots"'):hd.index('</script>') + 9]
a = 'STAFF TEST: smooth racing. Nothing is saved'; assert hd.count(a) == 1; hd = hd.replace(a, 'STAFF: new cockpit and driver. Nothing is saved'); ks = set(re.findall(r'tgk\.staff\w+', hd)); assert len(ks) == 1; hd = hd.replace(ks.pop(), 'tgk.staffCockpit')
for src, out in (('index.html', 'staff-cockpit.html'), ('rally.html', 'staff-cockpit-rally.html')):
    s = open(R + '/' + src, encoding='utf8').read();
    # from one staff page to the other, never to the live game
    n = s.count("'rally.html"); s = s.replace("'rally.html", "'staff-cockpit-rally.html"); m = 0
    if src == 'rally.html':
        for q in ("location.replace('./')", "location.href = './?home=1'", "location.href = './'"): m += s.count(q); s = s.replace(q, q.replace("'./", "'staff-cockpit.html"))
    print(src, 'links', n, m); i = s.index('<head>') + 6; open(R + '/' + out, 'w', encoding='utf8').write(s[:i] + hd + s[i:]); print(out)
