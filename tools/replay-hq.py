"""(REPLAY HQ, Jon 2027-01-01 15:00: "when i save a replay i want it to save in full resolution and high quality") index.html and rally.html. The film itself: assets/replay/hqclip.js. Run once; run again after a change there to write its new version."""
import hashlib, pathlib, re
R = pathlib.Path(__file__).resolve().parents[1]; v = lambda f: hashlib.sha256((R / f).read_bytes()).hexdigest()[:8]; VA, VB = v('assets/replay/mp4-muxer.js'), v('assets/replay/hqclip.js')
def rp(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:120]); return s.replace(a, b)
CODE = r"""  /* (REPLAY HQ) Save clip: the replay is played twice. Once for the sound, at its own speed and without drawing; once for the pictures, each drawn in full and encoded before the next one (assets/replay/hqclip.js). Both times on a clock of its own, so a slow device gives the same film, only later. */
  var HQV = null, hqFiles = null;
  function hqLoad() { if (!hqFiles) hqFiles = ['assets/replay/mp4-muxer.js?v=@A', 'assets/replay/hqclip.js?v=@B'].reduce(function (p, f) { return p.then(function () { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }); }, Promise.resolve()).catch(function (e) { hqFiles = null; throw e; }); return hqFiles; }
  /** the size of the film: the screen's own resolution in a standard shape, at least full HD, at most 4K (a phone: full HD) */
  function hqSize() { var d = window.devicePixelRatio || 1, l = Math.max(window.innerWidth, window.innerHeight) * d, k = window.__hqK || (coarse ? 1 : l >= 3600 ? 2 : l >= 2400 ? 4 / 3 : 1), a = Math.round(1920 * k / 2) * 2, b = Math.round(1080 * k / 2) * 2; return window.innerWidth >= window.innerHeight ? [a, b] : [b, a]; }
  /** one picture of the replay, dt seconds after the last one */
  function hqStep(dt) { var Q = HQV, pn = performance.now, rn = Math.random; Q.t += dt * 1000; Q.run = true; performance.now = function () { return Q.t; }; Math.random = function () { Q.r = (Math.imul(Q.r, 1664525) + 1013904223) >>> 0; return Q.r / 4294967296; }; try { lastTs = Q.t - dt * 1000; frame(Q.t); } finally { Q.run = false; if (performance.now !== pn) { delete performance.now; if (performance.now !== pn) performance.now = pn; } Math.random = rn; } }
  function hqBegin(hl) { HQV.r = 12345; HQV.t = performance.now() + 1; rv.ended = false; rv.coast = undefined; rv.si = 1; rv.paused = false; if (hl) rvGoTo(hl.a); else rvSeekFrac(0); TV.has = false; TV.shot = null; cam.init = false; accum = 0; CLIP.endAt = 0; CLIP.t0 = HQV.t; CLIP.over = false; for (var i = 0; i < 4000 && rv && rv.seek; i++) hqStep(1 / 60); CLIP.t0 = HQV.t; }
  async function hqClip(hl) {
    var me = rv, sz, fps = 60, T, cfg = null, gone = false, pcm = null, F = null, wl = null, q0, el, bar, txt, W0, H0, secs, rest = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, soon = function () { return new Promise(function (r) { var c = new MessageChannel(); c.port1.onmessage = function () { c.port1.close(); r(); }; c.port2.postMessage(0); }); };
    try { await hqLoad(); T = window.TGKHqClip; sz = hqSize(); W0 = sz[0]; H0 = sz[1]; secs = ((hl ? hl.b - hl.a : rv.endTick - rv.goTick) * DT) + (hl ? 0.2 : 2.5); var px = W0 * H0 / 2073600; if (T.can()) { cfg = await T.plan(W0, H0, 60, Math.round((hl ? 32e6 : 20e6) * Math.pow(px, 0.75))); if (!cfg) { fps = 30; cfg = await T.plan(W0, H0, 30, Math.round((hl ? 22e6 : 14e6) * Math.pow(px, 0.75))); } if (!cfg && px !== 1) { var w1 = W0 >= H0; W0 = w1 ? 1920 : 1080; H0 = w1 ? 1080 : 1920; fps = 60; cfg = await T.plan(W0, H0, 60, hl ? 32e6 : 20e6); } } } catch (e) { cfg = null; }
    if (rv !== me || CLIP) return; if (!cfg) { clipLive(hl); return; }       // an older browser: filmed live, as good as it can
    el = document.createElement('div'); el.id = 'clipCard'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Saving your replay'); el.innerHTML = '<div class="cc"><b>Saving in full quality</b><div class="hqt" role="status"></div><div class="hqb"><i></i></div><button type="button" class="cl">Cancel</button></div>'; bar = el.querySelector('.hqb i'); txt = el.querySelector('.hqt');
    var key = function (e) { e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); gone = true; } }; window.addEventListener('keydown', key, true); el.querySelector('.cl').onclick = function () { gone = true; }; el.__close = function () { gone = true; }; document.body.appendChild(el); txt.textContent = 'Getting ready...';
    try { if (navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) { }
    var cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; HQV = { run: false, t: 0, r: 1, mute: false }; var film0 = { q: TGKFilm.q, em: TGKFilm.em, slow: TGKFilm.slow };
    CLIP = { hq: true, cv: cv, cx: cv.getContext('2d', { alpha: false }), over: false, rec: { state: 'recording', stop: function () { if (CLIP) CLIP.over = true; } }, t0: 0, max: 600000, endAt: 0, name: crowd ? ('All ' + crowd.m.length + ' racers') : String((rv.run && rv.run.name) || (loggedIn() && auth.name) || 'My lap'), ms: (rv.run && !crowd) ? rv.run.ms : 0, track: $('trackName').textContent || '', logo: document.querySelector('img.logo'), ext: 'mp4', hl: hl || null };
    var c = CLIP, blob = null, err = null, left = function (s) { s = Math.max(1, Math.round(s)); return s < 75 ? s + ' s left' : Math.ceil(s / 60) + ' min left'; };
    try {
      /* 1: the sound */
      if (aud && actx && soundLevel !== 'off' && window.AudioEncoder) { try { var st = aud.tap(); if (actx.state === 'suspended') await actx.resume(); if (st && st.getAudioTracks().length && actx.state === 'running') { var ear = T.ear(actx, st); window.__noRender = true; c.quiet = true; hqBegin(hl); ear.start(); var w = performance.now(), n = 0;
            while (!c.over && !gone && rv === me) { var due = (performance.now() - w) / 1000 * 60; if (due - n > 30) { w += (due - n - 2) * 1000 / 60; due = n + 2; } while (n < due && !c.over) { hqStep(1 / 60); n++; } txt.textContent = 'Recording the sound, ' + left(secs - n / 60); bar.style.width = Math.min(100, n / 60 / secs * 20).toFixed(1) + '%'; await rest(8); }
            await rest(60); pcm = ear.stop(); } } catch (e) { pcm = null; } finally { window.__noRender = false; c.quiet = false; } }
      /* 2: the pictures */
      if (!gone && rv === me) { if (aud) aud.setMuted(true); HQV.mute = true; TGKFilm.q = 2; TGKFilm.em = 16; TGKFilm.slow = 0;
        renderer.setPixelRatio(1); renderer.setSize(W0, H0, false); camera.aspect = W0 / H0; camera.updateProjectionMatrix(); hqBegin(hl); c.quiet = true; var i, gl = renderer.getContext(), pxl = new Uint8Array(4); for (i = 0; i < 2; i++) hqStep(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pxl); q0 = Date.now(); for (i = 0; i < 6; i++) hqStep(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pxl); var each = (Date.now() - q0) / 6;
        if (!hl && fps === 60 && secs * 60 * (each + 6) > 240000) { var c30 = await T.plan(W0, H0, 30, Math.round(cfg.bitrate * 0.7)); if (c30) { cfg = c30; fps = 30; } }       // a long replay on a slow device: 30 pictures a second, or it would take far too long
        c.quiet = false; hqBegin(hl); F = await T.film(cfg, pcm); var m = 0, t1 = Date.now(), all = Math.round(secs * fps);
        while (!c.over && !gone && rv === me) { hqStep(1 / fps); if (renderer.getContext().isContextLost()) throw new Error('context'); await F.add(cv); m++; if (m % 5 === 0) { txt.textContent = 'Drawing every picture in ' + Math.min(W0, H0) + 'p' + fps + (m > 20 ? ', ' + left((Date.now() - t1) / m / 1000 * Math.max(0, all - m)) : '') + '. Keep this page open.'; bar.style.width = Math.min(99, 20 + 79 * m / all).toFixed(1) + '%'; } await soon(); }
        if (!gone && rv === me) { txt.textContent = 'Finishing...'; blob = await F.end(); } else F.drop(); }
    } catch (e) { err = e; window.__hqErr = String(e && e.stack || e); if (F) F.drop(); }
    CLIP = null; HQV = null; window.__noRender = false; TGKFilm.q = film0.q; TGKFilm.em = film0.em; TGKFilm.slow = film0.slow; try { if (aud) aud.setMuted(soundLevel === 'off'); } catch (e) { } try { if (wl) wl.release(); } catch (e) { } cv.width = cv.height = 2;
    window.removeEventListener('keydown', key, true); el.remove(); lastTs = performance.now(); accum = 0; onResize(); if (rv === me) { rv.paused = true; rvSync(); }
    if (blob) clipDeliver(blob, c); else if (err && rv === me) { toast('Full quality did not work here. Filming it live instead.'); clipLive(hl); } else if (gone) toast('Nothing was saved');
  }
"""
for f in ('index.html', 'rally.html'):
    p = R / f; s = p.read_bytes().decode()
    if 'function hqClip(' in s: s = re.sub(r'(assets/replay/mp4-muxer\.js\?v=)\w+', r'\g<1>' + VA, s); s = re.sub(r'(assets/replay/hqclip\.js\?v=)\w+', r'\g<1>' + VB, s); p.write_bytes(s.encode()); continue
    s = rp(s, "  function clipStart(hl) {       /* hl: a highlight { a, b, cap } from hlFind, or nothing for the whole replay */\n    if (hl && hl.b === undefined) hl = null; if (CLIP) { clipStop(); return; } if (!rv) return; var mime", CODE.replace('@A', VA).replace('@B', VB) + "  function clipStart(hl) {       /* hl: a highlight { a, b, cap } from hlFind, or nothing for the whole replay */\n    if (hl && hl.b === undefined) hl = null; if (CLIP) { clipStop(); return; } if (!rv) return; rv.paused = true; rvSync(); hqClip(hl); }\n  /** filmed live from the screen: only where the full quality way does not work */\n  function clipLive(hl) {\n    if (CLIP || !rv) return; var mime")
    s = rp(s, "var sc = Math.min(1, 1280 / Math.max(gl.width, gl.height))", "var sc = Math.min(1, 1920 / Math.max(gl.width, gl.height))")
    assert s.count('cv.captureStream(30)') == 2 and s.count('videoBitsPerSecond: 5000000') == 2; s = s.replace('cv.captureStream(30)', 'cv.captureStream(60)').replace('videoBitsPerSecond: 5000000', 'videoBitsPerSecond: 16000000')
    s = rp(s, "now - c.t0 > 100000) clipStop();", "now - c.t0 > (c.max || 100000)) clipStop();")
    s = rp(s, "    x.drawImage(gl, 0, 0, w, h);\n    var g = x.createLinearGradient", "    if (!c.quiet) { x.drawImage(gl, 0, 0, w, h);\n    var g = x.createLinearGradient")
    s = rp(s, "x.fillText(rt, Math.max(u, w - tw - u), h - u * 0.75);\n", "x.fillText(rt, Math.max(u, w - tw - u), h - u * 0.75); }\n")
    s = rp(s, "if (c.hl) { if (c.hl.cap) {", "if (c.hl) { if (c.hl.cap && !c.quiet) {")
    s = rp(s, "  function frame(ts) {\n", "  function frame(ts) {\n    if (HQV && !HQV.run) { requestAnimationFrame(frame); return; }       /* (REPLAY HQ) a replay is being saved: it asks for its pictures itself */\n")
    s = rp(s, "    requestAnimationFrame(frame); var pf0 =", "    if (!HQV) requestAnimationFrame(frame); var pf0 =")
    s = rp(s, "updateFx(dt); updateAudio(); trackTrail();", "updateFx(dt); if (!(HQV && HQV.mute)) updateAudio(); trackTrail();")
    s = rp(s, "if (!window.__noRender && !uxHold && !shHold(true))", "if (!window.__noRender && !uxHold && (HQV || !shHold(true)))")
    s = rp(s, "    applyOrientation(); placeLane();\n", "    if (HQV) return;       /* (REPLAY HQ) the picture has the film's size until it is saved */\n    applyOrientation(); placeLane();\n")
    s = rp(s, "dt: dt, small: coarse, inside: ins,", "dt: dt, small: coarse && !HQV, inside: ins,")
    i = s.index('#clipCard{position:fixed'); s = s[:i] + '#clipCard .hqt{font-size:15px;min-height:22px;color:#d6d8dc}#clipCard .hqb{height:8px;background:rgba(255,255,255,.14);border-radius:4px;overflow:hidden}#clipCard .hqb i{display:block;height:100%;width:0;background:#2cbcb4}' + s[i:]
    p.write_bytes(s.encode())
