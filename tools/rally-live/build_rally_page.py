#!/usr/bin/env python3
"""Builds rally.html, the page the menu's Rally card opens. It is the staff page Jon drove (stage 5.8), driving code untouched: only the frame around it changes.
Everyone gets today's stage and the one approved setup. The test buttons stay on the staff page; staff can open any stage with ?stage=. No time is sent to the server yet. usage: build_rally_page.py"""
import pathlib, re, hashlib
root = pathlib.Path(__file__).resolve().parents[2]; src = root / 'staff-rally-v1-stage58.html'
raw = src.read_bytes(); assert hashlib.sha256(raw).hexdigest() == (pathlib.Path(__file__).with_name('source.sha256').read_text().strip()), 'the stage 5.8 page is not the one that was approved'
s = raw.decode('utf-8')
def one(a, b, c=1):
    global s
    assert s.count(a) == c, (s.count(a), a[:100]); s = s.replace(a, b)
GUARD = r"""<script>/* RALLY, player page. Runs before anything else: who may be here, which stage, and what a player may not choose */
(function () { var Q = new URLSearchParams(location.search), sess = null, now = Date.now() / 1000; try { sess = JSON.parse(localStorage.getItem('tgk.session') || sessionStorage.getItem('tgk.session') || 'null'); } catch (e) { }
  var staff = !!(sess && sess.token && sess.exp > now && sess.staff === true), K = ['pine', 'alps', 'desert', 'farm', 'rain', 'coast'], SK = ['clear', 'cloudy', 'mist', 'fog'], d = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  window.__rally = { staff: staff, go: Q.get('go') === '1', sky: SK.indexOf(Q.get('sky')) >= 0 ? Q.get('sky') : null, date: d };
  var link = function (st, sky) { return 'rally.html?stage=' + st + (sky && SK.indexOf(sky) >= 0 ? '&sky=' + sky : '') + (window.__rally.go ? '&go=1' : ''); }, st = Q.get('stage');
  if (K.indexOf(st) < 0 || (!staff && (Q.has('car') || Q.has('setup') || Q.has('foot')))) { location.replace(link(K.indexOf(st) < 0 ? K[Math.round((Date.parse(d + 'T00:00:00Z') - Date.UTC(2026, 11, 28)) / 864e5) % 6] : st, Q.get('sky'))); return; }
  /* the server says whether Rally is open and which stage it is today. No answer, or closed: only staff may stay */
  var home = function () { location.replace('./'); };
  window.__rally.ask = function () { var c = window.TGK_CONFIG || {}; if (!c.supabaseUrl || !c.anonKey) { if (!staff) home(); return; }
    fetch(c.supabaseUrl + '/rest/v1/rpc/rally_state', { method: 'POST', headers: { apikey: c.anonKey, Authorization: 'Bearer ' + c.anonKey, 'Content-Type': 'application/json' }, body: '{}' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
      if (staff) return; if (!b || b.open !== true) { home(); return; } var sky = SK.indexOf(b.sky) >= 0 ? b.sky : null; if (K.indexOf(b.stage) >= 0 && (b.stage !== st || sky !== window.__rally.sky)) location.replace(link(b.stage, sky)); }).catch(function () { if (!staff) home(); }); };
})();</script>
<style id="rallyFrame">html body #demoPanel.pick{visibility:hidden!important}html body #demoPanel #dpTabs{grid-template-columns:repeat(4,minmax(0,1fr))!important}html body #demoPanel{--acc:#e04434}
html body #demoPanel #dpTabs [data-t="real"].on{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.18);color:#d5dadd}html body #demoPanel #dpTabs [data-t="rally"]{background:#e04434;border-color:#e04434;color:#101214}
#rpTop,#rpGhost,#linesBtn,#resRival,#resChal,#resNext,#resDouble,#resPts{display:none!important}</style>"""
assert s.count('<head>') >= 1; s = s.replace('<head>', '<head>' + GUARD, 1)
# what this page saves: its own best times and camera, under its own names, so they never mix with Realistic's. The rest stays in the page
one("P.getItem = function (k) { k = String(k); return this === ls && own(k) ? M[k] : this === ls && /(runs|best|pb|ghost)/i.test(k) ? null : G.call(this, k); };",
    "var KEEP = /(runs|best|pb|ghost|cam2)/i; P.getItem = function (k) { k = String(k); if (this === ls && k === 'tgk.starterAck') return '1';       /* the free-car card belongs to the main menu */ return this === ls && KEEP.test(k) ? G.call(this, 'rally.' + k) : this === ls && own(k) ? M[k] : G.call(this, k); };")
one("P.setItem = function (k, v) { if (this !== ls || k === 'tgk.session') return W.call(this, k, v); M[String(k)] = String(v); };",
    "P.setItem = function (k, v) { if (this !== ls || k === 'tgk.session') return W.call(this, k, v); if (KEEP.test(k)) return W.call(this, 'rally.' + k, v); M[String(k)] = String(v); };")
