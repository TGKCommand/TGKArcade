#!/usr/bin/env python3
"""HANDBRAKE HAIRPIN (Jon, 2026-12-29 18:40: "I cant pull out of an ebrake slide in a counter steer and the front doesnt pull me out"). In the live car (stage 5.9 test h) the engine goes on driving the front wheels while the lever is up, so with the gas held the car is pushed wide, and a quarter second after the release the rear tires are driven again and spin.
lever: 'both' in a car's specification: the lever opens the clutch, so nothing drives any wheel, and unhooks the rear shaft; on release the clutch closes and the front wheels pull first, while the rear coupling closes over hook.t. A specification, in the shared engine; no driver aid, no grip changed. Cars without it drive as before.
Writes staff-rally-hairpin.html (?stage=pine|alps|desert|farm|rain|coast|climb&drive=live)"""
import pathlib, re
H = pathlib.Path(__file__).resolve().parent; R = H.parents[1]
NEW = "{ lever: 'both', hook: { t: 0.4, max: 2600 } }"
def one(s, a, b): assert s.count(a) == 1, (s.count(a), a[:120]); return s.replace(a, b)
def engine(s):
    return one(s, "cut = D.lever === 'rear' && (hb > 0.1 || (hook !== undefined && s.dHk < 1))", "cut = (D.lever === 'rear' && (hb > 0.1 || (hook !== undefined && s.dHk < 1))) || (D.lever === 'both' && hb <= 0.1 && hook !== undefined && s.dHk < 1)")
if __name__ == '__main__':
    src = (R / 'tools/offroad-drive/staff.py').read_text(encoding='utf-8'); ISO = re.search(r'ISO = """(.*?)"""', src, re.S).group(1).replace('\\\\.', '\\.')
    BTN = re.search(r'BTN = """(.*?)"""', src, re.S).group(1).replace('__off1', '__lev').replace('Off-road: ', 'Handbrake: ').replace('offBtn', 'levBtn')
    p = engine((R / 'rally.html').read_text(encoding='utf-8'))
    p = one(p, "if (t.vehicle) this.dCfg = t.vehicle;", "if (t.vehicle) { if (!t.vehLev) t.vehLev = Object.assign({}, t.vehicle, " + NEW + "); this.dCfg = window.__lev && window.__lev.on ? t.vehLev : t.vehicle; }")
    p = one(p, '<head><script>/* RALLY, player page.', '<head>' + ISO + BTN + '<script>/* RALLY, player page.')
    p = one(p, "var staff = !!(sess && sess.token && sess.exp > now && sess.staff === true), K =", "var staff = true, K =")
    p = one(p, "test: staff && Q.get('test') === '1' };", "test: true };"); p = one(p, "return 'rally.html?stage='", "return 'staff-rally-hairpin.html?stage='"); p = one(p, "window.__rally.ask = function () { var c", "window.__rally.ask = function () { return; var c")
    p = one(p, "off1: function (date, salt) { return typeof date", "off1: function (date, salt) { return true || typeof date")       # the page always has the current off-road driving and jumps
    p = one(p, "go: Q.get('go') === '1'", "go: Q.get('go') !== '0'")
    # (Jon, 19:04: "Let me try it with allowing full lock everywhere"; 19:11: "Full lock on a button is 100% too much but I think you were also too little") three settings for buttons: MORE (about half as much again as live: 35, 29, 23, 19 degrees at 20, 30, 45, 60 mph), FULL (38 at any speed), LIVE (25, 20, 15, 12). ?steer=live or ?steer=full to start with those
    p = one(p, "s.dTgt = clamp(steer * far, -D.steerLock, D.steerLock);", "if (window.__lock && window.__lock.on === 2) far = D.steerLock; s.dTgt = clamp(steer * far, -D.steerLock, D.steerLock);")
    p = one(p, "function vehDriver(s, D, u, steer, thr, brk, hb, dt, free) {", "var DRIVER0 = DRIVER, DRIVERM = Object.freeze(Object.assign({}, DRIVER, { low: 0.75, high: 0.12, speed: 14, most: 0.55 }));\n  function vehDriver(s, D, u, steer, thr, brk, hb, dt, free) { var DRIVER = window.__lock && window.__lock.on === 1 ? DRIVERM : DRIVER0;")
    B2 = BTN.replace("window.__lev = { on: !/[?&]drive=live/.test(location.search) };", "window.__lock = { on: /[?&]steer=live/.test(location.search) ? 0 : /[?&]steer=full/.test(location.search) ? 2 : 1 };").replace("window.__lev.on = !window.__lev.on", "window.__lock.on = [2, 0, 1][window.__lock.on]").replace("(window.__lev.on ? 'NEW' : 'LIVE')", "['LIVE', 'MORE', 'FULL'][window.__lock.on]").replace('__lev', '__lock').replace('Handbrake: ', 'Steering lock: ').replace('levBtn', 'lockBtn').replace('top:46%', 'top:calc(46% + 44px)'); assert B2.count('FULL') == 1 and 'calc(' in B2 and '[2, 0, 1]' in B2
    p = one(p, BTN, BTN + B2)
    (R / 'staff-rally-hairpin.html').write_text(p, encoding='utf-8'); print('ok', len(p))
