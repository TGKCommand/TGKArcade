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
def direct(s):
    """(Jon, 19:08: "If someone is using a sim rig or a controller it should always give them 100% control of the steering wheel and full lock in every game mode"; 19:24: staff first) the wheel or stick IS the front wheels, on by default. t.dir19 switches it on for a course"""
    for a, b in [("this.dDirect = rigOn && (bits & 64) !== 0", "this.dDirect = (rigOn || t.dir19 === true) && (bits & 64) !== 0"),
      ("  function rigMaxGear() {", "  function dirOK() { return !!(RIG.direct && track && (track.dir19 === true || track.rig13 === true)); }\n  function rigMaxGear() {"),
      ("RIG.direct = store.get('tgk.rigdir') === '1';", "RIG.direct = store.get('tgk.rigdir') !== '0';"),
      ("if (!std && PAD.map && RIG.direct && rigOK()) { var svD", "if (!std && PAD.map && dirOK()) { var svD"),
      ("if (RIG.direct && PAD.map && rigOK()) { var code", "if (dirOK()) { var code"),
      ("if (!on) { rigHud(false); return cb & 1048575; }", "if (!on) { rigHud(false); return (cb & 134217728) !== 0 && dirOK() ? cb & 2014314495 : cb & 1048575; }"),
      ("<span>Direct steering: the wheel turns the tires 1:1 (Drift)</span>", "<span>Direct steering: your wheel or stick turns the tires 1:1, full lock at any speed</span>")]: s = one(s, a, b)
    return s
if __name__ == '__main__':
    src = (R / 'tools/offroad-drive/staff.py').read_text(encoding='utf-8'); ISO = re.search(r'ISO = """(.*?)"""', src, re.S).group(1).replace('\\\\.', '\\.')
    BTN = re.search(r'BTN = """(.*?)"""', src, re.S).group(1).replace('__off1', '__lev').replace('Off-road: ', 'Handbrake: ').replace('offBtn', 'levBtn')
    p = direct(engine((R / 'rally.html').read_text(encoding='utf-8')))
    p = one(p, "t.off1 = TGKRally.off1(date, salt);", "t.off1 = TGKRally.off1(date, salt); t.dir19 = true;")
    p = one(p, "if (t.vehicle) this.dCfg = t.vehicle;", "if (t.vehicle) { var hp9 = window.__pow ? [420, 380, 340][window.__pow.on] : 420, lv9 = window.__lev && window.__lev.on ? 1 : 0, k9 = hp9 + ':' + lv9, V9 = t.vehs || (t.vehs = {}); if (!V9[k9]) V9[k9] = Object.assign({}, t.vehicle, lv9 ? " + NEW + " : null, { pwr: t.vehicle.pwr * hp9 / 420 }); this.dCfg = V9[k9]; }")       # power (Jon, 19:45: "Bring power down also"): the same torque curve, scaled; the live car has 420 hp
    p = one(p, '<head><script>/* RALLY, player page.', '<head>' + ISO + BTN + '<script>/* RALLY, player page.')
    p = one(p, "var staff = !!(sess && sess.token && sess.exp > now && sess.staff === true), K =", "var staff = true, K =")
    p = one(p, "test: staff && Q.get('test') === '1' };", "test: true };"); p = one(p, "return 'rally.html?stage='", "return 'staff-rally-hairpin.html?stage='"); p = one(p, "window.__rally.ask = function () { var c", "window.__rally.ask = function () { return; var c")
    p = one(p, "off1: function (date, salt) { return typeof date", "off1: function (date, salt) { return true || typeof date")       # the page always has the current off-road driving and jumps
    p = one(p, "go: Q.get('go') === '1'", "go: Q.get('go') !== '0'")
    # (Jon, 19:04: "Let me try it with allowing full lock everywhere"; 19:11: "Full lock on a button is 100% too much but I think you were also too little") 19:37: "Lets try just 20% more than current live") 19:45: "Maybe 10%") settings for buttons: +10% (every number of the hands times 1.1), +20%, LIVE (26, 20, 15, 13 degrees at 20, 30, 45, 60 mph). ?steer=live or ?steer=20 to start with those
    p = one(p, "s.dTgt = clamp(steer * far, -D.steerLock, D.steerLock);", "s.dTgt = clamp(steer * far, -D.steerLock, D.steerLock);")
    p = one(p, "function vehDriver(s, D, u, steer, thr, brk, hb, dt, free) {", "var DRIVER0 = DRIVER, MORE = function (k) { return Object.freeze(Object.assign({}, DRIVER, { low: DRIVER.low * k, high: DRIVER.high * k, most: DRIVER.most * k, flick: DRIVER.flick * k })); }, DRIVER10 = MORE(1.1), DRIVER20 = MORE(1.2);\n  function vehDriver(s, D, u, steer, thr, brk, hb, dt, free) { var DRIVER = window.__lock && window.__lock.on === 1 ? DRIVER10 : window.__lock && window.__lock.on === 2 ? DRIVER20 : DRIVER0;")
    B2 = BTN.replace("window.__lev = { on: !/[?&]drive=live/.test(location.search) };", "window.__lock = { on: /[?&]steer=live/.test(location.search) ? 0 : /[?&]steer=20/.test(location.search) ? 2 : 1 };").replace("window.__lev.on = !window.__lev.on", "window.__lock.on = [2, 0, 1][window.__lock.on]").replace("(window.__lev.on ? 'NEW' : 'LIVE')", "['LIVE', '+10%', '+20%'][window.__lock.on]").replace('__lev', '__lock').replace('Handbrake: ', 'Steering lock: ').replace('levBtn', 'lockBtn').replace('top:46%', 'top:calc(46% + 44px)'); assert B2.count('+10%') == 1 and 'calc(' in B2 and '[2, 0, 1]' in B2
    B3 = B2.replace('__lock', '__pow').replace("/[?&]steer=live/", "/[?&]hp=420/").replace("/[?&]steer=20/", "/[?&]hp=340/").replace("['LIVE', '+10%', '+20%']", "['420 LIVE', '380', '340']").replace('Steering lock: ', 'Power: ').replace('lockBtn', 'powBtn').replace('46% + 44px', '46% + 88px'); assert B3.count("'380'") == 1 and '88px' in B3
    p = one(p, BTN, (BTN + B2 + B3).replace('46%', '27%'))
    (R / 'staff-rally-hairpin.html').write_text(p, encoding='utf-8'); print('ok', len(p))
    # Realistic and Drift on their own staff page, on top of what is there
    q = R / 'staff-offroad.html'; o = q.read_text(encoding='utf-8')
    if 'function dirOK()' not in o:
        o = direct(o); i = o.rindex("return tk; }, finalizeTrack: finalizeTrack"); o = o[:i] + "if (tk) tk.dir19 = true; " + o[i:]; q.write_text(o, encoding='utf-8')
    print('offroad ok', len(o))
