#!/usr/bin/env python3
"""Builds staff-arcade-cave.html (staff cave preview) from index.html and a cave-enabled Arcade X core.
Usage: python3 tools/arcade-x/build_cave_page.py /path/to/cave_core.js   (the core is built with the backend builder: AX_DST=/tmp/xcave.js python3 tools/arcade-x/build_arcade_x.py)
Runs build_staff_page.py (which writes staff-arcade-x.html), restores that frozen file, and writes the cave page next to it."""
import subprocess, sys, shutil
subprocess.check_call([sys.executable, 'tools/arcade-x/build_staff_page.py', sys.argv[1]])
shutil.move('staff-arcade-x.html', 'staff-arcade-cave.html')
subprocess.check_call(['git', 'checkout', 'staff-arcade-x.html'])
s = open('staff-arcade-cave.html', encoding='utf-8').read()
a = "if (arcPrev === 'X') { if (window.__axPG) aopt.proving = 1; }"
assert s.count(a) == 1
s = s.replace(a, "if (arcPrev === 'X') { aopt.axCave = 1; if (window.__axPG) aopt.proving = 1; }").replace('arcade-x-proto.1', 'arcade-x-proto.2').replace('<title>TGK Arcade X prototype (staff)</title>', '<title>TGK Arcade X cave shortcut (staff)</title>')
open('staff-arcade-cave.html', 'w', encoding='utf-8').write(s)
print('wrote staff-arcade-cave.html')
