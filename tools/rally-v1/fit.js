  /** (V1) puts the drawn wheels where the physics has them: wheelbase, track and tire size come from the specification. The body is drawn shorter by the same share, so each arch stays over its wheel; the wheels are drawn round and in their true size. D: the specification, or null to put everything back */
  function vfit(car, D) {
    var H = car && car.holders, b = car && car.body, i, h, q; if (!H || H.length < 4 || !b || (!D && !car._vk)) return; var P = H[0].parent;
    if (!D) { b.scale.z = 1; if (P !== b) P.position.z = car._vz; for (i = 0; i < 4; i++) { h = H[i]; q = h.userData.v0; h.scale.set(1, 1, 1); if (q) { h.position.x = q[0]; h.position.z = q[1]; } h.userData.v0 = null; } car._vk = 0; car._vr = 0; return; }
    if (!car._vk) { car._vz = P.position.z; for (i = 0; i < 4; i++) H[i].userData.v0 = [H[i].position.x, H[i].position.z, 0, 0]; }
    var zf = H[0].userData.v0[1], k = (D.a1 + D.a2) / (zf - H[2].userData.v0[1]), r = D.wheelR / (car.tireR || TIRE_R); b.scale.z = k; if (P !== b) P.position.z = D.a1 / k - zf; car._vk = k; car._vr = D.wheelR; car._vD = D;
    for (i = 0; i < 4; i++) { h = H[i]; h.scale.set(r, r, r / k); h.position.x = (h.userData.v0[0] < 0 ? -1 : 1) * D.track / 2; h.position.z = h.userData.v0[1]; }
  }
  /** when the body leans, dives or follows a slope it swings about the road below it and would carry the wheels along. A wheel stays where the ground holds it: hub i is moved back over its own contact point. hx, hz: where the hub came out, in the car's own frame; nx, nz: how the ground leans there */
  function vkeep(car, i, hx, hz, nx, nz, on, cr, cp, dt, snap) {
    var h = car.holders[i], D = car._vD, q = h.userData.v0, ex = 0, ez = 0; if (!car._vk || !q) return; if (on) { ex = (h.userData.v0[0] < 0 ? -1 : 1) * D.track / 2 + car._vr * nx - hx; ez = (q[1] > 0 ? D.a1 : -D.a2) + car._vr * nz - hz; }
    var e = snap || on ? 1 : 1 - Math.exp(-12 * Math.max(0, dt)), lim = 0.14; q[2] += (Math.max(-lim, Math.min(lim, ex / Math.max(0.5, cr))) - q[2]) * e; q[3] += (Math.max(-lim, Math.min(lim, ez / Math.max(0.5, cp))) / car._vk - q[3]) * e; h.position.x += q[2]; h.position.z += q[3];
  }
