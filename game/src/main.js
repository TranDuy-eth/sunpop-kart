/**
 * Sunpop Kart entrypoint: fixed-timestep simulation loop, camera smoothing, particle FX,
 * state machine (menu / countdown / race / paused / podium), and deterministic ?shot= capture.
 */
import { CAMERA, createRandom, DRIFT, FIXED_STEP, RACERS } from './config.js';
import { buildTrack } from './track.js';
import { createKart, normalizeAngle, resolveKartCollisions, stepKartPhysics, updateStandings } from './physics.js';
import { createItemWorld, stepItemWorld, useKartItem } from './items.js';
import { computeAiInput } from './ai.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer } from './renderer.js';
import { createHud } from './hud.js';
import { stageShotScene } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '7', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const track = buildTrack(seed);
const audio = createAudio();
const renderer = createRenderer(canvas);
const hud = createHud();
let rng = createRandom(seed);

const state = {
  screen: 'menu',
  selectedRacer: 0,
  countdown: 3.2,
  lastCountdownTick: 4,
  raceTime: 0,
  animTime: 0,
  lapBannerTimer: 0,
  lapBannerText: '',
  toastTimer: 0,
  toastText: '',
  toastColor: '#FFB703',
  screenShake: 0,
};

let karts = [];
let itemWorld = createItemWorld(track);
const skids = [];
const particles = [];
const camera = { x: track.finish.x, y: track.finish.y + 180, angle: track.finish.angle, zoom: CAMERA.baseZoom };

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function toast(msg, color = '#FFB703') {
  state.toastText = msg;
  state.toastColor = color;
  state.toastTimer = 1.65;
}

function resetRace(selectedIdx = state.selectedRacer) {
  state.selectedRacer = selectedIdx;
  rng = createRandom(seed + selectedIdx * 31);
  // Put selected racer on pole/front-row left; fill remaining 6 grid slots uniquely.
  const order = [selectedIdx, ...RACERS.map((_, i) => i).filter((i) => i !== selectedIdx)];
  karts = order.map((rIdx, slotIdx) => createKart(RACERS[rIdx], track.gridSlots[slotIdx], slotIdx === 0, slotIdx));
  itemWorld = createItemWorld(track);
  skids.length = 0;
  particles.length = 0;
  state.raceTime = 0;
  state.countdown = 3.1;
  state.lastCountdownTick = 4;
  state.lapBannerTimer = 0;
  state.toastTimer = 0;
  state.screenShake = 0;
  updateStandings(karts);
  snapCamera();
}

function snapCamera() {
  const player = karts[0];
  if (!player) return;
  if (state.screen === 'menu') {
    const s = track.finish;
    camera.x = s.x;
    camera.y = s.y + 185;
    camera.angle = s.angle;
    camera.zoom = 0.57;
    return;
  }
  if (state.screen === 'podium') {
    const s = track.finish;
    camera.x = s.x;
    camera.y = s.y + 82;
    camera.angle = s.angle;
    camera.zoom = 0.72;
    return;
  }
  const ahead = player.drifting ? CAMERA.lookAhead * 0.95 : CAMERA.lookAhead;
  camera.angle = player.angle;
  camera.x = player.x + Math.cos(camera.angle) * ahead;
  camera.y = player.y + Math.sin(camera.angle) * ahead;
  camera.zoom = Math.max(0.68, CAMERA.baseZoom - (player.speed / 800) * CAMERA.speedZoomDrop);
}

