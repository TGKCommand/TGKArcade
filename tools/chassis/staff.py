#!/usr/bin/env python3
"""staff.py: staff-chassis-rally.html from rally.html: Jon's rally chassis under the Bastion, always the Bastion, any stage with ?stage=. Nothing is saved or sent. rally.html itself is only read."""
import os, re, hashlib
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); rd = lambda f: open(R + '/' + f, encoding='utf8').read()
hd = rd('staff-smooth.html'); hd = hd[hd.index('<meta name="robots"'):hd.index('</script>') + 9]
a = 'STAFF TEST: smooth racing. Nothing is saved'; assert hd.count(a) == 1; hd = hd.replace(a, 'STAFF: rally chassis under the Bastion. Nothing is saved'); ks = set(re.findall(r'tgk\.staff\w+', hd)); assert len(ks) == 1; hd = hd.replace(ks.pop(), 'tgk.staffChassis')
s = rd('rally.html')
def one(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
v = hashlib.sha1(rd('assets/chassis/chassis.js').encode()).hexdigest()[:8]
# stays on this page, on the stage in the address (pine when there is none)
one("return 'rally.html?stage=' + st", "return 'staff-chassis-rally.html?stage=' + st")
one("window.__rally.ask = function () {", "window.__rally.ask = function () { return;")
one('<script src="assets/tires/heat.js', '<script src="assets/chassis/chassis.js?v=' + v + '"></script>\n<script src="assets/tires/heat.js')
one("test: staff && Q.get('test') === '1'", 'test: true')       # Rally's own test mode: the course comes from the page, no run is sent
# always the Bastion
one("  var garage = HAS_G ? (function () {", "  if (HAS_G) { var san9 = TGKGarage.sanitize; TGKGarage.sanitize = function () { var g = san9.apply(this, arguments); if (g) g.car = 'bastion'; return g; }; }\n  TGKChassis.load();\n  var garage = HAS_G ? (function () {")
one("function curCar() { return (typeof garage", "function curCar() { return 'bastion'; return (typeof garage")
# the model goes in as soon as it has arrived and there is a car, and is shown in every outside view
one("warm4(); if (carObj && carObj._uk) underBend(carObj);", "warm4(); if (carObj && TGKChassis.ready && carObj.bodyId === 'bastion' && qName !== 'low') { if (!carObj._uk) underKit(carObj, true); TGKChassis.fit(THREE, carObj); TGKChassis.show(carObj, state === 'menu' ? '' : camId()); } if (carObj && carObj._uk && !carObj._uk._jon) underBend(carObj);")
i = s.index('<head>') + 6; open(R + '/staff-chassis-rally.html', 'w', encoding='utf8').write(s[:i] + hd + s[i:]); print('staff-chassis-rally.html')
