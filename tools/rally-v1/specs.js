  /* ============ SPECIFICATIONS: numbers about physical cars and nothing else ============ */
  /** tires */
  var TIRES = {
    gravel: { width: 0.205, radius: 0.33, mu: 1.12, F0: 3400, n: 0.16, kP: 0.12, aP: 0.13, bite: 1, lagX: 0.20, lagY: 0.38, trail: 0.030, roll: 0.020 },       /* tall, medium rubber, open tread */
    gravelSoft: { width: 0.205, radius: 0.33, mu: 1.28, F0: 3400, n: 0.16, kP: 0.13, aP: 0.14, bite: 1, lagX: 0.20, lagY: 0.40, trail: 0.030, roll: 0.022 },       /* soft rubber for cold and wet stages */
    gravelHard: { width: 0.205, radius: 0.33, mu: 1.04, F0: 3600, n: 0.15, kP: 0.12, aP: 0.13, bite: 1, lagX: 0.19, lagY: 0.36, trail: 0.030, roll: 0.018 },       /* hard rubber for hot, rough stages */
    snowStud: { width: 0.145, radius: 0.33, mu: 1.00, F0: 3400, n: 0.10, kP: 0.12, aP: 0.13, bite: 1, stud: 1, lagX: 0.18, lagY: 0.34, trail: 0.024, roll: 0.018 },       /* narrow, to cut down through the snow, with about 380 steel studs */
    slickF: { width: 0.325, radius: 0.33, mu: 1.80, F0: 3493, n: 0.22, kP: 0.11, aP: 0.15, bite: 0, lagX: 0.12, lagY: 0.35, trail: 0.028, roll: 0.020, heat: { t0: 85, tA: 25, tOpt: 90, tW: 30, kT: 0.12, lo: 0.8, C: 8000, kh: 0.35, kc: 11, vC: 40, cam: -3.4, gOpt: -3, gain: 0.75, kG: 0.004 } },
    slickR: { width: 0.325, radius: 0.33, mu: 1.80, F0: 3900, n: 0.22, kP: 0.11, aP: 0.12, bite: 0, lagX: 0.12, lagY: 0.35, trail: 0.028, roll: 0.020, heat: { t0: 85, tA: 25, tOpt: 90, tW: 30, kT: 0.12, lo: 0.8, C: 8000, kh: 0.35, kc: 11, vC: 40, cam: -2.6, gOpt: -3, gain: 0.65, kG: 0.004 } },       /* same rubber, a bigger rear tire: it is rated for more load */
    semi: { width: 0.265, radius: 0.33, mu: 1.48, F0: 3500, n: 0.20, kP: 0.12, aP: 0.15, bite: 0.15, lagX: 0.15, lagY: 0.45, trail: 0.030, roll: 0.018 },
    road: { width: 0.225, radius: 0.33, mu: 1.02, F0: 4200, n: 0.14, kP: 0.12, aP: 0.13, bite: 0.35, lagX: 0.18, lagY: 0.50, trail: 0.035, roll: 0.012 }
  };
  var SPEC_RALLY = {
    /* body */ mass: 1300, a1: 1.20, a2: 1.40, track: 1.62, cgH: 0.50, izK: 2.00, iPitch: 27720 / 13, iRoll: 6336 / 13, unsprung: 42, steerLock: 0.66, steer: { caster: 0.025 },
    tireF: TIRES.gravel, tireR: TIRES.gravel, wheelR: TIRES.gravel.radius, wheelI: 1.7, toe: 0.22,
    /* engine, about 475 hp, and six gears */ pwr: 0.70, torque: [[1000, 620], [2000, 770], [4000, 790], [5500, 760], [7000, 690], [8000, 600]], turbo: { r0: 1500, r1: 3400, up: 0.10, down: 0.55, off: 0.80, min: 0.60 }, rpmIdle: 1500, rpmLimit: 9000, engineI: 0.13, engineBrake: 120, gears: [2.75, 2.15, 1.73, 1.43, 1.21, 1.04], final: 5.0, reverse: 3.2, eff: 0.90, shiftUp: 8200, shiftDown: 3900, shiftTime: 0.06, clutch: { lever: true, max: 1100, bite: 0.04 },
    /* three differentials, 48:52 to the axles. The center one is only lightly held: locked hard it drags the rear wheels along when the front ones lock or spin, and the tail lets go. max: Nm between the two sides, at the wheels */ awd: { f: 0.52, lag: 0.05, lever: 0.08,
      center: { max: 500, gas: [0.05, 0.30, 0.50], brake: [0.07, 0.14, 0.21], speed: [0.07, 0.13, 0.20], both: 0.06 },
      front: { max: 1000, gas: [0.08, 0.30, 0.50], brake: [0.08, 0.25, 0.40], speed: [0.08, 0.10, 0.12] },
      rear: { max: 1200, gas: [0.12, 0.32, 0.50], brake: [0.12, 0.18, 0.25], speed: [0.12, 0.16, 0.22] } },
    /* 300 mm gravel discs, a rear pressure limiter, no anti-lock. A full pedal asks for about what the tires can hold on gravel */ brakes: { p: 4.8e6, front: { mu: 0.42, A: 0.00190, r: 0.125 }, rear: { mu: 0.42, A: 0.00130, r: 0.125 }, limiter: { knee: 3.0e6, slope: 0.55 }, lever: 1.1e7 },
    /* suspension */ kF: 39000, kR: 38500, cF: 4700, cR: 4400, arbF: 8000, arbR: 8000, bump: 0.15, droop: 0.13, bumpK: 5, heave: [-0.16, 0.22], ride: 0.12, susp: { rcF: 0.05, rcR: 0.08, ad: 0.031, as: 0.05, bump: 0.85, reb: 1.25 }, suspTau: 0.11,
    /* aero */ downCl: 1.3, downFront: 0.42 };
  /** what a team fits for a stage: its road, the tires, and the brake pressure those tires can use. The car is otherwise the same */
  var RALLY_KIT = {
    gravel: { road: 'gravel', tire: 'gravel', brake: 5.0e6 }, wet: { road: 'wet', tire: 'gravelSoft', brake: 4.4e6 }, snow: { road: 'snow', tire: 'snowStud', brake: 4.4e6 }, dry: { road: 'dry', tire: 'gravelHard', brake: 4.9e6 }, sandy: { road: 'sandy', tire: 'gravel', brake: 4.9e6 } };
  /** two ways a team can set the car up. slide: a tall soft carcass that lets go little by little, a little more drive and roll stiffness at the rear, weight closer to the middle, so the car can be held at an angle on the gas. grip: the setup up to stage 4.1, on the tread that bites hardest */
  var SETUP = {
    slide: { tire: function (T) { return Object.assign({}, T, { edge: 0.4, aP: T.aP * 1.30, kP: T.kP * 1.25 }); }, car: { izK: 1.60, arbF: 6000, arbR: 13000 }, f: 0.42, brake: 0.88 },
    grip: { tire: function (T) { return T.stud ? T : Object.assign({}, T, { bite: 1.65 }); }, car: {}, f: 0.52, brake: 1 } };
  function rallyCar(kit, ride, setup) { var U = SETUP[setup] || SETUP.slide, T = U.tire(TIRES[kit.tire]); return Object.assign({}, SPEC_RALLY, U.car, { ride: ride === undefined ? SPEC_RALLY.ride : ride, tireF: T, tireR: T, wheelR: T.radius, awd: Object.assign({}, SPEC_RALLY.awd, { f: U.f }), brakes: Object.assign({}, SPEC_RALLY.brakes, { p: kit.brake * U.brake }) }); }
  var SPEC_GT3 = {
    mass: 1320, a1: 1.34, a2: 1.57, track: 1.62, cgH: 0.5, izK: 3.6, iPitch: 27720 / 13, iRoll: 6336 / 13, unsprung: 42, steerLock: 1.05, steer: { caster: 0.020 },
    tireF: TIRES.slickF, tireR: TIRES.slickR, wheelR: TIRES.slickF.radius, wheelI: 1.7,
    torque: [[1500, 300], [2500, 345], [3500, 395], [5000, 445], [6500, 468], [7500, 478], [8400, 473], [9000, 440]], rpmIdle: 1500, rpmLimit: 9000, engineI: 0.2, engineBrake: 95, gears: [3.15, 2.3, 1.78, 1.42, 1.16, 0.98], final: 3.9, reverse: 3.2, eff: 0.9, shiftUp: 8600, shiftDown: 5400, shiftTime: 0.07, clutch: { lever: true, max: 900, bite: 0.10 },
    lsd: { pre: 120, pwr: 0.36, cst: 0.45, max: 2600 }, tcs: { slip: 0.09, lat: 0.62, gain: 60, down: 14, up: 5, min: 0.05 },
    brakes: { p: 8.3e6, front: { mu: 0.45, A: 0.0038, r: 0.165 }, rear: { mu: 0.45, A: 0.0026, r: 0.155 }, limiter: { knee: 4e6, slope: 0.4 }, lever: 5e6 }, abs: { slip: 0.10, gain: 80, down: 25, up: 12, min: 0.05 },
    kF: 152307.6923076923, kR: 107630.76923076922, cF: 9544.615384615385, cR: 7412.3076923076915, arbF: 14000, arbR: 13000, bump: 0.055, droop: 0.07, bumpK: 6, susp: { rcF: 0.055, rcR: 0.09, ad: 0.155, as: 0.2, bump: 0.75, reb: 1.25 }, suspTau: 0.11,
    downCl: 2.6, downFront: 0.42, aero: { kF: 5, kR: 3, lo: 0.75, hi: 1.25, vRef: 55, dragK: 0.25, tau: 0.06 } };
  var SPEC_DRIFT = Object.assign({}, SPEC_GT3, { mass: 1300, tireF: TIRES.semi, tireR: TIRES.semi, wheelR: TIRES.semi.radius, torque: [[1000, 420], [2500, 600], [4000, 730], [5500, 760], [7000, 700], [8000, 610]], pwr: 1.1, rpmIdle: 1200, rpmLimit: 7900, gears: [2.9, 1.95, 1.42, 1.1, 0.88], shiftUp: 7000, shiftDown: 3700, shiftTime: 0.10, lsd: { pre: 300, pwr: 0.85, cst: 0.35, max: 4500, tau: 0.1, tauUp: 0.03 }, tcs: undefined, abs: undefined, kF: 150000, kR: 106000, cF: 9400, cR: 7300, arbF: 9000, arbR: 2000, aero: undefined, brakes: { p: 7e6, front: { mu: 0.42, A: 0.0032, r: 0.150 }, rear: { mu: 0.42, A: 0.0020, r: 0.140 }, limiter: { knee: 3.5e6, slope: 0.5 }, lever: 1.2e7 } });
  /** an everyday 300 hp rear-drive car */
  var SPEC_ROAD = Object.assign({}, SPEC_DRIFT, { mass: 1500, cgH: 0.52, izK: 2.0, tireF: TIRES.road, tireR: TIRES.road, wheelR: TIRES.road.radius, torque: [[1000, 250], [2000, 380], [4500, 400], [6000, 360], [6800, 300]], pwr: 1, rpmIdle: 800, rpmLimit: 6800, gears: [4.4, 2.6, 1.7, 1.25, 1.0, 0.83], final: 3.2, shiftUp: 6400, shiftDown: 2400, shiftTime: 0.15, lsd: { pre: 40, pwr: 0.1, cst: 0.05, max: 500 }, tcs: { slip: 0.10, lat: 0.4, gain: 40, down: 8, up: 2.5, min: 0.05 }, abs: { slip: 0.12, gain: 70, down: 16, up: 8, min: 0.05 }, kF: 32000, kR: 30000, cF: 3000, cR: 2800, arbF: 12000, arbR: 5000, bump: 0.08, droop: 0.09, susp: { rcF: 0.04, rcR: 0.09, ad: 0.2, as: 0.2, bump: 0.8, reb: 1.2 }, downCl: 0, brakes: { p: 8e6, front: { mu: 0.40, A: 0.0025, r: 0.130 }, rear: { mu: 0.40, A: 0.0013, r: 0.120 }, limiter: { knee: 4e6, slope: 0.5 }, lever: 8e6 } });