function updateCamera(dt) {
  const player = karts[0];
  if (!player) return;
  if (state.screen === 'menu') {
    const s = track.finish;
    const sway = Math.sin(state.animTime * 0.45) * 0.04;
    camera.x += (s.x - camera.x) * Math.min(1, dt * 3);
    camera.y += (s.y + 185 - camera.y) * Math.min(1, dt * 3);
    camera.angle = s.angle + sway;
    camera.zoom += (0.57 - camera.zoom) * Math.min(1, dt * 3);
    return;
  }
  if (state.screen === 'podium') {
    const s = track.finish;
    camera.x += (s.x - camera.x) * Math.min(1, dt * 3);
    camera.y += (s.y + 82 - camera.y) * Math.min(1, dt * 3);
    camera.angle += normalizeAngle(s.angle - camera.angle) * Math.min(1, dt * 3);
    camera.zoom += (0.72 - camera.zoom) * Math.min(1, dt * 3);
    return;
  }
  const angleDiff = normalizeAngle(player.angle - camera.angle);
  camera.angle = normalizeAngle(camera.angle + angleDiff * Math.min(1, CAMERA.angleLerp * dt * 60));
  const speedRatio = Math.min(1.2, player.speed / 620);
  const ahead = CAMERA.lookAhead * (0.72 + speedRatio * 0.45);
  const tx = player.x + Math.cos(camera.angle) * ahead;
  const ty = player.y + Math.sin(camera.angle) * ahead;
  camera.x += (tx - camera.x) * Math.min(1, CAMERA.posLerp * dt * 60);
  camera.y += (ty - camera.y) * Math.min(1, CAMERA.posLerp * dt * 60);
  const targetZoom = CAMERA.baseZoom - Math.min(0.16, (player.speed / 850) * CAMERA.speedZoomDrop) - (player.boostTimer > 0 ? 0.04 : 0);
  camera.zoom += (targetZoom - camera.zoom) * Math.min(1, dt * 4.2);
}

function pushSkidPair(x, y, angle, alpha = 0.48) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const rearX = x - cos * 17;
  const rearY = y - sin * 17;
  const nx = -sin * 15;
  const ny = cos * 15;
  skids.push({ x: rearX + nx, y: rearY + ny, angle, alpha });
  skids.push({ x: rearX - nx, y: rearY - ny, angle, alpha });
  if (skids.length > 420) skids.splice(0, 2);
}

function emitDriftSparks(kart) {
  const cos = Math.cos(kart.angle);
  const sin = Math.sin(kart.angle);
  const col = DRIFT.tierColors[kart.driftTier] || '#FFF6E8';
  for (const side of [-1, 1]) {
    const sx = kart.x - cos * 22 - sin * side * 16;
    const sy = kart.y - sin * 22 + cos * side * 16;
    const backAngle = kart.angle + Math.PI + (rng.next() - 0.5) * 1.1;
    const spd = rng.range(80, 220 + kart.driftTier * 60);
    particles.push({
      x: sx, y: sy, z: 6,
      vx: Math.cos(backAngle) * spd, vy: Math.sin(backAngle) * spd, vz: rng.range(80, 210),
      size: 3.5 + kart.driftTier * 1.5, color: col, life: rng.range(0.2, 0.36), maxLife: 0.36, kind: 'spark',
    });
  }
  if (rng.next() < 0.65) {
    particles.push({
      x: kart.x - cos * 24, y: kart.y - sin * 24, z: 4,
      vx: (rng.next() - 0.5) * 40, vy: (rng.next() - 0.5) * 40, vz: rng.range(24, 60),
      size: rng.range(7, 12), color: '#FFF7EE', life: 0.42, maxLife: 0.42, kind: 'smoke',
    });
  }
}

function emitBoostTrail(kart, tier = 2) {
  if (particles.length > 150) return;
  const cos = Math.cos(kart.angle);
  const sin = Math.sin(kart.angle);
  const colors = ['#FFF3B0', '#FF9F1C', '#FF4D6D', '#3EE8FF'];
  const side = rng.next() < 0.5 ? -9 : 9;
  particles.push({
    x: kart.x - cos * 26 - sin * side,
    y: kart.y - sin * 26 + cos * side,
    z: kart.z + 8,
    vx: -cos * rng.range(90, 170) + (rng.next() - 0.5) * 30,
    vy: -sin * rng.range(90, 170) + (rng.next() - 0.5) * 30,
    vz: rng.range(10, 35),
    size: rng.range(5, 8 + tier * 1.4),
    color: colors[Math.floor(rng.next() * colors.length)],
    life: 0.22,
    maxLife: 0.22,
    kind: 'flame',
  });
}

