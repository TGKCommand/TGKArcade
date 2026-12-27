  /** (V1) sets the car on its wheels for a course that names a specification. The car is drawn exactly as it is in the garage and in every other mode: its own length, its own tires, each in the arch that was made for it. Only its place is the physics' own: the middle between the axles is where the physics has it.
      (Up to stage 3.2 the body was drawn shorter and the tires up to 15% smaller, to the specification's size; the arches were not made for that, and the tires looked lost inside the fenders.) D: the specification, or null to put everything back */
  function vfit(car, D) {
    var H = car && car.holders, b = car && car.body, i, h, q; if (!H || H.length < 4 || !b || (!D && !car._vk)) return; var P = H[0].parent;
    if (!D) { if (P !== b) P.position.z = car._vz; for (i = 0; i < 4; i++) { h = H[i]; q = h.userData.v0; if (q) { h.position.x = q[0]; h.position.z = q[1]; } h.userData.v0 = null; } car._vk = 0; car._vr = 0; window.__rallyAxles = null; return; }
    if (!car._vk) { car._vz = P.position.z; for (i = 0; i < 4; i++) H[i].userData.v0 = [H[i].position.x, H[i].position.z, 0, 0]; }
    var zf = H[0].userData.v0[1], zr = H[2].userData.v0[1]; if (P !== b) P.position.z = (D.a1 - D.a2 - zf - zr) / 2; car._vk = 1; car._vr = car.tireR || TIRE_R; car._vD = D;
    for (i = 0; i < 4; i++) { h = H[i]; h.position.x = h.userData.v0[0]; h.position.z = h.userData.v0[1]; }
    var o = P !== b ? P.position.z : 0; window.__rallyAxles = [zf + o, zr + o, Math.abs(H[0].userData.v0[0]), Math.abs(H[2].userData.v0[0])];
  }
  /** when the body leans, dives or follows a slope it swings about the road below it and would carry the wheels along. A wheel stays where the ground holds it: hub i is moved back over its own contact point. hx, hz: where the hub came out, in the car's own frame; nx, nz: how the ground leans there */
  function vkeep(car, i, hx, hz, nx, nz, on, cr, cp, dt, snap) {
    var h = car.holders[i], q = h.userData.v0, ex = 0, ez = 0; if (!car._vk || !q) return; if (on) { ex = q[0] + car._vr * nx - hx; ez = q[1] + (h.parent !== car.body ? h.parent.position.z : 0) + car._vr * nz - hz; }
    var e = snap || on ? 1 : 1 - Math.exp(-12 * Math.max(0, dt)), lim = 0.14; q[2] += (Math.max(-lim, Math.min(lim, ex / Math.max(0.5, cr))) - q[2]) * e; q[3] += (Math.max(-lim, Math.min(lim, ez / Math.max(0.5, cp))) - q[3]) * e; h.position.x += q[2]; h.position.z += q[3];
  }
  /** a wheel that rises or steers draws in under its own arch, as in every other mode, and keeps what vkeep gave it */
  function vtuck(car, h, i, s) { var q = h.userData.v0; if (!q || !car.wfit) return; var o = h.position.x - q[0]; h.position.x = q[0]; car.wfit.at(h, i, s, false, false); h.position.x += o; }
