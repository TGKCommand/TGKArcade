#!/usr/bin/env python3
"""Builds rally.html, the page the menu's Rally card opens. It is the staff page Jon drove and approved (the 420 hp page: the 5.9 car with the switches b, d, n and w on). The car is fixed; only the frame around it changes, and three lines are added for the switchbacks.
It also writes core_rally.js, the same driving code and the same stages for the server, which drives every run again. usage: build_rally_page.py"""
import pathlib, re, hashlib, tempfile
root = pathlib.Path(__file__).resolve().parents[2]; src = root / 'staff-rally-v1-420hp.html'
raw = src.read_bytes(); assert hashlib.sha256(raw).hexdigest() == (pathlib.Path(__file__).with_name('source.sha256').read_text().strip()), 'the tire study page is not the one that was approved'
# THE REBUILT COUNTRY (tools/rally-world, Jon's staff page staff-rally-forest.html): its own build script, run as it is on the approved 420 hp page. Its files are not changed here
_w = root / 'tools/rally-world/build.py'; _t = _w.read_text(encoding='utf-8'); _a = "IN, OUT = 'staff-rally-v1-tires.html', 'staff-rally-forest.html'"; assert _t.count(_a) == 1
_tmp = pathlib.Path(tempfile.mkdtemp()); (_tmp / 'in.html').write_text(raw.decode('utf-8').replace(": 'bdnw';", ": '';"), encoding='utf-8')
exec(compile(_t.replace(_a, 'IN, OUT = %r, %r' % (str(_tmp / 'in.html'), str(_tmp / 'out.html'))), str(_w), 'exec'), {'__file__': str(_w), '__name__': 'rally_world'})
s = (_tmp / 'out.html').read_text(encoding='utf-8')
def one(a, b, c=1):
    global s
    assert s.count(a) == c, (s.count(a), a[:100]); s = s.replace(a, b)
here = pathlib.Path(__file__).resolve().parent
# THE CAR, fixed: what Jon picked on 28 Dec 2026. Nothing in the address can change it, in the page or on the server
def const(a, b, c=1):
    one(a, b, c)
const("typeof window !== 'undefined' && window.__rlFoot === 'ease'", "false")
const("var su9 = typeof window !== 'undefined' && window.__rlSetup; var x9 = typeof window !== 'undefined' && window.__rlX || '';" if "var su9 = typeof window !== 'undefined' && window.__rlSetup; var x9" in s else "var su9 = typeof window !== 'undefined' && window.__rlSetup;", "var su9 = 'slide', x9 = 'thcabdnw';")
const("rallyCar(kit, t.rlStage && t.rlStage.ride, typeof window !== 'undefined' && window.__rlSetup, x9)", "rallyCar(kit, t.rlStage && t.rlStage.ride, 'slide', x9)")
const("WORN[(typeof window !== 'undefined' && window.__rlOrder) || 10]", "WORN[10]")
const("(typeof window === 'undefined' || window.__rlSetup !== 'grip')", "true")
# THE DRIVER (Jon, 28 Dec 2026: the new hands, paddles and handbrake belong in every game): taken as they are from the live game, index.html, so Rally always has the same ones. Drawing only
def lines(t, a, b):
    L = t.split('\n'); i = [k for k, l in enumerate(L) if a in l]; assert len(i) == 1, (len(i), a); j = next(k for k in range(i[0] + 1, len(L)) if b in L[k]); return '\n'.join(L[i[0]:j])
