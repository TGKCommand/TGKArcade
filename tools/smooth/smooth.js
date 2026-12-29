/* less work per picture, the same picture (tools/smooth, 29 Dec 2026). ?smooth=old switches it off */
(function () {
  var T = window.THREE, off = /[?&]smooth=old\b/.test(location.search); window.__smOld = off; if (!T || off) return; var P = T.Object3D.prototype, um = P.updateMatrix, add = P.add;
  /* 1. A thing that has not moved keeps its place. three.js works out the place of every object again for every picture; most of the thousands in a race stand still */
  P.updateMatrix = function () {
    var p = this.position, q = this.quaternion, s = this.scale, e = this.matrix.elements, c = this._sm9;
    if (c && c.p === this.parent && c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q.x && c[4] === q.y && c[5] === q.z && c[6] === q.w && c[7] === s.x && c[8] === s.y && c[9] === s.z && c[10] === e[0] && c[11] === e[5] && c[12] === e[10] && c[13] === e[12] && c[14] === e[13] && c[15] === e[14] && c[16] === e[2] && c[17] === e[1]) return;
    um.call(this); if (!c) Object.defineProperty(this, '_sm9', { value: c = [], writable: true, enumerable: false }); e = this.matrix.elements;
    c.p = this.parent; c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q.x; c[4] = q.y; c[5] = q.z; c[6] = q.w; c[7] = s.x; c[8] = s.y; c[9] = s.z; c[10] = e[0]; c[11] = e[5]; c[12] = e[10]; c[13] = e[12]; c[14] = e[13]; c[15] = e[14]; c[16] = e[2]; c[17] = e[1];
  };
  P.add = function () { for (var i = 0; i < arguments.length; i++) if (arguments[i] && arguments[i]._sm9) arguments[i]._sm9 = null; return add.apply(this, arguments); };       /* put back somewhere: worked out afresh */
  /* 2. Near things first. three.js sorts by where an object's own origin is, and all scenery has its origin at 0,0,0, so it was drawn in the order it was made: far ground was painted and then covered. Same programs together as before */
  var F = 1, X = 0, Y = 0, Z = 0, v = new T.Vector3();
  function dist(o, g) { if (o._sd9f === F) return o._sd9; var b = g.boundingSphere, d = 1e9; if (b && b.radius >= 0) { v.copy(b.center).applyMatrix4(o.matrixWorld); d = Math.max(0, Math.sqrt((v.x - X) * (v.x - X) + (v.y - Y) * (v.y - Y) + (v.z - Z) * (v.z - Z)) - b.radius); } o._sd9 = d; o._sd9f = F; return d; }
  function sort(a, b) { if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder; if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder; if (a.program !== b.program) return a.program.id - b.program.id; if (a.material.id !== b.material.id) return a.material.id - b.material.id; if (a.object !== b.object) { var x = dist(a.object, a.geometry), y = dist(b.object, b.geometry); if (x !== y) return x - y; } if (a.z !== b.z) return a.z - b.z; return a.id - b.id; }
  var R0 = T.WebGLRenderer; T.WebGLRenderer = function (o) { R0.call(this, o); var r = this.render; this.setOpaqueSort(sort); this.render = function (s, c) { var e = c.matrixWorld.elements; if (c.parent === null) { X = c.position.x; Y = c.position.y; Z = c.position.z; } else { X = e[12]; Y = e[13]; Z = e[14]; } F++; return r.call(this, s, c); }; }; T.WebGLRenderer.prototype = R0.prototype;
})();
