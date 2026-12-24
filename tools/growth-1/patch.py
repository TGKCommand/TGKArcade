import subprocess,sys
s=subprocess.run(['git','-C','/tmp/work/wt_s3','show','claude/coin-pack-lines:index.html'],capture_output=True).stdout.decode()
def rp(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:110]); s=s.replace(a,b)
# --- link preview, and the challenge link read before anything clears the address
rp('<title>TGK Daily Race</title>\n','''<title>TGK Daily Race</title>
<meta name="description" content="A new race track every day. Free to play in your browser. Fastest Arcade driver wins a TGK discount.">
<meta property="og:type" content="website"><meta property="og:site_name" content="TGK Daily Race"><meta property="og:title" content="TGK Daily Race: can you beat today's track?">
<meta property="og:description" content="A new track every day. Free, no download. Fastest Arcade driver wins a TGK discount.">
<meta property="og:url" content="https://race.tgkmotorsport.com/"><meta property="og:image" content="https://race.tgkmotorsport.com/assets/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="TGK Daily Race: a race car on today's track">
<meta name="twitter:card" content="summary_large_image">
<script>/* a "beat my time" link: ?c=run number&g=game&d=day */(function(){try{var q=location.search,c=/[?&]c=(\\d{1,12})(?:&|$)/.exec(q),g=/[?&]g=(arcade|real|drift)(?:&|$)/.exec(q),d=/[?&]d=(\\d{4}-\\d\\d-\\d\\d)(?:&|$)/.exec(q);if(c&&g&&d)window.__chal={id:c[1],g:g[1],d:d[1]};}catch(e){}})();</script>
''')
# --- coin packs
rp('</head>','''<style id="menu3">
/* (menus 3) */
html body #coinSheet .cspacks{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:14px;margin-top:14px}
html body #coinSheet .cspack{padding-top:14px}
html body #coinSheet .cspack:nth-child(3n+2):last-child{grid-column:span 2}
html body #coinSheet .cspack:nth-child(3n+1):last-child{grid-column:1/-1}
html body #demoPanel #demoBack{display:none!important}
html body #demoPanel #dpTabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;width:100%}
html body #demoPanel.pick #dpTabs,html body #demoPanel.pick>.top{display:none!important}
html body #demoPanel #dpTabs button{min-height:44px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#d5dadd;font-weight:800;font-style:italic;font-size:15px;letter-spacing:.04em;text-transform:uppercase;padding:0 4px}
html body #demoPanel #dpTabs button.on{background:var(--acc);border-color:var(--acc);color:#101214}
html body #demoPanel:not(.pick) #dpTitle{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0;padding:0;border:0}
html body #demoPanel:not(.pick) #dpDate{margin-top:10px!important;border-top:0!important}
html body #demoPanel:not(.pick) #dpMode{display:flex;flex-direction:column}
html body #demoPanel #dpMode .crs{display:contents}
html body #demoPanel #dpMode .crs>*{order:1}html body #demoPanel #dpMode #demoGo{order:2;margin:12px 0 6px}html body #demoPanel #dpMode #dpBest{order:3}html body #demoPanel #dpMode #dpWx{order:4;margin-top:8px}html body #demoPanel #dpMode #dpField{order:5}html body #demoPanel #dpMode .cnt1{order:6}
#dpField{display:flex;align-items:center;gap:12px;margin:10px 0 2px;padding:10px 12px;background:rgba(255,255,255,.06);color:#fff;font-size:14px;line-height:1.3}
#dpField[hidden]{display:none}
#dpField .t{flex:1;min-width:0}#dpField b{display:block;font-size:15px;color:#fff}#dpField .t span{color:#c0c8ce;font-size:13px}
#dpField .p{display:flex;gap:4px;margin-top:6px}#dpField .p i{flex:1;max-width:34px;height:5px;background:rgba(255,255,255,.18)}#dpField .p i.y{background:var(--org,#e8731c)}
html body #demoPanel #dpField button{min-height:44px;padding:0 16px;border:1px solid rgba(255,255,255,.45);background:none;color:#fff;font-weight:800;font-size:13px;letter-spacing:.08em;text-transform:uppercase}
html body #demoPick .enter:after{display:none}
#demoPick .q{position:absolute;right:0;top:0;bottom:0;width:92px;display:flex;align-items:center;justify-content:center;gap:7px;background:var(--c);color:#101214;font-weight:800;font-style:italic;font-size:15px;letter-spacing:.06em;text-transform:uppercase}
html body #demoPick .enter span.q{display:flex!important;color:#101214;font-size:15px}
#demoPanel.arcade #dpField:not([hidden])~.cnt1,html body #demoPanel.arcade:has(#dpField:not([hidden])) #dpCount{display:none}
#demoPick .q svg{width:12px;height:14px;fill:currentColor}
html body #demoPick .enter{padding-right:104px!important}
#resChal{width:100%;margin-top:8px;min-height:50px;border:1px solid rgba(255,255,255,.45);background:none;color:#fff;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
html body #demoPanel:not(.pick) #dpCountAll{display:none}
@media (orientation:landscape) and (max-height:560px){
html body #demoPanel:not(.pick)>.top,html body #demoPanel:not(.pick)>#dpMode,html body #demoPanel:not(.pick)>#dpEarn,html body #demoPanel:not(.pick)>#dpPast,html body #demoPanel:not(.pick) .grid.dpnav{grid-column:1/-1!important;grid-row:auto!important}
html body #demoPanel:not(.pick) .grid.dpnav{width:100%!important;align-self:end!important;margin-top:8px!important}
html body #demoPanel:not(.pick)>#dpDate,html body #demoPanel:not(.pick)>.dplinks{display:none!important}
html body #demoPanel #dpTabs button{min-height:38px;font-size:13px}
html body #demoPanel:not(.pick) #dpMode{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);column-gap:14px;align-items:start;margin-top:8px}
html body #demoPanel #dpMode .crs{display:block;grid-column:1;grid-row:1/span 3}
html body #demoPanel #dpMode #demoGo{grid-column:2;margin:0 0 4px}html body #demoPanel #dpMode #dpBest,html body #demoPanel #dpMode #dpField{grid-column:2}
#dpField{padding:6px 10px;margin:4px 0 0}#dpField .p,#dpField .t span{display:none}html body #demoPanel #dpField button{min-height:40px}
}
</style>
</head>''',1)
# --- mode screen: tabs in place of the Games button
rp('<div class="top"><button type="button" id="demoBack">‹ Games</button><span class="badge" id="dpBadge"></span></div>','<div class="top"><div id="dpTabs" role="group" aria-label="Game"><button type="button" data-t="arcade">Arcade</button><button type="button" data-t="real">Realistic</button><button type="button" data-t="drift">Drift</button></div><button type="button" id="demoBack" tabindex="-1" aria-hidden="true">Games</button><span class="badge" id="dpBadge" hidden></span></div>')
Q='<span class="q" data-q="%s" role="button" aria-label="Race %s now"><svg viewBox="0 0 12 14" aria-hidden="true"><path d="M0 0l12 7-12 7z"/></svg>Race</span></button>'
for m,n in(('arcade','Arcade'),('real','Realistic'),('drift','Drift')): rp('<em data-c="%s"></em></button>'%m,'<em data-c="%s"></em>'%m+Q%(m,n))
rp('<div class="best" id="dpBest"></div></div>','<div class="best" id="dpBest"></div><div id="dpField" hidden><div class="t"><b id="dpFieldB"></b><span id="dpFieldS"></span><div class="p" id="dpFieldP" aria-hidden="true"></div></div><button type="button" data-a="sharelink">Share</button></div></div>')
rp("cs.textContent = (k !== 'pick' && pastDate) ? 'PRACTICE COURSE \\u00b7 ' + niceDay(pastDate).toUpperCase() : 'TODAY\\'S COURSE';","cs.textContent = (k !== 'pick' && pastDate && pastDate < today) ? 'PAST RACE \\u00b7 ' + niceDay(pastDate).toUpperCase() : 'TODAY\\'S RACE'; if (k !== lastTab) { lastTab = k; [].forEach.call(panel.querySelectorAll('#dpTabs button'), function (b) { var on = b.getAttribute('data-t') === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); } paintField(k);")
rp("    var paint = function (hk) { var k = hk || 'pick'","""    /* how close today is to the five drivers the Arcade code needs: the server's own count, asked for at most once a minute while the Arcade screen is open */
    var lastTab = null, fieldSt = null, fieldAt = 0;
    var paintField = function (k) { var el = $('dpField'), on = k === 'arcade' && !(pastDate && pastDate < today);
      if (on && !document.hidden && state === 'menu' && Date.now() - fieldAt > 60000) { fieldAt = Date.now(); api('/rest/v1/rpc/arcade_prize_status', { method: 'POST', body: {}, timeout: 6000 }).then(function (r) { var f = r && r.status === 200 ? r.body : null; if (f && typeof f.more === 'number' && f.need > 0) fieldSt = f; }).catch(function () { }); }
      var f = fieldSt; el.hidden = !(on && f); if (el.hidden) return; var full = f.qualified || f.more < 1, key = f.field + '/' + f.need + full; if (el.__k === key) return; el.__k = key;
      $('dpFieldB').textContent = full ? 'Prize is on: 5% off for today\\u2019s winner' : f.more + ' more driver' + (f.more === 1 ? '' : 's') + ' unlock' + (f.more === 1 ? 's' : '') + ' the prize'; $('dpFieldS').textContent = full ? f.field + ' drivers in today' : f.field + ' of ' + f.need + ' in. The winner gets 5% off TGK products.';
      var P = $('dpFieldP'), i; P.textContent = ''; for (i = 0; i < f.need; i++) { var d = document.createElement('i'); if (i < f.field) d.className = 'y'; P.appendChild(d); } };
    var shareLink = function () { if (loggedIn()) { inviteNow(); return; } var url = (CFG.redirectUri || (location.origin + location.pathname)).replace(/[?#].*$/, ''), text = 'Race me on today\\u2019s TGK Daily Race track. Free, no download.'; sendLink(text, url); };
    var sendLink = window.__tgkSendLink = function (text, url, done) { var ok = function () { toast('Link copied'); if (done) done(); }, copy = function () { try { navigator.clipboard.writeText(text + ' ' + url).then(ok, function () { toast('Copy this link: ' + url, true); }); } catch (e) { toast('Copy this link: ' + url, true); } };
      try { if (navigator.share) { navigator.share({ title: 'TGK Daily Race', text: text, url: url }).then(function () { if (done) done(); }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); }); return; } } catch (e) { } copy(); };
    var paint = function (hk) { var k = hk || 'pick'""")
