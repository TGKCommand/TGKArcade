# Rally preview 5.1 baseline: parameters, corrections and reference results

Frozen for comparison with Rally V1. Source: merge 406a65c, `staff-rally.html` (git blob 96f788ff). Read from the page itself.

## Correction systems

| Correction | Settings | What it is | Replaced in stage |
|---|---|---|---|
| Resistance to rotating in a slide | `dig` 2.4, `d0` 0.28, `d1` 0.5 | Direct moment on the car | 2 |
| Torque to the rear by slide angle | `awd.fr` 0.32, `s0` 0.24, `s1` 0.46 | Rule reads the slide angle | 3 |
| Torque to the front past 37 degrees | `awd.fs` 0.34 | Rule reads the slide angle | 3 |
| Center coupling opens by slide angle | `ccOpen` 0.76, `ccBack` 0.24 | Rule reads the slide angle | 3 |
| Wheelspin limiter | `spin` 1.65 | Traction control | 1, to assists |
| More rear grip than front | `muF` 1.34, `muR` 1.47 | Balance trim | 2 |
| Hands-off self-steering | `selfAlign` 0.62, `saDeep` 0.25, `alignRate` 4.5 | Steers for the driver | 2 |
| Countersteer help | `csK` 0.2, `csB0` 0.14, `csB1` 0.34 | Steers for the driver | 1, to assists |
| Anti-lock brakes, automatic brake balance | `absSlip` 0.2, `absSlipR` 0.28, `absLat` 0.8, `ebd` 1.32 | Brakes for the driver | 1, to assists |
| Engine braking shaped by time, speed and slide | `ebMax` 1500, `awd.fb` 0.02 | Hand-written curve | 3 |
| Extra lock on the handbrake, lock limited by speed | `hbSt` 0.45, `steerLow` 0.6, `steerHigh` 0.1, `steerSpeed` 12 | Input rule | keep, as input only |
| Handbrake let-go time | `hbOff` 0.22 | Input rule | 3 |
| Preset landing, capped upward speed | `rallyGround` (code) | Joins two vertical models | 4 |
| Steering turns the nose in the air | `airborne dr` (code) | No physical cause | 4 |
| Extra damping below 7 mph | `low` (code) | Stops jitter at a standstill | keep |

## Physics parameters

**Body**

| Setting | Value | Meaning |
|---|---|---|
| `mass` | 1300 | kg, with crew |
| `a1` | 1.34 | m, center of gravity to front axle |
| `a2` | 1.57 | m, center of gravity to rear axle |
| `track` | 1.62 | m |
| `cgH` | 0.55 | m, center of gravity height |
| `izK` | 2.4 | turning resistance divided by mass (3,120 kg m2) |
| `iPitch` | 2132.3076923076924 | kg m2 |
| `iRoll` | 487.38461538461536 | kg m2 |
| `unsprung` | 42 | kg per wheel |

**Tires**

| Setting | Value | Meaning |
|---|---|---|
| `muF` | 1.34 | front grip |
| `muR` | 1.47 | rear grip |
| `loadSens` | 0.06 | grip lost as load rises |
| `srPeak` | 0.2 | slip ratio scale |
| `saPeakF` | 0.21 | front slip angle scale, rad |
| `saPeakR` | 0.2 | rear slip angle scale, rad |
| `relax` | 0.5 | m of rolling before side force builds |
| `toe` | 0.22 | toe change with travel |
| `wheelR` | 0.33 | m |
| `wheelI` | 1.7 | kg m2 |

**Suspension**

| Setting | Value | Meaning |
|---|---|---|
| `kF` | 41000 | N/m |
| `kR` | 36000 | N/m |
| `cF` | 3500 | N s/m |
| `cR` | 3100 | N s/m |
| `arbF` | 10000 | front anti-roll bar, N/m |
| `arbR` | 3000 | rear anti-roll bar, N/m |
| `bump` | 0.15 | m |
| `droop` | 0.13 | m |
| `bumpK` | 5 | bump stop stiffness, times spring |
| `susp` | {rcF:0.05, rcR:0.08, ad:0.05, as:0.05, bump:0.8, reb:1.35} | roll centers, anti-dive, anti-squat, bump and rebound factors |

**Engine and gears**

| Setting | Value | Meaning |
|---|---|---|
| `torque` | [[1000, 620], [2000, 770], [4000, 790], [5500, 760], [7000, 690], [8000, 600]] | rpm, Nm before the power factor |
| `pwr` | 0.7 | power factor (about 475 hp at the peak) |
| `engineI` | 0.13 | kg m2 |
| `engineBrake` | 600 | Nm |
| `ebMax` | 1500 | Nm limit at the axles |
| `rpmIdle` | 1500 |  |
| `rpmLimit` | 9000 |  |
| `gears` | [2.75, 2, 1.55, 1.24, 1.02, 0.85] |  |
| `final` | 5 |  |
| `eff` | 0.9 | driveline efficiency |
| `shiftUp` | 7000 | rpm |
| `shiftDown` | 3700 | rpm |
| `shiftTime` | 0.06 | s |

**Drivetrain**

| Setting | Value | Meaning |
|---|---|---|
| `awd` | {f:0.5, fb:0.02, fs:0.34, fr:0.32, c:330, max:2300, d:90, dm:420} | f front share, fb front share off the gas, c and max center coupling, d and dm front coupling |
| `lsd` | {pre:90, pwr:0.42, cst:0.08, max:2000} | rear: preload, power lock, lift lock, limit |

**Brakes**

| Setting | Value | Meaning |
|---|---|---|
| `brakeT` | 10500 | Nm in all |
| `brkF` | 0.55 | front share |
| `hbT` | 3000 | Nm per rear wheel |

