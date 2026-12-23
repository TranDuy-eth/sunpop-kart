/**
 * Stacked-layer 2.5D kart sprites with racer silhouette accessories, floating rainbow item cubes,
 * banana peel hazards, honey rocket projectiles, and the 3-step winner podium diorama.
 */
import { DRIFT, PALETTE } from './config.js';
import {
  drawBoostAura,
  drawDizzyStars,
  drawDriftSparkFan,
  drawFlamePlume,
  drawShieldOrb,
  roundRect,
  shadeColor,
} from './fx.js';

const WHEEL_OFFSETS = [
  { x: 14, y: -17, front: true },
  { x: 14, y: 17, front: true },
  { x: -14, y: -18, front: false },
  { x: -14, y: 18, front: false },
];

export function drawKartSprite(ctx, k, proj, animTime, groundZ = 0, showTag = false) {
  const base = proj.project(k.x, k.y, groundZ);
  const body = proj.project(k.x, k.y, k.z + Math.sin(k.hopBounce * 24) * 5);
  const s = proj.zoom;
  const screenAngle = proj.worldToScreenAngle(k.angle + k.spinAngleOffset);
  const r = k.racer;

  // Detached contact shadow grounded on groundZ (lands cleanly on podium step top!).
  const shadowScale = Math.max(0.45, 1 - Math.max(0, k.z - groundZ) / 160);
  ctx.save();
  ctx.translate(base.x + 5 * s, base.y + 6 * s);
  ctx.rotate(screenAngle);
  ctx.scale(1, proj.tilt + 0.14);
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 0, 32 * s * shadowScale, 21 * s * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (k.boostTimer > 0) {
    ctx.save();
    ctx.translate(body.x, body.y);
    ctx.rotate(screenAngle);
    drawBoostAura(ctx, s, animTime);
    ctx.restore();
  }

  const kartScale = s * 1.12 * (1 + k.z * 0.0022);

  // Layer 0: rubber tires + rims + lower dark bumper skirt.
  ctx.save();
  ctx.translate(body.x, body.y - 4 * kartScale);
  ctx.rotate(screenAngle);
  for (const w of WHEEL_OFFSETS) {
    ctx.save();
    ctx.translate(w.x * kartScale, w.y * kartScale);
    if (w.front) ctx.rotate(k.steerVisual * 0.36);
    ctx.fillStyle = '#241B2E';
    roundRect(ctx, -9 * kartScale, -5.5 * kartScale, 18 * kartScale, 11 * kartScale, 4 * kartScale);
    ctx.fill();
    ctx.fillStyle = r.trim;
    ctx.fillRect(-3.5 * kartScale, -3.5 * kartScale, 7 * kartScale, 7 * kartScale);
    ctx.restore();
  }
  ctx.fillStyle = '#301E3B';
  roundRect(ctx, -26 * kartScale, -16 * kartScale, 54 * kartScale, 32 * kartScale, 12 * kartScale);
  ctx.fill();
  ctx.restore();

  // Twin chrome exhaust pipes + dynamic curved tapered flame plumes!
  ctx.save();
  ctx.translate(body.x, body.y - 9 * kartScale);
  ctx.rotate(screenAngle);
  for (const side of [-8.5, 8.5]) {
    ctx.fillStyle = '#6C6478';
    roundRect(ctx, -30 * kartScale, (side - 3.5) * kartScale, 12 * kartScale, 7 * kartScale, 2.5 * kartScale);
    ctx.fill();
    ctx.fillStyle = '#B8B0C6';
    ctx.fillRect(-28 * kartScale, (side - 2.3) * kartScale, 8 * kartScale, 2 * kartScale);
    if (k.boostTimer > 0 || k.drifting) {
      const fLen = ((k.boostTimer > 0 ? 34 : 18 + k.driftTier * 5) + Math.sin(animTime * 34 + side) * 4) * kartScale;
      const hw = (k.boostTimer > 0 ? 6.8 : 4.8) * kartScale;
      const outer = k.boostTimer > 0 ? '#FF4D6D' : DRIFT.tierColors[k.driftTier];
      const mid = k.boostTimer > 0 ? '#FFA62B' : '#FFD166';
      drawFlamePlume(ctx, -29 * kartScale, side * kartScale, fLen, hw, animTime * 18 + side * 0.45 + k.index, outer, mid, '#FFFCE0');
    }
  }
  ctx.restore();

  // Layer 1 & 2: Glossy painted kart hull, sidepods, racing stripe & number badge.
  for (const layer of [
    { z: 8, shrink: 1.0, col: shadeColor(r.color, -26) },
    { z: 13, shrink: 0.96, col: r.color },
  ]) {
    ctx.save();
    ctx.translate(body.x, body.y - layer.z * kartScale);
    ctx.rotate(screenAngle);
    ctx.fillStyle = layer.col;
    ctx.strokeStyle = '#3A2347';
    ctx.lineWidth = Math.max(1.5, 2.4 * kartScale);
    roundRect(ctx, -24 * kartScale * layer.shrink, -16.5 * kartScale * layer.shrink, 50 * kartScale * layer.shrink, 33 * kartScale * layer.shrink, 12 * kartScale);
    ctx.fill();
    if (layer.z === 13) {
      ctx.stroke();
      ctx.fillStyle = r.trim;
      ctx.fillRect(-16 * kartScale, -4.5 * kartScale, 39 * kartScale, 9 * kartScale);
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.ellipse(15 * kartScale, -6 * kartScale, 8 * kartScale, 3.2 * kartScale, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF8EB';
      ctx.beginPath();
      ctx.arc(13 * kartScale, 0, 7.2 * kartScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3A2347';
      ctx.font = `900 ${Math.max(8, 10 * kartScale)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(r.number), 13 * kartScale, 0.5 * kartScale);
    }
    ctx.restore();
  }

  // Rear spoiler wing perched above the engine deck.
  ctx.save();
  ctx.translate(body.x, body.y - 21 * kartScale);
  ctx.rotate(screenAngle);
  ctx.fillStyle = r.trim;
  ctx.strokeStyle = '#3A2347';
  ctx.lineWidth = Math.max(1.4, 2 * kartScale);
  roundRect(ctx, -26 * kartScale, -16.5 * kartScale, 9.5 * kartScale, 33 * kartScale, 3.5 * kartScale);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Driver helmet + visor + distinct silhouette accessory.
  const bob = Math.sin(animTime * 11 + k.index) * 1.4 * kartScale;
  ctx.save();
  ctx.translate(body.x, body.y - 24 * kartScale + bob);
  ctx.rotate(screenAngle);
  ctx.fillStyle = r.helmet;
  ctx.strokeStyle = '#3A2347';
  ctx.lineWidth = Math.max(1.6, 2.4 * kartScale);
  ctx.beginPath();
  ctx.arc(-2 * kartScale, 0, 12.2 * kartScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = r.color;
  ctx.fillRect(-13 * kartScale, -2.5 * kartScale, 20 * kartScale, 5 * kartScale);
  ctx.fillStyle = r.visor;
  ctx.beginPath();
  ctx.ellipse(5 * kartScale, 0, 5.5 * kartScale, 8 * kartScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.beginPath();
  ctx.ellipse(-4 * kartScale, -5 * kartScale, 5 * kartScale, 2.6 * kartScale, -0.35, 0, Math.PI * 2);
  ctx.fill();
  drawHelmetAccessory(ctx, r, kartScale);
  ctx.restore();

  if (k.drifting && k.z < 12) {
    ctx.save();
    ctx.translate(body.x, body.y - 6 * kartScale);
    ctx.rotate(screenAngle);
    drawDriftSparkFan(ctx, kartScale, k.driftTier, k.driftDir, animTime);
    ctx.restore();
  }

  if (k.shieldTimer > 0) {
    ctx.save();
    ctx.translate(body.x, body.y - 16 * kartScale);
    drawShieldOrb(ctx, kartScale);
    ctx.restore();
  }

  if (k.spinTimer > 0) {
    ctx.save();
    ctx.translate(body.x, body.y - 46 * kartScale);
    drawDizzyStars(ctx, kartScale, animTime);
    ctx.restore();
  }

  if (showTag && k.isPlayer) {
    const ty = body.y - (52 - Math.sin(animTime * 6) * 3) * kartScale;
    ctx.save();
    ctx.translate(body.x, ty);
    ctx.fillStyle = '#FFF8EB';
    ctx.strokeStyle = '#3A2347';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 7 * kartScale);
    ctx.lineTo(-7.5 * kartScale, -4 * kartScale);
    ctx.lineTo(7.5 * kartScale, -4 * kartScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF4D6D';
    ctx.beginPath();
    ctx.moveTo(0, 4 * kartScale);
    ctx.lineTo(-4.2 * kartScale, -2 * kartScale);
    ctx.lineTo(4.2 * kartScale, -2 * kartScale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawHelmetAccessory(ctx, r, ks) {
  ctx.fillStyle = r.color;
  if (r.ear === 'bunny') {
    for (const [yy, rot] of [[-6, -0.3], [6, 0.3]]) {
      ctx.beginPath(); ctx.ellipse(-9 * ks, yy * ks, 7 * ks, 3 * ks, rot, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (r.ear === 'cat') {
    for (const sd of [-7, 7]) {
      ctx.beginPath(); ctx.moveTo(-2 * ks, sd * ks); ctx.lineTo(-10 * ks, sd * 1.45 * ks); ctx.lineTo(-9 * ks, sd * 0.5 * ks); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (r.ear === 'fin') {
    ctx.beginPath(); ctx.moveTo(2 * ks, 0); ctx.lineTo(-15 * ks, -5 * ks); ctx.lineTo(-15 * ks, 5 * ks); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (r.ear === 'crown') {
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(-4 * ks, 0, 4.5 * ks, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (r.ear === 'leaf') {
    ctx.fillStyle = '#2D6A4F';
    ctx.beginPath(); ctx.ellipse(-10 * ks, 2 * ks, 6 * ks, 3 * ks, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (r.ear === 'wings') {
    for (const sd of [-12, 12]) {
      ctx.fillStyle = '#FFF8EB';
      ctx.beginPath(); ctx.ellipse(-5 * ks, sd * ks, 6 * ks, 3.2 * ks, sd > 0 ? 0.4 : -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
}

export function drawItemBox(ctx, box, proj, animTime) {
  if (box.respawn > 0) return;
  const hover = 18 + Math.sin(box.phase + animTime * 0.5) * 7;
  const base = proj.project(box.x, box.y, 0);
  const p = proj.project(box.x, box.y, hover);
  const s = proj.zoom;

  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, 18 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(box.phase * 0.8) * 0.22);
  const sz = 20 * s;
  const hue = (box.phase * 65) % 360;
  const g = ctx.createLinearGradient(-sz, -sz, sz, sz);
  g.addColorStop(0, `hsl(${hue}, 95%, 68%)`);
  g.addColorStop(0.5, `hsl(${(hue + 90) % 360}, 95%, 72%)`);
  g.addColorStop(1, `hsl(${(hue + 180) % 360}, 95%, 66%)`);
  ctx.fillStyle = g;
  ctx.strokeStyle = '#FFF8EB';
  ctx.lineWidth = Math.max(2, 3 * s);
  roundRect(ctx, -sz, -sz, sz * 2, sz * 2, 8 * s);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  roundRect(ctx, -sz + 4 * s, -sz + 4 * s, sz * 1.15, sz * 0.55, 5 * s);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#3A2347';
  ctx.lineWidth = Math.max(1.5, 3 * s);
  ctx.font = `900 ${Math.max(14, 27 * s)}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('?', 0, 2 * s);
  ctx.fillText('?', 0, 2 * s);
  ctx.restore();
}

export function drawBananaHazard(ctx, h, proj, animTime) {
  const p = proj.project(h.x, h.y, 4);
  const s = proj.zoom * 1.22;
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 5 * s, 17 * s, 9.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(animTime * 4 + h.id) * 2 * s);
  ctx.fillStyle = 'rgba(255, 248, 224, 0.55)';
  ctx.beginPath(); ctx.ellipse(0, 0, 17 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3A2347';
  ctx.lineWidth = Math.max(1.8, 2.4 * s);
  ctx.fillStyle = '#FFE047';
  for (const ang of [-0.7, 0.7, Math.PI]) {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, -14 * s);
    ctx.quadraticCurveTo(10 * s, -2 * s, 14 * s, 8 * s);
    ctx.quadraticCurveTo(2 * s, 4 * s, 0, -6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#7A4E1D';
  ctx.beginPath();
  ctx.arc(0, -14 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRocketProjectile(ctx, r, proj, animTime = 0) {
  const base = proj.project(r.x, r.y, 0);
  const p = proj.project(r.x, r.y, 18);
  const s = proj.zoom;
  const screenAngle = proj.worldToScreenAngle(r.angle);

  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, 18 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(screenAngle);
  drawFlamePlume(ctx, -15 * s, 0, 34 * s, 7.2 * s, animTime * 22 + r.id, '#FF4D6D', '#FFA62B', '#FFFCE0');
  ctx.fillStyle = '#FF4D4D';
  ctx.strokeStyle = '#3A2347';
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  roundRect(ctx, -18 * s, -9 * s, 36 * s, 18 * s, 9 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.fillRect(-6 * s, -9 * s, 10 * s, 18 * s);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(6 * s, -3 * s, 6 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPodiumScene(ctx, state, proj) {
  const f = state.track.finish;
  const sorted = [...state.karts].sort((a, b) => a.place - b.place);
  const s = proj.zoom;
  const steps = [
    { rank: 0, ox: 0, oy: 66, h: 60, w: 126, color: '#FFD166', side: '#E09F00', label: '1' },
    { rank: 1, ox: -132, oy: 74, h: 42, w: 114, color: '#DDE5F0', side: '#9EB0C7', label: '2' },
    { rank: 2, ox: 132, oy: 78, h: 28, w: 114, color: '#E09B6B', side: '#B36D3E', label: '3' },
  ];
  const restOffsets = [{ ox: -310, oy: 104 }, { ox: -222, oy: 162 }, { ox: 222, oy: 162 }, { ox: 310, oy: 104 }];

  for (let i = 3; i < sorted.length; i += 1) {
    const off = restOffsets[i - 3] || { ox: 0, oy: 180 };
    const clone = { ...sorted[i], x: f.x + off.ox, y: f.y + off.oy, z: Math.abs(Math.sin(state.animTime * 4 + i)) * 8, angle: -Math.PI / 2, spinAngleOffset: 0, spinTimer: 0, drifting: false, boostTimer: 0 };
    drawKartSprite(ctx, clone, proj, state.animTime);
  }

  for (const st of steps) {
    const base = proj.project(f.x + st.ox, f.y + st.oy, 0);
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 12 * s, st.w * 0.56 * s, 22 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = st.side;
    ctx.strokeStyle = '#3A2347';
    ctx.lineWidth = Math.max(2, 2.8 * s);
    roundRect(ctx, base.x - st.w * 0.5 * s, base.y - st.h * s, st.w * s, (st.h + 24) * s, 8 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = st.color;
    roundRect(ctx, base.x - st.w * 0.5 * s, base.y - (st.h + 10) * s, st.w * s, 20 * s, 6 * s);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3A2347';
    ctx.font = `900 ${Math.max(18, 30 * s)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.label, base.x, base.y - (st.h * 0.25 - 6) * s);

    const k = sorted[st.rank];
    if (k) {
      const bounce = st.rank === 0 ? Math.abs(Math.sin(state.animTime * 4.5)) * 8 : Math.abs(Math.sin(state.animTime * 3.6 + st.rank)) * 4;
      const winner = { ...k, x: f.x + st.ox, y: f.y + st.oy + 4, z: st.h + 18 + bounce, angle: -Math.PI / 2, spinAngleOffset: 0, spinTimer: 0, drifting: false, boostTimer: 0 };
      drawKartSprite(ctx, winner, proj, state.animTime, st.h + 10);
    }
  }

  const tr = proj.project(f.x + 68, f.y + 70, 98 + Math.sin(state.animTime * 3.5) * 4);
  ctx.save();
  ctx.translate(tr.x, tr.y);
  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = '#3A2347';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(-16 * s, -16 * s);
  ctx.lineTo(16 * s, -16 * s);
  ctx.quadraticCurveTo(14 * s, 6 * s, 0, 8 * s);
  ctx.quadraticCurveTo(-14 * s, 6 * s, -16 * s, -16 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-4 * s, 7 * s, 8 * s, 10 * s);
  ctx.fillRect(-12 * s, 16 * s, 24 * s, 6 * s);
  ctx.strokeRect(-12 * s, 16 * s, 24 * s, 6 * s);
  ctx.restore();
}
