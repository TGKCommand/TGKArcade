"""RALLY R2: Rally in its own files (30-31 Dec 2026). Nothing is rewritten: every piece is moved word for word.
  python3 -B tools/rally-integration/r2.py split CORE_RALLY_JS   once: takes the pieces out of rally.html into assets/rally/
  python3 -B tools/rally-integration/r2.py stamp                 after ANY change to a file in assets/rally: writes its new version into rally.html
  python3 -B tools/rally-integration/r2.py check CORE_RALLY_JS   engine and stage rules are the server's, word for word; the versions are right
What stays in rally.html on purpose: what it needs only because it is a page of its own (start, loading cover, taking Realistic's place, the way back to the other games) and Rally's lines inside shared code."""
import hashlib, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]; D = ROOT / 'assets/rally'; P = ROOT / 'rally.html'
rd = lambda p: pathlib.Path(p).read_bytes().decode(); FILES = ['engine.js', 'stages.js', 'light.js', 'world.js', 'screens.css', 'screens.js', 'codriver.js', 'ride.js', 'sound.js', 'connect.js', 'setup.js', 'menu.js']       # ride, sound, connect since R3; setup, menu since R4
def wr(p, s): pathlib.Path(p).write_bytes(s.encode())
def cut(s, a, b, n=1):
    i = s.index(a); assert s.count(a) == n, (s.count(a), a[:60]); j = s.index(b, i); return i, j
def server(core):
    c = rd(core); i, j = cut(c, '/* TGK DAILY RACE - simulation core', '\nvar TGKRallyStages = {'); e = c[i:j].rstrip('\n') + '\n'; k = c.index('\nvar TGKRallyStages = {') + 23; return e, c[k:c.index('\nexport default')].strip('\n')
def stamp():
    s = rd(P); v = {f: hashlib.sha256((D / f).read_bytes()).hexdigest()[:8] for f in FILES}
    for f in FILES: s, n = re.subn(r'assets/rally/%s\?v=\w*' % re.escape(f), 'assets/rally/%s?v=%s' % (f, v[f]), s); assert n == 1, f
    s, n = re.subn(r"window\.__rlFiles = '[^']*'", "window.__rlFiles = '%s'" % ' '.join(v.values()), s); assert n == 1; wr(P, s)
def split(core):
    s = rd(P); E, S = server(core); D.mkdir(exist_ok=True); tag = lambda f: '<script src="assets/rally/%s?v=" onerror="__rlMiss()"></script>' % f
    def take(a, b, f, text=None, new=None, head='', opener='<script>', n=1):
        """the block that starts with a (up to b) goes to file f; the tag takes its place"""
        nonlocal s; i, j = cut(s, a, b, n); t = s[i:j]; k = s.rindex(opener, 0, i); assert not s[k + len(opener):i].strip(); wr(D / f, head + t.strip('\n') + '\n'); s = s[:k] + (new or tag(f)) + s[j + len(b):]; return t
    # 1 the driving engine: the block in the page has to BE the server's
    t = take('/* TGK DAILY RACE - simulation core', '</script>', 'engine.js',
             new='''<script>/* (RALLY R2) Rally's own files: tools/rally-integration/r2.py. Their versions stand here too, so what the browser keeps of the cars is made again when one of them changes */
window.__rlFiles = ''; window.__rlMiss = function () { if (window.__rlLost) return; window.__rlLost = 1; var f = document.getElementById('fatal'), l = document.getElementById('loading'); if (l) l.classList.add('hidden'); f.innerHTML = '<b>Rally could not load.</b><span>Part of it did not arrive. Check your connection and try again.</span><button type="button" onclick="location.reload()" style="background:#e8731c;color:#000;border:0;padding:12px 22px;font:inherit;font-weight:700">Try again</button>'; f.classList.remove('hidden'); f.style.zIndex = 99999; window.stop && window.stop(); };</script>
''' + tag('engine.js'), n=3); assert t.strip('\n') + '\n' == E, 'the engine in the page is not the server file'
    # 2 stages and rules: shared with the server. What puts Rally in the place of Realistic stays in the page
    a = '/* (RALLY 3.5A, STAFF PREVIEW ONLY) the stages to choose from.'; i, j = cut(s, a, '</script>'); b = s[i:j]; k = b.index(S) + len(S); assert b.count(S) == 1; assert b[:b.index(S)].endswith('window.TGKRallyStages = {\n')
    wr(D / 'stages.js', b[:k] + '\n'); m = s.rindex('<script>', 0, i); s = s[:m] + tag('stages.js') + '<script>' + b[k:].lstrip('\n') + s[j:]
    # 3 looks
    take('/* (WORLD LOOK, LOOKS ONLY) one light for every game', '</script>', 'light.js')
    i, j = cut(s, '/* (RALLY WORLD) the countries: what each is made of.', '</script>'); x = '</script><script>/* (RALLY 1, STAFF PREVIEW ONLY) how the stage looks'; assert s[j:j + len(x)] == x; j2 = s.index('</script>', j + 9)
    m = s.rindex('<script>', 0, i); wr(D / 'world.js', s[i:j].strip('\n') + '\n' + s[j + len('</script><script>'):j2].strip('\n') + '\n'); s = s[:m] + tag('world.js') + s[j2 + 9:]
    # 4 screens: pace notes and co-driver
    take('#rlH{pointer-events:none;display:none;margin-top:7px', '</style>', 'screens.css', opener='<style>', new='<link rel="stylesheet" href="assets/rally/screens.css?v=" onerror="__rlMiss()">')
    a = "\n  var v = function (x) { return typeof x === 'function' ? x() : x; }, H = document.getElementById('rlH')"; i, j = cut(s, a, '</script>'); i -= len('(function () {'); assert s[i - 8:i] == '<script>'; wr(D / 'screens.js', s[i:j].strip('\n') + '\n'); s = s[:i - 8] + tag('screens.js') + s[j + 9:]
    take('/* THE CO-DRIVER (tools/co-driver)', '</script>', 'codriver.js', opener='<script id="coDriver">', new=tag('codriver.js').replace('<script ', '<script id="coDriver" '))
    wr(P, s); stamp()
def check(core):
    E, S = server(core); assert rd(D / 'engine.js') == E; b = rd(D / 'stages.js'); assert b.endswith('window.TGKRallyStages = {\n' + S + '\n'); s = rd(P); assert 'var TGKRallyStages' not in s
    for f in FILES: assert 'assets/rally/%s?v=%s"' % (f, hashlib.sha256((D / f).read_bytes()).hexdigest()[:8]) in s, f
    print('engine.js and stages.js are the server\'s, word for word; versions right', hashlib.sha256(E.encode()).hexdigest())
{'split': split, 'check': check, 'stamp': stamp}[sys.argv[1]](*sys.argv[2:])
