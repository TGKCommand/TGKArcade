"""Leaderboards and Past races are menus of their own, like Rewards (tools/rewards-menu): they fill the screen from home, a game's page, garage, results, pause and Rally, with one Back button.
Before (UX phase 1, 22 Dec 2026) they opened inside the menu panel. Jon, 30 Dec 2026: "why are these still opening up within the game menu and not as a popup separate?" Menus only.
Later the same morning: "i didnt want it to open fullscreen but more of a popup for all those sub menus": all three (Rewards too) are a window in the middle with the game dimmed behind it; x, Escape or a click beside it closes.
If tools/rewards-menu/patch.py is run, run this one after it (this block has to come later in the page).
Run from the repo root on index.html and rally.html; safe to run twice."""
CSS = """<style id="ownMenus">/* (tools/own-menus) Leaderboards and Past races: menus of their own, same form as Rewards */
html body #pastSheet,html body #demoBoard{padding:0!important;background:#0b0f12!important;z-index:99960!important}
html body #pastSheet:not(.hidden){display:block!important}
html body #pastSheet .card,html body #demoBoard .box{position:absolute!important;inset:0!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important;overflow-y:auto!important;overscroll-behavior:contain;background:radial-gradient(1100px 520px at 50% -120px,rgba(47,184,174,.16),rgba(47,184,174,0)),#0b0f12!important;scrollbar-width:thin;scrollbar-color:#33414a transparent}
html body #demoBoard .box{display:block!important;padding:0 max(20px,env(safe-area-inset-right,0px),calc(50vw - 440px)) calc(20px + env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px),calc(50vw - 440px))!important}
html body #pastSheet .card .body{box-sizing:border-box;max-width:920px;max-height:none!important;overflow:visible!important;margin:0 auto!important;padding:0 max(20px,env(safe-area-inset-right,0px)) calc(28px + env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px))!important}
html body #pastSheet .card>.check,html body #pastSheet #crumbs,html body #pastSheet .btnrow:last-child,html body #pastSheet .body>h2,html body #demoBoard .bh{display:none!important}
.omBar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:16px;margin:0 -20px 18px;padding:calc(12px + env(safe-area-inset-top,0px)) 20px 12px;background:#0b0f12;box-shadow:0 0 0 100vmax #0b0f12,0 1px 0 100vmax rgba(255,255,255,.14);clip-path:inset(0 -100vmax -1px)}
html body .omBar button{flex:none;width:auto;min-height:44px;margin:0;padding:0 16px 0 12px;background:transparent;border:1px solid rgba(255,255,255,.28);border-radius:2px;color:#fff;font:inherit;font-weight:700;font-size:14px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
html body .omBar button:hover{border-color:#2fb8ae}html body .omBar button:focus-visible{outline:2px solid #2fb8ae;outline-offset:2px}
.omBar b{font-size:28px;font-style:italic;font-weight:800;letter-spacing:.02em;text-transform:uppercase;line-height:1;color:#fff}
html body #demoBoard .bl{overflow:visible!important;max-height:none!important}html body #demoBoard .hd{position:static!important;background:transparent!important}
html body #demoBoard .pgr{position:static!important;background:none!important}html body #pastSheet .card>button,html body #pastSheet .sheetX,html body #pastSheet .uX{display:none!important}
/* the car picture shares the driver's column (it used to push the name, points and time one column over) */
html body #demoBoard .rw:has(>.cth)>span{grid-row:1}html body #demoBoard .rw>.cth{grid-column:2;justify-self:start}html body #demoBoard .rw>.cth+.nm{grid-column:2;padding-left:54px}
html body #demoBoard .bt button,html body #demoBoard .ctl button{min-height:44px}
@media (min-width:760px) and (min-height:521px){
  html body #demoBoard #dbTabs{grid-template-columns:1fr 1fr}html body #demoBoard .bt{gap:8px;margin-top:8px}html body #demoBoard .bt button{font-size:15px;min-height:48px}
  html body #demoBoard .ctl .dl{font-size:18px}html body #demoBoard .rw .nm{font-size:17px}html body #demoBoard .rw .vl{font-size:17px}
  html body #pastSheet #pastList{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:14px}html body #pastSheet .meta{font-size:15px}
}
@media (max-width:520px){html body #demoBoard .rw>.cth{display:none!important}html body #demoBoard .rw>.cth+.nm{padding-left:0}}
@media (max-height:520px){.omBar{padding-top:calc(6px + env(safe-area-inset-top,0px));padding-bottom:6px;margin-bottom:10px}html body .omBar button{min-height:40px}.omBar b{font-size:22px}}
/* THE WINDOW: Leaderboards, Past races and Rewards. Centered, a fixed height so it does not jump between tabs, the game dimmed behind */
html body #demoBoard,html body #pastSheet,html body #rewardSheet{background:rgba(4,7,9,.62)!important;backdrop-filter:none!important}
html body #demoBoard .box,html body #pastSheet .card,html body #rewardSheet .card{box-sizing:border-box!important;inset:auto!important;left:50%!important;top:50%!important;transform:translate(-50%,-50%)!important;width:min(860px,calc(100% - 48px))!important;height:min(800px,calc(100% - 72px))!important;animation:none!important;border:1px solid rgba(255,255,255,.16)!important;border-top:3px solid #2fb8ae!important;border-radius:4px!important;box-shadow:0 30px 90px rgba(0,0,0,.7)!important;background:#0f1418!important}
html body #demoBoard .box{padding:0 22px 22px!important}html body #pastSheet .card .body,html body #rewardSheet .card .body{max-width:none!important;padding:0 22px 22px!important}
html body .omBar,html body #rwBar{justify-content:space-between;margin:0 -22px 16px;padding:10px 12px 10px 22px;background:#0f1418;box-shadow:none;clip-path:none;border-bottom:1px solid rgba(255,255,255,.14)}
html body .omBar b,html body #rwBar b{order:-1;font-size:26px}
html body .omBar button,html body #rwBar button{width:44px;height:44px;min-height:44px;padding:0;font-size:24px;line-height:1;letter-spacing:0}
@media (max-width:640px){html body #demoBoard .box,html body #pastSheet .card,html body #rewardSheet .card{width:calc(100% - 24px)!important;height:calc(100% - 88px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important}
  html body #demoBoard .box{padding:0 14px 16px!important}html body #pastSheet .card .body,html body #rewardSheet .card .body{padding:0 14px 16px!important}html body .omBar,html body #rwBar{margin:0 -14px 12px;padding:8px 8px 8px 14px}html body .omBar b,html body #rwBar b{font-size:23px}}
@media (max-height:520px){html body #demoBoard .box,html body #pastSheet .card,html body #rewardSheet .card{width:min(760px,calc(100% - 48px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)))!important;height:calc(100% - 24px)!important}html body .omBar,html body #rwBar{padding-top:4px;padding-bottom:4px;margin-bottom:8px}}
</style>
"""
JS = """
  /* Leaderboards and Past races: windows of their own (tools/own-menus). Closing one goes back to whatever was open before. */
  (function () {
    var bar = function (host, name, close) { if (!host || !close || host.querySelector('.omBar')) return; var h = document.createElement('div'); h.className = 'omBar'; h.innerHTML = '<button type="button" aria-label="Close">\\u00d7</button><b>' + name + '</b>'; host.insertBefore(h, host.firstChild); h.firstChild.addEventListener('click', function () { close.click(); }); };
    var P = $('pastSheet'), up = function () { var D = $('demoBoard'); bar(P && P.querySelector('.body'), 'Past races', $('pastClose')); bar(D && D.querySelector('.box'), 'Leaderboards', $('dbX')); return D; };
    if (!up()) { var t = setInterval(function () { if (up()) clearInterval(t); }, 200); }
    var rb = $('rwBack'); if (rb) { rb.textContent = '\\u00d7'; rb.setAttribute('aria-label', 'Close'); }
    var down = null; addEventListener('pointerdown', function (e) { down = e.target; }, true);       /* a press that starts and ends beside the window closes it */
    addEventListener('click', function (e) { var id = e.target && e.target.id, c = e.target !== down ? null : id === 'demoBoard' ? 'dbX' : id === 'pastSheet' ? 'pastClose' : id === 'rewardSheet' ? 'rwClose' : null; if (c && $(c)) { e.stopPropagation(); e.preventDefault(); $(c).click(); } }, true);
    addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var D = $('demoBoard'), R = $('rewardSheet'), c = null; if (R && !R.classList.contains('hidden')) return; if (D && getComputedStyle(D).display !== 'none') c = $('dbX'); else if (P && !P.classList.contains('hidden')) c = $('pastClose'); if (c) { e.stopPropagation(); e.preventDefault(); c.click(); } }, true);
  })();
"""
A = '<script id="uxp1js">'; Z = "\n  var uNav = null, lastA = null;"
for f in ('index.html', 'rally.html'):
    s = t = open(f, encoding='utf-8', newline='').read()
    if '<style id="ownMenus">' in s: i = s.index('<style id="ownMenus">'); s = s[:i] + s[s.index('</style>\n', i) + 9:]
    assert s.count(A) == 1; s = s.replace(A, CSS + A)
    i = s.index("var PAGES = [") + 13; j = s.index('];', i); s = s[:i] + s[j:]                       # nothing opens inside the panel any more
    k = s.find("\n  /* Leaderboards and Past races: ")
    if k >= 0: s = s[:k] + s[s.index(Z, k):]
    assert s.count(Z) == 1; s = s.replace(Z, JS + Z[1:])
    a = "document.body.classList.contains('uPage') && innerWidth <= 560) return true;"          # the scene behind is not drawn while the board covers it (it is not a .sheet)
    if a in s: s = s.replace(a, "$('demoBoard') && $('demoBoard').style.display !== 'none') return true;").replace("return true;                     /* phone pages: full width from the top down to the nav */", "return true;                     /* Leaderboards: full screen (tools/own-menus) */")
    if f == 'index.html' and 'BS.g = g;' not in s:                                                   # Rally's tab: it can be switched on a moment after the board was opened
        a = "if (!BS.date) BS.date = today; var V = BS.view, day = V === 'day', H = HEAD[g]"; assert s.count(a) == 1; s = s.replace(a, "BS.g = g; " + a)
        a = "if (painted === 'pick') $('dpTag').textContent = HEAD.pick[1]; };"; assert s.count(a) == 1; s = s.replace(a, a[:-2] + "if (BS.g && boardEl.style.display !== 'none') demoBoard(!on && BS.g === 'rally' ? 'arcade' : BS.g); };")
    s = s.replace("$('demoBoard') && $('demoBoard').style.display !== 'none') return true;", "$('demoBoard') && $('demoBoard').style.display !== 'none' && coverFrac($('demoBoard').querySelector('.box')) >= 0.8) return true;")
    if s != t: open(f, 'w', encoding='utf-8', newline='').write(s)
    print(f, 'changed' if s != t else 'same')
