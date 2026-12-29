    /* the hood view: over the foot of the windshield, just high enough that the whole hood (and a scoop on it) lies along the bottom of the picture, whatever the car's shape */
    var gh9 = null; try { gh9 = W.dmgGeom(carObj); } catch (eG9) { } var hz9 = gh9 && gh9.gz1 > 0.2 && gh9.gz1 < 2 ? gh9.gz1 - 0.115 : hs, he9 = 0, hc9 = 0; for (i = 0; i < pr.length; i++) { var dz9 = pr[i][0] - hz9; if (pr[i][1] <= 0) continue; if (Math.abs(dz9) < 0.06) hc9 = Math.max(hc9, pr[i][1]); if (dz9 > 0.12 && pr[i][0] < front - 0.12) he9 = Math.max(he9, pr[i][1] + 0.36 * dz9); }
    if (!he9) he9 = hy + 0.34; if (!hc9) hc9 = hy; var hoodEye = [0, Math.min(roofY + 0.12, Math.max(he9, hc9 + 0.20)), hz9 + 0.03];
//SPLIT
  /* the dash view: straight ahead of the steering wheel, on top of the dash, close up to the windshield. Measured from this car's own dash and glass */
  function dashEye() { if (!carObj || !carObj.cabinMesh) return null; if (carObj._dashE) return carObj._dashE; var U = carObj.cabinMesh.userData, e0 = cockpitRig().userData.eye, gl = [], cb = [], rc = new THREE.Raycaster(), M = carObj.body, dn, z, best = null, w = new THREE.Vector3();
    carObj.group.updateMatrixWorld(true); dn = new THREE.Vector3(0, -1, 0).transformDirection(M.matrixWorld); carObj.body.traverse(function (o) { if (o.isMesh && o.material === carObj.glass) gl.push(o); });
    carObj.cabinMesh.traverse(function (o) { if (!o.isMesh || !o.visible) return; for (var q = o; q && q !== carObj.cabinMesh; q = q.parent) if (q === U.wheel || q.name === 'driver' || q === U.driver || U.driver && q === U.driver.root) return; cb.push(o); });
    var wz = e0[2] + 0.30; if (U.wheel) { U.wheel.getWorldPosition(w); M.worldToLocal(w); wz = w.z; }
    var top = function (L, x, y, z2) { rc.set(new THREE.Vector3(x, y, z2).applyMatrix4(M.matrixWorld), dn); var h = rc.intersectObjects(L, false)[0]; return h ? M.worldToLocal(h.point.clone()).y : null; };
    /* along the car, how high the glass and the dash are. The eye goes just ahead of the wheel, close under the glass, at the first place from which nothing on the dash stands in the way */
    var S9 = [], a9, b9, ok; for (z = wz; z < wz + 0.9; z += 0.03) { var yg = top(gl, e0[0], e0[1] + 0.8, z); S9.push([z, yg, top(cb, e0[0], (yg === null ? e0[1] : yg) - 0.02, z)]); }
    for (a9 = 3; a9 < 22 && !best; a9++) { var q9 = S9[a9]; if (q9[1] === null) continue; var y9 = Math.min(q9[1] - 0.045, e0[1] + 0.02); ok = q9[2] === null || y9 - q9[2] > 0.03; for (b9 = a9 + 1; b9 < S9.length && ok; b9++) if (S9[b9][1] !== null && S9[b9][2] !== null && y9 - S9[b9][2] < 0.020 + 0.24 * (S9[b9][0] - q9[0])) ok = false; if (ok) best = [e0[0], y9, q9[0]]; }
    if (!best) best = [e0[0], e0[1] + 0.02, e0[2] + 0.12]; return (carObj._dashE = best); }