rp("if (a === 'backtoday') backToToday(); else if","if (a === 'home') { if (k !== 'pick') showHome(); } else if (a === 'sharelink') shareLink(); else if (a === 'backtoday') backToToday(); else if")
# entering a game: guests may practise
rp("""      if (m && !loggedIn()) { toast('Log in with your TGK account to race ' + HEAD[m][0], true); try { startLogin(true); } catch (eL) { } return; } if (m) { loadShow(m, 'Loading ' + HEAD[m][0]); hideHome(); $('setMode').value = m; $('setMode').dispatchEvent(new Event('change')); return; }
    });""","""      quickGo = null; var q = e.target; while (q && q !== t && !(q.getAttribute && q.getAttribute('data-q'))) q = q.parentNode; if (q && q !== t) quickGo = { m: m, t: Date.now() };       /* the Race end of the button goes straight to the start line */
      if (m) enterGame(m); });
    var quickGo = null, guestTold = false;
    var enterGame = function (m) { if (!loggedIn() && !guestTold) { guestTold = true; toast('Guest run: race now, log in after to save your time', true); } loadShow(m, 'Loading ' + HEAD[m][0]); hideHome(); $('setMode').value = m; $('setMode').dispatchEvent(new Event('change')); };
    panel.querySelector('#dpTabs').addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('button[data-t]') : null; if (!b) return; var m = b.getAttribute('data-t'); if (m === painted && !(pastDate && pastDate < today)) return; if (state !== 'menu' || loading) return; quickGo = null; if (m === painted) { backToToday(); return; } enterGame(m); });""")