_g = (root / 'index.html').read_text(encoding='utf-8')
one(lines(s, '  var DRV_T = [', 'var J = [mX + sA'), lines(_g, '  var DRV_T = [', 'var J = [mX + sA'))
one(lines(s, 'var drvM = tgkDriver(THREE', ''), lines(_g, 'var drvM = tgkDriver(THREE', ''))
one(lines(s, "  /** the driver's hands at work, drawing only.", '  function ckClear('), lines(_g, "  /** the driver's hands at work, drawing only.", '  function camId('))
# WHEELS, TIRES, ROTORS AND CALIPERS (Jon, 28 Dec 2026: anything that is not physics goes into every game): the same patch the live game has, tools/brakes. Drawing only
import subprocess, sys
(_tmp / 'w.html').write_text(s, encoding='utf-8'); subprocess.run([sys.executable, str(root / 'tools/brakes/build.py'), str(_tmp / 'w.html'), str(_tmp / 'w2.html')], check=True); s = (_tmp / 'w2.html').read_text(encoding='utf-8')
# THE CAR LOOK (Jon, 29 Dec 2026: "Deploy", into every game): the same patch the live game has, tools/car-look. Drawing only
sys.path.insert(0, str(root / 'tools/car-look')); sys.dont_write_bytecode = True; import patch as _car; s = _car.dress(s)
# LESS WORK PER PICTURE, THE SAME PICTURE (Jon, 29 Dec 2026): as in the live game, tools/smooth. Drawing only
import importlib.util as _iu; _sp = _iu.spec_from_file_location('smooth_patch', str(root / 'tools/smooth/patch.py')); _sm9 = _iu.module_from_spec(_sp); _sp.loader.exec_module(_sm9); s = _sm9.dress(s)
# camber and offset exactly as the owner chose them, as in the live game
sys.path.insert(0, str(root / 'tools/wheel-fit')); from owner_fit import fix as _fit; s = _fit(s)
# asphalt, painted lines and kerbs, as in the live game
import importlib.util as _iu; _sp = _iu.spec_from_file_location('surf_build', str(root / 'tools/surfaces/build.py')); _sm = _iu.module_from_spec(_sp); _sp.loader.exec_module(_sm); s = _sm.patch(s)
_wp = _iu.spec_from_file_location('wx_look_build', str(root / 'tools/weather-look/build.py')); _wm = _iu.module_from_spec(_wp); _wp.loader.exec_module(_wm); s = _wm.patch(s)       # the weather look (fog and sky match; the rest shows only where there is weather)
_np = _iu.spec_from_file_location('snow_fix', str(root / 'tools/snow-fix/patch.py')); _nm = _iu.module_from_spec(_np); _np.loader.exec_module(_nm); s = _nm.dress(s)       # snow day looks: shade in fog, tread size, mountains in the same air
_lg = _iu.spec_from_file_location('land_gap', str(root / 'tools/land-gap/patch.py')); _lm = _iu.module_from_spec(_lg); _lg.loader.exec_module(_lm); s = _lm.snow(s)       # snow: a deeper layer of flakes
_dp = _iu.spec_from_file_location('damage_look', str(root / 'tools/damage-look/build.py')); _dm = _iu.module_from_spec(_dp); _dp.loader.exec_module(_dm); s = _dm.patch(s)       # crash damage and cameras, as in the live game
# the switchbacks, in the driving core only (the first of the page's three)
def first(a, b):
    global s
    i = s.index(a); assert i < s.index('/*TGKMODES-BEGIN*/'); s = s[:i] + b + s[i + len(a):]
