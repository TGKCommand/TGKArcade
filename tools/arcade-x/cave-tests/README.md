Headless checks for staff-arcade-cave.html (Playwright + Chrome, software rendering). Not real-hardware results.
- t2: kerb setting switch, persistence across vehicle change and restart
- t6: wheel-lift and body spring unit tests (60 fps down to 3 fps, airborne, rapid steering)
- t7: synthetic kerb strike, Standard vs Softer drawn body response
- t4: draw calls and triangles with and without the cave (needs a copy of the page built with axCave 0)
- cave3: camera-angle renders (needs the throwaway _cave.html made from index.html); mont.py makes contact sheets
Expects the core at /tmp/xcave.js and three.js at /tmp/br/three.min.js; edit paths as needed.
