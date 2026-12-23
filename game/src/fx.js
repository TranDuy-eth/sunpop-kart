/**
 * Shared Canvas2D drawing primitives and dynamic VFX: tapered curved boost-flame plumes,
 * sweeping drift-spark arcs, boost aura, shield orb, dizzy stars, particles, and speed lines.
 */
import { DRIFT } from './config.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function shadeColor(hex, delta) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (n & 255) + delta));
  return `rgb(${r},${g},${b})`;
}

export function drawStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#3A2347';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFourPointSpark(ctx, x, y, r, color, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.22, -r * 0.22, r, 0);
  ctx.quadraticCurveTo(r * 0.22, r * 0.22, 0, r);
  ctx.quadraticCurveTo(-r * 0.22, r * 0.22, -r, 0);
  ctx.quadraticCurveTo(-r * 0.22, -r * 0.22, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a tapered, curved 3-layer flame plume pointing toward -X from (x, y) with sinuous sway.
 */
export function drawFlamePlume(ctx, x, y, len, halfW, phase, outerCol = '#FF5D47', midCol = '#FFA62B', coreCol = '#FFF9C9') {
  const sway = Math.sin(phase) * halfW * 0.95;
  const curl = Math.cos(phase * 1.45) * halfW * 0.7;
  const layers = [
    { l: len, w: halfW, s: sway, c: curl, col: outerCol },
    { l: len * 0.74, w: halfW * 0.68, s: sway * 0.68, c: curl * 0.55, col: midCol },
    { l: len * 0.46, w: halfW * 0.40, s: sway * 0.35, c: curl * 0.25, col: coreCol },
  ];
  for (const ly of layers) {
    ctx.fillStyle = ly.col;
    ctx.beginPath();
    ctx.moveTo(x, y - ly.w);
    ctx.bezierCurveTo(
      x - ly.l * 0.34, y - ly.w * 1.15 + ly.s * 0.35,
      x - ly.l * 0.72, y - ly.w * 0.35 + ly.s,
      x - ly.l, y + ly.s + ly.c,
    );
    ctx.bezierCurveTo(
      x - ly.l * 0.70, y + ly.w * 0.45 + ly.s,
      x - ly.l * 0.32, y + ly.w * 1.12 + ly.s * 0.35,
      x, y + ly.w,
    );
    ctx.closePath();
    ctx.fill();
  }
  // Tiny detached teardrop embers drifting off the curved tip.
  for (let i = 0; i < 2; i += 1) {
    const t = ((phase * 0.45 + i * 0.52) % 1);
    const ex = x - len * (0.72 + t * 0.48);
    const ey = y + sway * (0.8 + t * 0.5) + (i === 0 ? -1 : 1) * halfW * (0.5 + t * 0.7);
    ctx.fillStyle = i === 0 ? coreCol : midCol;
    ctx.globalAlpha = 1 - t * 0.7;
    ctx.beginPath();
    ctx.ellipse(ex, ey, Math.max(1.2, halfW * 0.44 * (1 - t * 0.5)), Math.max(0.8, halfW * 0.24 * (1 - t * 0.4)), sway * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawBoostAura(ctx, s, animTime) {
  const pulse = 1 + Math.sin(animTime * 28) * 0.08;
  const aura = ctx.createRadialGradient(-24 * s, 0, 2 * s, -30 * s, 0, 46 * s * pulse);
  aura.addColorStop(0, 'rgba(255, 246, 178, 0.85)');
  aura.addColorStop(0.45, 'rgba(255, 138, 56, 0.36)');
  aura.addColorStop(1, 'rgba(255, 77, 109, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(-28 * s, 0, 48 * s * pulse, 28 * s * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Curved spark whips + star sparkles fanning outward from both rear tires (replaces rigid lines).
 */
export function drawDriftSparkFan(ctx, kartScale, driftTier, driftDir, animTime) {
  const col = DRIFT.tierColors[driftTier] || '#FFF6E8';
  const dirBias = driftDir || -1;
  ctx.save();
  for (const side of [-1, 1]) {
    const sy = side * 17.5 * kartScale;
    const sx = -16 * kartScale;
    // Soft contact spark glow at the rubber wheel rim.
    const glow = ctx.createRadialGradient(sx, sy, 1 * kartScale, sx, sy, 13 * kartScale);
    glow.addColorStop(0, '#FFFFFF');
    glow.addColorStop(0.5, col);
    glow.addColorStop(1, 'rgba(255, 159, 28, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 13 * kartScale, 0, Math.PI * 2);
    ctx.fill();

    // 3 fanning curved tapered ribbons sweeping outward asymmetrically away from the exhaust center.
    for (let i = 0; i < 3; i += 1) {
      const spread = (side * (0.52 + i * 0.30) + dirBias * 0.16 + Math.sin(animTime * 28 + i * 2.1 + side) * 0.12);
      const len = (22 + driftTier * 8 + (i === 1 ? 10 : 0)) * kartScale;
      const ex = sx - Math.cos(spread) * len;
      const ey = sy + Math.sin(spread) * len;
      const cx = sx - Math.cos(spread * 0.55) * len * 0.56;
      const cy = sy + Math.sin(spread * 0.55) * len * 0.44 + side * 5 * kartScale;
      const hw = (3.4 + driftTier * 0.65) * kartScale;
      ctx.fillStyle = i === 1 ? '#FFFFFF' : col;
      ctx.beginPath();
      ctx.moveTo(sx, sy - hw * 0.75);
      ctx.quadraticCurveTo(cx, cy - hw * 0.5, ex, ey);
      ctx.quadraticCurveTo(cx, cy + hw * 0.5, sx, sy + hw * 0.75);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp 4-point twinkling star sparkles dancing outside each tire arc.
    for (let i = 0; i < 2; i += 1) {
      const phase = animTime * 10 + i * 3.1 + side * 1.3;
      const tx = sx - (15 + (i * 11) + Math.sin(phase) * 4) * kartScale;
      const ty = sy + side * (10 + i * 11 + Math.cos(phase) * 3) * kartScale;
      drawFourPointSpark(ctx, tx, ty, (4.8 + driftTier * 1.3) * kartScale, i === 0 ? '#FFFFFF' : col, phase * 0.25);
    }
  }
  ctx.restore();
}

export function drawShieldOrb(ctx, kartScale) {
  ctx.fillStyle = 'rgba(62, 216, 255, 0.24)';
  ctx.strokeStyle = 'rgba(200, 250, 255, 0.92)';
  ctx.lineWidth = 3 * kartScale;
  ctx.beginPath();
  ctx.arc(0, 0, 38 * kartScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 3.5 * kartScale;
  ctx.beginPath();
  ctx.arc(-8 * kartScale, -8 * kartScale, 20 * kartScale, -Math.PI * 0.85, -Math.PI * 0.35);
  ctx.stroke();
}

export function drawDizzyStars(ctx, kartScale, animTime) {
  for (let i = 0; i < 3; i += 1) {
    const a = animTime * 9 + (i * Math.PI * 2) / 3;
    drawStar(ctx, Math.cos(a) * 20 * kartScale, Math.sin(a) * 8 * kartScale, 7.2 * kartScale, i % 2 === 0 ? '#FFE047' : '#FF4D6D');
  }
}

export function drawParticles(ctx, particles, proj) {
  const s = proj.zoom;
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    const pt = proj.project(p.x, p.y, p.z);
    const a = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = p.kind === 'smoke' ? a * 0.34 : a;
    ctx.fillStyle = p.color;
    if (p.kind === 'confetti') {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(p.life * 7 + i);
      ctx.fillRect(-p.size * 0.55 * s, -p.size * 0.35 * s, p.size * 1.1 * s, p.size * 0.7 * s);
    } else if (p.kind === 'spark') {
      drawFourPointSpark(ctx, pt.x, pt.y, p.size * 1.15 * s, p.color, p.life * 8 + i);
    } else {
      const rad = p.kind === 'smoke' ? Math.min(p.size, 10.5) * s : p.size * s;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawSpeedLines(ctx, w, h, boostAmount, animTime) {
  if (boostAmount <= 0.05) return;
  ctx.save();
  ctx.fillStyle = `rgba(255, 250, 224, ${Math.min(0.42, boostAmount * 0.34)})`;
  const cx = w * 0.5;
  const cy = h * 0.54;
  for (let i = 0; i < 14; i += 1) {
    const ang = (i / 14) * Math.PI * 2 + Math.sin(animTime * 11 + i) * 0.03;
    const r0 = Math.min(w, h) * (0.58 + (i % 2) * 0.06);
    const r1 = Math.max(w, h) * 0.78;
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1 + nx * 2.6, cy + Math.sin(ang) * r1 + ny * 2.6);
    ctx.lineTo(cx + Math.cos(ang) * r1 - nx * 2.6, cy + Math.sin(ang) * r1 - ny * 2.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
