"""A blank garage slot from the server never erases a car this device still has, and a car the server still has comes back to a device that lost it. Menus and saving only."""
import io
for fn in ('index.html', 'rally.html'):
    t = io.open(fn, encoding='utf8', newline='').read()
    for a, b in [
     ("if (P.slots && typeof P.slots === 'object') { SLOTS = {",
      "if (P.slots && typeof P.slots === 'object') { var had9 = force ? null : SLOTS, live9 = force ? null : { garage: JSON.parse(store.get('tgk.garage9') || 'null'), paint: { id: paintWas9.id, hex: paintWas9.hex } }; SLOTS = {"),
     ("? P.slots.other : {} }; saveSlots(); }",
      "? P.slots.other : {} }; if (had9) { Object.keys(had9.other).forEach(function (k) { if (+k !== SLOTS.active && +k !== SS && !SLOTS.other[k]) SLOTS.other[k] = had9.other[k]; }); if (had9.active !== SLOTS.active && had9.active !== SS && !SLOTS.other[had9.active] && live9.garage) SLOTS.other[had9.active] = live9; } saveSlots(); }       /* (a slot that is blank in the account's copy keeps the car this device has in it) */"),
     ("        garage = TGKGarage.sanitize(P.garage, has); store.set('tgk.garage', JSON.stringify(garage));\n",
      "        var paintWas9 = committedPaint(); store.set('tgk.garage9', JSON.stringify(committedGarage())); garage = TGKGarage.sanitize(P.garage, has); store.set('tgk.garage', JSON.stringify(garage));\n"),
     ("    if (changed || adopted) { try { checkAch(); } catch (e) { } }\n",
      "    if (HAS_G && !adopted && P.slots && P.slots.other) { var back9 = 0; Object.keys(P.slots.other).forEach(function (k) { if (+k !== SLOTS.active && +k !== SS && !SLOTS.other[k] && P.slots.other[k] && P.slots.other[k].garage) { SLOTS.other[k] = P.slots.other[k]; back9++; } }); if (back9) { saveSlots(); try { refreshGarage(); renderSlotBar(); } catch (e) { } } }       /* (and a car the account still has comes back into a slot that is blank here) */\n    if (changed || adopted) { try { checkAch(); } catch (e) { } }\n"),
     ("'tgk.garage', 'tgk.slots', 'tgk.gstamp', 'tgk.lastSync', 'tgk.paint', 'tgk.paintHex'].forEach(function (k) { store.del(k); });",
      "'tgk.garage', 'tgk.garage9', 'tgk.slots', 'tgk.gstamp', 'tgk.lastSync', 'tgk.paint', 'tgk.paintHex'].forEach(function (k) { store.del(k); }); SLOTS = { active: 0, other: {} };"),
    ]:
        assert t.count(a) == 1, (fn, t.count(a), a[:80]); t = t.replace(a, b)
    io.open(fn, 'w', encoding='utf8', newline='').write(t)
