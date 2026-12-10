Local desktop browser tests for the roof rack (Playwright, SwiftShader). Not a phone test.
Set INDEX to the index.html under test; three.min.js is stubbed from node_modules (adjust path).
- rack_matrix.cjs: every car x rack x accessory subset; selection order independence; rackCanAdd symmetry; every removal has a reason
- rack_own.cjs: try-on / owned / save / reload with real ownership (no ?unlockall)
- rack_ui.cjs: garage UI: rack-change warning sheet, locked-card message
- rack_render.cjs: renders a car's rack from roof-level cameras