**Aero**

| Setting | Value | Meaning |
|---|---|---|
| `downCl` | 1.3 | m2 |
| `downFront` | 0.42 | front share |
| `rollRes` | 0.2 | m/s2 |

**Steering**

| Setting | Value | Meaning |
|---|---|---|
| `steerLock` | 1.05 | rad |
| `steerRate` | 4.6 | rad/s |
| `hand` | [9.5, 14] | how fast keys and thumbs move the steering |

Settings the car inherits from the GT3 setup but Rally does not use: `diffLock`, `diffMax`, `brakeBias` (only for anti-dive), `shapeB`, `shapeC`, the `tc` settings, `aero`, `tyre`, `hsTurn`.

## Starting conditions for every test

- Bench tests: flat gravel, straight, no side slip or yaw, springs at rest, turbo at 0.6, gear by speed (2nd from 29 mph, 3rd from 47, 4th from 65, 5th from 81).
- Surfaces, grip / looseness / drag: packed 1.00 / 0 / 0.25, normal 0.96 / 0.4 / 0.35, deep 0.96 / 1.0 / 0.60.
- Handbrake tests: start 15 mph above the named speed, steer in, pull the handbrake, let go at 28 degrees.
- Rough ground and jumps: the real stage, same spot, same heading, same speed.
- Steering moves at the speed of a key or thumb. Slides in degrees. No test drives like a person.

## Results, preview 5.1

    1 accelerate, packed                  0-30 s 1.45, 0-60 s 3.1, 0-90 s 5.88
    2 brake from 60, packed               s 1.94, m 26.7
    3 corner at 40, packed                most g 1.19
    3 corner at 60, packed                most g 1.28
    3 corner at 80, packed                most g 1.33
    1 accelerate, normal                  0-30 s 1.48, 0-60 s 3.17, 0-90 s 6.01
    2 brake from 60, normal               s 2.02, m 27.6
    3 corner at 40, normal                most g 1.15
    3 corner at 60, normal                most g 1.24
    3 corner at 80, normal                most g 1.29
    1 accelerate, deep                    0-30 s 1.52, 0-60 s 3.3, 0-90 s 6.33
    2 brake from 60, deep                 s 2.02, m 27.8
    3 corner at 40, deep                  most g 1.18
    3 corner at 60, deep                  most g 1.23
    3 corner at 80, deep                  most g 1.27
    4 brake and turn 60                   slide deg 24, end slide -8, turned deg 77, swing deg/s 51, end mph 17
    5 lift and turn 60                    slide deg 20, end slide 17, turned deg 78, swing deg/s 14, end mph 32
    4 brake and turn 80                   slide deg 26, end slide 1, turned deg 56, swing deg/s 38, end mph 35
    5 lift and turn 80                    slide deg 21, end slide 19, turned deg 65, swing deg/s 9, end mph 52
    6 power out 30                        slide deg 8, end slide 0, turned deg 41, swing deg/s 22, end mph 56
    6 power out 60                        slide deg 22, end slide 12, turned deg 58, swing deg/s 25, end mph 66
    7 flick 55                            slide deg 21, end slide 2, turned deg 61, swing deg/s 40, end mph 55
    7 flick 80                            slide deg 28, end slide 14, turned deg 60, swing deg/s 36, end mph 69
    8 full gas from 5, packed             most wheelspin mph 6
    8 full gas from 5, deep               most wheelspin mph 7.3
    11 handbrake 30, no gas               slide deg 37, end slide 0, turned deg 28, swing deg/s 68, end mph 8
    11 handbrake 30, feed gas             slide deg 37, end slide 0, turned deg 27, swing deg/s 50, end mph 55
    11 handbrake 30, full gas, hands off  slide deg 36, end slide 35, turned deg 92, swing deg/s 13, end mph 50
    11 handbrake 30, full gas, steer held slide deg 51, end slide 46, turned deg 115, swing deg/s 21, end mph 35
    11 handbrake 30, countersteer         slide deg 36, end slide 0, turned deg 26, swing deg/s 46, end mph 61
    11 handbrake 50, no gas               slide deg 44, end slide 0, turned deg 29, swing deg/s 54, end mph 20
    11 handbrake 50, feed gas             slide deg 43, end slide 0, turned deg 28, swing deg/s 37, end mph 58
    11 handbrake 50, full gas, hands off  slide deg 42, end slide -1, turned deg 29, swing deg/s 37, end mph 64
    11 handbrake 50, full gas, steer held slide deg 43, end slide 28, turned deg 73, swing deg/s 12, end mph 47
    11 handbrake 50, countersteer         slide deg 41, end slide 0, turned deg 13, swing deg/s 49, end mph 70
    9 rough straight 50                   load low 0.58, load high 1.16, wheels off % 0
    9 rough straight 80                   load low 0.51, load high 1.35, wheels off % 0.3
    10 jump 60, gas                       air s 0.11, load on landing 1.84, bounces ticks 0, slide deg 0
    10 jump 60, gas and steer             air s 0.11, load on landing 1.97, bounces ticks 0, slide deg 5
    10 jump 80, gas                       air s 0.78, load on landing 2.14, bounces ticks 0, slide deg 1
    10 jump 80, gas and steer             air s 0.78, load on landing 2.21, bounces ticks 0, slide deg 17
    staff-rally.html                      car model us 29.1, game step us 151.4, motion 09c5a959485ce7c5

Run it again: `node tools/rally-v1/reference.cjs staff-rally.html staff-rally-v1.html`. It takes a few seconds and says whether the two cars move identically.