rp("loading = null; loadEl.style.display = 'none'; } }\n","loading = null; loadEl.style.display = 'none'; } }\n      if (quickGo) { if (Date.now() - quickGo.t > 45000 || open && !loading) quickGo = null; else if (!loading && !pending && hk === quickGo.m && state === 'menu' && !document.querySelector('.sheet:not(.hidden)') && (hk === 'drift' ? driftMode : modeSel && modeSel.date === today)) { quickGo = null; $('startBtn').click(); } }\n      chalTick(hk);\n")
rp("    var check = function () { try { if (!loggedIn()) loadSession(); }","""    /* BEAT MY TIME: somebody opened a challenge link. Load that game and that exact run as the ghost, and say whose time it is on the start button. */
    var chal = window.__chal || null, chalOn = null; window.__chal = null;
    var chalTick = function (hk) {
      if (chal && !loading && state === 'menu' && home.style.display !== 'none' && !document.body.classList.contains('booting') && typeof arcCore === 'function') { var c = chal; chal = null;
        if (c.d !== today) { toast('That challenge was for ' + niceDay(c.d) + '. Today has a new track: set a time and challenge them back', true); return; }
        chalOn = { g: c.g, t: Date.now(), run: null }; loadShow(c.g, 'Loading the challenge'); runById(c.g, c.d, c.id, 'ghost'); return; }
      if (!chalOn) return; if (!chalOn.run && pending && pending.kind === 'ghost' && pending.g === chalOn.g) chalOn.run = pending.run;
      var go = $('demoGo'), want = null; if (hk === chalOn.g && chalOn.run && !(pastDate && pastDate < today)) want = 'Beat ' + String(chalOn.run.name || 'them').slice(0, 14) + (chalOn.g === 'drift' ? '' : ': ' + C.fmtTime(chalOn.run.ms));
      if (want && go.textContent !== want) { go.textContent = want; go.style.fontSize = want.length > 18 ? '20px' : ''; } else if (!want && go.style.fontSize) { go.style.fontSize = ''; if (HEAD[hk]) go.textContent = HEAD[hk][4]; } };
    var check = function () { try { if (!loggedIn()) loadSession(); }""")
