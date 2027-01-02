#!/usr/bin/env python3
"""staff.py: staff-chassis-rally.html (Rally) and staff-chassis.html (Arcade and Realistic: GT3 chassis, Drift: drift chassis) from rally.html and index.html: Jon's rally chassis under every car, any car with ?car= or the list on the page, any stage with ?stage=. Nothing is saved or sent. Those pages are only read."""
import os, re, hashlib
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); rd = lambda f: open(R + '/' + f, encoding='utf8').read()
hd = rd('staff-smooth.html'); hd = hd[hd.index('<meta name="robots"'):hd.index('</script>') + 9]
a = 'STAFF TEST: smooth racing. Nothing is saved'; assert hd.count(a) == 1; hd = hd.replace(a, 'STAFF: new chassis. Nothing is saved'); ks = set(re.findall(r'tgk\.staff\w+', hd)); assert len(ks) == 1; hd = hd.replace(ks.pop(), 'tgk.staffChassis')
# the car: the list on the page (?car=), else the player's own
CARS = ['sentinel', 'kestrel', 'phantom', 'vanta', 'bastion', 'ember', 'drover', 'corvid', 'outrider', 'ronin', 'starter']
hd += """<script>(function () { var C = %s, q = new URLSearchParams(location.search), c = q.get('car'); window.__car9 = C.indexOf(c) >= 0 ? c : null; window.addEventListener('load', function () { var s = document.createElement('select'); s.id = 'car9'; s.setAttribute('aria-label', 'Car'); s.innerHTML = '<option value="">My own car</option>' + C.map(function (k) { return '<option value="' + k + '"' + (k === c ? ' selected' : '') + '>' + k.charAt(0).toUpperCase() + k.slice(1) + '</option>'; }).join(''); s.style.cssText = 'position:fixed;left:8px;bottom:22px;z-index:99999;font:600 16px system-ui,sans-serif;min-height:40px;padding:4px 8px;border-radius:8px;border:1px solid #fff6;background:#0f8f84;color:#fff'; s.onchange = function () { if (s.value) q.set('car', s.value); else q.delete('car'); location.search = q.toString(); }; document.body.appendChild(s); setInterval(function () { var m = document.getElementById('demoGo'), r = m && m.getBoundingClientRect(); s.style.display = r && r.width ? '' : 'none'; }, 500); }); })();</script>""" % str(CARS).replace("'", '"')
v = hashlib.sha1(rd('assets/chassis/chassis.js').encode()).hexdigest()[:8]
def one(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
def page(src, out, kind):
    """the parts both pages have in common"""
    one('<script src="assets/tires/heat.js', '<script src="assets/chassis/chassis.js?v=' + v + '"></script>\n<script src="assets/tires/heat.js')
    one("function curCar() { return (typeof garage", "function curCar() { if (window.__car9) return window.__car9; return (typeof garage")
    one("warm4(); if (carObj && carObj._uk) underBend(carObj);", "warm4(); if (carObj && qName !== 'low') TGKChassis.tick(THREE, carObj, " + kind + ", state === 'menu' ? '' : camId(), state !== 'racing' || !sim || sim.tick < 1, function () { underKit(carObj, true); }); if (carObj && carObj._uk) underBend(carObj);")
    i = s.index('<head>') + 6; open(R + '/' + out, 'w', encoding='utf8').write(s[:i] + hd + s[i:]); print(out)
s = rd('rally.html')
# stays on this page, on the stage in the address (pine when there is none)
one("return 'rally.html?stage=' + st", "return 'staff-chassis-rally.html?' + (window.__car9 ? 'car=' + window.__car9 + '&' : '') + 'stage=' + st")
one("window.__rally.ask = function () {", "window.__rally.ask = function () { return;")
one("test: staff && Q.get('test') === '1'", 'test: true')       # Rally's own test mode: the course comes from the page, no run is sent
page('rally.html', 'staff-chassis-rally.html', "'rally'")
s = rd('index.html'); page('index.html', 'staff-chassis.html', "driftMode ? 'drift' : 'gt3'")