function spawnBurst(x, y, z, color, count = 12) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + rng.next() * 0.3;
    const spd = rng.range(70, 210);
    particles.push({
      x, y, z,
      vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, vz: rng.range(110, 280),
      size: rng.range(4, 9), color, life: rng.range(0.35, 0.55), maxLife: 0.55, kind: 'spark',
    });
  }
}

function spawnRocketSmoke(rocket) {
  particles.push({
    x: rocket.x - Math.cos(rocket.angle) * 18,
    y: rocket.y - Math.sin(rocket.angle) * 18,
    z: 14,
    vx: (rng.next() - 0.5) * 30,
    vy: (rng.next() - 0.5) * 30,
    vz: rng.range(18, 42),
    size: rng.range(7, 13),
    color: rng.next() < 0.4 ? '#FF9F1C' : '#FFF7EE',
    life: 0.34,
    maxLife: 0.34,
    kind: 'smoke',
  });
}

function spawnCelebrationConfetti(count = 60) {
  const cols = ['#FF4D6D', '#FFD166', '#2EC4B6', '#8E54E9', '#FF9F1C', '#FFFFFF'];
  const f = track.finish;
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x: f.x + rng.range(-240, 240),
      y: f.y + rng.range(-180, 140),
      z: rng.range(120, 290),
      vx: rng.range(-70, 70),
      vy: rng.range(-70, 70),
      vz: rng.range(-90, 40),
      size: rng.range(6, 11),
      color: cols[i % cols.length],
      life: rng.range(1.6, 3.8),
      maxLife: 3.8,
      kind: 'confetti',
    });
  }
}

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.max(0, p.z + p.vz * dt);
    if (p.kind === 'spark') p.vz -= 520 * dt;
    else if (p.kind === 'confetti') {
      p.vx += Math.sin(state.animTime * 4 + i) * 35 * dt;
      p.vz = -42 + Math.cos(state.animTime * 3 + i) * 18;
      if (p.z < 4) p.z = 240;
    } else if (p.kind === 'smoke') {
      p.size += dt * 16;
    }
  }
}

const effects = {
  onHop: (k) => { if (k.isPlayer) audio.playHop(); },
  onDriftTier: (k, tier) => { if (k.isPlayer) { audio.playDriftTier(tier); spawnBurst(k.x, k.y, 12, DRIFT.tierColors[tier], 8); } },
  onBoost: (k, tier) => {
    emitBoostTrail(k, tier);
    if (k.isPlayer) { audio.playBoost(tier); state.screenShake = Math.max(state.screenShake, 0.22); toast(tier >= 3 ? 'SUPER TURBO!' : 'TURBO BOOST!', '#FF9F1C'); }
  },
  onJump: (k) => { spawnBurst(k.x, k.y, 6, '#FFE066', 10); if (k.isPlayer) { audio.playHop(); toast('BIG AIR!', '#3EE8FF'); } },
  onLand: (k) => { spawnBurst(k.x, k.y, 4, '#FFF6E8', 8); if (k.isPlayer) state.screenShake = Math.max(state.screenShake, 0.14); },
  onSkid: (k) => { pushSkidPair(k.x, k.y, k.angle, k.drifting ? 0.56 : 0.34); if (k.drifting) emitDriftSparks(k); },
  onSplash: (k) => { if (rng.next() < 0.25) spawnBurst(k.x, k.y, 4, '#E6FCFF', 3); },
  onPickup: (k, item, box) => {
    spawnBurst(box.x, box.y, 26, '#FFD166', 12);
    if (k.isPlayer) {
      audio.playPickup();
      if (item) toast(`${item.toUpperCase()} READY!`, '#2EC4B6');
    }
  },
  onItemUse: (k, kind) => { if (k.isPlayer) audio.playItemUse(kind); },
  onShield: (k) => { spawnBurst(k.x, k.y, 18, '#3ED8FF', 12); if (k.isPlayer) audio.playItemUse('shield'); },
  onShieldPop: (k) => { spawnBurst(k.x, k.y, 20, '#3ED8FF', 14); if (k.isPlayer) toast('BLOCKED!', '#3ED8FF'); },
  onSpin: (k, reason) => {
    spawnBurst(k.x, k.y, 18, '#FFE066', 14);
    if (k.isPlayer) { audio.playSpin(); state.screenShake = 0.34; toast(reason === 'oil' ? 'OIL SLIP!' : 'SPIN OUT!', '#FF4D6D'); }
  },
  onBump: (a, b) => { if (a.isPlayer || b.isPlayer) audio.playBump(); },
  onLap: (k) => {
    if (k.isPlayer) {
      audio.playLap();
      state.lapBannerText = k.lap === 3 ? 'FINAL LAP!' : `LAP ${k.lap} / 3`;
      state.lapBannerTimer = 2.1;
      announce(state.lapBannerText);
    }
  },
  onFinish: (k) => {
    if (k.isPlayer) {
      updateStandings(karts);
      state.screen = 'podium';
      audio.playFinish(k.place === 1);
      spawnCelebrationConfetti(110);
      announce(`Finished ${k.place} of 7 in ${state.raceTime.toFixed(2)} seconds.`);
    }
  },
};