one("'Staff review build: runs on this page are not recorded'", "'Your time is saved on this device. Rally times do not go on the leaderboard yet'")
# the day's sky. It is a picture only, as on the staff page: grip comes from the road. The rain and snow stages keep their own weather
one("/* the stage: always the same course,", "(function () { var k = window.__rally && __rally.sky, G = window.__rlStage; if (!k || !G || G.wx === 'rain' || G.wx === 'snow') return; G.wx = k; window.__wx = { plan: [{ t: -120, over: 1, kind: k }] }; })();\n/* the stage: always the same course,")
one("$('dpMeta').textContent = txt(['trackMeta', 'mlMeta'])", "$('dpMeta').textContent = window.__rlMeta ? window.__rlMeta() : txt(['trackMeta', 'mlMeta'])")
# the racer count under Race now is Rally's own, not Realistic's (this page drives in Realistic's place)
one("c[x.mode] = { attempts", "c[x.mode === 'rally' ? 'real' : x.mode === 'real' ? 'realistic' : x.mode] = { attempts")
# no result of this page may ever reach the server as another game's, also when the day changes while it is open
one("window.__reviewDay && d === window.__reviewDay && (b.mode", "window.__reviewDay && (b.mode")
# names, and the four tabs
one("'Staff preview: Rally V1'", "'Rally'")
one("real: ['Rally', 'Gravel stage. Slides, crests and pace notes.', 'Staff preview'", "real: ['Rally Daily', 'One stage. Fastest time wins.', ''")
one('<button type="button" data-t="drift">Drift</button></div>', '<button type="button" data-t="drift">Drift</button><button type="button" data-t="rally" class="on">Rally</button></div>')
one('<div id="rlB">STAFF: Rally V1, stage 5.8, 600 hp.', '<div id="rlB" hidden>STAFF: Rally V1, stage 5.8, 600 hp.')
s = re.sub(r"<title>[^<]*</title>", "<title>TGK Daily Race: Rally</title>", s, count=1)
FRAME = r"""<script>/* the frame around the Rally race: its menu page, and the way back to the other games */
(function () { var R = window.__rally || {}, $ = function (i) { return document.getElementById(i); }, st = function () { try { var x = __tgk.state; return typeof x === 'function' ? x() : x; } catch (e) { return ''; } }, leave = function (q) { location.href = './' + (q ? '?' + q : ''); };
  if (R.ask) R.ask(); document.body.classList.add('g4'); var S = window.__rlStage || {}, WORD = { gravel: 'gravel', wet: 'wet gravel', dry: 'gravel', dirt: 'dirt', sandy: 'sand', asphalt: 'asphalt', wetAsphalt: 'wet asphalt', cleared: 'asphalt', snow: 'snow', ice: 'ice', thaw: 'mud' }, roads = [];
  (S.roads || []).forEach(function (r) { var w = WORD[r[1]]; if (w && roads.indexOf(w) < 0) roads.push(w); }); var line = (roads.join(', ') + (S.fit ? ' \u00b7 ' + S.fit : '')).replace(/^./, function (c) { return c.toUpperCase(); });
  window.__rlMeta = function () { var tr = null; try { tr = __tgk.trackRef; if (typeof tr === 'function') tr = tr(); } catch (e) { } return (tr && tr.S ? ((tr.S[tr.finishIdx] - tr.S[tr.startIdx]) / 1609.34).toFixed(1) + ' miles \u00b7 ' : '') + line; };
  if (R.staff) $('rlB').hidden = false; var x = $('rlS'); if (x) x.style.setProperty('display', 'none', 'important');
  /* every way out of this page. Caught before the game's own buttons, which only know the three older games */
  var OUT = { home: '', garage: 'open=garage', past: 'open=past', lb: 'open=lb&game=rally', earn: 'open=rewards', rewards: 'open=rewards' };
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('button,a,[data-a]') : null; if (!t) return; var q = null, a = t.getAttribute('data-a');
    if (t.id === 'resBoardBtn' || t.id === 'resAllBtn') q = OUT.lb; else if (t.closest('#demoPanel')) { if (t.closest('#dpTabs')) { var g = t.getAttribute('data-t'); if (g === 'rally') { e.stopPropagation(); return; } q = 'game=' + g; } else if (t.id === 'demoBack') q = ''; else if (a && OUT.hasOwnProperty(a)) q = OUT[a]; }
    if (q === null) return; e.preventDefault(); e.stopPropagation(); leave(q); }, true);
  var went = 0, t0 = Date.now(), iv = setInterval(function () { var P = $('demoPanel'), row = document.querySelector('#demoPick .enter.real'); if (!P || !row) return;
    if (P.className === 'pick') { if (went && st() === 'menu' && Date.now() - went > 2500 && row.offsetParent) { leave(''); clearInterval(iv); return; } if (!went && st() === 'menu' && !document.body.classList.contains('booting') && row.offsetParent) { went = Date.now(); (R.go ? row.querySelector('.q') : row).click(); } return; }
    if (P.className === 'real') { var tb = P.querySelector('#dpTabs [data-t="rally"]'); if (tb) tb.classList.add('on'); P.style.setProperty('--acc', '#e04434'); }
    var b = $('resBoardBtn'); if (b && b.textContent !== 'Rally leaderboard') b.textContent = 'Rally leaderboard'; }, 120);
})();</script>"""
i = s.rindex('</body>'); s = s[:i] + FRAME + s[i:]
(root / 'rally.html').write_text(s, encoding='utf-8'); print('rally.html', len(s))
