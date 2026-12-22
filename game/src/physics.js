/**
 * Kart physics simulation: surface grip, intentional drift-charge mini-turbos, ramp jumps,
 * kart bumping, single-spin hit protection, checkpoint lap tracking, and standings calculation.
 */
import { DRIFT, GRAVITY, ITEMS, KART_RADIUS, SURFACES, TOTAL_LAPS } from './config.js';

export function normalizeAngle(a) {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

export function createKart(racer, slot, isPlayer, index) {
  return {
    index,
    id: racer.id,
    name: racer.name,
    number: racer.number,
    racer,
    isPlayer,
    x: slot.x,
    y: slot.y,
    z: 0,
    vz: 0,
    vx: 0,
    vy: 0,
    angle: slot.angle,
    speed: 0,
    steerVisual: 0,
    drifting: false,
    driftDir: 0,
    driftCharge: 0,
    driftTier: 0,
    hopLock: false,
    boostTimer: 0,
    boostPower: 0,
    shieldTimer: 0,
    spinTimer: 0,
    spinAngleOffset: 0,
    invulnTimer: 0,
    item: ITEMS.NONE,
    itemCooldown: 0,
    surface: 'road',
    trackU: slot.u,
    prevTrackU: slot.u,
    lap: 1,
    maxCheckpoint: 0,
    progress: slot.u - 1,
    finished: false,
    finishTime: 0,
    place: index + 1,
    wrongWay: false,
    skidCooldown: 0,
    hitsDealt: 0,
    driftsBoosted: 0,
    wheelSpin: 0,
    hopBounce: 0,
    lastRampId: -1,
    lastPadTime: -1,
    aiBias: (index - 3) * 14,
    aiSkill: 0.90 + ((index * 37) % 13) * 0.014,
  };
}

export function triggerSpin(kart, duration = 0.72) {
  if (kart.invulnTimer > 0 || kart.spinTimer > 0) return false;
  if (kart.shieldTimer > 0) {
    kart.shieldTimer = 0;
    kart.invulnTimer = 0.85;
    return 'shielded';
  }
  kart.spinTimer = duration;
  kart.spinAngleOffset = 0;
  kart.invulnTimer = duration + 0.95;
  kart.drifting = false;
  kart.driftCharge = 0;
  kart.driftTier = 0;
  kart.boostTimer = 0;
  kart.vx *= 0.42;
  kart.vy *= 0.42;
  kart.speed *= 0.42;
  return 'spun';
}

export function applyBoost(kart, duration, power) {
  kart.boostTimer = Math.max(kart.boostTimer, duration);
  kart.boostPower = Math.max(kart.boostPower, power);
}

export function stepKartPhysics(kart, input, track, dt, raceTime, effects) {
  const r = kart.racer;
  if (kart.invulnTimer > 0) kart.invulnTimer = Math.max(0, kart.invulnTimer - dt);
  if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
  if (kart.itemCooldown > 0) kart.itemCooldown = Math.max(0, kart.itemCooldown - dt);
  if (kart.boostTimer > 0) {
    kart.boostTimer = Math.max(0, kart.boostTimer - dt);
    if (kart.boostTimer <= 0) kart.boostPower = 0;
  }

  // Classify surface on ground; airborne karts fly clean over oil/sand/water.
  kart.surface = kart.z > 2 ? 'road' : track.classifySurface(kart.x, kart.y);
  const surf = SURFACES[kart.surface] ?? SURFACES.road;

  // Spin-out animation: rotates exactly once (2*PI) during spinTimer, zero double-spins!
  if (kart.spinTimer > 0) {
    kart.spinTimer = Math.max(0, kart.spinTimer - dt);
    const spinDuration = 0.72;
    const p = 1 - kart.spinTimer / spinDuration;
    kart.spinAngleOffset = p * Math.PI * 2;
    kart.vx *= Math.pow(0.28, dt);
    kart.vy *= Math.pow(0.28, dt);
    kart.x += kart.vx * dt;
    kart.y += kart.vy * dt;
    kart.speed = Math.hypot(kart.vx, kart.vy);
    if (kart.spinTimer === 0) kart.spinAngleOffset = 0;
    updateJump(kart, dt, effects);
    updateProgress(kart, track, raceTime, effects);
    return;
  }

  const steerInput = Math.max(-1, Math.min(1, input.steer));
  kart.steerVisual += (steerInput - kart.steerVisual) * Math.min(1, dt * 14);
  const throttle = input.throttle;
  const wantDrift = Boolean(input.drift) && kart.speed > DRIFT.minSpeed && kart.z < 12;

  // Start drift with a juicy little hop!
  if (wantDrift && !kart.drifting && !kart.hopLock && Math.abs(steerInput) > 0.14) {
    kart.drifting = true;
    kart.driftDir = steerInput > 0 ? 1 : -1;
    kart.driftCharge = 0;
    kart.driftTier = 0;
    if (kart.z === 0) kart.vz = 155;
    if (effects?.onHop) effects.onHop(kart);
  }
  if (!input.drift) kart.hopLock = false;

  // Drift charging & release mini-turbo!
  if (kart.drifting) {
    const insideBias = steerInput * kart.driftDir > 0 ? 1.38 : steerInput * kart.driftDir < 0 ? 0.55 : 0.92;
    kart.driftCharge += dt * r.driftStat * insideBias;
    const prevTier = kart.driftTier;
    if (kart.driftCharge >= DRIFT.tier3) kart.driftTier = 3;
    else if (kart.driftCharge >= DRIFT.tier2) kart.driftTier = 2;
    else if (kart.driftCharge >= DRIFT.tier1) kart.driftTier = 1;
    if (kart.driftTier > prevTier && effects?.onDriftTier) effects.onDriftTier(kart, kart.driftTier);

    if (!input.drift || kart.speed < DRIFT.minSpeed * 0.65) {
      if (kart.driftTier > 0) {
        applyBoost(kart, DRIFT.boostDur[kart.driftTier], DRIFT.boostPow[kart.driftTier]);
        kart.driftsBoosted += 1;
        if (effects?.onBoost) effects.onBoost(kart, kart.driftTier);
      }
      kart.drifting = false;
      kart.driftCharge = 0;
      kart.driftTier = 0;
      kart.driftDir = 0;
    }
  }

  // Turn rate responds crisply and deepens during intentional drift.
  const fwdX = Math.cos(kart.angle);
  const fwdY = Math.sin(kart.angle);
  const forwardVel = kart.vx * fwdX + kart.vy * fwdY;
  const speedRatio = Math.min(1, Math.abs(forwardVel) / 140);
  const reverseSign = forwardVel < -30 ? -1 : 1;
  let turnRate = 0;
  if (kart.drifting) {
    const driftSteer = kart.driftDir * 0.72 + steerInput * 0.65;
    turnRate = driftSteer * r.handling * 0.88;
  } else {
    turnRate = steerInput * r.handling * speedRatio * reverseSign * (kart.surface === 'oil' ? 1.25 : 1.0);
  }
  kart.angle = normalizeAngle(kart.angle + turnRate * dt);

  const nfX = Math.cos(kart.angle);
  const nfY = Math.sin(kart.angle);
  const nrX = -nfY;
  const nrY = nfX;

  // Oil slick wobble nudge.
  if (kart.surface === 'oil' && kart.z < 2 && Math.abs(kart.speed) > 90) {
    kart.angle = normalizeAngle(kart.angle + Math.sin(raceTime * 19 + kart.index) * 1.45 * dt);
    if (kart.invulnTimer === 0 && kart.speed > 260 && Math.sin(raceTime * 11 + kart.index * 3) > 0.92) {
      const res = triggerSpin(kart, 0.72);
      if (res === 'spun' && effects?.onSpin) effects.onSpin(kart, 'oil');
    }
  }

  // Thrust & top speed cap.
  const boostBonus = kart.boostTimer > 0 ? kart.boostPower : 0;
  const offroadRelief = kart.boostTimer > 0 ? 1.0 : surf.maxMul;
  const maxSpeed = r.topSpeed * offroadRelief + boostBonus;
  const accelRate = r.accel * (kart.boostTimer > 0 ? 1.85 : 1.0);
  if (throttle > 0) {
    kart.vx += nfX * accelRate * throttle * dt;
    kart.vy += nfY * accelRate * throttle * dt;
  } else if (throttle < 0) {
    kart.vx += nfX * accelRate * 0.72 * throttle * dt;
    kart.vy += nfY * accelRate * 0.72 * throttle * dt;
  }

  // Boost forcefully pushes kart along nose heading.
  if (kart.boostTimer > 0) {
    kart.vx += nfX * 360 * dt;
    kart.vy += nfY * 360 * dt;
  }

  // Lateral grip vs drift slide.
  const fComp = kart.vx * nfX + kart.vy * nfY;
  const lComp = kart.vx * nrX + kart.vy * nrY;
  const lateralKeep = kart.drifting ? 0.90 : Math.pow(Math.max(0.02, 1 - surf.grip), dt * 5.2);
  const fwdKeep = Math.pow(surf.drag, dt * 60);
  let newF = fComp * fwdKeep;
  if (newF > maxSpeed) newF += (maxSpeed - newF) * Math.min(1, dt * 6);
  if (newF < -190) newF = -190;
  const newL = lComp * (kart.drifting ? Math.pow(0.84, dt * 60) : lateralKeep);
  kart.vx = nfX * newF + nrX * newL;
  kart.vy = nfY * newF + nrY * newL;

  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = Math.hypot(kart.vx, kart.vy);
  kart.wheelSpin += kart.speed * dt * 0.08;

  // Soft outer world boundary fence.
  const wb = track.worldBounds;
  if (kart.x < wb.minX + 60) { kart.x = wb.minX + 60; kart.vx = Math.abs(kart.vx) * 0.5; }
  if (kart.x > wb.maxX - 60) { kart.x = wb.maxX - 60; kart.vx = -Math.abs(kart.vx) * 0.5; }
  if (kart.y < wb.minY + 60) { kart.y = wb.minY + 60; kart.vy = Math.abs(kart.vy) * 0.5; }
  if (kart.y > wb.maxY - 60) { kart.y = wb.maxY - 60; kart.vy = -Math.abs(kart.vy) * 0.5; }

  // Water splash rescues kart smoothly back onto the nearest road shoulder.
  if (kart.surface === 'water' && kart.z <= 2) {
    const near = track.nearestMain(kart.x, kart.y);
    const pull = 120 * dt;
    kart.vx += (near.sample.x - kart.x) * 0.025 * pull;
    kart.vy += (near.sample.y - kart.y) * 0.025 * pull;
    if (effects?.onSplash) effects.onSplash(kart);
  }

  // Boost pad detection.
  if (kart.z < 14 && raceTime - kart.lastPadTime > 0.35) {
    for (let i = 0; i < track.boostPads.length; i += 1) {
      const p = track.boostPads[i];
      if (Math.hypot(kart.x - p.x, kart.y - p.y) < 52) {
        kart.lastPadTime = raceTime;
        applyBoost(kart, 1.05, 235);
        if (effects?.onBoost) effects.onBoost(kart, 2);
        break;
      }
    }
  }

  // Wooden ramp jump detection.
  if (kart.z < 8) {
    for (let i = 0; i < track.ramps.length; i += 1) {
      const rm = track.ramps[i];
      if (Math.hypot(kart.x - rm.x, kart.y - rm.y) < 54 && kart.speed > 180) {
        kart.vz = rm.power;
        kart.z = 2;
        kart.lastRampId = i;
        applyBoost(kart, 0.55, 130);
        if (effects?.onJump) effects.onJump(kart);
        break;
      }
    }
  }

  // Skid mark & drift spark cadence.
  kart.skidCooldown -= dt;
  if ((kart.drifting || kart.surface === 'oil' || Math.abs(lComp) > 135) && kart.z <= 2 && kart.skidCooldown <= 0) {
    kart.skidCooldown = 0.028;
    if (effects?.onSkid) effects.onSkid(kart);
  }

  updateJump(kart, dt, effects);
  updateProgress(kart, track, raceTime, effects);
}

function updateJump(kart, dt, effects) {
  if (kart.z > 0 || kart.vz !== 0) {
    kart.vz -= GRAVITY * dt;
    kart.z += kart.vz * dt;
    if (kart.z <= 0) {
      kart.z = 0;
      if (kart.vz < -160) {
        kart.hopBounce = 0.22;
        if (effects?.onLand) effects.onLand(kart);
      }
      kart.vz = 0;
    }
  }
  if (kart.hopBounce > 0) kart.hopBounce = Math.max(0, kart.hopBounce - dt);
}

function updateProgress(kart, track, raceTime, effects) {
  const near = track.nearestMain(kart.x, kart.y);
  kart.prevTrackU = kart.trackU;
  kart.trackU = near.u;
  const fDot = Math.cos(kart.angle) * near.sample.tx + Math.sin(kart.angle) * near.sample.ty;
  kart.wrongWay = kart.speed > 90 && fDot < -0.45 && kart.spinTimer === 0;

  // Monotonic checkpoint gates (0 -> 1 -> 2 -> 3) around the circuit.
  const u = near.u;
  if (u > 0.22 && u < 0.42 && kart.maxCheckpoint === 0) kart.maxCheckpoint = 1;
  else if (u > 0.46 && u < 0.68 && kart.maxCheckpoint === 1) kart.maxCheckpoint = 2;
  else if (u > 0.72 && u < 0.92 && kart.maxCheckpoint === 2) kart.maxCheckpoint = 3;

  // Detect crossing the finish line forward with all 3 checkpoints cleared.
  const fu = track.finishU;
  const crossed = kart.prevTrackU < fu && u >= fu && kart.prevTrackU > fu - 0.12;
  if (crossed && kart.maxCheckpoint === 3 && !kart.finished) {
    kart.maxCheckpoint = 0;
    if (kart.lap >= TOTAL_LAPS) {
      kart.finished = true;
      kart.finishTime = raceTime;
      if (effects?.onFinish) effects.onFinish(kart);
    } else {
      kart.lap += 1;
      if (effects?.onLap) effects.onLap(kart);
    }
  }

  // Smooth continuous progress metric for ranking.
  let relU = u - fu;
  if (relU < 0) relU += 1;
  // On grid right behind finish line (before lap 1 starts) keep progress slightly negative.
  const effectiveLap = kart.maxCheckpoint === 0 && relU > 0.8 ? kart.lap - 1 : kart.lap;
  kart.progress = kart.finished ? TOTAL_LAPS + 10 - kart.finishTime * 0.001 : (effectiveLap - 1) + relU;
}

export function resolveKartCollisions(karts, effects) {
  const minDist = KART_RADIUS * 2.05;
  for (let i = 0; i < karts.length; i += 1) {
    for (let j = i + 1; j < karts.length; j += 1) {
      const a = karts[i];
      const b = karts[j];
      if (Math.abs(a.z - b.z) > 26) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.001 && d < minDist) {
        const nx = dx / d;
        const ny = dy / d;
        const overlap = minDist - d;
        const wa = a.racer.weight;
        const wb = b.racer.weight;
        const total = wa + wb;
        a.x -= nx * overlap * (wb / total);
        a.y -= ny * overlap * (wb / total);
        b.x += nx * overlap * (wa / total);
        b.y += ny * overlap * (wa / total);
        const push = 95;
        a.vx -= nx * push * (wb / total);
        a.vy -= ny * push * (wb / total);
        b.vx += nx * push * (wa / total);
        b.vy += ny * push * (wa / total);
        if (effects?.onBump) effects.onBump(a, b);
      }
    }
  }
}

export function updateStandings(karts) {
  const sorted = [...karts].sort((a, b) => b.progress - a.progress);
  for (let i = 0; i < sorted.length; i += 1) sorted[i].place = i + 1;
  return sorted;
}
