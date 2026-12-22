/**
 * World & scenery renderer: coastal-parallax sky with rolling hills and horizon landmarks,
 * textured track, decorative coves, boardwalk shortcuts with beveled >>> aprons, gantry, and props.
 */
import { PALETTE } from './config.js';
import { roundRect, shadeColor } from './fx.js';

function traceClosed(ctx, samples) {
  ctx.beginPath();
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
}

function traceOpen(ctx, pts) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 1) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
}

export function drawSkyBackdrop(ctx, w, h, animTime, camAngle = -Math.PI / 2) {
  const skyH = Math.round(h * 0.175);
  const px = ((camAngle + Math.PI / 2) * 140) % w;

  // Soft sunlit sky gradient tapering gently into warm golden coastal air.
  const grad = ctx.createLinearGradient(0, 0, 0, skyH + 34);
  grad.addColorStop(0, '#5BC6F5');
  grad.addColorStop(0.55, '#B2EBFC');
  grad.addColorStop(0.88, '#FFECC8');
  grad.addColorStop(1, 'rgba(255, 236, 200, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, skyH + 34);

  // Layered fluffy cumulus clouds with warm cream tops and soft sky undersides.
  for (let i = 0; i < 6; i += 1) {
    const cx = (((i * w * 0.21 + animTime * 6 - px * 0.22) % (w + 240)) + (w + 240)) % (w + 240) - 120;
    const cy = 22 + (i % 2) * 15;
    ctx.fillStyle = 'rgba(182, 224, 245, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx + 18, cy + 7, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 253, 246, 0.94)';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.arc(cx + 18, cy - 7, 21, 0, Math.PI * 2);
    ctx.arc(cx + 38, cy, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny soaring coastal gulls across the morning sky.
  ctx.strokeStyle = 'rgba(58, 35, 71, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const gx = (((i * 250 + 135 + animTime * 11 - px * 0.3) % (w + 80)) + w + 80) % (w + 80) - 40;
    const gy = 30 + (i % 2) * 18 + Math.sin(animTime * 2.4 + i) * 3;
    const wing = Math.sin(animTime * 6 + i * 2) * 2.5;
    ctx.beginPath();
    ctx.moveTo(gx - 8, gy - wing);
    ctx.quadraticCurveTo(gx - 4, gy - 4, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 4, gx + 8, gy - wing);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(116, 188, 198, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, skyH + 4);
  for (let x = 0; x <= w; x += 24) {
    const y = skyH - 12 + Math.sin((x + px * 0.25) * 0.0085 + 0.4) * 13 + Math.cos((x + px * 0.25) * 0.019) * 5;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, skyH + 4);
  ctx.closePath();
  ctx.fill();

  // Shimmering distant ocean cove strip hugging the base of the far headlands.
  ctx.fillStyle = 'rgba(72, 195, 214, 0.62)';
  ctx.fillRect(0, skyH - 4, w, 10);
  ctx.fillStyle = 'rgba(255, 252, 232, 0.60)';
  for (let i = 0; i < 10; i += 1) {
    const sx = ((i * 88 + animTime * 8) % (w + 60)) - 30;
    ctx.fillRect(sx, skyH + (i % 3) * 3 - 2, 22, 1.8);
  }

  // Distant silhouette landmarks perched on the coastal hills (lighthouse left, Ferris wheel right).
  const lhX = (((w * 0.27 - px * 0.35) % w) + w) % w;
  drawHorizonLighthouse(ctx, lhX, skyH - 7, 0.78);
  const fwX = (((w * 0.73 - px * 0.35) % w) + w) % w;
  drawHorizonFerrisWheel(ctx, fwX, skyH - 5, animTime, 0.85);

  const nearGrad = ctx.createLinearGradient(0, skyH - 14, 0, skyH + 42);
  nearGrad.addColorStop(0, '#6BC482');
  nearGrad.addColorStop(0.32, '#6BC482');
  nearGrad.addColorStop(0.65, 'rgba(122, 210, 132, 0.42)');
  nearGrad.addColorStop(1, 'rgba(126, 214, 133, 0)');
  ctx.fillStyle = nearGrad;
  ctx.beginPath();
  ctx.moveTo(0, skyH + 42);
  for (let x = 0; x <= w; x += 22) {
    const y = skyH - 2 + Math.sin((x + px * 0.55) * 0.012 + 2.1) * 10 + Math.cos((x + px * 0.55) * 0.025) * 4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, skyH + 42);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(222, 250, 184, 0.56)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 22) {
    const y = skyH - 1 + Math.sin((x + px * 0.55) * 0.012 + 2.1) * 10 + Math.cos((x + px * 0.55) * 0.025) * 4;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const seamGrad = ctx.createLinearGradient(0, skyH - 2, 0, skyH + 48);
  seamGrad.addColorStop(0, 'rgba(255, 244, 214, 0.28)');
  seamGrad.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = seamGrad;
  ctx.fillRect(0, skyH - 2, w, 50);
}

function drawHorizonLighthouse(ctx, x, y, sc) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.fillStyle = '#5CA87E';
  ctx.beginPath();
  ctx.ellipse(0, 6, 26, 10, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#FFF5E4';
  ctx.beginPath();
  ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.lineTo(4, -22); ctx.lineTo(-4, -22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FF5D73';
  ctx.fillRect(-5.2, -6, 10.4, 5);
  ctx.fillRect(-4.5, -17, 9, 5);
  ctx.fillStyle = '#FFE066';
  ctx.fillRect(-3, -25, 6, 4);
  ctx.fillStyle = '#FF4D6D';
  ctx.beginPath(); ctx.arc(0, -25, 4.2, Math.PI, 0); ctx.fill();
  ctx.restore();
}

function drawHorizonFerrisWheel(ctx, x, y, animTime, sc) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.strokeStyle = 'rgba(58, 35, 71, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, 8); ctx.lineTo(0, -20); ctx.lineTo(12, 8);
  ctx.stroke();
  ctx.translate(0, -20);
  ctx.strokeStyle = '#FFF5E4';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 245, 228, 0.72)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i += 1) {
    const a = animTime * 0.45 + (i * Math.PI) / 4;
    const gx = Math.cos(a) * 17;
    const gy = Math.sin(a) * 17;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(gx, gy); ctx.stroke();
    ctx.fillStyle = ['#FF4D6D', '#FFD166', '#2EC4B6', '#8E54E9'][i % 4];
    ctx.beginPath(); ctx.arc(gx, gy, 2.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPoolEllipse(ctx, p, animTime, sandRim = 28) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot || 0);
  ctx.fillStyle = '#FFE8B8';
  ctx.beginPath();
  ctx.ellipse(0, 0, p.rx + sandRim, p.ry + sandRim, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.waterShallow;
  ctx.beginPath();
  ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.beginPath();
  ctx.ellipse(0, 5, p.rx * 0.82, p.ry * 0.76, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.waterFoam;
  ctx.lineWidth = Math.max(2.5, Math.min(5, p.ry * 0.032));
  const pulse = Math.sin(animTime * 2.2) * 0.04;
  for (const [f, a] of [[0.92 + pulse, 0.72], [0.62 - pulse * 0.7, 0.42]]) {
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.ellipse(0, 2, p.rx * f, p.ry * f, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-p.rx * 0.28, -p.ry * 0.26, p.rx * 0.22, p.ry * 0.14, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBoardwalkApron(ctx, pt, dirSign, widthPx) {
  const halfIn = widthPx * 0.52;
  const halfOut = widthPx * 0.60;
  const len = 46;
  ctx.save();
  ctx.translate(pt.x, pt.y);
  ctx.rotate(pt.angle + (dirSign < 0 ? Math.PI : 0));
  // Subtle drop shadow under apron skirt.
  ctx.fillStyle = 'rgba(34, 20, 44, 0.34)';
  ctx.beginPath();
  ctx.moveTo(-4, -halfIn - 6);
  ctx.lineTo(len + 6, -halfOut - 2);
  ctx.lineTo(len + 6, halfOut + 10);
  ctx.lineTo(-4, halfIn + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.boardwalkDark;
  ctx.strokeStyle = '#3A2347';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-14, -halfIn - 7);
  ctx.lineTo(len, -halfOut - 3);
  ctx.lineTo(len, halfOut + 3);
  ctx.lineTo(-14, halfIn + 7);
  ctx.stroke();
  ctx.fill();
  const g = ctx.createLinearGradient(-12, 0, len, 0);
  g.addColorStop(0, PALETTE.boardwalk);
  g.addColorStop(0.62, PALETTE.boardwalkHi);
  g.addColorStop(1, '#B37B3E');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-14, -halfIn);
  ctx.lineTo(len - 5, -halfOut + 4);
  ctx.lineTo(len - 5, halfOut - 4);
  ctx.lineTo(-14, halfIn);
  ctx.closePath();
  ctx.fill();
  // Horizontal plank seams + corner brass bolts.
  ctx.strokeStyle = 'rgba(130, 74, 22, 0.45)';
  ctx.lineWidth = 2.5;
  for (const px of [12, 26]) {
    ctx.beginPath(); ctx.moveTo(px, -halfIn + 2); ctx.lineTo(px, halfIn - 2); ctx.stroke();
  }
  ctx.fillStyle = '#FFD166';
  for (const bx of [6, len - 10]) {
    for (const by of [-halfIn + 7, halfIn - 7]) {
      ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Crisp >>> flow arrows painted right onto the wooden apron!
  ctx.strokeStyle = '#FFF8EB';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const arrowDir = dirSign < 0 ? -1 : 1;
  for (let i = 0; i < 3; i += 1) {
    const ax = 10 + i * 11;
    ctx.beginPath();
    ctx.moveTo(ax - 5 * arrowDir, -14);
    ctx.lineTo(ax + 5 * arrowDir, 0);
    ctx.lineTo(ax - 5 * arrowDir, 14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBoardwalkShortcut(ctx, pts, widthPx, overWater) {
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  if (overWater) {
    traceOpen(ctx, pts);
    ctx.strokeStyle = 'rgba(12, 68, 92, 0.45)';
    ctx.lineWidth = widthPx + 24;
    ctx.stroke();
  }
  // Outer honey rails & wood deck.
  traceOpen(ctx, pts);
  ctx.strokeStyle = PALETTE.boardwalkDark;
  ctx.lineWidth = widthPx + 14;
  ctx.stroke();
  traceOpen(ctx, pts);
  ctx.strokeStyle = PALETTE.boardwalk;
  ctx.lineWidth = widthPx;
  ctx.stroke();
  // Cross plank seams.
  ctx.strokeStyle = PALETTE.boardwalkHi;
  ctx.lineWidth = widthPx - 14;
  ctx.setLineDash([16, 12]);
  traceOpen(ctx, pts);
  ctx.stroke();
  ctx.setLineDash([]);
  // Center cream guide dashes.
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.85)';
  ctx.lineWidth = 6;
  ctx.setLineDash([22, 22]);
  traceOpen(ctx, pts);
  ctx.stroke();
  ctx.setLineDash([]);

  // Beveled wooden entry & exit aprons with >>> flow arrows (no blunt cutoffs!).
  drawBoardwalkApron(ctx, pts[0], -1, widthPx);
  drawBoardwalkApron(ctx, pts[pts.length - 1], 1, widthPx);

  // Small timber rail bollards spaced along the outer boardwalk rims.
  const railOff = widthPx * 0.5 + 6;
  for (let i = 2; i < pts.length - 2; i += 4) {
    const p = pts[i];
    for (const sd of [-1, 1]) {
      const bx = p.x + p.nx * railOff * sd;
      const by = p.y + p.ny * railOff * sd;
      ctx.fillStyle = '#3A2347';
      ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF3E4';
      ctx.beginPath(); ctx.arc(bx, by, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawPaintedShortcutHint(ctx, sample, label, offsetBias) {
  ctx.save();
  ctx.translate(sample.x + sample.nx * (offsetBias * 110), sample.y + sample.ny * (offsetBias * 110));
  ctx.rotate(sample.angle + Math.PI / 2);
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(42, 26, 56, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeText(label, 0, 0);
  ctx.fillStyle = '#FFE066';
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

export function drawGroundPlane(ctx, state, proj, textures) {
  const { track, animTime, skids } = state;
  ctx.save();
  ctx.translate(proj.cx, proj.cy);
  ctx.scale(proj.zoom, proj.zoom * proj.tilt);
  ctx.rotate(proj.rot);
  ctx.translate(-state.camera.x, -state.camera.y);

  ctx.fillStyle = textures.grass || PALETTE.grassBase;
  ctx.fillRect(-3200, -3000, 6400, 6000);

  for (const z of track.sandZones) {
    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.rotate(z.rot);
    ctx.fillStyle = PALETTE.sandShade;
    ctx.beginPath(); ctx.ellipse(0, 8, z.rx + 18, z.ry + 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = textures.sand || PALETTE.sandBase;
    ctx.beginPath(); ctx.ellipse(0, 0, z.rx, z.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Main Blueberry Lagoon + decorative coastal side coves flanking the track!
  drawPoolEllipse(ctx, track.lagoonPool, animTime, 28);
  if (track.sideCoves) {
    for (const cove of track.sideCoves) drawPoolEllipse(ctx, cove, animTime, 24);
  }

  // Track embankment, alternating candy curbs, cream shoulder & asphalt.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  traceClosed(ctx, track.samples);
  ctx.strokeStyle = 'rgba(42, 26, 56, 0.22)';
  ctx.lineWidth = (track.roadHalfWidth + track.curbWidth + 18) * 2;
  ctx.stroke();

  traceClosed(ctx, track.samples);
  ctx.strokeStyle = PALETTE.curbB;
  ctx.lineWidth = (track.roadHalfWidth + track.curbWidth) * 2;
  ctx.stroke();

  ctx.save();
  traceClosed(ctx, track.samples);
  ctx.strokeStyle = PALETTE.curbA;
  ctx.lineWidth = (track.roadHalfWidth + track.curbWidth - 2) * 2;
  ctx.setLineDash([44, 44]);
  ctx.stroke();
  ctx.restore();

  traceClosed(ctx, track.samples);
  ctx.strokeStyle = PALETTE.roadEdge;
  ctx.lineWidth = (track.roadHalfWidth - 2) * 2;
  ctx.stroke();

  traceClosed(ctx, track.samples);
  ctx.strokeStyle = textures.road || PALETTE.roadBase;
  ctx.lineWidth = (track.roadHalfWidth - 10) * 2;
  ctx.stroke();

  traceClosed(ctx, track.samples);
  ctx.strokeStyle = 'rgba(255, 232, 198, 0.12)';
  ctx.lineWidth = 96;
  ctx.stroke();

  ctx.save();
  traceClosed(ctx, track.samples);
  ctx.strokeStyle = 'rgba(255, 245, 222, 0.72)';
  ctx.lineWidth = 6;
  ctx.setLineDash([36, 48]);
  ctx.stroke();
  ctx.restore();

  drawBoardwalkShortcut(ctx, track.lagoonPath, track.shortcutHalfWidth * 2, true);
  drawBoardwalkShortcut(ctx, track.apexPath, track.apexHalfWidth * 2, false);

  // Checkered Finish Line strip.
  const fin = track.finish;
  ctx.save();
  ctx.translate(fin.x, fin.y);
  ctx.rotate(fin.angle);
  const cols = 12;
  const cellW = 18;
  const cellH = ((track.roadHalfWidth - 10) * 2) / cols;
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#FFF8EB' : '#3A2347';
      ctx.fillRect(-cellW + r * cellW, -track.roadHalfWidth + 10 + c * cellH, cellW + 0.5, cellH + 0.5);
    }
  }
  ctx.restore();

  // Staggered starting grid boxes.
  for (const slot of track.gridSlots) {
    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.rotate(slot.angle);
    ctx.strokeStyle = 'rgba(255, 248, 235, 0.90)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(14, -25); ctx.lineTo(30, -25); ctx.lineTo(30, 25); ctx.lineTo(14, 25);
    ctx.stroke();
    ctx.restore();
  }

  // Oil slicks.
  for (const o of track.oilSlicks) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle);
    ctx.fillStyle = 'rgba(20, 10, 30, 0.88)';
    ctx.beginPath(); ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.oilSheenA; ctx.lineWidth = 4; ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.ellipse(-6, -3, o.rx * 0.62, o.ry * 0.52, 0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = PALETTE.oilSheenB;
    ctx.beginPath(); ctx.ellipse(9, 4, o.rx * 0.42, o.ry * 0.34, -0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(-16, -8, 11, 5, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Pulsing chevron boost pads.
  for (const p of track.boostPads) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = '#3A2347';
    ctx.fillRect(-p.length * 0.5 - 4, -p.width * 0.5 - 4, p.length + 8, p.width + 8);
    ctx.fillStyle = '#FFB703';
    ctx.fillRect(-p.length * 0.5, -p.width * 0.5, p.length, p.width);
    for (let i = 0; i < 3; i += 1) {
      const wave = ((animTime * 4 + i * 0.33) % 1);
      const cx = -p.length * 0.34 + i * (p.length * 0.33);
      ctx.strokeStyle = wave > 0.5 ? '#FFFFFF' : '#FF4D6D';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 12, -p.width * 0.33); ctx.lineTo(cx + 12, 0); ctx.lineTo(cx - 12, p.width * 0.33);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Wooden striped jump ramps.
  for (const rm of track.ramps) {
    ctx.save();
    ctx.translate(rm.x, rm.y);
    ctx.rotate(rm.angle);
    ctx.fillStyle = 'rgba(32, 18, 44, 0.35)';
    ctx.fillRect(-rm.length * 0.45, -rm.width * 0.5 + 8, rm.length, rm.width);
    const rg = ctx.createLinearGradient(-rm.length * 0.5, 0, rm.length * 0.5, 0);
    rg.addColorStop(0, '#B36D28');
    rg.addColorStop(1, '#FFD166');
    ctx.fillStyle = rg;
    ctx.fillRect(-rm.length * 0.5, -rm.width * 0.5, rm.length, rm.width);
    ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 4;
    ctx.strokeRect(-rm.length * 0.5, -rm.width * 0.5, rm.length, rm.width);
    ctx.fillStyle = '#3EE8FF';
    ctx.beginPath();
    ctx.moveTo(rm.length * 0.32, 0); ctx.lineTo(-rm.length * 0.08, -rm.width * 0.32); ctx.lineTo(-rm.length * 0.08, rm.width * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FF4D6D';
    ctx.fillRect(rm.length * 0.36, -rm.width * 0.5, 10, rm.width);
    ctx.restore();
  }

  for (let i = 0; i < skids.length; i += 1) {
    const sk = skids[i];
    ctx.save();
    ctx.translate(sk.x, sk.y);
    ctx.rotate(sk.angle);
    ctx.fillStyle = `rgba(34, 18, 38, ${sk.alpha})`;
    ctx.fillRect(-9, -3.5, 18, 7);
    ctx.restore();
  }

  drawPaintedShortcutHint(ctx, track.pointOnSpline(0.285), 'SHORTCUT', -0.45);
  // Placed cleanly south of the chevron boost pad (u=0.964, offset=-58) so zero overlap occurs.
  drawPaintedShortcutHint(ctx, track.pointOnSpline(0.949), 'CUT', -0.54);
  ctx.restore();
}

export function drawFinishGantry(ctx, track, proj, state) {
  const f = track.finish;
  const half = track.roadHalfWidth + 32;
  const leftBase = proj.project(f.x - f.nx * half, f.y - f.ny * half, 0);
  const rightBase = proj.project(f.x + f.nx * half, f.y + f.ny * half, 0);
  const leftTop = proj.project(f.x - f.nx * half, f.y - f.ny * half, 138);
  const rightTop = proj.project(f.x + f.nx * half, f.y + f.ny * half, 138);
  const s = proj.zoom;

  for (const [b, t] of [[leftBase, leftTop], [rightBase, rightTop]]) {
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath(); ctx.ellipse(b.x + 8 * s, b.y + 6 * s, 22 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFF8EB';
    ctx.strokeStyle = '#3A2347';
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.beginPath();
    ctx.moveTo(b.x - 14 * s, b.y); ctx.lineTo(b.x + 14 * s, b.y); ctx.lineTo(t.x + 12 * s, t.y); ctx.lineTo(t.x - 12 * s, t.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF4D6D';
    for (let k = 0; k < 4; k += 1) {
      const y0 = b.y + (t.y - b.y) * (k * 0.24 + 0.06);
      const y1 = b.y + (t.y - b.y) * (k * 0.24 + 0.16);
      ctx.fillRect(b.x - 12 * s, y1, 24 * s, y0 - y1);
    }
    ctx.fillStyle = '#FFB703';
    ctx.beginPath(); ctx.arc(t.x, t.y - 6 * s, 12 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  ctx.save();
  ctx.strokeStyle = '#3A2347';
  ctx.lineWidth = 42 * s;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(leftTop.x, leftTop.y + 8 * s); ctx.lineTo(rightTop.x, rightTop.y + 8 * s); ctx.stroke();
  ctx.strokeStyle = '#FFF8EB';
  ctx.lineWidth = 35 * s;
  ctx.beginPath(); ctx.moveTo(leftTop.x, leftTop.y + 8 * s); ctx.lineTo(rightTop.x, rightTop.y + 8 * s); ctx.stroke();

  const midX = (leftTop.x + rightTop.x) * 0.5;
  const midY = (leftTop.y + rightTop.y) * 0.5 + 8 * s;
  let ang = Math.atan2(rightTop.y - leftTop.y, rightTop.x - leftTop.x);
  if (Math.abs(ang) > Math.PI * 0.5) ang += Math.PI;
  ctx.translate(midX, midY);
  ctx.rotate(ang);
  for (const i of [-3, 3]) {
    ctx.fillStyle = '#3A2347';
    ctx.fillRect(i * 34 * s - 12 * s, -12 * s, 12 * s, 12 * s);
    ctx.fillRect(i * 34 * s, 0, 12 * s, 12 * s);
  }
  ctx.fillStyle = '#FF4D6D';
  ctx.font = `900 ${Math.max(12, 24 * s)}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', 0, -1 * s);

  const lit = state.screen === 'countdown' ? Math.max(0, 4 - Math.ceil(state.countdown)) : 3;
  const lightCols = ['#FF4D6D', '#FFD166', '#2EC4B6'];
  for (let i = 0; i < 3; i += 1) {
    const lx = (i - 1) * 34 * s;
    ctx.fillStyle = '#3A2347';
    ctx.beginPath(); ctx.arc(lx, 26 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < lit ? lightCols[i] : '#63536E';
    ctx.beginPath(); ctx.arc(lx, 26 * s, 6.8 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawProp(ctx, prop, proj, animTime, width, height) {
  const base = proj.project(prop.x, prop.y, 0);
  const s = proj.zoom * (prop.scale || 1);
  if (base.x < -220 || base.x > width + 220 || base.y < -220 || base.y > height + 220) return;

  if (prop.kind === 'tree') {
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath(); ctx.ellipse(base.x + 8 * s, base.y + 4 * s, 26 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9C623E';
    ctx.fillRect(base.x - 6 * s, base.y - 24 * s, 12 * s, 26 * s);
    const canopy = proj.project(prop.x, prop.y, 44 * (prop.scale || 1));
    ctx.fillStyle = shadeColor(prop.color, -18);
    ctx.strokeStyle = '#3A2347'; ctx.lineWidth = Math.max(1.4, 2.2 * s);
    ctx.beginPath(); ctx.arc(canopy.x, canopy.y + 4 * s, 28 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = prop.color;
    ctx.beginPath(); ctx.arc(canopy.x - 2 * s, canopy.y - 3 * s, 24 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,235,0.34)';
    ctx.beginPath(); ctx.arc(canopy.x - 9 * s, canopy.y - 10 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
  } else if (prop.kind === 'bush') {
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath(); ctx.ellipse(base.x + 5 * s, base.y + 3 * s, 22 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#52B788';
    ctx.strokeStyle = '#3A2347'; ctx.lineWidth = Math.max(1.2, 2 * s);
    ctx.beginPath(); ctx.arc(base.x, base.y - 10 * s, 18 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = prop.altColor || '#FF4D6D';
    ctx.beginPath(); ctx.arc(base.x - 6 * s, base.y - 14 * s, 4 * s, 0, Math.PI * 2); ctx.arc(base.x + 7 * s, base.y - 8 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
  } else if (prop.kind === 'umbrella') {
    // Striped beach towel tucked beneath the umbrella!
    if (prop.towel) {
      ctx.save();
      ctx.translate(base.x + 22 * s, base.y + 10 * s);
      ctx.rotate(0.28);
      ctx.fillStyle = '#FFF8EB';
      ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 1.6 * s;
      ctx.fillRect(-18 * s, -9 * s, 36 * s, 18 * s);
      ctx.strokeRect(-18 * s, -9 * s, 36 * s, 18 * s);
      ctx.fillStyle = prop.color;
      for (let i = -12; i <= 12; i += 10) ctx.fillRect((i - 2) * s, -9 * s, 5 * s, 18 * s);
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath(); ctx.ellipse(base.x + 10 * s, base.y + 5 * s, 32 * s, 18 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFF3E4'; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(base.x, base.y - 34 * s); ctx.stroke();
    const top = proj.project(prop.x, prop.y, 38 * (prop.scale || 1));
    ctx.strokeStyle = '#3A2347'; ctx.lineWidth = Math.max(1.4, 2.2 * s);
    for (let i = 0; i < 8; i += 1) {
      const a0 = (i / 8) * Math.PI * 2;
      const a1 = ((i + 1) / 8) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? prop.color : '#FFF8EB';
      ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.arc(top.x, top.y, 32 * s, a0, a1); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(top.x, top.y, 4.5 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop.kind === 'palm') {
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath(); ctx.ellipse(base.x + 14 * s, base.y + 6 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#B36D28'; ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.quadraticCurveTo(base.x - 10 * s, base.y - 26 * s, base.x + 4 * s, base.y - 54 * s); ctx.stroke();
    const topX = base.x + 4 * s;
    const topY = base.y - 54 * s;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + Math.sin(animTime * 2 + prop.x) * 0.08;
      ctx.fillStyle = i % 2 === 0 ? '#52B788' : '#74C69D';
      ctx.beginPath(); ctx.ellipse(topX + Math.cos(a) * 18 * s, topY + Math.sin(a) * 10 * s, 20 * s, 7 * s, a, 0, Math.PI * 2); ctx.fill();
    }
  } else if (prop.kind === 'candyPost') {
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath(); ctx.ellipse(base.x + 4 * s, base.y + 3 * s, 12 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFF8EB'; ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 2 * s;
    ctx.fillRect(base.x - 5 * s, base.y - 38 * s, 10 * s, 38 * s);
    ctx.strokeRect(base.x - 5 * s, base.y - 38 * s, 10 * s, 38 * s);
    ctx.fillStyle = prop.altColor || '#FF4D6D';
    ctx.beginPath(); ctx.arc(base.x, base.y - 44 * s, 13 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF8EB';
    ctx.beginPath(); ctx.arc(base.x - 4 * s, base.y - 48 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
  } else if (prop.kind === 'bunting') {
    drawBuntingString(ctx, base.x, base.y, s, animTime, prop.color || '#FF4D6D');
  } else if (prop.kind === 'grandstand') {
    drawGrandstand(ctx, base.x, base.y, proj.zoom, animTime, prop.color);
  } else if (prop.kind === 'windmill') {
    drawWindmill(ctx, base.x, base.y, s, animTime, prop.color);
  } else if (prop.kind === 'ferrisWheel') {
    drawFerrisWheel(ctx, base.x, base.y, s, animTime);
  } else if (prop.kind === 'lighthouse') {
    drawLighthouse(ctx, base.x, base.y, s, animTime);
  } else if (prop.kind === 'balloon') {
    drawHotAirBalloon(ctx, base, proj.project(prop.x, prop.y, prop.height + Math.sin(animTime * 1.4 + prop.phase) * 16), proj.zoom, prop);
  }
}

function drawBuntingString(ctx, bx, by, s, animTime, accentCol) {
  const half = 54 * s;
  const h = 44 * s;
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath(); ctx.ellipse(-half, 4 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2); ctx.ellipse(half, 4 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFF8EB'; ctx.strokeStyle = '#3A2347'; ctx.lineWidth = Math.max(1.4, 2 * s);
  for (const px of [-half, half]) {
    ctx.fillRect(px - 3.5 * s, -h, 7 * s, h);
    ctx.strokeRect(px - 3.5 * s, -h, 7 * s, h);
    ctx.fillStyle = accentCol;
    ctx.beginPath(); ctx.arc(px, -h - 3 * s, 5 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF8EB';
  }
  const sway = Math.sin(animTime * 3.2 + bx * 0.05) * 3 * s;
  ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(-half, -h + 4 * s);
  ctx.quadraticCurveTo(0, -h + 24 * s + sway, half, -h + 4 * s);
  ctx.stroke();
  const cols = ['#FF4D6D', '#FFD166', '#2EC4B6', '#8E54E9', '#FF9F1C'];
  for (let i = 0; i < 7; i += 1) {
    const t = (i + 0.5) / 7;
    const fx = -half + t * half * 2;
    const fy = (1 - t) * (1 - t) * (-h + 4 * s) + 2 * (1 - t) * t * (-h + 24 * s + sway) + t * t * (-h + 4 * s);
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.moveTo(fx - 6.5 * s, fy);
    ctx.lineTo(fx + 6.5 * s, fy);
    ctx.lineTo(fx, fy + 14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawGrandstand(ctx, bx, by, sz, animTime, color) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = PALETTE.shadow;
  roundRect(ctx, -78 * sz, -24 * sz, 160 * sz, 56 * sz, 10 * sz);
  ctx.fill();
  ctx.fillStyle = '#D7C4A8';
  ctx.strokeStyle = '#3A2347'; ctx.lineWidth = Math.max(1.6, 2.2 * sz);
  roundRect(ctx, -74 * sz, -26 * sz, 148 * sz, 34 * sz, 6 * sz);
  ctx.fill(); ctx.stroke();
  ctx.lineWidth = Math.max(2, 2.8 * sz);
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? color : '#FFF8EB';
    ctx.fillRect((-72 + i * 24) * sz, -62 * sz, 24 * sz, 38 * sz);
    ctx.strokeRect((-72 + i * 24) * sz, -62 * sz, 24 * sz, 38 * sz);
  }
  // Tiny fluttering pennant flags atop roof corners.
  for (const fx of [-66, 66]) {
    ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 2 * sz;
    ctx.beginPath(); ctx.moveTo(fx * sz, -62 * sz); ctx.lineTo(fx * sz, -78 * sz); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.moveTo(fx * sz, -78 * sz); ctx.lineTo((fx + 14) * sz, (-74 + Math.sin(animTime * 6 + fx) * 2) * sz); ctx.lineTo(fx * sz, -69 * sz);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  for (let i = 0; i < 10; i += 1) {
    const cx = (-60 + i * 13) * sz;
    const bounce = Math.abs(Math.sin(animTime * 6 + i * 0.9)) * 4 * sz;
    ctx.fillStyle = ['#FFD166', '#FF4D6D', '#2EC4B6', '#8E54E9', '#FFF8EB'][i % 5];
    ctx.beginPath(); ctx.arc(cx, (-14 - bounce) * sz, 5.5 * sz, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawWindmill(ctx, bx, by, sz, animTime, color) {
  ctx.fillStyle = '#FFF8EB';
  ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 2.5 * sz;
  ctx.beginPath();
  ctx.moveTo(bx - 24 * sz, by); ctx.lineTo(bx + 24 * sz, by); ctx.lineTo(bx + 14 * sz, by - 84 * sz); ctx.lineTo(bx - 14 * sz, by - 84 * sz);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.translate(bx, by - 78 * sz);
  ctx.rotate(animTime * 0.9);
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = i % 2 === 0 ? color : '#FFD166';
    roundRect(ctx, 6 * sz, -7 * sz, 48 * sz, 14 * sz, 5 * sz);
    ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#3A2347';
  ctx.beginPath(); ctx.arc(0, 0, 8 * sz, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFerrisWheel(ctx, bx, by, s, animTime) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath(); ctx.ellipse(4 * s, 6 * s, 46 * s, 14 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Sturdy A-frame legs.
  ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-28 * s, 0); ctx.lineTo(0, -64 * s); ctx.lineTo(28 * s, 0); ctx.stroke();
  ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(-28 * s, 0); ctx.lineTo(0, -64 * s); ctx.lineTo(28 * s, 0); ctx.stroke();
  // Rotating spoked candy wheel & upright pastel gondolas.
  ctx.translate(0, -64 * s);
  const rad = 46 * s;
  ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 7 * s;
  ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#FFF8EB'; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
  const cols = ['#FF4D6D', '#2EC4B6', '#FFD166', '#8E54E9'];
  for (let i = 0; i < 8; i += 1) {
    const a = animTime * 0.55 + (i * Math.PI) / 4;
    const gx = Math.cos(a) * rad;
    const gy = Math.sin(a) * rad;
    ctx.strokeStyle = 'rgba(58, 35, 71, 0.45)'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(gx, gy); ctx.stroke();
    ctx.fillStyle = cols[i % 4]; ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 1.6 * s;
    roundRect(ctx, gx - 6.5 * s, gy - 2 * s, 13 * s, 11 * s, 4 * s);
    ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#FF4D6D'; ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.arc(0, 0, 7 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawLighthouse(ctx, bx, by, s, animTime) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath(); ctx.ellipse(8 * s, 5 * s, 32 * s, 14 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Rocky coastal mound base.
  ctx.fillStyle = '#8C9BA5'; ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.ellipse(0, 0, 28 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Tapered cream tower with bold coral candy stripes.
  ctx.fillStyle = '#FFF8EB';
  ctx.beginPath();
  ctx.moveTo(-19 * s, -4 * s); ctx.lineTo(19 * s, -4 * s); ctx.lineTo(11 * s, -74 * s); ctx.lineTo(-11 * s, -74 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FF4D6D';
  for (const [y0, y1, w0, w1] of [[-18, -32, 17, 15], [-46, -60, 14, 12.5]]) {
    ctx.beginPath();
    ctx.moveTo(-w0 * s, y0 * s); ctx.lineTo(w0 * s, y0 * s); ctx.lineTo(w1 * s, y1 * s); ctx.lineTo(-w1 * s, y1 * s);
    ctx.closePath(); ctx.fill();
  }
  // Sweeping soft beacon beam from lantern gallery.
  const beamAng = Math.sin(animTime * 1.1) * 0.4;
  ctx.save();
  ctx.translate(0, -82 * s);
  ctx.rotate(beamAng);
  ctx.fillStyle = 'rgba(255, 240, 150, 0.34)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(80 * s, -16 * s); ctx.lineTo(80 * s, 16 * s); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Gallery balcony, glowing lantern room & red dome cap.
  ctx.fillStyle = '#3A2347';
  ctx.fillRect(-15 * s, -76 * s, 30 * s, 5 * s);
  ctx.fillStyle = '#FFE066';
  ctx.fillRect(-9 * s, -88 * s, 18 * s, 12 * s);
  ctx.strokeRect(-9 * s, -88 * s, 18 * s, 12 * s);
  ctx.fillStyle = '#FF4D6D';
  ctx.beginPath(); ctx.arc(0, -88 * s, 11 * s, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawHotAirBalloon(ctx, base, top, sz, prop) {
  ctx.fillStyle = 'rgba(42,26,56,0.16)';
  ctx.beginPath(); ctx.ellipse(base.x, base.y, 24 * sz, 12 * sz, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6B4E3D'; ctx.lineWidth = 1.6 * sz;
  ctx.beginPath();
  ctx.moveTo(top.x - 10 * sz, top.y + 18 * sz); ctx.lineTo(top.x - 7 * sz, top.y + 34 * sz);
  ctx.moveTo(top.x + 10 * sz, top.y + 18 * sz); ctx.lineTo(top.x + 7 * sz, top.y + 34 * sz);
  ctx.stroke();
  ctx.fillStyle = '#B36D28'; ctx.strokeStyle = '#3A2347'; ctx.lineWidth = 1.8 * sz;
  roundRect(ctx, top.x - 10 * sz, top.y + 32 * sz, 20 * sz, 14 * sz, 3 * sz);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = prop.color; ctx.lineWidth = Math.max(1.8, 2.5 * sz);
  ctx.beginPath(); ctx.arc(top.x, top.y - 6 * sz, 34 * sz, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = prop.altColor;
  ctx.beginPath(); ctx.ellipse(top.x, top.y - 6 * sz, 14 * sz, 33 * sz, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}
