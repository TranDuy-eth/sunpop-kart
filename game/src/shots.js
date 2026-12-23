/**
 * Deterministic ?shot=race|grid|shortcut|podium scene stager driven through the real simulation
 * so every screenshot is an authentic browser render of the game's physics, AI, track, and HUD.
 */
import { FIXED_STEP, ITEMS, TOTAL_LAPS } from './config.js';
import { applyBoost, triggerSpin, updateStandings } from './physics.js';

function placeOnTrack(kart, track, u, offset, extraAngle = 0) {
  const s = track.pointOnSpline(u);
  kart.x = s.x + s.nx * offset;
  kart.y = s.y + s.ny * offset;
  kart.angle = s.angle + extraAngle;
  kart.trackU = u;
  kart.prevTrackU = ((u - 0.004) + 1) % 1;
  kart.vx = Math.cos(s.angle) * 440;
  kart.vy = Math.sin(s.angle) * 440;
  kart.speed = 440;
}

export function stageShotScene(name, game) {
  game.resetRace(0);
  const { track, karts, itemWorld } = game;

  if (name === 'grid') {
    game.state.screen = 'menu';
    game.state.countdown = 3.0;
    game.state.raceTime = 0;
    game.state.animTime = 1.4;
    game.snapCamera();
    return;
  }

  if (name === 'podium') {
    game.state.screen = 'podium';
    game.state.raceTime = 88.42;
    game.state.animTime = 2.6;
    const finishOrder = [0, 2, 1, 4, 3, 5, 6];
    const finishTimes = [88.42, 89.86, 91.15, 93.40, 95.12, 97.68, 100.34];
    finishOrder.forEach((idx, rank) => {
      const k = karts[idx];
      k.finished = true;
      k.finishTime = finishTimes[rank];
      k.lap = TOTAL_LAPS;
      k.maxCheckpoint = 3;
      k.progress = TOTAL_LAPS + 10 - k.finishTime * 0.001;
      k.driftsBoosted = Math.max(2, 9 - rank);
      k.hitsDealt = Math.max(0, 4 - Math.floor(rank / 2));
      k.place = rank + 1;
    });
    updateStandings(karts);
    // Clear any nearby world item box that would float behind the podium crowd.
    for (const box of itemWorld.boxes) {
      if (Math.hypot(box.x - track.finish.x, box.y - track.finish.y) < 520) box.respawn = 99;
    }
    game.spawnCelebrationConfetti(110);
    game.snapCamera();
    return;
  }

  if (name === 'shortcut') {
    game.state.screen = 'race';
    game.state.countdown = 0;
    game.state.raceTime = 74.6;
    game.state.animTime = 74.6;
    game.state.lapBannerTimer = 0.0;

    // Player airborne launching off the Honeycomb Lagoon boardwalk ramp on Final Lap!
    const player = karts[0];
    const lagPts = track.lagoonPath;
    const jumpPt = lagPts[22];
    player.x = jumpPt.x + Math.cos(jumpPt.angle) * 28;
    player.y = jumpPt.y + Math.sin(jumpPt.angle) * 28;
    player.z = 54;
    player.vz = 175;
    player.angle = jumpPt.angle;
    player.vx = Math.cos(jumpPt.angle) * 695;
    player.vy = Math.sin(jumpPt.angle) * 695;
    player.speed = 695;
    player.lap = 3;
    player.maxCheckpoint = 1;
    player.progress = 2 + 0.37;
    player.boostTimer = 0.9;
    player.boostPower = 240;
    player.shieldTimer = 4.2;
    player.item = ITEMS.BOOST;
    player.trackU = 0.38;

    // Rivals ahead & flanking on the lagoon curve and shortcut (proving shortcut vs main road).
    const r2 = lagPts[31];
    karts[2].x = r2.x - 10; karts[2].y = r2.y + 12; karts[2].angle = r2.angle;
    karts[2].lap = 3; karts[2].maxCheckpoint = 1; karts[2].progress = 2 + 0.42; karts[2].speed = 540;
    karts[2].vx = Math.cos(r2.angle) * 540; karts[2].vy = Math.sin(r2.angle) * 540;

    placeOnTrack(karts[1], track, 0.39, 10); karts[1].lap = 3; karts[1].maxCheckpoint = 1; karts[1].progress = 2 + 0.39;
    placeOnTrack(karts[3], track, 0.37, 65); karts[3].lap = 3; karts[3].maxCheckpoint = 1; karts[3].progress = 2 + 0.36;
    placeOnTrack(karts[4], track, 0.36, -32); karts[4].lap = 3; karts[4].maxCheckpoint = 1; karts[4].progress = 2 + 0.35;
    placeOnTrack(karts[5], track, 0.36, 48); karts[5].lap = 3; karts[5].maxCheckpoint = 1; karts[5].progress = 2 + 0.35;
    placeOnTrack(karts[6], track, 0.35, -36); karts[6].lap = 3; karts[6].maxCheckpoint = 1; karts[6].progress = 2 + 0.34;

    // Active Honey Rocket streaking toward the rival right ahead + clear banana peel beside lane!
    itemWorld.rockets.push({
      id: 901,
      ownerId: player.id,
      targetId: karts[2].id,
      x: player.x + Math.cos(player.angle) * 165,
      y: player.y + Math.sin(player.angle) * 165,
      angle: player.angle - 0.02,
      speed: 820,
      life: 1.9,
    });
    itemWorld.hazards.push({ id: 902, kind: ITEMS.BANANA, ownerId: karts[2].id, x: lagPts[28].x + 38, y: lagPts[28].y + 22, age: 2.0 });

    // Real simulation ticks advance particles, flames, and smoke trails.
    for (let i = 0; i < 16; i += 1) {
      game.emitBoostTrail(player, 2);
      game.spawnRocketSmoke(itemWorld.rockets[0]);
      game.stepParticles(FIXED_STEP);
    }
    updateStandings(karts);
    game.snapCamera();
    return;
  }

  // Default COVER shot ('race'): heroic 2nd-place mid-race drift toward the rainbow item row!
  game.state.screen = 'race';
  game.state.countdown = 0;
  game.state.raceTime = 54.28;
  game.state.animTime = 54.28;
  game.state.lapBannerTimer = 0;

  const player = karts[0];
  placeOnTrack(player, track, 0.967, 22, -0.18);
  player.lap = 2;
  player.maxCheckpoint = 3;
  player.progress = 1.967;
  player.drifting = true;
  player.driftDir = -1;
  player.driftCharge = 1.28;
  player.driftTier = 2;
  player.steerVisual = -0.78;
  player.item = ITEMS.ROCKET;
  player.boostTimer = 0.28;
  player.boostPower = 185;
  player.speed = 592;
  player.vx = Math.cos(player.angle + 0.22) * 592;
  player.vy = Math.sin(player.angle + 0.22) * 592;

  // Leader racing cleanly ahead past the ? item row!
  placeOnTrack(karts[1], track, 0.023, -30); karts[1].lap = 2; karts[1].maxCheckpoint = 3; karts[1].progress = 2.023;
  // Teal rival pulled cleanly onto the boardwalk ramp well clear of the ? box row & beveled >>> apron!
  const breePt = track.apexPath[20];
  karts[2].x = breePt.x; karts[2].y = breePt.y; karts[2].angle = breePt.angle;
  karts[2].lap = 2; karts[2].maxCheckpoint = 3; karts[2].progress = 1.944; karts[2].surface = 'boardwalk';
  karts[2].speed = 540; karts[2].vx = Math.cos(breePt.angle) * 540; karts[2].vy = Math.sin(breePt.angle) * 540;
  // Lemon rival staggered on the upper-left lane chasing toward the ? item row.
  placeOnTrack(karts[3], track, 0.989, -74); karts[3].lap = 2; karts[3].maxCheckpoint = 3; karts[3].progress = 1.950;
  // Matcha rival cutting lower down the citrus apex boardwalk shortcut!
  const apxPt = track.apexPath[13];
  karts[5].x = apxPt.x; karts[5].y = apxPt.y; karts[5].angle = apxPt.angle;
  karts[5].lap = 2; karts[5].maxCheckpoint = 3; karts[5].progress = 1.930; karts[5].surface = 'boardwalk';
  applyBoost(karts[5], 0.6, 190);
  // Grape rival cleanly separated right & back spinning out with dizzy stars behind banana peel!
  placeOnTrack(karts[4], track, 0.946, 78); karts[4].lap = 2; karts[4].maxCheckpoint = 3; karts[4].progress = 1.918;
  triggerSpin(karts[4], 0.72);
  karts[4].spinTimer = 0.42;
  karts[4].spinAngleOffset = 2.5;
  // Coco rival clearly visible inside lower-left frame (no bottom clipping!).
  placeOnTrack(karts[6], track, 0.950, -68); karts[6].lap = 2; karts[6].maxCheckpoint = 3; karts[6].progress = 1.908;

  // Unobstructed bright banana peels + honey rocket streaking toward the leader!
  itemWorld.hazards.push({ id: 701, kind: ITEMS.BANANA, ownerId: karts[2].id, x: karts[4].x + 58, y: karts[4].y + 38, age: 1.5 });
  itemWorld.hazards.push({ id: 702, kind: ITEMS.BANANA, ownerId: karts[1].id, x: karts[1].x - 78, y: karts[1].y + 24, age: 3.1 });
  itemWorld.rockets.push({
    id: 703,
    ownerId: karts[2].id,
    targetId: karts[1].id,
    x: karts[1].x + 68,
    y: karts[1].y + 24,
    angle: karts[1].angle - 0.14,
    speed: 780,
    life: 2.0,
  });

  // Paint rich real tire skid arcs behind the drifting player!
  for (let i = 18; i >= 0; i -= 1) {
    const u = ((0.967 - i * 0.0021) + 1) % 1;
    const s = track.pointOnSpline(u);
    const ox = s.x + s.nx * (22 + i * 1.4);
    const oy = s.y + s.ny * (22 + i * 1.4);
    game.pushSkidPair(ox, oy, s.angle - 0.22, 0.62 - i * 0.025);
  }
  for (let i = 0; i < 16; i += 1) {
    game.emitDriftSparks(player);
    game.emitBoostTrail(karts[5], 2);
    game.spawnRocketSmoke(itemWorld.rockets[0]);
    game.stepParticles(FIXED_STEP);
  }

  updateStandings(karts);
  game.snapCamera();
}
