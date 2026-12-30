"""Night and dusk in Arcade, Realistic and Drift. LOOKS ONLY: no simulation, course or rule is touched.
The skies, moonlight and headlight beams were there already, but a day with weather was always drawn as daytime, and by now every course has weather.
Run on a clean index.html and admin.html of main."""
import io
def edit(fn, L):
    t = io.open(fn, encoding='utf8', newline='').read()
    for a, b in L:
        assert t.count(a) == 1, (t.count(a), a[:90]); t = t.replace(a, b)
    io.open(fn, 'w', encoding='utf8', newline='').write(t)
edit('index.html', [
 # 1. the time of day no longer gives way to the weather. Chosen by the calendar it still does when the road could not be read in the dark
 ("mood = (look2 && !wxDay && (q.mood === 'dusk' || q.mood === 'night')) ? q.mood : 'day';       /* (weather days are daytime: rain and snow are drawn for daylight, and a slick road must never be hidden in the dark) */",
  "wxLive = SURF3 && look2 && REAL() && wxDay, mood = (look2 && (!wxDay || wxLive) && (q.mood === 'dusk' || q.mood === 'night')) ? q.mood : 'day';\n    WXU = null; if (wxLive) wxStart(THREE, track); if (wxLive && mood !== 'day' && q.moodAuto && (WXU.e.plan || []).some(function (p) { return /^(fog|storm|snow|heavysnow|blizzard|blowdust|duststorm)$/.test(p.kind); })) mood = 'day';       /* (weather in the dark is drawn in the dark, see wxBase. A night the calendar picks gives way to thick fog, storms, snow and blown dust, so the road can always be read; a night set on the admin page always stands) */"),
 ("WXU = null; if (SURF3 && look2 && REAL() && mood === 'day' && wxDay) { WET3 = 1; wxStart(THREE, track); }", "if (WXU) WET3 = 1;"),
 ("&& mood === 'day' && typeof window !== 'undefined' && WXSET[window.__weather])", "&& mood === 'day' && !WXU && typeof window !== 'undefined' && WXSET[window.__weather])"),
 # 2. clouds, rain, mist, snow and dust in the light there is
 ("si: 0.45, hi: 0.80 }; return o; }",
  "si: 0.45, hi: 0.80 }; o.lm = 1; if (o.mood === 'night' || o.mood === 'dusk') { var nt = o.mood === 'night', tn = nt ? [0.13, 0.17, 0.25] : [0.60, 0.56, 0.57], sk; o.lm = nt ? 0.26 : 0.72; for (sk in o.S) { ['top', 'hor', 'fog', 'cc', 'hs', 'sun'].forEach(function (f) { var c = o.S[sk][f]; if (f === 'hs' || f === 'sun') { c.lerp(q(nt ? 0x8fa4dc : 0xd9a58c), 0.7); return; } c.setRGB(c.r * tn[0], c.g * tn[1], c.b * tn[2]); }); o.S[sk].si *= nt ? 0.75 : 0.9; o.S[sk].hi *= nt ? 0.62 : 0.68; } } return o; }       /* (o.lm: how bright white snow or spray is in this light) */"),
 ("fill: fill, ridges: ridges, pal: pal, water: water, track: track })", "fill: fill, ridges: ridges, pal: pal, water: water, track: track, mood: mood })"),
 ("Q.uC.value.copy(K.skFog.value).multiplyScalar(0.35).addScalar(0.68);", "Q.uC.value.copy(K.skFog.value).multiplyScalar(0.35).addScalar(0.68 * o.lm);"),
 ("Z.uC.value.multiplyScalar(0.88).addScalar(0.13);", "Z.uC.value.multiplyScalar(0.88).addScalar(0.13 * o.lm);"),
 ("R.uWxDc.value.multiplyScalar(0.35).addScalar(0.60);", "R.uWxDc.value.multiplyScalar(0.35).addScalar(0.60 * o.lm);"),
 ("zu.uC.value.set(0xb4bdc8); zu.uH.value.set(0xe6ebf0); } }", "zu.uC.value.set(0xb4bdc8); zu.uH.value.set(0xe6ebf0); } if (o.lm < 1) { zu.uC.value.multiplyScalar(o.lm * 0.8); zu.uH.value.multiplyScalar(o.lm * 0.8); } }"),
 # 3. which day is dark
 ("  /** today's time of day: what the admin set for the day, else a dusk race about one day in seven and a night race about one in fourteen (decided by the date, so it is the same for everyone) */\n",
  "  /** the time of day of this race: what the admin set for the day, else each game has its own: a night race about one day in seven and a dusk race about one in seven, by the date, so it is the same for everyone. ?mood=night, dusk or day shows it on this screen only */\n  var MOODQ = (/[?&]mood=(day|dusk|night)\\b/.exec(location.search) || [])[1] || '';\n  function moodSet() { var m = dayMeta[raceDate] && dayMeta[raceDate].mood; return MOODQ || (m === 'day' || m === 'dusk' || m === 'night' ? m : '') || window.__mood || ''; }\n"),
 ("function dayMood() { var m = dayMeta[raceDate] && dayMeta[raceDate].mood; if (m === 'day' || m === 'dusk' || m === 'night') return m; if (window.__mood) return window.__mood; if (raceDate < '2026-12-05') return 'day'; var h = C.hashSeed('mood:' + raceDate) % 14; return h === 0 ? 'night' : (h <= 2 ? 'dusk' : 'day'); }",
  "function dayMood() { var m = moodSet(); if (m) return m; if (raceDate < '2026-12-31') return 'day'; var g = driftMode ? 'drift' : track && track.wx === true ? 'real' : 'arcade', h = C.hashSeed('mood3:' + g + ':' + raceDate) % 7; return h === 0 ? 'night' : h === 1 ? 'dusk' : 'day'; }"),
 ("mood: dayMood(), scn2: scn2On() }); if (lite) world.homeOnly", "mood: dayMood(), moodAuto: !moodSet(), scn2: scn2On() }); if (world) world.moodAsk = dayMood(); if (lite) world.homeOnly"),
 ("world.look === 2 && world.mood !== dayMood())", "world.look === 2 && !world.pit && (world.moodAsk || world.mood) !== dayMood())"),
 # 4. said beside the weather, before the race
 ("return L.length ? { k: L, f: Math.round(e.temp0 * 9 / 5 + 32) } : null; }", "return L.length ? { k: L, f: Math.round(e.temp0 * 9 / 5 + 32), m: world.mood === 'night' || world.mood === 'dusk' ? world.mood : undefined } : null; }\n  function wxTod(F) { return F.m === 'night' ? '<svg viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z\"/></svg>' : '<svg viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M7 16a5 5 0 0 1 10 0M3 16h18M7 20h10M12 5v3M4.9 9.4l1.7 1.4M19.1 9.4l-1.7 1.4\"/></svg>'; }"),
 ("function wxStrip(F, small) { if (small) {", "function wxStrip(F, small) { if (small && F.m) return wxTod(F) + '<u>' + (F.m === 'night' ? 'Night' : 'Dusk') + '</u>'; if (small) {"),
 ("return F.k.map(function (k) { return '<span class=\"wxi\">'", "return (F.m ? '<span class=\"wxi\">' + wxTod(F) + (F.m === 'night' ? 'Night' : 'Dusk') + '</span>' : '') + F.k.map(function (k) { return '<span class=\"wxi\">'"),
 ("function wxSay(F) { return 'Weather: ' +", "function wxSay(F) { return (F.m ? (F.m === 'night' ? 'Night race. ' : 'Dusk race. ') : '') + 'Weather: ' +"),
])
edit('admin.html', [("'Time of day: automatic (most days are daytime)'", "'Time of day: automatic (each game about 1 day in 7 at night, 1 in 7 at dusk)'")])