first("  function generateTrackAt(raceDate, hint) {\n", (here / 'roads.js').read_text(encoding='utf-8') + "  function generateTrackAt(raceDate, hint) {\n    if (hint && hint.law) return rlRoad(raceDate, hint);\n")
first("t.width = L.W; half = t.width / 2;", "t.width = t.rlW || L.W; half = t.width / 2;")
first("v = A.v[a] + (A.v[a + 1] - A.v[a]) * (i - a); return clamp((out - v + 0.15) / 0.75, 0, 1); }", "v = A.v[a] + (A.v[a + 1] - A.v[a]) * (i - a); if (t.rlNw && (a = t.rlNw[a] + (t.rlNw[a + 1] - t.rlNw[a]) * (i - a)) > 0.02) v = v * (1 - Math.min(1, a / 0.4)) - a; return clamp((out - v + 0.15) / 0.75, 0, 1); }")
first("t.roads = ((t.rlStage && t.rlStage.roads) || [[0, kit.road]])", "t.roads = (t.rlLaid || (t.rlStage && t.rlStage.roads) || [[0, kit.road]])")
first("(t.roads || []).forEach(function (r, n) { if (!n) return;", "(t.roads || []).forEach(function (r, n) { if (!n || (n > 1 && r[0] - t.roads[n - 1][0] < 60) || t.roads[n - 1][1] === r[1]) return;")
first("internals: { rwG: rwG,", "internals: { rlSurfaces: rlSurfaces, rwG: rwG,")
first("  var RW_LAND = {\n", "  var RW_LAND = {\n    peak: { W: 8.6, kit: 'conifer', rel: 15, tilt: 4.4, both: 1.5, base: 0.6, dit: 0.30, cut: 0.78, fill: 0.46, ver: 0.8, near: 5.0, gap: 3.8, wood: [0.36, 0.52], dens: 0.80, rock: 0.93, stump: 0.95, logs: 0.03, crag: 0.42 },\n")
one("    forest: { veg: [0.93, 1, 0.86, 0],", "    peak: { veg: [0.98, 0.98, 0.80, 0], g: F, sc: SF, trees: 'trees_far', br: 'branches', pl: 'plants', things: 'things', P: FP, dens: 0.6, open: 0.35, light: { fog: 0xb9cbdd, near: 90, far: 900, sun: 0xfff0dc, si: 1.32, hemi: 0xcfe0f4, hi: 0.60, gr: 0x6a6052 } },\n    forest: { veg: [0.93, 1, 0.86, 0],")
one("var e = u > -0.6 ? I.rwEdge(track, s, lat) : 0;", "var e = u > -2.4 ? I.rwEdge(track, s, lat) : 0;")
first("t.cuts = planCuts(t, rng, ng);", "t.cuts = t.noTrails ? [] : planCuts(t, rng, ng);")
first("      var road = sf.y - 0.12 * (1 - smoothstep(half, half + 3, d));\n", "      var road = sf.y - 0.12 * (1 - smoothstep(half, half + 3, d)); if (t.hillClimb) { var hq = smoothstep(half + 1, half + 8, d); road = road * (1 - hq) + hillLand(t, x, z) * hq; }\n")
first("var W = [['jump', 1], ['crest', 2], ['water', 2], ['narrow', 1], ['bumps', 1]], P", "var W = (t.rlStage && t.rlStage.extras) || [['jump', 1], ['crest', 2], ['water', 2], ['narrow', 1], ['bumps', 1]], P")
# ONE ARITHMETIC (29 Dec 2026). Browsers do not agree on the last digit of Math.exp and Math.atan: one digit is enough for a 90 s run to come out different on the server, which then refused it ("the inputs never finish the course"). The core has its own exact versions (DM), used everywhere else
_k0 = next(m for m in re.findall(r'<script>([\s\S]*?)</script>', s) if 'function makeRally(' in m); _k1, _kn = re.subn(r'\bMath\.(exp|atan)\(', r'DM.\1(', _k0); assert _kn == 6, _kn; s = s.replace(_k0, _k1, 1)
# the server's copy: the same core and the same stages, cut out of this very page
SHARED = (here / 'stages.js').read_text(encoding='utf-8')
_c = next(m for m in re.findall(r'<script>([\s\S]*?)</script>', s) if 'function makeRally(' in m)
_i = s.index('window.TGKRallyStages = {'); _j = s.index('\n};', _i) + 3; STAGES = s[_i:_j]
(here / 'core_rally.js').write_text('// GENERATED by TGKArcade tools/rally-live/build_rally_page.py: the Rally driving code (rally-r3) and its stages, the same text as in rally.html. Do not edit.\n' + _c.strip() + '\n' + STAGES.replace('window.TGKRallyStages', 'var TGKRallyStages') + '\n' + SHARED + 'export default { C: TGKCore, course: TGKRally.course, courseId: TGKRally.courseId, PHYS: TGKRally.PHYS, KEYS: TGKRally.KEYS };\n', encoding='utf-8')
GUARD = r"""<script>/* RALLY, player page. Runs before anything else: who may be here, which stage, and what a player may not choose */
(function () { var Q = new URLSearchParams(location.search), sess = null, now = Date.now() / 1000; try { sess = JSON.parse(localStorage.getItem('tgk.session') || sessionStorage.getItem('tgk.session') || 'null'); } catch (e) { }
  var staff = !!(sess && sess.token && sess.exp > now && sess.staff === true), K = ['pine', 'alps', 'desert', 'farm', 'rain', 'coast'], SK = ['clear', 'cloudy', 'mist', 'fog'], d = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  K = ['pine', 'alps', 'desert', 'farm', 'rain', 'coast', 'climb']; var rid = /^\d{1,12}$/.test(Q.get('rr') || '') ? Q.get('rr') : null, day = /^\d{4}-\d\d-\d\d$/.test(Q.get('d') || '') ? Q.get('d') : d;
  window.__rally = { staff: staff, go: Q.get('go') === '1', sky: SK.indexOf(Q.get('sky')) >= 0 ? Q.get('sky') : null, date: d, run: rid, kind: ['ghost', 'all', 'best'].indexOf(Q.get('kind')) >= 0 ? Q.get('kind') : 'watch', day: day, test: staff && Q.get('test') === '1' };
  var link = function (st, sky) { return 'rally.html?stage=' + st + (sky && SK.indexOf(sky) >= 0 ? '&sky=' + sky : '') + (window.__rally.go ? '&go=1' : '') + (window.__rally.test ? '&test=1' : '') + (rid ? '&rr=' + rid + '&kind=' + window.__rally.kind + '&d=' + day : ''); }, st = Q.get('stage'); window.__rally.link = link; window.__rally.stage = st;
  var home = function () { location.replace('./'); };
  /* no stage in the address: ask the server which one it is, that day or today */
  if (K.indexOf(st) < 0) { window.stop && 0; window.__rally.lost = true; st = 'pine'; window.__rally.stage = st; }
  /* the server says whether Rally is open and which stage it is today. No answer, or closed: only staff may stay */
  window.__rally.ask = function () { var c = window.TGK_CONFIG || {}; if (!c.supabaseUrl || !c.anonKey) { if (!staff) home(); return; }
    fetch(c.supabaseUrl + '/rest/v1/rpc/rally_state', { method: 'POST', headers: { apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(day !== d ? { p_date: day } : {}) }).then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
      if (!b || b.open !== true) { if (!staff) { home(); return; } } if (window.__rally.test || !b) return; var sky = SK.indexOf(b.sky) >= 0 ? b.sky : null; if (K.indexOf(b.stage) >= 0 && (b.stage !== st || sky !== window.__rally.sky || window.__rally.lost)) location.replace(link(b.stage, sky)); }).catch(function () { if (!staff) home(); }); };
})();</script>
<style id="rallyFrame">html body #demoPanel.pick{visibility:hidden!important}html body #demoPanel #dpTabs{grid-template-columns:repeat(4,minmax(0,1fr))!important}html body #demoPanel{--acc:#e04434}
html body #demoPanel #dpTabs [data-t="real"].on{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.18);color:#d5dadd}html body #demoPanel #dpTabs [data-t="rally"]{background:#e04434;border-color:#e04434;color:#101214}
#linesBtn,#resRival,#resDouble,#resPts{display:none!important}</style>"""
assert s.count('<head>') >= 1; s = s.replace('<head>', '<head>' + GUARD, 1)
# what this page saves: its own best times and camera, under its own names, so they never mix with Realistic's. The rest stays in the page
one("P.getItem = function (k) { k = String(k); return this === ls && own(k) ? M[k] : this === ls && /(runs|best|pb|ghost)/i.test(k) ? null : G.call(this, k); };",
    "var KEEP = /(runs|best|pb|ghost|cam2|pending|guestrun|posted|salt|satt|outline|par2|\\.pin\\.|attempt)/i; P.getItem = function (k) { k = String(k); if (this === ls && k === 'tgk.starterAck') return '1';       /* the free-car card belongs to the main menu */ return this === ls && KEEP.test(k) ? G.call(this, 'rally.' + k) : this === ls && own(k) ? M[k] : G.call(this, k); };")