function startRace() {
  audio.unlock();
  audio.playClick();
  resetRace(state.selectedRacer);
  state.screen = 'countdown';
  announce('Get ready! 3, 2, 1, GO!');
}

function handleUiClick(x, y) {
  audio.unlock();
  const action = hud.hitTest(x, y);
  if (!action) return false;
  if (action.type === 'selectKart') {
    state.selectedRacer = action.index;
    resetRace(action.index);
    audio.playClick();
    announce(`Selected ${RACERS[action.index].name}.`);
    return true;
  }
  if (action.type === 'play' || action.type === 'restart') {
    startRace();
    return true;
  }
  if (action.type === 'menu') {
    state.screen = 'menu';
    resetRace(state.selectedRacer);
    audio.playClick();
    return true;
  }
  if (action.type === 'resume') {
    state.screen = 'race';
    audio.playClick();
    return true;
  }
  if (action.type === 'pause') {
    if (state.screen === 'race') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'race';
    audio.playClick();
    return true;
  }
  if (action.type === 'mute') {
    audio.toggleMute();
    return true;
  }
  if (action.type === 'useItem' && state.screen === 'race') {
    useKartItem(karts[0], itemWorld, karts, effects);
    return true;
  }
  return false;
}

const input = createInput(canvas, handleUiClick);

function stepSimulation(dt) {
  state.animTime += dt;
  if (state.lapBannerTimer > 0) state.lapBannerTimer = Math.max(0, state.lapBannerTimer - dt);
  if (state.toastTimer > 0) state.toastTimer = Math.max(0, state.toastTimer - dt);
  if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt);

  if (state.screen === 'menu') {
    stepParticles(dt);
    updateCamera(dt);
    audio.updateEngine(0, false, false, false);
    return;
  }

  if (state.screen === 'podium') {
    if (particles.length < 75) spawnCelebrationConfetti(25);
    stepParticles(dt);
    updateCamera(dt);
    audio.updateEngine(0, false, false, false);
    return;
  }

  if (state.screen === 'countdown') {
    state.countdown -= dt;
    const tick = Math.ceil(state.countdown);
    if (tick < state.lastCountdownTick && tick >= 1 && tick <= 3) {
      state.lastCountdownTick = tick;
      audio.playCountdown(false);
    }
    if (state.countdown <= 0) {
      state.screen = 'race';
      state.countdown = 0;
      audio.playCountdown(true);
      toast('GO!', '#52B788');
      announce('Race started!');
    }
    stepParticles(dt);
    updateCamera(dt);
    audio.updateEngine(0.25, true, false, false);
    return;
  }

  if (state.screen === 'paused') {
    audio.updateEngine(0, false, false, false);
    return;
  }

  state.raceTime += dt;
  const pDrive = input.readDriveInput();
  if (pDrive.useItem) useKartItem(karts[0], itemWorld, karts, effects);

  for (let i = 0; i < karts.length; i += 1) {
    const k = karts[i];
    const ctrl = k.isPlayer ? pDrive : computeAiInput(k, track, itemWorld, karts, state.raceTime, rng);
    if (!k.isPlayer && ctrl.useItem) useKartItem(k, itemWorld, karts, effects);
    stepKartPhysics(k, ctrl, track, dt, state.raceTime, effects);
    if (k.boostTimer > 0 && rng.next() < 0.7) emitBoostTrail(k, 2);
  }
  resolveKartCollisions(karts, effects);
  stepItemWorld(itemWorld, karts, dt, rng, effects);
  for (const r of itemWorld.rockets) {
    if (rng.next() < 0.75) spawnRocketSmoke(r);
  }
  updateStandings(karts);
  stepParticles(dt);
  updateCamera(dt);

  const player = karts[0];
  audio.updateEngine(Math.min(1, player.speed / 650), true, player.drifting, player.boostTimer > 0);
}

