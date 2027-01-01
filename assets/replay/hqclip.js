/* TGK DAILY RACE: a replay saved in full quality. Every picture of the film is drawn on its own and handed to the video encoder, however long that takes, so a slow moment of the computer is never in the file.
   This file only makes the film (pictures and sound into an .mp4); which picture is next is the page's business (index.html, rally.html: hqClip). mp4-muxer by Vanilagy, MIT, mp4-muxer.LICENSE. */
window.TGKHqClip = (function () {
  'use strict';
  var VC = ['avc1.640034', 'avc1.640033', 'avc1.640032', 'avc1.64002a', 'avc1.4d0034', 'avc1.4d002a', 'avc1.42e034', 'avc1.42e02a'];
  function can() { return !!(window.VideoEncoder && window.VideoFrame && window.Mp4Muxer); }
  /** the encoder settings this device takes for w x h, or null */
  async function plan(w, h, fps, rate) { if (!can()) return null; for (var i = 0; i < VC.length; i++) { var c = { codec: VC[i], width: w, height: h, framerate: fps, bitrate: rate, bitrateMode: 'variable', latencyMode: 'quality', avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch (e) { } } return null; }
  async function sound(sr) { if (!window.AudioEncoder || !window.AudioData) return null; var L = [['mp4a.40.2', 'aac', 192000], ['opus', 'opus', 160000]]; for (var i = 0; i < L.length; i++) { var c = { codec: L[i][0], sampleRate: sr, numberOfChannels: 2, bitrate: L[i][2] }; try { if ((await AudioEncoder.isConfigSupported(c)).supported) return { cfg: c, name: L[i][1] }; } catch (e) { } } return null; }
  /** listens to what the game plays: start() at the first picture, stop() gives the samples, left and right */
  function ear(ctx, stream) { var src = ctx.createMediaStreamSource(stream), N = 1024, p = ctx.createScriptProcessor(N, 2, 2), L = [], t0 = -1, at = 0, sr = ctx.sampleRate;
    p.onaudioprocess = function (e) { if (t0 < 0) return; var b = e.inputBuffer, due = Math.round((ctx.currentTime - t0) * sr) - N, gap = due - at; if (gap > sr * 0.06) { L.push([new Float32Array(gap), new Float32Array(gap)]); at += gap; } L.push([b.getChannelData(0).slice(), b.getChannelData(b.numberOfChannels > 1 ? 1 : 0).slice()]); at += N; };
    src.connect(p); p.connect(ctx.destination);
    return { sr: sr, start: function () { t0 = ctx.currentTime; }, stop: function () { p.onaudioprocess = null; try { src.disconnect(); p.disconnect(); } catch (e) { } var l = new Float32Array(at), r = new Float32Array(at), o = 0; L.forEach(function (q) { l.set(q[0], o); r.set(q[1], o); o += q[0].length; }); return at ? { sr: sr, l: l, r: r } : null; } }; }
  /** pieces of the file as they come, put together in the end. The few numbers written later go into the piece they belong to */
  function sink() { var P = [], end = 0; return { put: function (d, pos) { if (pos === end) { P.push([pos, d.slice()]); end += d.length; return; } for (var i = 0; i < d.length; i++) { var q = pos + i; if (q >= end) { P.push([q, d.slice(i)]); end = q + d.length - i; return; } for (var j = P.length - 1; j >= 0; j--) if (q >= P[j][0]) { P[j][1][q - P[j][0]] = d[i]; break; } } }, blob: function () { return new Blob(P.map(function (x) { return x[1]; }), { type: 'video/mp4' }); } }; }
  /** cfg from plan(), pcm from ear() or null */
  async function film(cfg, pcm) { var S = sink(), A = pcm ? await sound(pcm.sr) : null, bad = null, fps = cfg.framerate, o = { target: new Mp4Muxer.StreamTarget({ onData: S.put }), fastStart: 'in-memory', firstTimestampBehavior: 'offset', video: { codec: 'avc', width: cfg.width, height: cfg.height, frameRate: fps } }; if (A) o.audio = { codec: A.name, numberOfChannels: 2, sampleRate: pcm.sr };
    var M = new Mp4Muxer.Muxer(o), V = new VideoEncoder({ output: function (c, m) { M.addVideoChunk(c, m); }, error: function (e) { bad = e; } }), n = 0; V.configure(cfg);
    return { sound: !!A,
      add: async function (cv) { if (bad) throw bad; var f = new VideoFrame(cv, { timestamp: Math.round(n * 1e6 / fps), duration: Math.round(1e6 / fps) }); V.encode(f, { keyFrame: n % (fps * 2) === 0 }); f.close(); n++; while (V.encodeQueueSize > 3 && !bad) await new Promise(function (r) { setTimeout(r, 2); }); },
      end: async function () { await V.flush(); if (bad) throw bad; V.close(); if (A) { var E = new AudioEncoder({ output: function (c, m) { M.addAudioChunk(c, m); }, error: function (e) { bad = e; } }), len = Math.min(pcm.l.length, Math.round(n / fps * pcm.sr)), i, k = 4800, fade = Math.round(pcm.sr * 0.15); E.configure(A.cfg); for (i = Math.max(0, len - fade); i < len; i++) { var g = (len - i) / fade; pcm.l[i] *= g; pcm.r[i] *= g; }
          for (i = 0; i < len; i += k) { var m = Math.min(k, len - i), d = new Float32Array(m * 2); d.set(pcm.l.subarray(i, i + m), 0); d.set(pcm.r.subarray(i, i + m), m); var a = new AudioData({ format: 'f32-planar', sampleRate: pcm.sr, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(i * 1e6 / pcm.sr), data: d }); E.encode(a); a.close(); } await E.flush(); E.close(); if (bad) throw bad; }
        M.finalize(); return S.blob(); },
      drop: function () { try { V.close(); } catch (e) { } } }; }
  return { can: can, plan: plan, ear: ear, film: film };
})();