one("P.setItem = function (k, v) { if (this !== ls || k === 'tgk.session') return W.call(this, k, v); M[String(k)] = String(v); };",
    "P.setItem = function (k, v) { if (this !== ls || k === 'tgk.session') return W.call(this, k, v); if (KEEP.test(k)) return W.call(this, 'rally.' + k, v); M[String(k)] = String(v); };")
# the server: this page drives in Realistic's place, so what it asks for as 'real' goes out as 'rally'. The stage picked on a staff test link is driven on a sample road and never posted
i0 = s.index('<script>/* STAFF DRIFT REVIEW ONLY'); i1 = s.index('</script>', i0) + 9
s = s[:i0] + r"""<script>/* RALLY: this page's requests to the race server */
(function () { var F = window.fetch, R = window.__rally || {}; if (!F) return;
  function J(o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: { 'content-type': 'application/json' } }); }
  function sample(b) { var q = TGKRally.SAMPLE[window.__rlKey]; return J({ status: 'ok', mode: 'real', raceDate: b.raceDate, attempt: q[1], salt: q[0], physics: TGKRally.PHYS, courseId: TGKRally.courseId(window.__rlKey, b.raceDate, q[0], q[1]), practice: b.action === 'pastCourse' }); }
  window.fetch = function (u, o) { var url = String(u && u.url || u); if (!/\/functions\/v1\/submit-(mode|run)/.test(url) || !o || typeof o.body !== 'string') return F.apply(this, arguments);
    var b = null; try { b = JSON.parse(o.body); } catch (e) { } if (!b || b.mode !== 'real') return F.apply(this, arguments);
    var course = b.action === 'course' || b.action === 'pastCourse'; if (R.test && (course || !b.action)) return Promise.resolve(course ? sample(b) : J({ status: 'closed', reason: 'Staff test: this run is not recorded' }, 403));
    /* a finished run: the server drives it again in parts, one request each. What it hands back between two parts goes along with the next one; a part that gets no answer is asked for again, twice */
    if (!b.action) { var w = this, step = function (resume, miss, left) { var q = Object.assign({}, b, { mode: 'rally', parts: 1 }); if (resume) q.resume = resume; var again = function () { return new Promise(function (ok) { setTimeout(ok, 700 * (miss + 1)); }).then(function () { return step(resume, miss + 1, left); }); };
      return F.call(w, u, Object.assign({}, o, { body: JSON.stringify(q) })).then(function (r) { if (r.status >= 500 && miss < 2) return again(); if (r.status !== 200) return r; return r.text().then(function (x) { var a = null; try { a = JSON.parse(x); } catch (e) { } if (a && a.status === 'more' && a.resume && left > 0) return step(a.resume, 0, left - 1); return new Response(x, { status: 200, headers: { 'content-type': 'application/json' } }); }); }); }; return step(null, 0, 14); }
    return F.call(this, u, Object.assign({}, o, { body: JSON.stringify(Object.assign({}, b, { mode: 'rally' })) })).then(function (r) { if (!course) return r;
      return r.text().then(function (x) { var a = null; try { a = JSON.parse(x); } catch (e) { }
        if (a && a.status === 'ok' && a.stage && a.stage !== window.__rlKey) { location.replace(R.link(a.stage, a.sky)); return new Promise(function () { }); }
        if (a && a.status === 'ok') { a.mode = 'real'; if (!a.salt) a = null; } if (!a && R.staff) { R.test = true; return sample(b); }       /* a server that does not know Rally yet: staff can still drive, nothing is posted */
        return new Response(a ? JSON.stringify(a) : x, { status: r.status, headers: { 'content-type': 'application/json' } }); }); }); }; })();</script>""" + s[i1:]
