/* RALLY, shared by the page and the server: the seven kinds of stage, and how one day's road is made. The page and the server run this same text, so a run is driven again on exactly the road it was driven on.
   key: which kind of stage. salt: six letters or digits, the day's own road in that setting. attempt: which numbered road of that salt (known, so nobody has to search for it). */
/* the seven kinds of stage: the rebuilt country, each with a road of its own kind (law, in roads.js), its own mix of surfaces and its own crests, jumps and bumps */
['pine:forest', 'rain:rain2', 'alps:alps2', 'desert:desert2', 'coast:coast2', 'farm:farm2'].forEach(function (p) { var a = p.split(':'), o = TGKRallyStages[a[0]], w = TGKRallyStages[a[1]]; w.n = o.n; w.t = o.t; TGKRallyStages[a[0]] = w; delete TGKRallyStages[a[1]]; });
TGKRallyStages.climb = { world: 'peak', ride: 0.06, n: 'Granite Peak Climb', t: 'Mountain, clear', d: '2027-01-01', wear: 'mild', pace: 0.9, kit: 'gravel', fit: 'Medium gravel tires', pal: [[.72, .55, .44], [.56, .40, .31], [.78, .68, .60]], dust: [.9, .80, .66, .55] };
(function () { var L = {
  pine: { law: 'forest', extras: [['jump', 2], ['crest', 4], ['bumps', 1]], mix: [['gravel', 'dirt', 'gravel'], ['gravel'], ['dirt', 'gravel'], ['gravel', 'dirt', 'gravel', 'dirt']] },
  rain: { law: 'rain', extras: [['crest', 1], ['bumps', 2]], mix: [['wet', 'wetAsphalt', 'wet'], ['wet'], ['wet', 'thaw', 'wet'], ['wetAsphalt', 'wet', 'wet']] },
  alps: { law: 'alps', extras: [['crest', 2], ['bumps', 1]], mix: [['snow', 'ice', 'snow', 'cleared', 'snow'], ['cleared', 'snow', 'ice', 'snow'], ['snow', 'cleared', 'snow', 'thaw'], ['snow', 'ice', 'snow']] },
  desert: { law: 'desert', extras: [['jump', 1], ['crest', 2], ['bumps', 4]], mix: [['dry', 'sandy', 'dry'], ['dry', 'dry', 'sandy', 'dry'], ['sandy', 'dry', 'sandy'], ['dry']] },
  coast: { law: 'coast', extras: [['crest', 1]], mix: [['asphalt'], ['asphalt', 'asphalt', 'sandy', 'asphalt', 'asphalt']] },
  farm: { law: 'farm', mud: 'dirt', extras: [['crest', 2], ['bumps', 1]], mix: [['asphalt'], ['asphalt', 'gravel', 'asphalt'], ['asphalt', 'asphalt', 'dirt', 'asphalt']] },
  climb: { law: 'peak', extras: [['crest', 1], ['bumps', 1]], mix: [['asphalt'], ['asphalt', 'gravel', 'asphalt', 'gravel'], ['gravel', 'asphalt'], ['asphalt', 'gravel', 'asphalt']] } }, k, q; for (k in L) for (q in L[k]) TGKRallyStages[k][q] = L[k][q]; })();
var TGKRally = { PHYS: 'rally-r1', KEYS: ['pine', 'rain', 'alps', 'desert', 'coast', 'farm', 'climb'],
  courseId: function (key, date, salt, attempt) { return 'rally:' + date + ':' + key + ':' + salt + ':' + attempt; },
  course: function (C, key, date, salt, attempt) {
    var G = TGKRallyStages[key]; if (!G || TGKRally.KEYS.indexOf(key) < 0 || !/^[a-z0-9]{6}$/.test(salt || '') || !(attempt > 0)) return null;
    var t = C.generateTrack(G.d, { salt: 'r' + salt, gt3r: 1, law: G.law, attempt: attempt }); if (!t || t.attempt !== attempt) return null;
    t.cuts = []; t.shortcutCount = 0; t.real = true; t.rlStage = G; t.rlLaid = C.internals.rlSurfaces(t, G).map(function (r) { return [r[0], r[1]]; }); C.internals.makeRally(t); t.wx = false; if (G.wx) t.wxShow = true; t.name = G.n; t.mode = 'real'; t.courseId = TGKRally.courseId(key, date, salt, attempt); return t;
  } };
