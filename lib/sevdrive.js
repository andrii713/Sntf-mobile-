// Расчёт езды перенесён из игры «Северный округ» (https://sedoy228sd.github.io/severny-okrug/) с разрешения автора: t1mpl, Sedoy Games.
// Из него убраны грязь, колея, их карта и столкновения: здесь ровные дороги, стены считает Rapier.
const { min, max, abs, cos, sin, sqrt, exp } = Math;
const sat = (x) => max(0, min(1, x)), mix = (a, b, f) => a + (b - a) * f;
const driveClamp = (v, a, b) => max(a, min(v, b));
const respond = (x, y, k, h2) => x + (y - x) * (1 - exp(-h2 * k));
const smoothEdge = (a, b, x) => { const f = sat((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const bell = (x, c, w2) => exp(-((x - c) ** 2) / (w2 * w2));
const PROFILES = {
      e60:{mass:1810,front:1.40,rear:1.49,trackF:.795,trackR:.79,cg:.51,inertia:3280,radius:.34,gears:[0,14.4,9.3,6.75,4.99,3.61],reverse:12.2,up:[0,7700,7700,7500,7050],down:4100,maxRPM:8250,idle:850,base:315,bump:185,peak:6150,width:2650,drop:70,fade:7500,shift:.32,top:225,frontDrive:0,grip:1.035,brake:.66,drag:.54,sideDrag:.99,halfW:.87,nose:2.36,tail:2.42,force:9300},
      lada:{mass:1045,front:1.41,rear:1.082,trackF:.70,trackR:.685,cg:.55,inertia:1540,radius:.285,gears:[0,13.45,7.75,5.16,3.87,3.09],reverse:13.6,up:[0,5200,5200,5100,4750],down:2750,maxRPM:6250,idle:850,base:103,bump:26,peak:3600,width:1550,drop:30,fade:5150,shift:.68,top:160,frontDrive:1,grip:.96,brake:.70,drag:.40,sideDrag:.72,halfW:.72,nose:2.09,tail:2.12,force:4550},
      vaz7:{mass:1060,front:1.25,rear:1.174,trackF:.68,trackR:.66,cg:.55,inertia:1650,radius:.29,gears:[0,15.2,8.65,5.63,4.10,3.4],reverse:13.8,up:[0,4850,4850,4750,4350],down:2500,maxRPM:5850,idle:820,base:88,bump:21,peak:3400,width:1350,drop:28,fade:4750,shift:.75,top:145,frontDrive:0,grip:.91,brake:.62,drag:.46,sideDrag:.79,halfW:.68,nose:2.0,tail:2.02,force:3900},
      markii:{mass:1490,front:1.38,rear:1.35,trackF:.745,trackR:.745,cg:.53,inertia:2770,radius:.315,gears:[0,12.7,7.7,5.25,3.79,3.03],reverse:11.2,up:[0,6300,6300,6150,5700],down:3350,maxRPM:7300,idle:820,base:180,bump:145,peak:4250,width:2050,drop:65,fade:6400,shift:.59,top:195,frontDrive:0,grip:1.015,brake:.65,drag:.48,sideDrag:.93,halfW:.78,nose:2.36,tail:2.35,force:7800},
      honda:{mass:1535,front:1.22,rear:1.42,trackF:.774,trackR:.774,cg:.53,inertia:2520,radius:.308,gears:[0,13.6,8.1,5.55,4.0,3.0],reverse:12.0,up:[0,6600,6500,6300,5900],down:2650,maxRPM:7100,idle:780,base:155,bump:65,peak:4100,width:1900,drop:46,fade:6200,shift:.34,top:200,frontDrive:1,grip:1.01,brake:.68,drag:.48,sideDrag:1.14,halfW:.92,nose:2.34,tail:2.34,force:4900},
};
function driftControl(c, input, raw, h2) {
      const slip = abs(c.beta);
      if (c.gear < 0 || c.speed < 3.5 || c.crashing || c.brake > 0.28) {
        c.driftSide = c.driftPress = c.driftReturn = 0;
        return 0;
      }
      if (input.handbrake > 0.08 && c.hand > 0.4 && abs(c.yawRate) > 0.12) {
        c.driftSide = slip > 0.055 ? Math.sign(c.beta) : -Math.sign(c.yawRate);
        c.driftPress = c.driftReturn = 0;
      }
      c.driftReturn = max(0, c.driftReturn - h2);
      if (!c.driftSide) return 0;
      const correction = c.driftSide * raw;
      if (input.handbrake > 0.08) c.driftPress = 0;
      else c.driftPress = driveClamp(c.driftPress + h2 * (correction > 0.38 ? smoothEdge(0.38, 0.93, correction) : -2.8), 0, 0.55);
      if (c.hand < 0.14 && (c.beta * c.driftSide < 0.052 || c.driftPress >= 0.54 || c.catchTime <= 0)) {
        c.driftReturn = 1.1;
        c.driftSide = c.driftPress = 0;
        return 0;
      }
      return (1 - smoothEdge(0.16, 0.54, c.driftPress)) * (1 - smoothEdge(0.405, 0.73, slip)) * smoothEdge(0.052, 0.15, slip) * smoothEdge(0, 0.7, c.catchTime) * (1 - smoothEdge(0.16, 0.82, c.hand)) * smoothEdge(3.5, 8, c.speed);
    }
function slidePickup(c, throttle, braking, handbrake, h2) {
      const slip = abs(c.beta);
      if (c.gear <= 0 || c.crashing || braking > 0.04 || handbrake > 0.08) {
        c.pullTime = c.pull = 0;
        c.pullArmed = throttle < 0.13 || handbrake > 0.08 && c.pullArmed && c.gas < 0.72;
        return 0;
      }
      if (throttle < 0.13) {
        c.pullTime = 0;
        if (c.gas < 0.47) c.pullArmed = true;
      } else if (c.pullArmed && throttle > 0.26) {
        c.pullArmed = false;
        if (slip > 0.16 && c.speed > 3 && c.u > 0) c.pullTime = 1.15;
      }
      const envelope = smoothEdge(0, 0.37, c.pullTime);
      const target = envelope * smoothEdge(0.12, 0.85, throttle) * smoothEdge(0.04, 0.55, c.gas);
      c.pull = respond(c.pull, target, target > c.pull ? 30 : 22, h2);
      c.pullTime = max(0, c.pullTime - h2);
      if (c.pull < 1e-4) c.pull = 0;
      const forward = smoothEdge(0.01, 0.32, c.u / max(1, c.speed));
      return c.pull * forward * smoothEdge(0.165, 0.52, slip) * smoothEdge(3, 8, c.speed) * (1 - smoothEdge(0.04, 0.57, c.hand)) * (1 - smoothEdge(0.02, 0.35, c.brake));
    }
function selectDrive(c, gear) {
      if (c.gear === 0) c.gas = 0;
      c.gear = c.fromGear = c.nextGear = gear;
      c.manualDownshift = false;
      c.shift = -1;
      c.reverseHold = 0;
    }
const slAxleShare=(p,front)=>front?p.frontDrive:1-p.frontDrive;
function slTorque(p,rpm){
      return p.base+p.bump*bell(rpm,p.peak,p.width)-p.drop*smoothEdge(p.fade,p.maxRPM-250,rpm);
    }

function cornerExit(c, throttle, steer, raw, h2) {
      const enabled = c.gear > 0 && c.u > 15 && !c.crashing && c.bank < 0.34 && c.brake < 0.08 && c.hand < 0.06;
      if (!enabled) {
        c.liftTime = c.exitTime = c.exitSide = c.exitDrive = c.exitGrip = c.exitIntent = 0;
        return;
      }
      if (throttle < 0.13) {
        c.liftTime = min(0.6, c.liftTime + h2);
        c.exitTime = 0;
      } else if (throttle > 0.28) {
        if (c.liftTime >= 0.105 && abs(steer) > 0.46 && steer * c.delta > 0 && raw * steer > 0.12) {
          c.exitTime = 1.2;
          c.exitSide = Math.sign(steer);
          c.exitIntent = 0;
        }
        c.liftTime = 0;
      }
      const side = c.exitSide;
      if (raw * side < -0.06 || c.yawRate * side < -0.12 || c.beta * side > 0.055 || abs(c.beta) > 0.29) c.exitTime = 0;
      const pressing = smoothEdge(0.14, 0.8, throttle);
      const turn = smoothEdge(0.46, 0.87, steer * side);
      if (c.exitTime > 0) c.exitIntent = max(c.exitIntent, turn);
      const speed = smoothEdge(15, 21, c.u);
      const stable = 1 - smoothEdge(0.09, 0.24, abs(c.beta));
      const intent = 0.64 * c.exitIntent + 0.36 * turn;
      const target = intent * pressing * speed * smoothEdge(0, 0.59, c.exitTime) * stable;
      c.exitDrive = respond(c.exitDrive, target, target > c.exitDrive ? 24 : 17, h2);
      c.exitTime = max(0, c.exitTime - h2);
      const settling = smoothEdge(0.065, 0.19, abs(c.beta));
      c.exitGrip = respond(c.exitGrip, c.exitDrive, c.exitDrive > c.exitGrip ? 40 : 5 - 2 * settling, h2);
      if (c.exitDrive < 1e-4) c.exitDrive = 0;
      if (c.exitGrip < 1e-4) c.exitGrip = 0;
    }
const slProfile = (c) => c.profile;
const slDrivenSpin = (c, p) => p.frontDrive * .5 * (c.wheels[0].rolling + c.wheels[1].rolling) + (1 - p.frontDrive) * .5 * (c.wheels[2].rolling + c.wheels[3].rolling);
const lowerGearSafe = (c, gear, speed = c.speed) => { const p = c.profile; return max(speed, abs(slDrivenSpin(c, p))) * p.rpmFactor * (gear === -1 ? p.reverse : p.gears[gear]) < p.maxRPM; };
function shiftTo(c, next) { c.shift = 0; c.fromGear = c.gear; c.nextGear = next; c.wait = max(.45, c.profile.shift * 1.83); }
function forwardGears(c, h2) {
  const p = c.profile;
  if (c.shift >= 0) { c.shift += h2 / p.shift; if (c.shift >= 0.5) c.gear = c.nextGear; if (c.shift >= 1) c.shift = -1; }
  else if (c.gear > 0 && !c.wait) {
    if (c.gear < 5 && c.speed * p.rpmFactor * p.gears[c.gear] > p.up[c.gear]) shiftTo(c, c.gear + 1);
    else if (c.gear > 1 && c.speed * p.rpmFactor * p.gears[c.gear - 1] < p.down) shiftTo(c, c.gear - 1);
  }
}

function step(c, input, h2) {
  const p = c.profile, mass = p.mass, frontDist = p.front, rearDist = p.rear, driveWB = frontDist + rearDist, spd = c.speed;
  c.t += h2; c.wait = max(0, c.wait - h2);
  let throttle = sat(input.throttle), braking = sat(input.brake);
  // автомат: зажатый тормоз на месте включает задний ход, газ возвращает вперёд
  if (c.gear < 0) {
    if (throttle > 0.1 && c.u > -0.48) { c.gear = 1; c.shift = -1; c.wait = 0.45; c.reverseHold = 0; }
    else { const t = throttle; throttle = braking; braking = t; }
  } else {
    if (braking > 0.55 && spd < 0.45 && throttle < 0.05) c.reverseHold += h2; else c.reverseHold = 0;
    if (c.reverseHold > 0.42) { c.gear = -1; c.shift = -1; c.wait = 0.45; c.reverseHold = 0; throttle = braking; braking = 0; }
  }
  forwardGears(c, h2);
  const reverse = c.gear < 0;
  c.gas = respond(c.gas, throttle, throttle > c.gas ? 7 : 13, h2);
  c.brake = respond(c.brake, braking, 16, h2);
  c.hand = respond(c.hand, input.handbrake ? 1 : 0, input.handbrake ? 20 : 11, h2);
      const fast = smoothEdge(18.9, 25, c.u);
      const coasting = fast * (1 - smoothEdge(0.04, 0.55, c.gas)) * (1 - c.brake) * (1 - c.hand);
      c.frontSet = respond(c.frontSet, coasting, coasting > c.frontSet ? 10 : 2.08, h2);
      const set = fast * c.frontSet * (1 - smoothEdge(0.085, 0.2, abs(c.beta))) * (1 - c.hand);
      const offGas = c.frontSet * coasting * (1 - smoothEdge(0.105, 0.235, abs(c.beta)));
      const pickup = set * c.gas * smoothEdge(0.014, 0.073, abs(c.delta));
      let raw = driveClamp(input.steer || 0, -1, 1);
      c.catchTime = c.hand > 0.12 ? 2.85 : max(0, c.catchTime - h2);
            const drift = driftControl(c, input, raw, h2);
      const handRecovery = smoothEdge(0, 0.7, c.catchTime) * (1 - smoothEdge(0.04, 0.65, c.hand)) * smoothEdge(0.136, 0.48, abs(c.beta)) * smoothEdge(3, 10, spd) * (reverse ? 0 : 1);
      const slideSide = Math.sign(c.beta);
      const severe = reverse || c.crashing ? 0 : smoothEdge(0.26, 0.55, abs(c.beta)) * smoothEdge(1.4, 4.2, spd) * (1 - smoothEdge(0.04, 0.64, c.hand)) * smoothEdge(-0.48, 0.02, c.u / max(spd, 1));
      const manualCatch = severe * smoothEdge(0.035, 0.68, max(slideSide * raw, slideSide * c.steerInput));
      const recovery = max(handRecovery, manualCatch);
      const slideSpeed = input.assist === false || reverse || c.crashing ? 0 : smoothEdge(15, 25, spd) * smoothEdge(0.1, 0.3, abs(c.beta)) * (1 - smoothEdge(0.12, 0.55, c.hand));
      const easeIn = slideSpeed * smoothEdge(0, 0.55, raw * slideSide) * (1 - 0.22 * drift);
      const sustainedCatch = smoothEdge(0.38, 0.87, slideSide * c.steerInput);
      const digitalRate = raw === 0 ? 10 + 3.8 * recovery + 5.3 * manualCatch : (raw * c.steerInput < 0 ? 14 : 5.2) + recovery * 3.55 + manualCatch * (2.35 + 5.9 * sustainedCatch);
      c.steerInput = respond(c.steerInput, raw, (input.digital ? digitalRate : 18 + 4 * manualCatch) * (1 - 0.18 * easeIn), h2);
      const low = smoothEdge(0.5, 7, spd), maxLock = 0.066 + 0.497 / (1 + 0.012 * spd * spd);
      const slipHelp = input.assist === false || reverse ? 0 : low;
      const desiredAssist = slipHelp * driveClamp(0.66 * c.beta - 0.096 * c.yawRate, -0.36, 0.36) * smoothEdge(0.028, 0.22, abs(c.beta) + abs(c.yawRate) * 0.09);
      c.correct = respond(c.correct, desiredAssist * (1 - drift * (0.2 - 0.155 * c.gas)), 10, h2);
      const steer = c.steerInput;
      const catchInput = steer * slideSide;
      const caught = recovery * max(slipHelp, input.assist === false ? 0 : manualCatch) * smoothEdge(0.12, 0.76, catchInput) * (1 - 0.85 * drift);
      const gripRise = raw * slideSide > 0 ? min(caught, c.catchHold + 7.75 * h2) : 0;
      c.catchHold = max(gripRise, max(0, c.catchHold - h2 * mix(1.42, 0.82, smoothEdge(0.24, 0.86, c.catchHold)))) * (reverse || input.assist === false || input.handbrake ? 0 : 1);
      const unwind = driveClamp(abs(c.beta) - (0.21 + 0.06 * slideSpeed) * slideSide * c.yawRate, 0.085, 0.555);
      const driverLock = mix(mix(maxLock, 0.555, recovery), unwind, c.catchHold * smoothEdge(0, 0.6, catchInput));
      const blendedAssist = c.correct * (1 - max(c.catchHold, recovery) * smoothEdge(0, 0.82, abs(steer)));
      const manual = driverLock * steer * (0.64 + 0.36 * steer * steer) + blendedAssist;
      const aligned = catchInput > 0 ? max(severe, handRecovery) * smoothEdge(0, 0.15, slideSide * c.correct) : 0;
      const progressive = mix(c.correct, slideSide * mix(0.555, unwind, c.catchHold), abs(steer) ** 4.5);
      const adjusting = smoothEdge(0.02, 0.52, catchInput) * drift;
      const trimAngle = slideSide * min(0.52, 0.92 * abs(c.beta) + 0.015);
      const fine = mix(c.correct, trimAngle, smoothEdge(0, 1, catchInput));
      const turnBack = slideSide * c.yawRate;
      const settling = max(c.driftSide ? 1 : smoothEdge(0, 0.65, c.driftReturn), 0.48 * slideSpeed) * slipHelp * smoothEdge(0.06, 0.57, turnBack) * smoothEdge(0.04, 0.74, catchInput) * (1 - smoothEdge(0.27, 0.59, abs(c.beta)));
      const trimEnd = slideSide * max(0.028, abs(c.beta) - (0.14 + 0.07 * slideSpeed) * turnBack);
      const rackTarget = mix(mix(manual, progressive, aligned), fine, adjusting);
      const eased = mix(rackTarget, trimEnd, (0.81 + 0.1 * slideSpeed) * settling);
      const reserve = slideSpeed * smoothEdge(0.36, 0.92, catchInput) * (1 - smoothEdge(0.62, 1.05, abs(c.beta))) * (1 - 0.36 * drift);
      const request = driveClamp(eased * (1 - 0.13 * reserve), -0.555, 0.555);
      const rackSpeed = (1.72 + 1.08 * recovery + manualCatch * (0.42 + 0.76 * sustainedCatch));
      c.delta += driveClamp(request - c.delta, -h2 * rackSpeed, h2 * rackSpeed);
      const yawNeed = driveClamp(2.6 * abs(c.beta) - slideSide * c.yawRate, -0.65, 1);
      const growing = smoothEdge(0, 0.85, -slideSide * c.yawRate);
      const driftReserve = c.driftSide ? 0.29 * smoothEdge(0.26, 0.56, abs(c.beta)) * smoothEdge(0.025, 0.49, -slideSide * c.yawRate) * (1 - smoothEdge(0.12, 0.75, c.hand)) : 0;
      const driftExit = c.driftSide ? max(
        smoothEdge(0.29, 0.54, c.driftPress),
        1 - smoothEdge(0.052, 0.15, abs(c.beta)),
        1 - smoothEdge(0, 0.46, c.catchTime)
      ) * (1 - smoothEdge(0.14, 0.66, c.hand)) : smoothEdge(0, 0.75, c.driftReturn);
      const liftBite = 1 + 0.44 * manualCatch * growing * (1 - 0.65 * c.gas);
      const recoveryLoad = (catchInput > 0 ? recovery * catchInput * yawNeed * liftBite : 0.48 * handRecovery * catchInput) * (1 - 0.79 * drift);
      cornerExit(c, throttle, steer, raw, h2);
      const pull = slidePickup(c, throttle, braking, input.handbrake, h2);
      const cruise = -2.24 * Math.tanh(15.7 * c.delta / 2.24);
      const sustained = abs(raw) > 0.58 && raw * c.steerInput > 0;
      c.turnHold = sustained ? min(1.05, c.turnHold + h2) : max(0, c.turnHold - 3 * h2);
      const parking = (1 - smoothEdge(4.17, 6.11, spd)) * smoothEdge(0.34, 1.05, c.turnHold) * smoothEdge(0.1, 0.31, abs(c.delta));
      const target = mix(cruise, -15.7 * c.delta, parking);
      const error2 = target - c.angle;
      const winding = abs(target) > abs(c.angle) && target * c.angle >= 0;
      const rateLimit = (winding ? mix(5.25, 3.24, parking) : 6.65);
      const response = (16.5 - 4 * parking);
      const travelLimit = min(rateLimit, sqrt(122 * abs(error2)));
      const desiredRate = driveClamp(0.99 * response * error2, -travelLimit, travelLimit);
      const slowing = (desiredRate - c.handRate) * c.handRate < 0;
      const acceleration = driveClamp((desiredRate - c.handRate) * response * 1.94, (slowing ? -89 : -47), (slowing ? 89 : 47));
      c.handRate += h2 * acceleration;
      const before = c.angle;
      c.angle += h2 * c.handRate;
      if (abs(error2) < 3e-5 && abs(c.handRate) < 1e-3) {
        c.angle = target;
        c.handRate = 0;
      }

  const turn = c.delta, tanTurn = Math.tan(turn);
  const ratio = reverse ? p.reverse : p.gears[c.gear], cut = c.shift < 0 ? 1 : 1 - 0.73 * bell(c.shift, 0.49, 0.195);
  const spin = slDrivenSpin(c, p), frontAxleSpin = .5 * (c.wheels[0].rolling + c.wheels[1].rolling), rearAxleSpin = .5 * (c.wheels[2].rolling + c.wheels[3].rolling);
  c.rpm = respond(c.rpm, max(p.idle, min(p.maxRPM, abs(spin) * p.rpmFactor * ratio + max(0, 1 - spd / 6) * c.gas * 1660)), 14, h2);
  const torque = slTorque(p, c.rpm) * c.power;
  const limiter = reverse ? 1 - smoothEdge(4.1, 7, spd) : 1 - smoothEdge(p.top - 3, p.top + 3, spd * 3.6);
  const drive = (reverse ? -1 : 1) * min(p.force * c.power, torque * ratio * 0.89 / p.radius) * c.gas * cut * limiter * c.scale * (1 - 0.98 * c.hand) * (1 - 0.9 * c.brake) * (1 + max(0.5 * c.exitDrive, 0.38 * pull));
  c.force = drive;
  const slideBrake = reverse || c.brake < 1e-4 || input.handbrake ? 0 : c.brake * smoothEdge(36, 60, spd * 3.6) * smoothEdge(0.102, 0.28, abs(c.beta)) * (1 - smoothEdge(0.04, 0.55, c.hand)) * smoothEdge(-0.8, 0, c.u / max(spd, 1));
  let brakeSupport = 0, F = 0, L = 0, M = 0;
  const slideReserveRear = max(0.19 * c.exitGrip * smoothEdge(0.055, 0.185, abs(c.beta)), 0.51 * max(c.catchHold, recovery * smoothEdge(0.025, 0.68, catchInput) * (1 - 0.8 * drift)), driftReserve, 0.29 * driftExit);
  for (let i = 0; i < 4; i++) {
    const w2 = c.wheels[i], front = i < 2, b = w2.b, z = w2.z;
    const steerAngle = front ? Math.atan2(tanTurn, 1 - b * tanTurn / driveWB) : 0;
    w2.steering = steerAngle;
    const sn = sin(steerAngle), cs = cos(steerAngle), across = c.v + c.yawRate * z, forward = c.u - c.yawRate * b;
    const long = forward * cs + across * sn, lat = across * cs - forward * sn;
    const fz = max(420, mass * ((front ? rearDist : frontDist) * 9.81 + (front ? -1 : 1) * p.cg * c.az) / driveWB * 0.5 - w2.side * mass * p.cg * c.ax / (front ? 2.77 * p.trackF / .735 : 3.18 * p.trackR / .7475));
    const mu = c.surface * (front ? 1 : 1.034) * p.grip * (front ? 1 : c.rearGrip);
    const cap = fz * mu * (front ? 1 + 0.031 * set + 0.035 * offGas + 0.18 * c.exitGrip : 1 + 0.034 * offGas + 0.31 * c.exitGrip + 0.32 * recoveryLoad + 0.18 * c.catchHold) * (1 + (front ? 0.17 : 0.21) * pull);
    const longitudinal = front ? cap : cap * (1 + 0.22 * pull);
    const angle = Math.atan2(lat, max(3.7, abs(long)));
    const hand = front ? 0 : c.hand, direction = Math.tanh(long * 2.7);
    const brakeDemand = c.brake * (front ? p.brake * .5 : (1 - p.brake) * .5) * mass * 7.7 * c.brakeGain;
    const axleShare = slAxleShare(p, front), engineDrag = !axleShare ? 0 : (1 - c.gas) * (min(295, abs(long) * 14) + 106 * coasting) * axleShare;
    const axleSpin = front ? frontAxleSpin : rearAxleSpin, diff = !axleShare ? 0 : driveClamp((axleSpin - w2.rolling) * 52, -340, 340) * axleShare;
    const share = 0.5 - driveClamp(0.024 * c.ax, -0.14, 0.14) * w2.side * c.exitDrive;
    const ask = (axleShare ? share * drive * axleShare + diff : 0) - (engineDrag + brakeDemand) * direction;
    brakeSupport += mu * fz;
    const brakeLimit = front ? 0.93 : 0.93 - 0.34 * slideBrake;
    const driveForce = driveClamp(ask, -brakeLimit * longitudinal, (0.93 - (front ? 0 : slideReserveRear)) * longitudinal);
    const balance = sqrt(max(0.01, 1 - (driveForce / longitudinal) ** 2));
    const flex = Math.tanh(angle * (front ? 14 * (1 + 0.066 * set + 0.048 * offGas) : 15.5 * (1 + 0.05 * offGas))) * (1 - 0.15 * smoothEdge(0.135, 0.51, abs(angle)));
    const resisting = front ? smoothEdge(0, 0.15, angle * slideSide) : 0;
    const lateral = -cap * balance * flex * (front ? 1 - 0.56 * recoveryLoad * resisting : 1 - 0.085 * pickup);
    const lock = -0.78 * cap / max(1.7, Math.hypot(lat, long));
    const fx2 = mix(driveForce, lock * long, hand), fy = mix(lateral, lock * lat, hand);
    const drag = 0.014 * fz / max(1.8, Math.hypot(long, lat));
    const fl = fx2 * cs - fy * sn - drag * forward, fr = fy * cs + fx2 * sn - drag * across;
    F += fl; L += fr; M += fr * z - fl * b;
    const slipTarget = driveClamp(ask / longitudinal, -1, 1) * .091 + driveClamp((ask - driveForce) / longitudinal, -0.26, .59) * .98;
    w2.rolling = respond(w2.rolling, (long + slipTarget * max(3, abs(long))) * (1 - hand), 21, h2);
    w2.slip = (w2.rolling - long) / max(3, abs(long));
  }
  if (pull > 0) { const redirect = pull * min(4.5, 1.1 * abs(c.v)); F += mass * redirect * abs(c.v) / spd; L -= mass * redirect * Math.sign(c.v) * c.u / spd; }
  if (slideBrake > 0) { const extra = 0.5 * slideBrake * brakeSupport / spd; F -= extra * c.u; L -= extra * c.v; }
  F -= p.drag * c.u * abs(c.u);
  L -= p.sideDrag * c.v * abs(c.v);
  M -= c.yawRate * (470 + 1700 * sat(abs(c.beta) * 2.5) + max(0, 4 - spd) * 375);
  const ax = L / mass, az = F / mass, oldYaw = c.yawRate;
  c.yawRate = driveClamp(oldYaw + M / p.inertia * h2, -3.6, 3.6);
  const rot = 0.5 * h2 * (c.yawRate + oldYaw), co = cos(rot), si = sin(rot), u2 = c.u + az * h2, v = c.v + ax * h2;
  c.u = u2 * co + v * si; c.v = v * co - u2 * si;
  if (c.brake > 0.09 && c.u * u2 < 0 && abs(c.u) < 0.2) c.u = 0;
  if (abs(c.u) < 0.065 && c.gas < 0.05 && spd < 0.14) { c.u = 0; c.v = 0; c.yawRate = 0; }
  c.ax = respond(c.ax, driveClamp(ax, -16, 16), 16, h2);
  c.az = respond(c.az, driveClamp(az, -17, 17), 16, h2);
  // крен и клевок кузова
  c.rollRate += h2 * ((driveClamp(c.ax * 78e-4, -0.086, 0.086) - c.bodyRoll) * 99 - 14 * c.rollRate);
  c.pitchRate += h2 * ((driveClamp(c.az * 58e-4, -0.066, 0.066) - c.bodyPitch) * 122 - 15 * c.pitchRate);
  c.bodyRoll += h2 * c.rollRate; c.bodyPitch += h2 * c.pitchRate;
}

// Тот же набор свойств, что у прежней физики, чтобы car.js почти не менялся
const fresh = () => ({ t: 0, u: 0, v: 0, yawRate: 0, speed: 0, beta: 0, ax: 0, az: 0, gear: 1, fromGear: 1, nextGear: 1, shift: -1, wait: 0, reverseHold: 0, rpm: 850, gas: 0, brake: 0, hand: 0, bank: 0, steerInput: 0, delta: 0, correct: 0, catchHold: 0, catchTime: 0, driftSide: 0, driftPress: 0, driftReturn: 0, frontSet: 0, turnHold: 0, angle: 0, handRate: 0, liftTime: 0, exitTime: 0, exitSide: 0, exitDrive: 0, exitGrip: 0, exitIntent: 0, pullTime: 0, pull: 0, pullArmed: false, bodyRoll: 0, bodyPitch: 0, rollRate: 0, pitchRate: 0, force: 0 });
export class SevUnit {
  constructor(R, world, { x, z, yaw, y, halfW, halfL, offset, surface, rest }) {
    this.rest = rest;
    this.world = world; this.y = y; this.grounded = true; // без газа и тормоза car.js тормозит машину накатом, иначе она ползёт
    this.chassis = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setCcdEnabled(true).enabledTranslations(true, false, true).enabledRotations(false, true, false).setGravityScale(0));
    world.createCollider(R.ColliderDesc.roundCuboid(halfW - 0.08, 0.34, halfL - 0.08, 0.08).setTranslation(0, 0, offset).setFriction(0.1).setRestitution(0.05).setDensity(150), this.chassis);
    this.car = { ...fresh(), surface, power: 1, brakeGain: 1, rearGrip: 1, scale: 1 };
    this.setup(0, null, 110);
    this.reset({ x, y, z, yaw });
  }
  setup(level, mods, top) { // машина уровня и тюнинг из сервиса
    const c = this.car, base = PROFILES[['vaz7', 'lada', 'e60', 'honda', 'markii', 'honda'][level] ?? 'vaz7'];
    const p = c.profile = { ...base, top: top + 10 * (mods?.e ?? 0), grip: base.grip + 0.07 * (mods?.t ?? 0), rpmFactor: 60 / (2 * Math.PI * base.radius) };
    c.power = 1 + 0.14 * (mods?.e ?? 0); c.brakeGain = 1 + 0.15 * (mods?.b ?? 0); c.rearGrip = mods?.d ? 0.85 : 1;
    const old = c.wheels;
    c.wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([side, f], i) => ({ side, z: f > 0 ? p.front : -p.rear, b: side * (f > 0 ? p.trackF : p.trackR), rolling: old?.[i].rolling ?? 0, slip: 0, steering: 0 }));
  }
  get heading() { return this.yaw - Math.PI; }
  reset({ x, z, yaw }) {
    this.x = x; this.z = z; this.yaw = yaw;
    Object.assign(this.car, fresh());
    for (const w of this.car.wheels) w.rolling = w.slip = w.steering = 0;
    const h = this.heading / 2;
    this.chassis.setTranslation({ x, y: this.y, z }, true); this.chassis.setRotation({ x: 0, y: sin(h), z: 0, w: cos(h) }, true);
    this.setVelocity({ x: 0, y: 0, z: 0 }); this.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }
  get velocity() { return this.chassis.linvel(); }
  setVelocity(v) {
    this.chassis.setLinvel({ x: v.x, y: 0, z: v.z }, true);
    const c = this.car, s = sin(this.heading), k = cos(this.heading);
    c.u = v.x * s + v.z * k; c.v = v.x * k - v.z * s;
  }
  integrate(h, input) {
    const c = this.car; c.scale = input.driveScale;
    c.speed = Math.hypot(c.u, c.v); c.beta = Math.atan2(c.v, max(abs(c.u), 1.85));
    step(c, input, h);
    const next = this.heading + c.yawRate * h, s = sin(next), k = cos(next), wanted = { x: c.u * s + c.v * k, y: 0, z: c.u * k - c.v * s };
    this.chassis.setLinvel(wanted, true); this.chassis.setAngvel({ x: 0, y: c.yawRate, z: 0 }, true);
    this.world.timestep = h; this.world.step();
    const p = this.chassis.translation(), q = this.chassis.rotation(), got = this.chassis.linvel();
    this.x = p.x; this.z = p.z; this.yaw = 2 * Math.atan2(q.y, q.w) + Math.PI;
    const hit = Math.hypot(got.x - wanted.x, got.z - wanted.z);
    this.setVelocity(got); c.yawRate = this.chassis.angvel().y;
    return { collision: hit > 0.4 ? hit : 0 };
  }
  get speed() { return this.car.u; }
  get sideSpeed() { return this.car.v; }
  get steer() { return this.car.delta; }
  get audioDriveForce() { return abs(this.car.force); }
  get wheelState() { return this.car.wheels.map((w) => ({ length: this.rest, steering: w.steering })); }
  get dynamics() { const c = this.car; return { wheels: c.wheels.map((w, i) => ({ omega: i > 1 && c.hand > 0.5 ? 0 : c.u / c.profile.radius, slipRatio: w.slip })) }; } // колёса крутятся по скорости машины, на ручнике задние стоят
  get rotation() { // крен и клевок кузова вместе с курсом
    const a = this.car.bodyPitch / 2, b = this.yaw / 2, d = -this.car.bodyRoll / 2, sx = sin(a), cx = cos(a), sy = sin(b), cy = cos(b), sz = sin(d), cz = cos(d);
    return { x: sx * cy * cz + cx * sy * sz, y: cx * sy * cz - sx * cy * sz, z: cx * cy * sz - sx * sy * cz, w: cx * cy * cz + sx * sy * sz };
  }
}
export const sevControls = (press) => ({ throttle: press.gas ? 1 : 0, brake: press.brake ? 1 : 0, steer: press.turn ?? 0, handbrake: Boolean(press.handbrake), assist: true, digital: abs(press.turn ?? 0) === 1 || !press.turn, driveScale: 1 });