rp("var m = (auth && auth.token && ($('setMode').value === 'arcade' || $('setMode').value === 'real')) ? $('setMode').value : null;","var m = ($('setMode').value === 'arcade' || $('setMode').value === 'real') ? $('setMode').value : null;       /* (a guest may practise today's course; only posting needs a login) */")
rp("if (r.status !== 200 || b.status !== 'ok') { back(r.status","if (r.status !== 200 || b.status !== 'ok') { if (!loggedIn() && r.status === 401) { back('Log in with your TGK account to race'); try { startLogin(true); } catch (eG) { } return; } back(r.status")
rp("if (!ok) { back('The Arcade physics could not be loaded'); return; } go(); }","if (!ok) { if (!loggedIn()) { back('Log in with your TGK account to race'); try { startLogin(true); } catch (eG) { } return; } back('The Arcade physics could not be loaded'); return; } go(); }")
rp("if (!(auth && auth.token)) { cb(false, 403); return; }\n","if (!(auth && auth.token) && file !== 'arcade-a') { cb(false, 403); return; }\n")
# guest result kept, posted after the login
rp("if (!loggedIn()) { el.textContent = 'Log in to post a ' + nm + ' result.'; el.className = 'prac'; return; }","""if (!loggedIn()) { var gLp = MS.mode === 'real' && lim ? TGKModes.realPenalty(lim.off) : null; if (gLp && gLp.invalid) { el.textContent = 'More than 10 seconds off the track: this run does not count.'; el.className = 'bad'; return; }
      var gOld = null; try { gOld = JSON.parse(store.get('tgk.guestrun') || 'null'); } catch (eGo) { } var gRun = { mode: MS.mode, raceDate: MS.date, cd: run.cd || sim.cdTicks, log: run.log, claimedMs: run.ms, courseId: MS.courseId, car: normCar(run.car), paintHex: run.hex, garage: null };
      if (!gOld || gOld.raceDate !== gRun.raceDate || gOld.mode !== gRun.mode || gRun.claimedMs < gOld.claimedMs) try { store.set('tgk.guestrun', JSON.stringify(gRun)); } catch (eGs) { }
      el.textContent = C.fmtTime(run.ms) + ' as a guest. Log in today and your best guest run goes on the leaderboard.'; el.className = 'prac'; if (online.canLogin) { btn.textContent = 'Log in and save my time'; btn.style.display = ''; btn.onclick = function () { startLogin(false); }; } return; }""")
