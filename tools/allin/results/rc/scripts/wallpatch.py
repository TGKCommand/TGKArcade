import sys
A1="var wasG = this.grounded, air0 = this.airTicks || 0, rolled0 = this.rolled;"
B1="var wasG = this.grounded, air0 = this.airTicks || 0, rolled0 = this.rolled, px0 = this.x, pz0 = this.z;"
A2="      if (!wasG && this.grounded && air0 > 12 && !rolled0) {"
A3="        this.aGP = gP; this.aGR = gR; this.aP = gP; this.aR = gR; this.aOn = false;"
B3="        if (this.aWallK > 0 && this.aGP !== undefined) { var wl = 2.5 * DT; gP = this.aGP + clamp(gP - this.aGP, -wl, wl); gR = this.aGR + clamp(gR - this.aGR, -wl, wl); }       /* after sliding on a face (wall1): the body eases to the ground's angle instead of snapping to it */\n        this.aGP = gP; this.aGR = gR; this.aP = gP; this.aR = gR; this.aOn = false;"
W='''      /* STEEP-FACE LIMIT (wall1, staff experiment, needs its own physics ID): off the road, ground steeper than about 42 degrees (gradient 0.9, the same limit as
         the rule above for going down a face) is a wall, not a road. Tyres cannot hold the car on it: the part of the car's motion into the face is stopped there
         (a hard one is a crash), the part along the face is kept, gravity pulls the car down the face, and the car is off the ground until it reaches ground it can
         stand on. Same for every car; nothing here depends on speed caps or the car model. */
      if (this.grounded && !this.rolled && Math.abs(this.lat) > t.width / 2 + 1 && !(typeof window !== 'undefined' && window.__noWall)) {
        var we = 0.5, wgx = (groundAt(t, this.x + we, this.z, this.idx, _a2a).gy - groundAt(t, this.x - we, this.z, this.idx, _a2a).gy) / (2 * we), wgz = (groundAt(t, this.x, this.z + we, this.idx, _a2a).gy - groundAt(t, this.x, this.z - we, this.idx, _a2a).gy) / (2 * we), wG = Math.sqrt(wgx * wgx + wgz * wgz);
        if (wG > 0.9) {
          var wnx = wgx / wG, wnz = wgz / wG, din = (this.x - px0) * wnx + (this.z - pz0) * wnz, cf = DM.sin(this.yaw), cg = DM.cos(this.yaw), vx = this.u * cf + this.v * cg, vz = this.u * cg - this.v * cf, vin = vx * wnx + vz * wnz;
          if (din > 0) { this.x -= din * wnx; this.z -= din * wnz; }
          if (vin > 0) { vx -= vin * wnx; vz -= vin * wnz; if (vin > 5) { ev.crash = Math.max(ev.crash || 0, Math.min(10, (vin - 5) * 0.8)); this.damage = (this.damage || 0) + Math.min(0.5, (vin - 5) * 0.03); } }
          var ga = 9.81 * wG / (1 + wG * wG) * DT; vx -= wnx * ga; vz -= wnz * ga;
          this.u = vx * cf + vz * cg; this.v = vx * cg - vz * cf;
          var wvy = vx * wgx + vz * wgz; this.vy = Math.min(this.vy || 0, wvy, 0); this.gvF = Math.min(this.gvF || 0, 0);       /* the face does not throw the car up: its climb rate (horizontal speed x gradient) is not vertical speed once the car cannot follow the face */
          this.y = groundAt(t, this.x, this.z, this.idx, _a2a).gy + 0.05; this.grounded = false; this.aWall = (this.aWall || 0) + 1; this.aWallK = 90; this.aWallLast = { G: +wG.toFixed(2), vin: +Math.max(0, vin).toFixed(2) };
        }
      }
'''
for f in sys.argv[1:]:
    s=open(f).read(); n1=s.count(A1); n2=s.count(A2)
    if n1!=n2 or n1==0: print(f,'anchor mismatch',n1,n2); continue
    if 'STEEP-FACE LIMIT' in s: print(f,'already'); continue
    s=s.replace(A1,B1).replace(A2,W+A2).replace(A3,B3)
    s=s.replace("      if (this.aLand && this.sD) {","      if (this.aWallK > 0) this.aWallK--;\n      if (this.aLand && this.sD) {")
    s=s.replace("        this.aPr -= 0.35 * this.aPr * DT;","        if (this.aWallK > 80) { this.aPr = 0; this.aRr = 0; }       /* sliding on a face (wall1): no spin is built up from the face's own shape */\n        this.aPr -= 0.35 * this.aPr * DT;")
    open(f,'w').write(s); print(f,'patched',n1)
