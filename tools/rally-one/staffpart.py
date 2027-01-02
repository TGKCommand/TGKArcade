# the staff page: nothing is saved or sent, the phone test's own meter, and a button for each stage. Rally is always there
src = rd('tools/stage3/staff.py'); SEAL = eval(src[src.index('SEAL = ') + 7:src.index("\nfor f, out in")]).replace('tgk.staffSmooth', 'tgk.staffFour').replace('STAFF TEST: smooth racing.', 'STAFF TEST: release candidate.')
rp('<head>', '<head>' + SEAL + "<script>window.__mtrStore = window.sessionStorage; window.__mtr = { one: true, way: 'one page', name: 'FOUR GAMES, RELEASE CANDIDATE', links: [['Compare: the game of January 1', 'staff-memory-live.html']] };</script>", 1)
before('<script src="assets/engines/real.js', '<script src="' + D + 'staff-meter.js?v=' + stamp(D + 'staff-meter.js') + '"></script>')
rp("var rallyTick = function () { var on = RALLY.open || ", "var rallyTick = function () { var on = true || RALLY.open || ")