rp("  var resRun = null;\n","""  /** a run driven as a guest, kept on this device: posted once, after the login, if it is still the same race day. The server re-drives it like any other run. */
  function postGuestRun() {
    var g = null; try { g = JSON.parse(store.get('tgk.guestrun') || 'null'); } catch (e) { } if (!g || !loggedIn() || !online.configured) return; if (g.raceDate !== C.chicagoDate(Date.now())) { store.del('tgk.guestrun'); return; } store.del('tgk.guestrun');
    api('/functions/v1/submit-mode', { method: 'POST', token: auth.token, body: g, timeout: 45000, tolerant: true }).then(function (r) { var b = r.body || {}; if (r.status >= 500 || r.nonjson) { store.set('tgk.guestrun', JSON.stringify(g)); return; }
      if (b.status === 'verified') { try { SHOP.applyRun(b); } catch (e) { } toast('Your guest run is on the board: ' + C.fmtTime(b.ms) + ', #' + b.place + ' today' + coinText(b), true); } else toast('Your guest run could not be posted: ' + (b.reason || b.error || 'try another lap'), true); }).catch(function () { store.set('tgk.guestrun', JSON.stringify(g)); });
  }
  /** "beat my time": after a verified run, look up its number in the day's list so the link opens exactly this run */
  function chalReady(MS, b, run) { var bt = $('resChal'); if (!bt) return; bt.style.display = 'none'; bt.onclick = null; if (!loggedIn() || !auth.name) return;
    api('/functions/v1/submit-mode', { method: 'POST', token: auth.token, body: { mode: MS.mode, action: 'replays', raceDate: MS.date, view: 'all', name: auth.name, limit: 200, offset: 0 }, timeout: 9000 }).then(function (r) { if (resRun !== run) return; var rows = (r.body && r.body.rows) || [], best = null; rows.forEach(function (x) { if (x && x.replayable && x.name === auth.name && (!best || x.ms < best.ms)) best = x; }); if (!best) return;
      var url = (CFG.redirectUri || (location.origin + location.pathname)).replace(/[?#].*$/, '') + '?c=' + best.id + '&g=' + MS.mode + '&d=' + MS.date + (INV && INV.code ? '&ref=' + encodeURIComponent(INV.code) : ''), t = C.fmtTime(best.ms), track = $('trackName').textContent || 'today\\u2019s track';
      bt.textContent = 'Dare a friend to beat ' + t; bt.style.display = ''; bt.onclick = function () { window.__tgkSendLink('Beat my ' + t + ' on ' + track + '. You race my ghost. Free, no download.', url, function () { try { shareReward(); } catch (e) { } }); }; }).catch(function () { }); }
  var resRun = null;
""")
rp("try { if (MS.mode === 'arcade' && !b.staff && resRun === run) fieldPopup(); } catch (e) { } }","try { if (MS.mode === 'arcade' && !b.staff && resRun === run) fieldPopup(); } catch (e) { } try { chalReady(MS, b, run); } catch (e) { } }")
rp('<button type="button" class="btn2" id="shareBtn">Share result</button></div>\n','<button type="button" class="btn2" id="shareBtn">Share result</button></div>\n    <button type="button" id="resChal" style="display:none"></button>\n')
rp("    resRun = run; if (driftMode)","    resRun = run; if ($('resChal')) $('resChal').style.display = 'none'; if (driftMode)")
rp("    if (loggedIn()) setTimeout(claimInvite, 4000);\n","    if (loggedIn()) setTimeout(claimInvite, 4000);\n    var gpi = setInterval(function () { if (!loggedIn()) return; clearInterval(gpi); setTimeout(postGuestRun, 2500); }, 1500);\n")
rp("toast('A friend invited you. Log in to race and you both earn rewards', true); }, 2500);","toast('A friend invited you. Race now, then log in so you both earn rewards', true); }, 2500);")
# the starter pop-up waits for somebody who came to answer a challenge
rp("var show = STARTER_ON && HAS_G && !starterAck &&","var show = STARTER_ON && HAS_G && !starterAck && !(window.__chalCame && state === 'menu') &&")
rp("window.__chal={id:c[1],g:g[1],d:d[1]};","window.__chal={id:c[1],g:g[1],d:d[1]},window.__chalCame=1;")
# past races tiles
rp("w.textContent = online.configured ? 'Practice course' : 'Practice course';","w.textContent = '';")
# watch all: a car keeps its middle-detail body until another is clearly nearer
rp("if (m.want) d = d * 0.85 - 2; cand.push([d, i]); }","if (m.want) d = d * 0.85 - 2; else if (m.tier === 1) d = d * 0.92 - 1; cand.push([d, i]); }       /* (the same stickiness for the middle step: two cars at the edge of it no longer trade places every few frames) */")
open('/tmp/work/wt_s3/index.html','w',newline='').write(s);print('ok',len(s))
