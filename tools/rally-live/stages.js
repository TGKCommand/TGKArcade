/* RALLY, shared by the page and the server: the seven kinds of stage, and how one day's road is made. The page and the server run this same text, so a run is driven again on exactly the road it was driven on.
   key: which kind of stage. salt: six letters or digits, the day's own road in that setting. attempt: which numbered road of that salt (known, so nobody has to search for it). */
/* the rebuilt country, stage by stage as Jon approves it: APPROVED so far (28 Dec 2026) the forest. The others keep their first look and their rebuilt versions are left out of the game */
var RW_OK = ['pine'];
['pine:forest', 'rain:rain2', 'alps:alps2', 'desert:desert2', 'coast:coast2', 'farm:farm2'].forEach(function (p) { var a = p.split(':'), o = TGKRallyStages[a[0]], w = TGKRallyStages[a[1]]; if (RW_OK.indexOf(a[0]) >= 0) { w.n = o.n; w.t = o.t; TGKRallyStages[a[0]] = w; } delete TGKRallyStages[a[1]]; });
TGKRallyStages.climb = { ride: 0.06, n: 'Granite Peak Climb', t: 'Mountain, clear', d: '2027-01-01', hill: 1, extras: [['crest', 2], ['bumps', 1], ['narrow', 1]], wear: 'mild', pace: 0.9, roads: [[0, 'asphalt'], [.30, 'gravel'], [.52, 'asphalt'], [.76, 'gravel']], kit: 'gravel', fit: 'Medium gravel tires', pal: [[.72, .55, .44], [.56, .40, .31], [.78, .68, .60]], dust: [.9, .80, .66, .55] };
var TGKRally = { PHYS: 'rally-r1', KEYS: ['pine', 'rain', 'alps', 'desert', 'coast', 'farm', 'climb'],
  courseId: function (key, date, salt, attempt) { return 'rally:' + date + ':' + key + ':' + salt + ':' + attempt; },
  course: function (C, key, date, salt, attempt) {
    var G = TGKRallyStages[key]; if (!G || TGKRally.KEYS.indexOf(key) < 0 || !/^[a-z0-9]{6}$/.test(salt || '') || !(attempt > 0)) return null;
    var t = C.generateTrack(G.d, { salt: 'r' + salt, gt3r: 1, hill: G.hill, road: 1, attempt: attempt }); if (!t || t.attempt !== attempt) return null;
    t.cuts = []; t.shortcutCount = 0; t.real = true; t.rlStage = G; C.internals.makeRally(t); t.wx = false; if (G.wx) t.wxShow = true; t.name = G.n; t.mode = 'real'; t.courseId = TGKRally.courseId(key, date, salt, attempt); return t;
  } };
