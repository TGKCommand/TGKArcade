"""A course's first picture waited for about 90 shaders one after the other (Jon's PC, AMD 740M: 40 to 50 s with the page frozen; the same shaders side by side: a tenth of a second each). Now every shader the first picture and the car's
reflections need is handed over first, side by side, and nothing is drawn until they are there. The perf line says where the loading time goes. LOOKS THE SAME. ?noshf: the old way."""
import io
for fn in ('index.html', 'rally.html'):
    t = io.open(fn, encoding='utf8', newline='').read()
    i = t.index("  function shadersAll(done) {"); j = t.index("  function loadThenRace(ev) {", i)
    t = t[:i] + r"""  var LD9 = { sh: 0, n: 0, w: 0, wn: 0 }, PX9;
  function shPar() { if (PX9 === undefined) { PX9 = null; try { PX9 = renderer.getContext().getExtension('KHR_parallel_shader_compile'); } catch (e) { } if (window.__shTest) PX9 = { COMPLETION_STATUS_KHR: renderer.getContext().LINK_STATUS }; if (/[?&]noshf\b/.test(location.search)) PX9 = null; } return PX9; }
  /** passes: [{ each: function (f) calls f for every object, rt: where it will be drawn (null: the screen) }]. Waits without standing still. A chip that has not finished a single one after 4 s is not asked any longer */
  function shHand(passes, done) {
    var gl = renderer.getContext(), P = renderer.info.programs, push = P.push, N = [], stop = {}, t0 = performance.now(), tr = renderer.getRenderTarget();
    try { P.push = function (p) { var u = p.getUniforms; N.push(p); p.getUniforms = function () { throw stop; }; p._u9 = u; return push.call(P, p); };
      passes.forEach(function (q) { var sc = Object.create(scene); sc.traverse = function (f) { q.each(function (o) { if (!o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { var w = o; if (o.material !== m) { w = Object.create(o); w.material = m; } try { f(w); } catch (e) { if (e !== stop) throw e; } }); }); }; renderer.setRenderTarget(q.rt || null); renderer.compile(sc, camera); }); }
    catch (e) { window.__shErr = String(e && e.stack || e); } finally { delete P.push; renderer.setRenderTarget(tr); N.forEach(function (p) { p.getUniforms = p._u9; }); }
    (function look() { var n = 0; try { N.forEach(function (p) { if (p._ok9 || (p._ok9 = !!gl.getProgramParameter(p.program, shPar().COMPLETION_STATUS_KHR))) n++; }); } catch (e) { n = N.length; } var el = performance.now() - t0; if (n >= N.length || el > 30000 || (n === 0 && el > 4000)) done(N.length, el); else setTimeout(look, 16); })();
  }
  /** the same for whatever has come into view since (the car's rain coat, a cabin finished later): true while waiting, and the picture before stays up */
  function shStep(all) {
    if (LD9.busy) return true; LD9.busy = 1; shHand([{ each: function (f) { all ? scene.traverse(f) : scene.traverseVisible(f); } }], function (n, ms) { LD9.busy = 0; if (n) { LD9.wn += n; LD9.w += ms; } }); return !!LD9.busy;
  }
  /** true while the course that was just built is not to be drawn yet. go: this is the frame that would draw it, with everything in its final form */
  function shHold(go) {
    var w = world; if (!w || !shPar() || !carObj) return false; if (w.pit || w.homeOnly || w._sh9 === 2) { if (!go) return false; if (LD9.busy) return true; if ((w._shc = (w._shc || 0) + 1) > (w.pit ? 90 : 5) && !loadHold) return false; return shStep(false); } if (!go || w._sh9 === 1) return true; w._sh9 = 1; w._shT = performance.now();
    var L = [{ each: function (f) { scene.traverseVisible(f); } }]; if (window.__real && !window.__noRefl && carEnv) { try { reflStart(); REFL.w = null; L.push({ rt: REFL.rt, each: function (f) { [world.root, world.sky, world.ridges].forEach(function (r) { if (r) r.children.length || r.isMesh ? (function go9(o) { if (!o.visible || o === carObj.group || ghostCar && o === ghostCar.group) return; f(o); o.children.forEach(go9); })(r) : 0; }); } }); } catch (e) { window.__shErr = String(e && e.stack || e); } }
    shHand(L, function (n, ms) { LD9.wn = n; LD9.w = ms; w._sh9 = 2; w._shc = 0; }); return true;
  }
  function shadersAll(done) {
    var nr = window.__noRender, np = renderer.info.programs.length, fin = function (n, ms) { window.__noRender = nr; window.__shAll = [n || 0, Math.round(ms || 0)]; var tc = performance.now(); try { renderer.compile(scene, camera); } catch (e2) { } LD9.sh = performance.now() - tc + (ms || 0); LD9.n = renderer.info.programs.length - np; done(); };
    if (!shPar()) return fin(); window.__noRender = true;       /* (nothing is drawn behind the cover meanwhile: a drawing would wait for each shader again) */
    if (world && world._sh9 === 1) { (function w8() { if (world && world._sh9 === 1) return setTimeout(w8, 16); shHand([{ each: function (f) { scene.traverse(f); } }], fin); })(); return; }
    if (world) world._sh9 = 2; shHand([{ each: function (f) { scene.traverse(f); } }], fin);
  }
""" + t[j:]
    for a, b in [
     ("  function reflTick() {\n", "  function reflTick() {\n    if (shHold(false)) return;\n"),
     ("if (!window.__noRender && !uxHold) { renderer.render(scene, camera);", "if (!window.__noRender && !uxHold && !shHold(true)) { renderer.render(scene, camera);"),
     ("done = true; warmOtherView(); fill.style.width", "done = true; LD9.fr = performance.now() - t0; var to9 = performance.now(); warmOtherView(); LD9.ov = performance.now() - to9; LD9.all = performance.now() - LD9.t0; fill.style.width"),
     ("loadHold = true; var t0 = performance.now(), fill = $('lsFill')", "LD9.t0 = performance.now(); LD9.al = 0; loadHold = true; var t0 = performance.now(), fill = $('lsFill')"),
     ("try { startRace(ev); } catch (e) { loadHold = false; scr.classList.remove('on'); throw e; } lsLines(true); farShade();", "var ts9 = performance.now(); try { startRace(ev); } catch (e) { loadHold = false; scr.classList.remove('on'); throw e; } LD9.st = performance.now() - ts9; lsLines(true); ts9 = performance.now(); farShade(); LD9.fa = performance.now() - ts9;"),
     ("shadersAll(function () { if (done) return; try { warmScenery(); } catch (e3) { }", "shadersAll(function () { if (done) return; ts9 = performance.now(); try { warmScenery(); } catch (e3) { } LD9.wa = performance.now() - ts9;"),
     ("' s (not counted)'\n", "' s (not counted)'\n      + '\\n  loading, in seconds: ' + (function () { var s = function (v) { return ((v || 0) / 1000).toFixed(1); }; return 'course ' + s(LD9.wo) + ', its shaders ' + s(LD9.w) + ' (' + LD9.wn + '), race start ' + s(LD9.st) + ', far shadows ' + s(LD9.fa) + ', more shaders ' + s(LD9.sh) + ' (' + LD9.n + '), first drawing ' + s(LD9.wa) + ', settling ' + s(LD9.fr) + ', other camera ' + s(LD9.ov) + ', loading screen ' + s(LD9.all); })()\n"),
     ("      if (done) return; if (again) { again = false;", "      if (done) return; if (LD9.busy) { requestAnimationFrame(tick); return; } if (again) { again = false;"),
     ("if (!warm9) { farShade(); try { raceWarm(true);", "if (!warm9) { if (shPar() && !LD9.al) { LD9.al = 1; if (shStep(true)) { requestAnimationFrame(tick); return; } } farShade(); try { raceWarm(true);"),
     ("  function loadWorld(full) {\n", "  function loadWorld(full) { var tw9 = performance.now(); try { return loadWorld9(full); } finally { LD9.wo = performance.now() - tw9; } }\n  function loadWorld9(full) {\n"),
    ]:
        assert t.count(a) == 1, (fn, t.count(a), a[:80]); t = t.replace(a, b)
    io.open(fn, 'w', encoding='utf8', newline='').write(t)
