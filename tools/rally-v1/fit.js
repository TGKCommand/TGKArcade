  /** (V1) sets the car on its wheels for a course that names a specification. The car is drawn exactly as it is in the garage and in every other mode: its own length, its own tires, each in the arch that was made for it. Only its place is the physics' own: the middle between the axles is where the physics has it.
      (Up to stage 3.2 the body was drawn shorter and the tires up to 15% smaller, to the specification's size; the arches were not made for that, and the tires looked lost inside the fenders.) D: the specification, or null to put everything back */
  function vfit(car, D) {
    var H = car && car.holders, b = car && car.body, i, h, q; if (!H || H.length < 4 || !b || (!D && !car._vk)) return; var P = H[0].parent;
    if (!D) { if (P !== b) P.position.z = car._vz; for (i = 0; i < 4; i++) { h = H[i]; q = h.userData.v0; if (q) { h.position.x = q[0]; h.position.z = q[1]; if (h.userData.cb0 !== undefined) { h.rotation.z = h.userData.cb0; h.userData.cb0 = undefined; } } h.userData.v0 = null; } car._vk = 0; car._vr = 0; window.__rallyAxles = null; return; }
    if (!car._vk) { car._vk0 = (car._vk0 || 0) + 1; car._vz = P.position.z; for (i = 0; i < 4; i++) H[i].userData.v0 = [H[i].position.x, H[i].position.z, 0, 0]; }
    var zf = H[0].userData.v0[1], zr = H[2].userData.v0[1]; if (P !== b) P.position.z = (D.a1 - D.a2 - zf - zr) / 2; car._vk = 1; car._vr = car.tireR || TIRE_R; car._vD = D;
    for (i = 0; i < 4; i++) vhub(car, H[i]);
    var o = P !== b ? P.position.z : 0; window.__rallyAxles = [zf + o, zr + o, Math.abs(H[0].userData.v0[0]), Math.abs(H[2].userData.v0[0])];
  }
  /** where a wheel sits under its body, from how far its own suspension has moved (m, up is plus). A strut and a lower arm, 0.42 m long: the arm swings, so the hub draws in by a few millimeters at either end of its travel, and the top of the wheel leans in as it rises, about 0.9 degrees for every 5 cm. Nothing else moves it sideways.
      (Up to stage 3.5 two older helpers slid the wheels sideways, up to 17 cm, to hide a body that did not stand where the physics had it.) */
  function vhub(car, h) { var q = h.userData.v0, u; if (!q) return; u = Math.max(-0.16, Math.min(0.16, h.userData.susOff || 0)); var sd = q[0] < 0 ? -1 : 1; if (h.userData.cb0 === undefined || h.userData.cbK !== car._vk0) { h.userData.cb0 = h.rotation.z; h.userData.cbK = car._vk0; } h.position.x = q[0] - sd * u * u / 0.84; h.position.z = q[1]; h.rotation.z = h.userData.cb0 + sd * u * 0.31; }
  /** the plane of the road and the height of the body over it, straight from the physics: the drawn body stands where the springs hold it. Bumps are in the springs' own movement (sZ, sTh, sPh) and nowhere else */
  function vpose(s) { var D = track && track.vehicle; if (!D || !s.sPl || s.sZ === undefined || s.rolled) return null; return { s: s.sPl[1], c: s.sPl[2], h: s.sPl[0] - s.sPl[1] * (D.a1 - D.a2) / 2 + s.sZ }; }