_k = s.index("(function () { var m = /[?&]stage=(\\w+)/.exec(location.search || ''), S = TGKRallyStages;"); _e = s.index("if (G.wx && !window.__wx)", _k)
s = s[:_k] + SHARED + "TGKRally.SAMPLE = " + (here / 'sample.json').read_text(encoding='utf-8').strip() + ";\n(function () { window.TGKRally = TGKRally; window.__rlKey = (window.__rally || {}).stage || 'pine'; window.__rlStage = TGKRallyStages[window.__rlKey]; window.__rlOrder = 10; window.__rlFoot = 'full'; window.__rlSetup = 'slide'; window.__rlX = 'thcabdnw'; window.__rlY = 'bdnw'; var G = window.__rlStage; " + s[_e:]
_k = s.index("(function () { var c0 = TGKModes.course; TGKModes.course = "); _e = s.index("})();", _k) + 5
s = s[:_k] + """(function () { var c0 = TGKModes.course, p0 = TGKModes.physicsFor; TGKModes.physicsFor = function (m) { return m === 'real' ? TGKRally.PHYS : p0.apply(this, arguments); };
  TGKModes.course = function (C, mode, date, salt, attempt) { if (mode !== 'real') return c0.apply(this, arguments); if (!C.internals || !C.internals.makeRally) C = window.TGKCore; window.__rlOn = true; return TGKRally.course(C, window.__rlKey, date, salt, attempt); }; })();""" + s[_e:]
