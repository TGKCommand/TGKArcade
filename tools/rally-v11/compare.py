#!/usr/bin/env python3
"""RALLY: R4 AGAINST V1.1, ONE CHANGE AT A TIME (Jon's reset, 2026-12-30 05:22). No new physics. The engine is the Stage 4 engine as it is; only the switches are cut loose from each other, so that each change can be put on R4 alone. R4 itself is the live car to the bit.
Staff page: staff-rally-r4-compare.html. Keys 1 to 6 pick the car while driving; place, speed and road stay as they are:
  1 the original R4   2 R4 with the new gearbox and clutch handbrake   3, 4, 5 only the tires, only the drivetrain, only the suspension of V1.1 on R4   6 all of V1.1
In 3 to 5 the new gearbox can be taken out as well (H). The engine sounds are the car's own; the gearbox keeps its own sounds, with blips and downshifts stronger than on the V1.1 pages.
window.__v11 = { tire, drive, lever, box, chassis, steer }, each on its own."""
import pathlib, re, sys
H = pathlib.Path(__file__).resolve().parent; R = H.parents[1]; sys.path.insert(0, str(H)); sys.dont_write_bytecode = True
import stage1 as S1, stage4 as S4
one = S1.one
def engine(s):
    s = S4.engine(s)
    s = one(s, "V11D = V11T && window.__v11.drive", "V11D = typeof window !== 'undefined' && !!window.__v11 && window.__v11.drive"); s = one(s, "V11G = V11D && window.__v11.box", "V11G = typeof window !== 'undefined' && !!window.__v11 && window.__v11.box")
    s = one(s, "V11C = V11G && window.__v11.chassis", "V11C = typeof window !== 'undefined' && !!window.__v11 && window.__v11.chassis"); s = one(s, "V11S = !V11C ? 0 :", "V11S = typeof window === 'undefined' || !window.__v11 ? 0 :")
    s = one(s, "if (s.tele && !V11D) { s.dAx = [TaxF, TaxR];", "if (s.tele && !V11D) { s.dTax = Tax; s.dAx = [TaxF, TaxR];")
    return s
if __name__ == '__main__' and sys.argv[1:2] == ['core']:
    src = pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'); i, j = S1.core(src); pathlib.Path(sys.argv[3]).write_text(src[:i] + engine(src[i:j]) + src[j:], encoding='utf-8')

BTN = """<script>(function () { var q = location.search, V = { tire: true, drive: true, lever: true, box: true, chassis: true, steer: 'hands' }, L = [['ORIGINAL R4', {}], ['R4 + NEW GEARBOX', { lever: true, box: true }], ['R4 + TIRES', { tire: true }], ['R4 + DRIVETRAIN', { drive: true }], ['R4 + SUSPENSION', { chassis: true }], ['FULL V1.1', V]], m = /[?&]car=([1-6])/.exec(q), n = m ? m[1] - 1 : 1, gb = !/[?&]gearbox=old/.test(q), grav = /[?&]gravel=1/.test(q);
function mid() { return n > 1 && n < 5; } function man() { return window.__box && __box.get() === 'manual'; } function box() { return n === 1 || n === 5 || (mid() && gb); }
function name() { return (n + 1) + '  ' + L[n][0] + (mid() ? gb ? ', NEW GEARBOX' : ', OLD GEARBOX' : ''); }
function set() { window.__v11 = Object.assign({ voice: false, gravel: grav, name: name().replace(/,/g, ' +') + (box() && man() ? ' manual' : '') }, L[n][1], mid() && gb ? { lever: true, box: true } : {}); } set();
window.addEventListener('load', function () { var o = document.createElement('button'), p = document.createElement('div'), row = [], mk = function (id, f, keep) { var b = document.createElement('button'); b.type = 'button'; if (id) b.id = id; b.onclick = function (e) { e.stopPropagation(); f(); t(); b.blur(); if (!keep) show(false); }; p.appendChild(b); return b; }, show = function (on) { p.classList.toggle('on', on); o.style.display = on ? 'none' : ''; }; o.id = 'v11Open'; o.type = 'button'; p.id = 'v11Panel';
 L.forEach(function (c, i) { row.push(mk('', function () { n = i; })); }); var h = mk('v11Gb', function () { gb = !gb; }, true), a = mk('v11Box', function () { if (window.__box) __box.set(man() ? 'auto' : 'manual'); }, true), r = mk('v11Road', function () { grav = !grav; }, true); var c9 = mk('', function () { }); c9.textContent = 'Close'; setTimeout(function () { ['teleBtn', 'v11Save'].forEach(function (i) { [].forEach.call(document.querySelectorAll('body > button'), function (b) { if (b.id === i || (i === 'v11Save' && b.textContent === 'Save telemetry')) { if (i === 'v11Save') { b.id = i; b.textContent = 'Save last 60 s'; } p.insertBefore(b, c9); } }); }); }, 0);
 function t() { set(); o.textContent = name(); row.forEach(function (b, i) { b.textContent = (i + 1) + '  ' + L[i][0]; b.style.background = i === n ? '#b3123f' : '#444'; }); h.textContent = 'Gearbox in 3 to 5: ' + (gb ? 'NEW' : 'OLD'); h.style.background = gb ? '#0f8f84' : '#444'; a.textContent = 'Gears: ' + (man() ? 'MANUAL (E up, Q down)' : 'AUTO'); a.style.display = box() ? '' : 'none'; r.textContent = 'Road: ' + (grav ? 'ROUGH GRAVEL' : 'AS IN THE GAME'); r.style.background = grav ? '#8a5a2b' : '#444'; }
 document.body.appendChild(o); document.body.appendChild(p); o.onclick = function (e) { e.stopPropagation(); show(true); o.blur(); }; t(); setTimeout(t, 1500);
 window.addEventListener('keydown', function (e) { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) return; var d = /^Digit([1-6])$/.exec(e.code); if (d) { n = d[1] - 1; t(); } else if (e.code === 'KeyV') { n = (n + 1) % 6; t(); } else if (e.code === 'KeyH' && mid()) h.click(); else if (e.code === 'KeyB' && box()) a.click(); else if (e.code === 'KeyG') r.click(); }); }); })();</script>"""