const gameApi = {
  track,
  get karts() { return karts; },
  get itemWorld() { return itemWorld; },
  state,
  resetRace,
  snapCamera,
  pushSkidPair,
  emitDriftSparks,
  emitBoostTrail,
  spawnRocketSmoke,
  spawnCelebrationConfetti,
  stepParticles,
};

function renderFrame() {
  const { width, height } = renderer.resize();
  const shakeX = state.screenShake > 0 ? Math.sin(state.animTime * 68) * state.screenShake * 18 : 0;
  const shakeY = state.screenShake > 0 ? Math.cos(state.animTime * 59) * state.screenShake * 14 : 0;
  const renderState = {
    track,
    karts,
    itemWorld,
    skids,
    particles,
    camera: { ...camera, x: camera.x + shakeX, y: camera.y + shakeY },
    screen: state.screen,
    animTime: state.animTime,
    raceTime: state.raceTime,
    countdown: state.countdown,
    selectedRacer: state.selectedRacer,
    muted: audio.isMuted(),
    lapBannerText: state.lapBannerText,
    lapBannerTimer: state.lapBannerTimer,
    toastText: state.toastText,
    toastColor: state.toastColor,
    toastTimer: state.toastTimer,
  };
  renderer.drawWorld(renderState, width, height);
  hud.drawHud(renderer.ctx, renderState, width, height);
}

if (shotName) {
  resetRace(0);
  stageShotScene(shotName, gameApi);
  let painted = 0;
  const paintShot = () => {
    renderFrame();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paintShot);
} else {
  resetRace(0);
  let accumulator = 0;
  let last = performance.now();
  const loop = (now) => {
    requestAnimationFrame(loop);
    const acts = input.consumeActions();
    if (acts.mute) audio.toggleMute();
    if (acts.pause && (state.screen === 'race' || state.screen === 'paused')) {
      state.screen = state.screen === 'race' ? 'paused' : 'race';
    }
    if (acts.restart && (state.screen === 'race' || state.screen === 'paused' || state.screen === 'podium')) {
      startRace();
    }
    if (acts.selectKart >= 0 && state.screen === 'menu') {
      state.selectedRacer = acts.selectKart;
      resetRace(acts.selectKart);
    }
    if (acts.confirm && (state.screen === 'menu' || state.screen === 'podium')) {
      startRace();
    }

    accumulator += Math.min((now - last) / 1000, 0.12);
    last = now;
    while (accumulator >= FIXED_STEP) {
      stepSimulation(FIXED_STEP);
      accumulator -= FIXED_STEP;
    }
    renderFrame();
  };
  announce('Sunpop Kart ready. Pick a racer or press Enter to race.');
  requestAnimationFrame(loop);
}