# no track limits: the ditch is the penalty
one("modeLim = (modeSel && modeSel.mode === 'real' && track && track.mode === 'real') ? TGKModes.limitsNew() : null;", "modeLim = null;")
# the day's sky. It is a picture only, as on the staff page: grip comes from the road. The rain and snow stages keep their own weather
one("/* the stage: always the same course,", "(function () { var k = window.__rally && __rally.sky, G = window.__rlStage; if (!k || !G || G.wx === 'rain' || G.wx === 'snow') return; G.wx = k; window.__wx = { plan: [{ t: -120, over: 1, kind: k }] }; })();\n/* the stage: always the same course,")
one("$('dpMeta').textContent = txt(['trackMeta', 'mlMeta'])", "$('dpMeta').textContent = window.__rlMeta ? window.__rlMeta() : txt(['trackMeta', 'mlMeta'])")
# the racer count under Race now is Rally's own, not Realistic's (this page drives in Realistic's place)
one("c[x.mode] = { attempts", "c[x.mode === 'rally' ? 'real' : x.mode === 'real' ? 'realistic' : x.mode] = { attempts")
# a dare link opens this game, not Realistic
one("+ '&g=' + MS.mode + '&d=' + MS.date", "+ '&g=rally&d=' + MS.date")
one("CFG.redirectUri || (location.origin + location.pathname)).replace(/[?#].*$/, '') + '?c='", "CFG.redirectUri || (location.origin + location.pathname.replace(/[^\\/]*$/, ''))).replace(/[?#].*$/, '') + '?c='")
# a run, a ghost or a whole day's field picked on the main page's board. A day that is over needs its board first: that is what knows how to load that day's road
one("    window.__tgkWatchModeRun = function (g, D, id) { runById(g, D, id, 'watch'); };", "    window.__tgkRallyPick = function (D, id, kind) { if (D !== C.chicagoDate(Date.now())) { BS.date = D; demoBoard('real'); } if (kind === 'all' || kind === 'best') watchAllRuns('real', D, kind); else runById('real', D, id, kind); };\n    window.__tgkWatchModeRun = function (g, D, id) { runById(g, D, id, 'watch'); };")
# names, and the four tabs
one("'Staff preview: Rally V1'", "'Rally'")
one("real: ['Rally', 'Gravel stage. Slides, crests and pace notes.', 'Staff preview'", "real: ['Rally Daily', 'One stage. Fastest time wins.', ''")
one('<button type="button" data-t="drift">Drift</button></div>', '<button type="button" data-t="drift">Drift</button><button type="button" data-t="rally" class="on">Rally</button></div>')
one('<div id="rlB">STAFF: Rally V1, ', '<div id="rlB" hidden>STAFF: Rally V1, ')
s = re.sub(r"<title>[^<]*</title>", "<title>TGK Daily Race: Rally</title>", s, count=1)
FRAME = r"""<script>/* the frame around the Rally race: its menu page, and the way back to the other games */
(function () { var R = window.__rally || {}, $ = function (i) { return document.getElementById(i); }, st = function () { try { var x = __tgk.state; return typeof x === 'function' ? x() : x; } catch (e) { return ''; } }, leave = function (q) { location.href = './' + (q ? '?' + q : ''); };
  if (R.ask) R.ask(); document.body.classList.add('g4'); var S = window.__rlStage || {}, WORD = { gravel: 'gravel', wet: 'wet gravel', dry: 'gravel', dirt: 'dirt', sandy: 'sand', asphalt: 'asphalt', wetAsphalt: 'wet asphalt', cleared: 'asphalt', snow: 'snow', ice: 'ice', thaw: 'mud' }, roads = [];
  (S.roads || []).forEach(function (r) { var w = WORD[r[1]]; if (w && roads.indexOf(w) < 0) roads.push(w); }); var line = (roads.join(', ') + (S.fit ? ' \u00b7 ' + S.fit : '')).replace(/^./, function (c) { return c.toUpperCase(); });
  window.__rlMeta = function () { var tr = null; try { tr = __tgk.trackRef; if (typeof tr === 'function') tr = tr(); } catch (e) { } return (tr && tr.S ? ((tr.S[tr.finishIdx] - tr.S[tr.startIdx]) / 1609.34).toFixed(1) + ' miles \u00b7 ' : '') + line; };
  if (R.test) { var tb = $('rlB'); [].forEach.call(tb.childNodes, function (n) { if (n.nodeType === 3) n.textContent = ''; else n.hidden = true; }); tb.firstChild.textContent = 'Test drive: nothing is posted'; tb.hidden = false; } var x = $('rlS'); if (x) x.style.setProperty('display', 'none', 'important');
  /* every way out of this page. Caught before the game's own buttons, which only know the three older games */
  var OUT = { home: '', garage: 'open=garage', past: 'open=past', lb: 'open=lb&game=rally', earn: 'open=rewards', rewards: 'open=rewards' };
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('button,a,[data-a]') : null; if (!t) return; var q = null, a = t.getAttribute('data-a');
    if (t.id === 'resBoardBtn' || t.id === 'resAllBtn') q = OUT.lb; else if (t.closest('#demoPanel')) { if (t.closest('#dpTabs')) { var g = t.getAttribute('data-t'); if (g === 'rally') { e.stopPropagation(); return; } q = 'game=' + g; } else if (t.id === 'demoBack') q = ''; else if (a && OUT.hasOwnProperty(a)) q = OUT[a]; }
    if (q === null) return; e.preventDefault(); e.stopPropagation(); leave(q); }, true);
  var went = 0, t0 = Date.now(), iv = setInterval(function () { var P = $('demoPanel'), row = document.querySelector('#demoPick .enter.real'); if (!P || !row) return;
    if (P.className === 'pick') { if (went && st() === 'menu' && Date.now() - went > 2500 && row.offsetParent) { leave(''); clearInterval(iv); return; } if (R.run && !went && st() === 'menu' && !document.body.classList.contains('booting') && row.offsetParent) { went = Date.now(); var id = R.run; R.run = null; row.click(); setTimeout(function () { try { if (R.kind === 'ghost' && R.day === R.date) window.__tgkRaceAhead('real', R.day, id); else window.__tgkRallyPick(R.day, id, R.kind); } catch (e) { } }, 600); return; } if (!went && st() === 'menu' && !document.body.classList.contains('booting') && row.offsetParent) { went = Date.now(); (R.go ? row.querySelector('.q') : row).click(); } return; }
    if (P.className === 'real') { var tb = P.querySelector('#dpTabs [data-t="rally"]'); if (tb) tb.classList.add('on'); P.style.setProperty('--acc', '#e04434'); }
    var b = $('resBoardBtn'); if (b && b.textContent !== 'Rally leaderboard') b.textContent = 'Rally leaderboard'; }, 120);
})();</script>"""
i = s.rindex('</body>'); s = s[:i] + FRAME + s[i:]
_ro = _iu.spec_from_file_location('rally_open', str(root / 'tools/rally-open/patch.py')); _rm = _iu.module_from_spec(_ro); _ro.loader.exec_module(_rm); s = _rm.rally(s)       # one loading screen from the menu to the game, and back
(root / 'rally.html').write_text(s, encoding='utf-8'); print('rally.html', len(s))
