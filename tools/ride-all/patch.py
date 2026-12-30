"""The drawn body on its own springs in Arcade, Realistic and Drift, as Rally has it, each with its own suspension (ride.js). LOOKS ONLY. ?ride=0: as before."""
import io, os
fn = 'index.html'; t = io.open(fn, encoding='utf8', newline='').read(); J = io.open(os.path.join(os.path.dirname(__file__), 'ride.js'), encoding='utf8').read()
for a, b in [
 ("  function updateCar(dt, alpha) {\n", J + "  function updateCar(dt, alpha) {\n"),
 ("    var axvOn = !!(window.__axv && !atRest && track && track.ax === true);",
  "    var rideOn = false; try { rideOn = rideStep(dt, !atRest && !!track && sim.grounded && !sim.rolled && !sim.rb && !(sim.aLift > 0.02) && (track.ax === true || Math.abs(sim.lean || 0) < 0.24) && !(sim.surf && sim.surf.onRamp), put16, [gpitch, groll, 0]); } catch (eRi) { window.__rideErr = String(eRi && eRi.stack || eRi); RIDE.on = false; RIDE.off = true; }\n    var axvOn = !!(window.__axv && !atRest && !rideOn && track && track.ax === true);"),
 ("up9 = Math.max(up9 - 0.012, h9 + (up9 - h9) * (1 - Math.exp(-(up9 > h9 ? 40 : 14) * Math.max(0, dt)))); }", "up9 = car === carObj && RIDE.on ? Math.max(up9 - 0.05, h9 + (up9 - h9) * (1 - Math.exp(-(up9 > h9 ? 16 : 7) * Math.max(0, dt)))) : Math.max(up9 - 0.012, h9 + (up9 - h9) * (1 - Math.exp(-(up9 > h9 ? 40 : 14) * Math.max(0, dt)))); }"),
 ("    if (!sim.rolled && !sim.rb) try { var by4 = carObj.body.position.y;",
  "    if (rideOn) try { var B9 = carObj.body, y9 = B9.position.y, x9 = B9.rotation.x, z9 = B9.rotation.z; bodyAbove(carObj, gpitch, groll, sim.idx); var n9 = Math.max(0, B9.position.y - y9 - 0.03), l9 = carObj._ly9 || 0; l9 += (n9 - l9) * (1 - Math.exp(-(n9 > l9 ? 14 : 5) * dt)); carObj._ly9 = l9; B9.rotation.x = x9; B9.rotation.z = z9; B9.position.y = y9 + l9; } catch (eB9) { window.__baErr = String(eB9 && eB9.stack || eB9); }       /* only a floor pressed deep into the ground is eased up */\n    else if (!sim.rolled && !sim.rb) try { var by4 = carObj.body.position.y;"),
 ("    if (on6) calm6(carObj, dt, true);" if "    if (on6) calm6(carObj, dt, true);" in t else "!sim.rolled && !sim.rb; if (on6) calm6(carObj, dt, true);",
  "!sim.rolled && !sim.rb; if (on6 && rideOn) { var s6 = carObj._c6, y6 = carObj.group.position.y + carObj.body.position.y; if (s6) { s6.v = [0, 0, 0]; s6.x = [y6, carObj.body.rotation.x, carObj.body.rotation.z]; s6.on = true; s6.w = 0; s6.q.copy(carObj.body.quaternion); } } else if (on6) calm6(carObj, dt, true);"),
 ("noPop(carObj, sim, view.y, dt, put16); } catch", "noPop(carObj, sim, view.y, dt, put16 || (RIDE.on && RIDE.age > 0.6)); if (RIDE.on && RIDE.age > 0.6 && carObj._np) carObj._np.sw = -1; } catch"),
 ("    if (window.__axv) window.__axv.wheels(carObj, sim, dt, axvOn);", "    if (!atRest) rideLast(dt);\n    if (window.__axv) window.__axv.wheels(carObj, sim, dt, axvOn);"),
 ("if (onGround && !tumbling && !snap && settleBody(car, hint, dt, shz))", "if (onGround && !tumbling && !snap && !(car === carObj && RIDE.on) && settleBody(car, hint, dt, shz))"),
 ("want = Math.max(want, SEAT_DROOP + (-0.04 - SEAT_DROOP) * ln9); }", "want = Math.max(want, SEAT_DROOP + (-0.04 - SEAT_DROOP) * ln9); } if (car === carObj && RIDE.on && !snap) want = (RIDE.cy[rideI(h)] - wy) / (uy > 0.5 ? uy : 0.5);"),
 ("    for (i = 0; i < car.holders.length; i++) { h = car.holders[i]; had = h.userData.susOff || 0; want = W9[i];", "    if (!snap && car === carObj && RIDE.on) k = 1;       /* the wheel is where its spring has it: no easing of its own */\n    for (i = 0; i < car.holders.length; i++) { h = car.holders[i]; had = h.userData.susOff || 0; want = W9[i];"),
]:
    assert t.count(a) == 1, (t.count(a), a[:90]); t = t.replace(a, b)
io.open(fn, 'w', encoding='utf8', newline='').write(t)
