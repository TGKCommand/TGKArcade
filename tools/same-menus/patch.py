#!/usr/bin/env python3
"""The same menus in every game (Jon, 2027-01-01 18:40: "i need the menus the exact same in all games"). Safe to run twice: python3 -B tools/same-menus/patch.py
The co-driver voice row of Rally's Settings and Pause menu is in the other games too (one saved choice, heard in Rally). Rally's home card says the same as the main one."""
import re
c = open('assets/rally/codriver.js', encoding='utf8').read(); key = re.search(r"KEY = '([^']*)'", c).group(1); get = re.search(r"  var get = function \(\) \{.*", c).group(0).strip().replace("VOL[s] === undefined", "!/^(off|low|med|high)$/.test(s)"); row = c[c.index("  function row(id, cls, before)"):c.index("  window.__cdGroups")]
S = '<script>/* (tools/same-menus) the co-driver row, the same text as in assets/rally/codriver.js */ (function () { var KEY = \'' + key + "';\n  " + get + '\n' + row + '})();</script>'
p = 'index.html'; s = open(p, encoding='utf8', newline='').read()
if '(tools/same-menus)' in s: s = re.sub(r'<script>/\* \(tools/same-menus\).*?</script>', lambda m: S, s, flags=re.S)
else: i = s.rindex('</body>'); s = s[:i] + S + '\n' + s[i:]
open(p, 'w', encoding='utf8', newline='').write(s)
p = 'rally.html'; s = open(p, encoding='utf8', newline='').read()
for a, b in (("<small>Today\\u2019s Arcade winner gets</small><b>5% off TGK products</b>", "<small>Arcade winner gets</small><b>5% off TGK</b>"),):
    if a in s: assert s.count(a) == 1; s = s.replace(a, b)
open(p, 'w', encoding='utf8', newline='').write(s); print('ok')
