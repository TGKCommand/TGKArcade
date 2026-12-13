  /* ===== STAFF: AFTERMARKET PART DAMAGE (looks only; staff build) =====
     The body's damage (dents, scuffs, grime) used to stop at the paint: fitted parts only followed a dent if one happened to reach them, never got scratched or
     dirty, and roof parts could never be touched. Here every fitted part takes damage from the same dent list the body uses (where the hits were and how hard),
     according to what it is: roof racks and roof loads bend with each rollover and can come off after repeated ones; spoilers bend and scuff from rear hits and
     come off at heavy damage; bumpers, splitters and skirts scuff and deform where they were hit; lamps on parts go dark and cracked. Repair puts everything back.
     Nothing here is read by the driving model. A detached part is one plain copy that falls, settles on the ground and is removed after 25 s (at most 6 at once). */
  var PD_GRIME = null;
  function partDamage(THREE, carObj, list, rollN) {
    var gar = carObj.garage || {}; if (!gar.parts || !carObj.dentTargets) return null; list = list || []; rollN = rollN || 0;
    if (!PD_GRIME) PD_GRIME = { dirt: new THREE.Color(0x3a332b), scr: new THREE.Color(0x8d8a84), lampDead: new THREE.Color(0x5a5446) };
    var g = dmgGeom(carObj), key = gar.parts.uuid;
    if (carObj._pdKey !== key) {       // classify the fitted parts once per build: where each one sits on the car (in the body's own frame)
      var fr = null, g0 = carObj.dentTargets[0] && carObj.dentTargets[0].geo; carObj.group.traverse(function (o) { if (!fr && o.isMesh && o.geometry === g0) fr = o.parent; }); if (!fr) return null;
      carObj.group.updateMatrixWorld(true); var inv = new THREE.Matrix4().copy(fr.matrixWorld).invert(), L = [];
      gar.parts.children.forEach(function (ch) {
        var wb = new THREE.Box3().setFromObject(ch); if (wb.isEmpty()) return; var bb = new THREE.Box3(), v = new THREE.Vector3();
        for (var k = 0; k < 8; k++) { v.set(k & 1 ? wb.max.x : wb.min.x, k & 2 ? wb.max.y : wb.min.y, k & 4 ? wb.max.z : wb.min.z).applyMatrix4(inv); bb.expandByPoint(v); }
        var c = bb.getCenter(new THREE.Vector3()), lamp = false, roof = /Rack|Tree/.test(ch.name || '');
        ch.traverse(function (o) { if (o.isMesh && o.material && o.material.isMeshBasicMaterial && o.material.color && o.material.color.r > 0.8) lamp = true; if (/Rack|Tree/.test(o.name || '')) roof = true; });
        var kind = (bb.max.z - bb.min.z) > 0.7 * (g.zF - g.zR) && !roof ? 'span' : roof || bb.min.y > g.belt + 0.25 ? 'roof' : lamp ? 'lamp' : (c.z < g.aR - 0.2 && bb.max.y > g.belt - 0.35) ? 'spoiler' : c.z > g.aF + 0.25 ? 'front' : c.z < g.aR - 0.25 ? 'rear' : (Math.abs(c.x) > g.W - 0.35 && bb.max.y < g.sill + 0.35) ? 'skirt' : 'side';
        var mats = []; ch.traverse(function (o) { if (o.isMesh && o.material && !o.isInstancedMesh) mats.push(o); });
        L.push({ o: ch, bb: bb, c: c, kind: kind, side: c.x >= 0 ? 1 : -1, p0: ch.position.clone(), r0: ch.rotation.clone(), hid: null, meshes: mats, own: false, sev: 0, off: false });
      });
      carObj._pd = L; carObj._pdKey = key;
    }
    var P = carObj._pd, ctx = dmgCtx(g, list), wear = 0; list.forEach(function (d) { wear += d.m; }); wear = Math.min(1, wear / 3);
    var nearest = function (bb, d) { var x = Math.max(bb.min.x, Math.min(d.x, bb.max.x)), y = Math.max(bb.min.y, Math.min(d.y, bb.max.y)), z = Math.max(bb.min.z, Math.min(d.z, bb.max.z)); return Math.sqrt((x - d.x) * (x - d.x) + (y - d.y) * (y - d.y) + (z - d.z) * (z - d.z)); };
    var out = [];
    P.forEach(function (p) {
      var sev = 0, dx = 0, dz = 0;
      if (p.kind === 'span') sev = Math.min(0.5, wear * 0.6);       /* one piece that runs the whole length of the car (trim strips, a merged kit): it only collects overall grime; it is never pushed or turned as if one corner were hit */
      else ctx.D.forEach(function (d) { var dist = nearest(p.bb, d), f = 1 - C.smoothstep(0.25 * d.R, d.R, dist); if (f <= 0) return; var s = d.m * f; if (s > sev) { sev = s; dx = d.nx; dz = d.nz; } });
      if (p.kind === 'front' || (p.kind === 'lamp' && p.c.z > 0)) sev = Math.max(sev, ctx.fh * 0.9); if (p.kind === 'rear' || p.kind === 'spoiler' || (p.kind === 'lamp' && p.c.z < 0)) sev = Math.max(sev, ctx.rh * 0.9);
      if (p.kind === 'skirt') { var sd = ctx.side[p.side > 0 ? 1 : 0]; if (sd) sev = Math.max(sev, sd.m); }
      var roll = p.kind === 'roof' ? Math.min(1, rollN / 3) : 0; if (p.kind === 'roof') sev = Math.max(sev, roll * 0.8);
      p.sev = sev;
      var any = sev > 0.02 || wear > 0.02;
      // look: grime everywhere with overall wear, scratches and dirt where it was hit, lamps cracked and dark
      p.meshes.forEach(function (m) {
        if (!any && !p.own) return;
        if (!m.userData.pdMat0) { m.userData.pdMat0 = m.material; m.material = m.material.clone(); m.userData.pdC0 = m.material.color ? m.material.color.clone() : null; m.userData.pdR0 = m.material.roughness; }
        var M = m.material, c0 = m.userData.pdC0; if (!c0) return;
        if (M.isMeshBasicMaterial && c0.r + c0.g + c0.b > 1.6) { M.color.copy(c0).lerp(PD_GRIME.lampDead, Math.min(0.85, Math.max(0, sev - (p.kind === 'lamp' ? 0 : 0.15)) * 1.1)); p.lampHit = sev > (p.kind === 'lamp' ? 0.05 : 0.2); }
        else { M.color.copy(c0).lerp(PD_GRIME.dirt, Math.min(0.55, 0.22 * wear + 0.45 * sev)); if (sev > 0.35) M.color.lerp(PD_GRIME.scr, 0.12 * (sev - 0.35)); if (M.roughness !== undefined) M.roughness = Math.min(1, (m.userData.pdR0 || 0.5) + 0.35 * sev + 0.15 * wear); }
      });
      if (any) p.own = true;
      else if (p.own && !p.off) { p.meshes.forEach(function (m) { if (m.userData.pdMat0) { var cm = m.material; m.material = m.userData.pdMat0; if (cm && cm !== m.material && cm.dispose) cm.dispose(); m.userData.pdMat0 = null; m.userData.pdC0 = null; m.userData.pdR0 = undefined; } }); p.own = false; p.lampHit = false; }
      // shape: pushed in the direction of the hit, bent down at the back, racks lean over with each rollover
      p.o.position.copy(p.p0); p.o.rotation.copy(p.r0);
      if (sev > 0.15 && p.kind !== 'roof' && p.kind !== 'span') { p.o.position.x += dx * 0.05 * sev; p.o.position.z += dz * 0.05 * sev; p.o.rotation.y += (dx > 0 ? -1 : 1) * 0.06 * sev; }
      if (p.kind === 'spoiler' && sev > 0.4) { p.o.rotation.x += -0.22 * (sev - 0.4); p.o.position.y -= 0.03 * (sev - 0.4); }
      if ((p.kind === 'front' || p.kind === 'rear') && sev > 0.5) p.o.position.y -= 0.025 * (sev - 0.5);
      if (p.kind === 'roof' && rollN > 0) { p.o.rotation.z += 0.07 * Math.min(rollN, 3) * (carObj._rollSide || 1); p.o.position.y -= 0.025 * Math.min(rollN, 3); }
      // off: only for heavy, local damage (never at random)
      var off = (p.kind === 'roof' && rollN >= 3) || (p.kind === 'spoiler' && sev > 0.85) || ((p.kind === 'front' || p.kind === 'rear') && sev > 0.95);
      if (off && !p.off) { p.off = true; if (p.o.visible) out.push(p); } else if (!off && p.off && !list.length && !rollN) { p.off = false; }
      if (p.off && p.hid === null) { p.hid = p.o.visible; if (p.hid) p.o.visible = false; } else if (!p.off && p.hid !== null) { if (p.hid) p.o.visible = true; p.hid = null; }       // only ever hides what it took off, and gives back only what it hid (a part the game itself already took off, such as a torn-off wing, is left to the game)
    });
    return out;       // parts that came off on this update (the game drops a copy of each)
  }
  /* ===== end STAFF: AFTERMARKET PART DAMAGE ===== */
