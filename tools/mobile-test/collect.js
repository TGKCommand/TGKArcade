/* TGK mobile performance collector. Paste into the phone's Chrome via chrome://inspect (USB debugging) DevTools console, or run with `adb`-forwarded DevTools.
   It READS ONLY: it listens to requestAnimationFrame timing and the browser's own memory counters. It never touches the game, the physics, the network or storage.
   usage: paste, then  TGKPerf.start('arcade-medium-chase')  ...drive...  TGKPerf.stop()  then  copy(TGKPerf.csv())  and save as a .csv next to this file. */
(function () {
  if (window.TGKPerf && window.TGKPerf.running) return;
  var rows = [], t0 = 0, last = 0, raf = 0, label = '', mem = [], longs = [], po = null, running = false;
  function tick(t) { if (!running) return; if (last) rows.push([+(t - t0).toFixed(1), +(t - last).toFixed(2)]); last = t; raf = requestAnimationFrame(tick); }
  window.TGKPerf = {
    get running() { return running; },
    start: function (name) { label = name || 'run'; rows = []; mem = []; longs = []; last = 0; t0 = performance.now(); running = true;
      try { po = new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { longs.push([+(e.startTime - t0).toFixed(1), +e.duration.toFixed(1)]); }); }); po.observe({ entryTypes: ['longtask'] }); } catch (e) { po = null; }
      this._mi = setInterval(function () { var m = performance.memory; if (m) mem.push([+(performance.now() - t0).toFixed(0), m.usedJSHeapSize, m.totalJSHeapSize]); }, 1000);
      raf = requestAnimationFrame(tick); return 'recording ' + label; },
    stop: function () { running = false; cancelAnimationFrame(raf); clearInterval(this._mi); if (po) po.disconnect(); return 'frames ' + rows.length; },
    /** csv: t_ms, frame_ms  (+ meta lines starting with #) */
    csv: function () { var meta = ['# label=' + label, '# ua=' + navigator.userAgent, '# dpr=' + devicePixelRatio, '# screen=' + screen.width + 'x' + screen.height, '# hwConcurrency=' + navigator.hardwareConcurrency, '# deviceMemoryGB=' + (navigator.deviceMemory || 'n/a'), '# longtasks=' + JSON.stringify(longs), '# heap(t_ms,used,total)=' + JSON.stringify(mem)]; return meta.concat(['t_ms,frame_ms']).concat(rows.map(function (r) { return r.join(','); })).join('\n'); }
  };
})();