def build():
    page = (R / 'rally.html').read_text(encoding='utf-8'); i, j = S1.core(page); eng = engine(page[i:j])
    p = (R / 'staff-rally-v11-stage4.html').read_text(encoding='utf-8'); a, b = S1.core(p); assert p[a:b] == S4.engine(page[i:j]), 'the stage 4 page is not the one stage4.py builds'; p = p[:a] + eng + p[b:]
    p = p.replace('staff-rally-v11-stage4.html', 'staff-rally-r4-compare.html')
    a = p.index("<script>(function () { var q = location.search, base = { tire: true"); b = p.index('</script>', a) + 9; p = p[:a] + BTN + p[b:]
    a = p.index("<script>window.addEventListener('load', function () { var o = document.createElement('button')"); b = p.index('</script>', a) + 9; p = p[:a] + p[b:]
    p = one(p, "#v11Panel button{position:static!important;", "#v11Panel button{position:static!important;flex:none;background:#444;font:700 12px system-ui,sans-serif;")
    # blips and downshifts stronger. The engine is louder and flares a little past the lower gear's revs while it blips itself down, the dogs strike harder, and the fuel left over cracks in the exhaust more often than not
    p = one(p, "var lv=S[10],cb", "var lv=S[10]*(SQ?gb.loud(dt):1),cb")
    p = one(p, "  Gearbox.prototype.seqTick = function () {", "  Gearbox.prototype.loud = function (dt) { var q = this.q, w = q && !q.up && q.t < q.d + 0.05 ? 1.55 : 1; this.lo = this.lo || 1; this.lo += (w - this.lo) * Math.min(1, dt / (w > this.lo ? 0.007 : 0.11)); return this.lo; };\n  Gearbox.prototype.seqTick = function () {")
    p = one(p, "rpm = q.r0 + (q.r1 - q.r0) * (u < 1 ? Math.pow(u, 0.85) : 1);", "rpm = q.r0 + (q.r1 - q.r0) * (u < 1 ? Math.pow(u, 0.75) : 1) * (1 + 0.05 * u * Math.exp(-Math.max(0, q.t - q.d) / 0.03));")
    p = one(p, "load = u < 1 ? 0.95 : q.t < q.d + 0.018 ? 0.5 : thr;", "load = u < 1 ? 1 : q.t < q.d + 0.03 ? 0.7 : thr; e.bark = Math.max(e.bark, u < 1 ? 1.2 : 0);")
    p = one(p, "this.dog(q.up ? 0.75 + 0.25 * q.gas : 0.85, 1);", "this.dog(q.up ? 0.75 + 0.25 * q.gas : 1.0, 1);"); p = one(p, "else if (rr > 4200 && rnd() < 0.5) this.pq = 0.02 + 0.03 * rnd(); }", "else if (rr > 3600 && rnd() < 0.85) this.pq = 0.02 + 0.03 * rnd(); }")
    p = one(p, "if (this.pq <= 0) e.bang(0.3 + 0.35 * rnd());", "if (this.pq <= 0) e.bang(0.45 + 0.35 * rnd());")
    (R / 'staff-rally-r4-compare.html').write_text(p, encoding='utf-8'); print('page', len(p))
if __name__ == '__main__' and len(sys.argv) == 1: build()
