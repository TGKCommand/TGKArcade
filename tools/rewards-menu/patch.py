"""Rewards is a menu of its own: it fills the screen from every game and every menu (home, a game's page, results, pause, account), with one Back button. Menus only.
Run from the repo root; safe to run twice."""
CSS = """<style id="rwOwn">/* (tools/rewards-menu) Rewards is its own menu, not a panel inside another one */
html body #rewardSheet{padding:0!important;background:#0b0f12!important;display:block;z-index:100000!important}
html body #rewardSheet.hidden{display:none!important}
html body #rewardSheet .card{position:absolute!important;inset:0!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important;overflow-y:auto!important;overscroll-behavior:contain;background:radial-gradient(1100px 520px at 50% -120px,rgba(47,184,174,.16),rgba(47,184,174,0)),#0b0f12!important;scrollbar-width:thin;scrollbar-color:#33414a transparent}
html body #rewardSheet .card>.check,html body #rewardSheet #crumbs,html body #rewardSheet #rwClose,html body #rewardSheet h2#rwTitle{display:none!important}
html body #rewardSheet .card .body{box-sizing:border-box;max-width:920px;margin:0 auto!important;padding:0 max(20px,env(safe-area-inset-right,0px)) calc(28px + env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px))!important}
#rwBar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:16px;margin:0 -20px 18px;padding:calc(12px + env(safe-area-inset-top,0px)) 20px 12px;background:#0b0f12;box-shadow:0 0 0 100vmax #0b0f12,0 1px 0 100vmax rgba(255,255,255,.14);clip-path:inset(0 -100vmax -1px)}
#rwBar button{min-height:44px;padding:0 16px 0 12px;background:transparent;border:1px solid rgba(255,255,255,.28);border-radius:2px;color:#fff;font:inherit;font-weight:700;font-size:14px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
#rwBar button:hover{border-color:#2fb8ae}#rwBar button:focus-visible{outline:2px solid #2fb8ae;outline-offset:2px}
#rwBar b{font-size:28px;font-style:italic;font-weight:800;letter-spacing:.02em;text-transform:uppercase;line-height:1;color:#fff}
@media (min-width:760px) and (min-height:521px){
  html body #rewardSheet .rwbal>div{padding:16px 20px}html body #rewardSheet .rwbal b{font-size:38px}html body #rewardSheet .rwbal small,html body #rewardSheet .rwbal em{font-size:13px}
  html body #rewardSheet .rwtabs{margin-top:22px}html body #rewardSheet .rwtabs button{font-size:16px;min-height:52px}
  html body #rewardSheet .rwpane{font-size:16px;padding-top:18px;min-height:280px}
  html body #rewardSheet .rwlist{grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;align-items:start}
}
@media (max-height:520px){#rwBar{padding-top:calc(6px + env(safe-area-inset-top,0px));padding-bottom:6px;margin-bottom:10px}#rwBar button{min-height:40px}#rwBar b{font-size:22px}}
</style>
"""
JS = """
  /* Rewards: a menu of its own (tools/rewards-menu). One Back button, which goes to whatever was open before it. */
  (function () { var s = $('rewardSheet'), b = s && s.querySelector('.body'), c = $('rwClose'); if (!b || !c) return; var h = document.createElement('div'); h.id = 'rwBar'; h.innerHTML = '<button type="button" id="rwBack">\\u2039 Back</button><b>Rewards</b>'; b.insertBefore(h, b.firstChild); h.firstChild.addEventListener('click', function () { c.click(); }); addEventListener('keydown', function (e) { if (e.key === 'Escape' && !s.classList.contains('hidden')) { e.stopPropagation(); e.preventDefault(); c.click(); } }, true); })();
"""
A = '<script id="uxp1js">'; Z = "\n  var uNav = null, lastA = null;"
for f in ('index.html', 'rally.html'):
    s = t = open(f, encoding='utf-8', newline='').read()
    if '<style id="rwOwn">' in s: i = s.index('<style id="rwOwn">'); s = s[:i] + s[s.index(A, i):]
    assert s.count(A) == 1; s = s.replace(A, CSS + A)
    if "{ a: 'rewards', open:" in s:
        i = s.index(",\n    { a: 'rewards', open:"); s = s[:i] + s[s.index('\n  ];', i):]
    k = s.find("\n  /* Rewards: a menu of its own (tools/rewards-menu)")
    if k >= 0: s = s[:k] + s[s.index(Z, k):]
    if "h.id = 'rwBar'" not in s: assert s.count(Z) == 1; s = s.replace(Z, JS + Z[1:])
    if s != t: open(f, 'w', encoding='utf-8', newline='').write(s)
    print(f, 'changed' if s != t else 'same')
