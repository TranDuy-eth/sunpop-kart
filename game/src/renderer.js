/**
 * Angled 2.5D Canvas2D cartoon world renderer: tilted rotating chase camera, textured surfaces,
 * extruded candy curbs, boardwalk shortcuts, ramps, oil slicks, boost pads, floating item cubes,
 * stacked-layer procedural rotating kart sprites, scenic props, particles, and finish podium.
 */
import { CAMERA, DRIFT, ITEMS, PALETTE } from './config.js';
import { createWorldTextures } from './textures.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const textures = createWorldTextures(ctx);
  let width = 768;
  let height = 480;
  let dpr = 1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(320, Math.round(rect.width || window.innerWidth));
    height = Math.max(240, Math.round(rect.height || window.innerHeight));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height, dpr };
  }

  function makeProjector(cam, cx, cy) {
    const rot = -(cam.angle + Math.PI / 2);
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const zoom = cam.zoom;
    const tilt = CAMERA.tiltY;
    const ext = CAMERA.extrude;
    return {
      rot,
      zoom,
      tilt,
      ext,
      cosR,
      sinR,
      cx,
      cy,
      project(wx, wy, wz = 0) {
        const dx = wx - cam.x;
        const dy = wy - cam.y;
        const rx = dx * cosR - dy * sinR;
        const ry = dx * sinR + dy * cosR;
        return { x: cx + rx * zoom, y: cy + ry * zoom * tilt - wz * zoom * ext, depth: ry };
      },
      worldToScreenAngle(a) {
        return a + rot;
      },
    };
  }

  function drawSkyBackdrop(w, h, animTime) {
    const skyH = Math.round(h * 0.16);
    const grad = ctx.createLinearGradient(0, 0, 0, skyH + 30);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.6, '#C4EFFD');
    grad.addColorStop(1, 'rgba(255, 238, 200, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, skyH + 30);

    // Soft puffy candy horizon clouds floating in the top sky.
    ctx.fillStyle = 'rgba(255, 252, 244, 0.90)';
    for (let i = 0; i < 6; i += 1) {
      const cx = ((i * w * 0.21 + animTime * 7) % (w + 220)) - 110;
      const cy = 20 + (i % 2) * 14;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy - 6, 22, 0, Math.PI * 2);
      ctx.arc(cx + 38, cy, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft aerial haze blending world top edge gently into the sunlit sky (no hard line!).
    const haze = ctx.createLinearGradient(0, skyH - 18, 0, skyH + 56);
    haze.addColorStop(0, 'rgba(255, 241, 209, 0.85)');
    haze.addColorStop(0.45, 'rgba(255, 241, 209, 0.36)');
    haze.addColorStop(1, 'rgba(255, 241, 209, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, skyH - 18, w, 74);

    // Distant rolling pastel meadow hills softly peeking behind the horizon.
    ctx.fillStyle = 'rgba(130, 214, 148, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, skyH + 4);
    for (let x = 0; x <= w; x += 28) {
      const y = skyH - 4 + Math.sin(x * 0.011 + 0.7) * 9 + Math.cos(x * 0.023) * 4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, skyH + 18);
    ctx.lineTo(0, skyH + 18);
    ctx.closePath();
    ctx.fill();
  }

  function traceClosedSamples(samples, offset = 0) {
    ctx.beginPath();
    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i];
      const px = s.x + s.nx * offset;
      const py = s.y + s.ny * offset;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function traceOpenPath(pts) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 1) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
  }

  function drawGroundPlane(state, proj) {
    const { track, animTime, skids } = state;
    ctx.save();
    ctx.translate(proj.cx, proj.cy);
    ctx.scale(proj.zoom, proj.zoom * proj.tilt);
    ctx.rotate(proj.rot);
    ctx.translate(-state.camera.x, -state.camera.y);

    // Textured mint-sage meadow base covering visible world.
    ctx.fillStyle = textures.grass || PALETTE.grassBase;
    ctx.fillRect(-3200, -3000, 6400, 6000);

    // Caramel sandbars around curves and lagoon shore.
    for (const z of track.sandZones) {
      ctx.save();
      ctx.translate(z.x, z.y);
      ctx.rotate(z.rot);
      ctx.fillStyle = PALETTE.sandShade;
      ctx.beginPath();
      ctx.ellipse(0, 8, z.rx + 18, z.ry + 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = textures.sand || PALETTE.sandBase;
      ctx.beginPath();
      ctx.ellipse(0, 0, z.rx, z.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Blueberry Lagoon with foaming shoreline and animated wave highlights.
    const lp = track.lagoonPool;
    ctx.save();
    ctx.translate(lp.x, lp.y);
    ctx.rotate(lp.rot);
    ctx.fillStyle = '#FFE8B8';
    ctx.beginPath();
    ctx.ellipse(0, 0, lp.rx + 28, lp.ry + 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.waterShallow;
    ctx.beginPath();
    ctx.ellipse(0, 0, lp.rx, lp.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.waterDeep;
    ctx.beginPath();
    ctx.ellipse(0, 6, lp.rx * 0.84, lp.ry * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.waterFoam;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.65;
    for (let i = -3; i <= 3; i += 1) {
      const wy = i * 44;
      const wx = Math.sin(animTime * 2.2 + i * 1.4) * 28;
      ctx.beginPath();
      ctx.moveTo(wx - 110, wy);
      ctx.quadraticCurveTo(wx, wy - 12, wx + 110, wy);
      ctx.stroke();
    }
    ctx.restore();

    // Main track outer soft drop embankment & candy rumble curbs.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    traceClosedSamples(track.samples);
    ctx.strokeStyle = 'rgba(42, 26, 56, 0.22)';
    ctx.lineWidth = (track.roadHalfWidth + track.curbWidth + 18) * 2;
    ctx.stroke();

    traceClosedSamples(track.samples);
    ctx.strokeStyle = PALETTE.curbB;
    ctx.lineWidth = (track.roadHalfWidth + track.curbWidth) * 2;
    ctx.stroke();

    // Alternating coral candy curb stripes along outer and inner track rims.
    ctx.save();
    traceClosedSamples(track.samples);
    ctx.strokeStyle = PALETTE.curbA;
    ctx.lineWidth = (track.roadHalfWidth + track.curbWidth - 2) * 2;
    ctx.setLineDash([44, 44]);
    ctx.stroke();
    ctx.restore();

    // Cream crisp edge shoulder inside curbs.
    traceClosedSamples(track.samples);
    ctx.strokeStyle = PALETTE.roadEdge;
    ctx.lineWidth = (track.roadHalfWidth - 2) * 2;
    ctx.stroke();

    // Warm plum-espresso asphalt track surface.
    traceClosedSamples(track.samples);
    ctx.strokeStyle = textures.road || PALETTE.roadBase;
    ctx.lineWidth = (track.roadHalfWidth - 10) * 2;
    ctx.stroke();

    // Subtle sunlit inner racing groove & butter-cream centerline dashes.
    traceClosedSamples(track.samples);
    ctx.strokeStyle = 'rgba(255, 232, 198, 0.12)';
    ctx.lineWidth = 96;
    ctx.stroke();

    ctx.save();
    traceClosedSamples(track.samples);
    ctx.strokeStyle = 'rgba(255, 245, 222, 0.72)';
    ctx.lineWidth = 6;
    ctx.setLineDash([36, 48]);
    ctx.stroke();
    ctx.restore();

    // Draw both Honeycomb Boardwalk shortcuts (Lagoon Bridge + Citrus Apex Cut).
    drawBoardwalkShortcut(track.lagoonPath, track.shortcutHalfWidth * 2, true);
    drawBoardwalkShortcut(track.apexPath, track.apexHalfWidth * 2, false);

    // Checkered Start / Finish Line strip painted across the road.
    const fin = track.finish;
    ctx.save();
    ctx.translate(fin.x, fin.y);
    ctx.rotate(fin.angle);
    const cols = 12;
    const rows = 2;
    const cellW = 18;
    const cellH = ((track.roadHalfWidth - 10) * 2) / cols;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#FFF8EB' : '#3A2347';
        ctx.fillRect(-rows * cellW * 0.5 + r * cellW, -track.roadHalfWidth + 10 + c * cellH, cellW + 0.5, cellH + 0.5);
      }
    }
    ctx.restore();

    // Staggered starting grid boxes painted clearly behind the finish line.
    for (let i = 0; i < track.gridSlots.length; i += 1) {
      const slot = track.gridSlots[i];
      ctx.save();
      ctx.translate(slot.x, slot.y);
      ctx.rotate(slot.angle);
      ctx.strokeStyle = 'rgba(255, 248, 235, 0.90)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(14, -25);
      ctx.lineTo(30, -25);
      ctx.lineTo(30, 25);
      ctx.lineTo(14, 25);
      ctx.stroke();
      ctx.restore();
    }

    // Oil slicks with shimmering iridescent rainbow sheen.
    for (const o of track.oilSlicks) {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.angle);
      ctx.fillStyle = 'rgba(20, 10, 30, 0.88)';
      ctx.beginPath();
      ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.oilSheenA;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(-6, -3, o.rx * 0.62, o.ry * 0.52, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.oilSheenB;
      ctx.beginPath();
      ctx.ellipse(9, 4, o.rx * 0.42, o.ry * 0.34, -0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-16, -8, 11, 5, -0.2, 0, Math.PI * 2);
      ctx.fill();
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
        ctx.moveTo(cx - 12, -p.width * 0.33);
        ctx.lineTo(cx + 12, 0);
        ctx.lineTo(cx - 12, p.width * 0.33);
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
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = 4;
      ctx.strokeRect(-rm.length * 0.5, -rm.width * 0.5, rm.length, rm.width);
      ctx.fillStyle = '#3EE8FF';
      ctx.beginPath();
      ctx.moveTo(rm.length * 0.32, 0);
      ctx.lineTo(-rm.length * 0.08, -rm.width * 0.32);
      ctx.lineTo(-rm.length * 0.08, rm.width * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FF4D6D';
      ctx.fillRect(rm.length * 0.36, -rm.width * 0.5, 10, rm.width);
      ctx.restore();
    }

    // Persistent rubber drift tire skid marks!
    for (let i = 0; i < skids.length; i += 1) {
      const sk = skids[i];
      ctx.save();
      ctx.translate(sk.x, sk.y);
      ctx.rotate(sk.angle);
      ctx.fillStyle = `rgba(34, 18, 38, ${sk.alpha})`;
      ctx.fillRect(-9, -3.5, 18, 7);
      ctx.restore();
    }

    // Draw sky backdrop FIRST? No, keep after world for aerial haze, clipping particles in menu/podium.
    drawPaintedShortcutHint(track.pointOnSpline(0.285), 'SHORTCUT', -0.45);
    drawPaintedShortcutHint(track.pointOnSpline(0.952), 'CUT', -0.58);

    ctx.restore();
  }

  function drawBoardwalkShortcut(pts, widthPx, overWater) {
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    if (overWater) {
      // Water drop shadow beneath wooden bridge deck.
      traceOpenPath(pts);
      ctx.strokeStyle = 'rgba(12, 68, 92, 0.45)';
      ctx.lineWidth = widthPx + 24;
      ctx.stroke();
    }
    // Outer honey rails.
    traceOpenPath(pts);
    ctx.strokeStyle = PALETTE.boardwalkDark;
    ctx.lineWidth = widthPx + 14;
    ctx.stroke();
    // Main warm wood deck.
    traceOpenPath(pts);
    ctx.strokeStyle = PALETTE.boardwalk;
    ctx.lineWidth = widthPx;
    ctx.stroke();
    // Plank cross seams.
    ctx.strokeStyle = PALETTE.boardwalkHi;
    ctx.lineWidth = widthPx - 14;
    ctx.setLineDash([16, 12]);
    traceOpenPath(pts);
    ctx.stroke();
    ctx.setLineDash([]);
    // Center cream dashed chevron guide showing the secret path!
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.85)';
    ctx.lineWidth = 6;
    ctx.setLineDash([22, 22]);
    traceOpenPath(pts);
    ctx.stroke();
    ctx.restore();
  }

  function drawPaintedShortcutHint(sample, label, offsetBias) {
    ctx.save();
    ctx.translate(sample.x + sample.nx * (offsetBias * 110), sample.y + sample.ny * (offsetBias * 110));
    ctx.rotate(sample.angle + Math.PI / 2);
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 224, 102, 0.85)';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  function drawKartSprite(k, proj, animTime, groundZ = 0) {
    const base = proj.project(k.x, k.y, groundZ);
    const body = proj.project(k.x, k.y, k.z + Math.sin(k.hopBounce * 24) * 5);
    const s = proj.zoom;
    const screenAngle = proj.worldToScreenAngle(k.angle + k.spinAngleOffset);
    const r = k.racer;

    // Detached contact shadow on groundZ (lands cleanly on podium top step when on podium!).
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

    // Subtle glowing speed aura behind boosting kart.
    if (k.boostTimer > 0) {
      ctx.save();
      ctx.translate(body.x, body.y);
      ctx.rotate(screenAngle);
      const aura = ctx.createRadialGradient(-24 * s, 0, 2 * s, -28 * s, 0, 44 * s);
      aura.addColorStop(0, 'rgba(255, 240, 150, 0.95)');
      aura.addColorStop(0.5, 'rgba(255, 120, 40, 0.45)');
      aura.addColorStop(1, 'rgba(255, 77, 109, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(-26 * s, 0, 46 * s, 26 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Active stacked 2.5D kart body layers (extruded upward for toybox volume!).
    const kartScale = s * 1.12 * (1 + k.z * 0.0022);
    const wheelOffsets = [
      { x: 14, y: -17, front: true },
      { x: 14, y: 17, front: true },
      { x: -14, y: -18, front: false },
      { x: -14, y: 18, front: false },
    ];

    // Layer 0: rubber tires + rims.
    ctx.save();
    ctx.translate(body.x, body.y - 4 * kartScale);
    ctx.rotate(screenAngle);
    for (const w of wheelOffsets) {
      ctx.save();
      ctx.translate(w.x * kartScale, w.y * kartScale);
      if (w.front) ctx.rotate(k.steerVisual * 0.36);
      ctx.fillStyle = '#241B2E';
      roundRect(-9 * kartScale, -5.5 * kartScale, 18 * kartScale, 11 * kartScale, 4 * kartScale);
      ctx.fill();
      ctx.fillStyle = r.trim;
      ctx.fillRect(-3.5 * kartScale, -3.5 * kartScale, 7 * kartScale, 7 * kartScale);
      ctx.restore();
    }
    // Lower dark bumper skirt.
    ctx.fillStyle = '#301E3B';
    roundRect(-26 * kartScale, -16 * kartScale, 54 * kartScale, 32 * kartScale, 12 * kartScale);
    ctx.fill();
    ctx.restore();

    // Twin chrome exhaust pipes + animated flames.
    ctx.save();
    ctx.translate(body.x, body.y - 9 * kartScale);
    ctx.rotate(screenAngle);
    for (const side of [-8, 8]) {
      ctx.fillStyle = '#6C6478';
      roundRect(-30 * kartScale, (side - 3.5) * kartScale, 12 * kartScale, 7 * kartScale, 2.5 * kartScale);
      ctx.fill();
      if (k.boostTimer > 0 || k.drifting) {
        const fLen = (k.boostTimer > 0 ? 28 : 13 + k.driftTier * 5) + Math.sin(animTime * 40 + side) * 5;
        ctx.fillStyle = k.boostTimer > 0 ? '#FF9F1C' : DRIFT.tierColors[k.driftTier];
        ctx.beginPath();
        ctx.moveTo(-29 * kartScale, (side - 5) * kartScale);
        ctx.lineTo((-29 - fLen) * kartScale, side * kartScale);
        ctx.lineTo(-29 * kartScale, (side + 5) * kartScale);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFF9C4';
        ctx.beginPath();
        ctx.moveTo(-29 * kartScale, (side - 2.5) * kartScale);
        ctx.lineTo((-29 - fLen * 0.55) * kartScale, side * kartScale);
        ctx.lineTo(-29 * kartScale, (side + 2.5) * kartScale);
        ctx.closePath();
        ctx.fill();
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
      roundRect(-24 * kartScale * layer.shrink, -16.5 * kartScale * layer.shrink, 50 * kartScale * layer.shrink, 33 * kartScale * layer.shrink, 12 * kartScale);
      ctx.fill();
      if (layer.z === 13) {
        ctx.stroke();
        // Cream racing stripe along nose.
        ctx.fillStyle = r.trim;
        ctx.fillRect(-16 * kartScale, -4.5 * kartScale, 39 * kartScale, 9 * kartScale);
        // Gloss nose highlight.
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.ellipse(15 * kartScale, -6 * kartScale, 8 * kartScale, 3.2 * kartScale, -0.2, 0, Math.PI * 2);
        ctx.fill();
        // Number medallion on nose hood.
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
    roundRect(-26 * kartScale, -16.5 * kartScale, 9.5 * kartScale, 33 * kartScale, 3.5 * kartScale);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Driver torso & oversized glossy cartoon helmet with distinct silhouette accessory!
    const bob = Math.sin(animTime * 11 + k.index) * 1.4 * kartScale;
    ctx.save();
    ctx.translate(body.x, body.y - 24 * kartScale + bob);
    ctx.rotate(screenAngle);
    // Helmet dome.
    ctx.fillStyle = r.helmet;
    ctx.strokeStyle = '#3A2347';
    ctx.lineWidth = Math.max(1.6, 2.4 * kartScale);
    ctx.beginPath();
    ctx.arc(-2 * kartScale, 0, 12.2 * kartScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Accent center stripe on helmet.
    ctx.fillStyle = r.color;
    ctx.fillRect(-13 * kartScale, -2.5 * kartScale, 20 * kartScale, 5 * kartScale);
    // Tinted visor facing forward.
    ctx.fillStyle = r.visor;
    ctx.beginPath();
    ctx.ellipse(5 * kartScale, 0, 5.5 * kartScale, 8 * kartScale, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gloss sky highlight on helmet.
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.ellipse(-4 * kartScale, -5 * kartScale, 5 * kartScale, 2.6 * kartScale, -0.35, 0, Math.PI * 2);
    ctx.fill();
    // Unique silhouette accessory so all 7 racers read instantly!
    ctx.fillStyle = r.color;
    if (r.ear === 'bunny') {
      ctx.beginPath(); ctx.ellipse(-9 * kartScale, -6 * kartScale, 7 * kartScale, 3 * kartScale, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-9 * kartScale, 6 * kartScale, 7 * kartScale, 3 * kartScale, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (r.ear === 'cat') {
      for (const sd of [-7, 7]) {
        ctx.beginPath(); ctx.moveTo(-2 * kartScale, sd * kartScale); ctx.lineTo(-10 * kartScale, (sd * 1.45) * kartScale); ctx.lineTo(-9 * kartScale, (sd * 0.5) * kartScale); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (r.ear === 'fin') {
      ctx.beginPath(); ctx.moveTo(2 * kartScale, 0); ctx.lineTo(-15 * kartScale, -5 * kartScale); ctx.lineTo(-15 * kartScale, 5 * kartScale); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (r.ear === 'crown') {
      ctx.fillStyle = '#FFD166';
      ctx.beginPath(); ctx.arc(-4 * kartScale, 0, 4.5 * kartScale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (r.ear === 'leaf') {
      ctx.fillStyle = '#2D6A4F';
      ctx.beginPath(); ctx.ellipse(-10 * kartScale, 2 * kartScale, 6 * kartScale, 3 * kartScale, 0.6, 0, Math.PI * 2); ctx.fill();
    } else if (r.ear === 'wings') {
      for (const sd of [-12, 12]) {
        ctx.fillStyle = '#FFF8EB';
        ctx.beginPath(); ctx.ellipse(-5 * kartScale, sd * kartScale, 6 * kartScale, 3.2 * kartScale, sd > 0 ? 0.4 : -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();

    // Active Drift Spark Fan arcing brightly out of rear tires!
    if (k.drifting && k.z < 12) {
      const col = DRIFT.tierColors[k.driftTier] || '#FFF6E8';
      ctx.save();
      ctx.translate(body.x, body.y - 6 * kartScale);
      ctx.rotate(screenAngle);
      for (const side of [-17, 17]) {
        for (let sp = 0; sp < 4; sp += 1) {
          const ang = Math.PI + (sp - 1.5) * 0.34 + Math.sin(animTime * 35 + sp) * 0.14;
          const len = (14 + k.driftTier * 11 + (sp % 2) * 8) * kartScale;
          ctx.strokeStyle = sp % 2 === 0 ? '#FFFFFF' : col;
          ctx.lineWidth = (3.5 + k.driftTier * 0.9) * kartScale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-16 * kartScale, side * kartScale);
          ctx.lineTo(-16 * kartScale + Math.cos(ang) * len, side * kartScale + Math.sin(ang) * len);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Translucent cyan Bubble Shield orb.
    if (k.shieldTimer > 0) {
      ctx.save();
      ctx.translate(body.x, body.y - 16 * kartScale);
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
      ctx.restore();
    }

    // Spinning cartoon dizzy stars overhead when hit by banana/rocket/oil!
    if (k.spinTimer > 0) {
      ctx.save();
      ctx.translate(body.x, body.y - 46 * kartScale);
      for (let i = 0; i < 3; i += 1) {
        const a = animTime * 9 + (i * Math.PI * 2) / 3;
        drawStar(Math.cos(a) * 20 * kartScale, Math.sin(a) * 8 * kartScale, 7 * kartScale, i % 2 === 0 ? '#FFE047' : '#FF4D6D');
      }
      ctx.restore();
    }
  }

  function drawItemBox(box, proj, animTime) {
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
    ctx.rotate(Math.sin(box.phase * 0.8) * 0.25);
    const sz = 21 * s;
    const hue = (box.phase * 65) % 360;
    const g = ctx.createLinearGradient(-sz, -sz, sz, sz);
    g.addColorStop(0, `hsl(${hue}, 95%, 68%)`);
    g.addColorStop(0.5, `hsl(${(hue + 90) % 360}, 95%, 72%)`);
    g.addColorStop(1, `hsl(${(hue + 180) % 360}, 95%, 66%)`);
    ctx.fillStyle = g;
    ctx.strokeStyle = '#FFF8EB';
    ctx.lineWidth = Math.max(2, 3 * s);
    roundRect(-sz, -sz, sz * 2, sz * 2, 8 * s);
    ctx.fill();
    ctx.stroke();

    // Inner specular sheen & bold question mark.
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.roundRect(-sz + 4 * s, -sz + 4 * s, sz * 1.15, sz * 0.55, 5 * s);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#3A2347';
    ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.font = `900 ${Math.max(14, 28 * s)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('?', 0, 2 * s);
    ctx.fillText('?', 0, 2 * s);
    ctx.restore();
  }

  function drawBananaHazard(h, proj, animTime) {
    const p = proj.project(h.x, h.y, 4);
    const s = proj.zoom;
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4 * s, 16 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(animTime * 4 + h.id) * 2 * s);
    ctx.strokeStyle = '#3A2347';
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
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

  function drawRocketProjectile(r, proj) {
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
    // Fiery exhaust cone.
    ctx.fillStyle = '#FF9F1C';
    ctx.beginPath();
    ctx.moveTo(-16 * s, -7 * s);
    ctx.lineTo(-42 * s, 0);
    ctx.lineTo(-16 * s, 7 * s);
    ctx.closePath();
    ctx.fill();
    // Glossy red-gold rocket body.
    ctx.fillStyle = '#FF4D4D';
    ctx.strokeStyle = '#3A2347';
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
    roundRect(-18 * s, -9 * s, 36 * s, 18 * s, 9 * s);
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

  function drawFinishGantry(track, proj, state) {
    const f = track.finish;
    const half = track.roadHalfWidth + 32;
    const leftBase = proj.project(f.x - f.nx * half, f.y - f.ny * half, 0);
    const rightBase = proj.project(f.x + f.nx * half, f.y + f.ny * half, 0);
    const leftTop = proj.project(f.x - f.nx * half, f.y - f.ny * half, 138);
    const rightTop = proj.project(f.x + f.nx * half, f.y + f.ny * half, 138);
    const s = proj.zoom;

    // Twin candy-striped tower pillars.
    for (const [b, t] of [[leftBase, leftTop], [rightBase, rightTop]]) {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(b.x + 8 * s, b.y + 6 * s, 22 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF8EB';
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = Math.max(2, 3 * s);
      ctx.beginPath();
      ctx.moveTo(b.x - 14 * s, b.y);
      ctx.lineTo(b.x + 14 * s, b.y);
      ctx.lineTo(t.x + 12 * s, t.y);
      ctx.lineTo(t.x - 12 * s, t.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Coral candy stripes.
      ctx.fillStyle = '#FF4D6D';
      for (let k = 0; k < 4; k += 1) {
        const y0 = b.y + (t.y - b.y) * (k * 0.24 + 0.06);
        const y1 = b.y + (t.y - b.y) * (k * 0.24 + 0.16);
        ctx.fillRect(b.x - 12 * s, y1, 24 * s, y0 - y1);
      }
      // Golden finial cap.
      ctx.fillStyle = '#FFB703';
      ctx.beginPath();
      ctx.arc(t.x, t.y - 6 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Overhead arched banner beam.
    ctx.save();
    ctx.strokeStyle = '#3A2347';
    ctx.lineWidth = 42 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftTop.x, leftTop.y + 8 * s);
    ctx.lineTo(rightTop.x, rightTop.y + 8 * s);
    ctx.stroke();

    ctx.strokeStyle = '#FFF8EB';
    ctx.lineWidth = 35 * s;
    ctx.beginPath();
    ctx.moveTo(leftTop.x, leftTop.y + 8 * s);
    ctx.lineTo(rightTop.x, rightTop.y + 8 * s);
    ctx.stroke();

    const midX = (leftTop.x + rightTop.x) * 0.5;
    const midY = (leftTop.y + rightTop.y) * 0.5 + 8 * s;
    let ang = Math.atan2(rightTop.y - leftTop.y, rightTop.x - leftTop.x);
    if (Math.abs(ang) > Math.PI * 0.5) ang += Math.PI;
    ctx.translate(midX, midY);
    ctx.rotate(ang);
    // Checkered edge tabs.
    for (let i = -3; i <= 3; i += 1) {
      if (Math.abs(i) === 3) {
        ctx.fillStyle = '#3A2347';
        ctx.fillRect(i * 34 * s - 12 * s, -12 * s, 12 * s, 12 * s);
        ctx.fillRect(i * 34 * s, 0, 12 * s, 12 * s);
      }
    }
    ctx.fillStyle = '#FF4D6D';
    ctx.font = `900 ${Math.max(12, 24 * s)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', 0, -1 * s);

    // 3 glowing starting gantry lights mounted under the banner!
    const lightY = 26 * s;
    const lit = state.screen === 'countdown' ? Math.max(0, 4 - Math.ceil(state.countdown)) : 3;
    const lightCols = ['#FF4D6D', '#FFD166', '#2EC4B6'];
    for (let i = 0; i < 3; i += 1) {
      const lx = (i - 1) * 34 * s;
      ctx.fillStyle = '#3A2347';
      ctx.beginPath();
      ctx.arc(lx, lightY, 10 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < lit ? lightCols[i] : '#63536E';
      ctx.beginPath();
      ctx.arc(lx, lightY, 6.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawProp(prop, proj, animTime) {
    const base = proj.project(prop.x, prop.y, 0);
    const s = proj.zoom * (prop.scale || 1);
    if (base.x < -220 || base.x > width + 220 || base.y < -220 || base.y > height + 220) return;

    if (prop.kind === 'tree') {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(base.x + 8 * s, base.y + 4 * s, 26 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9C623E';
      ctx.fillRect(base.x - 6 * s, base.y - 24 * s, 12 * s, 26 * s);
      const canopy = proj.project(prop.x, prop.y, 44 * (prop.scale || 1));
      ctx.fillStyle = shadeColor(prop.color, -18);
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = Math.max(1.4, 2.2 * s);
      ctx.beginPath();
      ctx.arc(canopy.x, canopy.y + 4 * s, 28 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = prop.color;
      ctx.beginPath();
      ctx.arc(canopy.x - 2 * s, canopy.y - 3 * s, 24 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,235,0.34)';
      ctx.beginPath();
      ctx.arc(canopy.x - 9 * s, canopy.y - 10 * s, 10 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'bush') {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(base.x + 5 * s, base.y + 3 * s, 22 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#52B788';
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = Math.max(1.2, 2 * s);
      ctx.beginPath();
      ctx.arc(base.x, base.y - 10 * s, 18 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF4D6D';
      ctx.beginPath();
      ctx.arc(base.x - 6 * s, base.y - 14 * s, 4 * s, 0, Math.PI * 2);
      ctx.arc(base.x + 7 * s, base.y - 8 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'umbrella') {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(base.x + 10 * s, base.y + 5 * s, 30 * s, 17 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF3E4';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(base.x, base.y - 34 * s);
      ctx.stroke();
      const top = proj.project(prop.x, prop.y, 38 * (prop.scale || 1));
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = Math.max(1.4, 2.2 * s);
      for (let i = 0; i < 6; i += 1) {
        const a0 = (i / 6) * Math.PI * 2;
        const a1 = ((i + 1) / 6) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? prop.color : '#FFF8EB';
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.arc(top.x, top.y, 30 * s, a0, a1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (prop.kind === 'palm') {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(base.x + 14 * s, base.y + 6 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B36D28';
      ctx.lineWidth = 9 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.quadraticCurveTo(base.x - 10 * s, base.y - 26 * s, base.x + 4 * s, base.y - 54 * s);
      ctx.stroke();
      const top = { x: base.x + 4 * s, y: base.y - 54 * s };
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + Math.sin(animTime * 2 + prop.x) * 0.08;
        ctx.fillStyle = i % 2 === 0 ? '#52B788' : '#74C69D';
        ctx.beginPath();
        ctx.ellipse(top.x + Math.cos(a) * 18 * s, top.y + Math.sin(a) * 10 * s, 20 * s, 7 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop.kind === 'candyPost') {
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(base.x + 4 * s, base.y + 3 * s, 12 * s, 7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF8EB';
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = 2 * s;
      ctx.fillRect(base.x - 5 * s, base.y - 38 * s, 10 * s, 38 * s);
      ctx.strokeRect(base.x - 5 * s, base.y - 38 * s, 10 * s, 38 * s);
      ctx.fillStyle = prop.altColor || '#FF4D6D';
      ctx.beginPath();
      ctx.arc(base.x, base.y - 44 * s, 13 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF8EB';
      ctx.beginPath();
      ctx.arc(base.x - 4 * s, base.y - 48 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'grandstand') {
      const sz = proj.zoom;
      ctx.save();
      ctx.translate(base.x, base.y);
      ctx.fillStyle = PALETTE.shadow;
      roundRect(-78 * sz, -24 * sz, 160 * sz, 56 * sz, 10 * sz);
      ctx.fill();
      // Striped awning roof.
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = Math.max(2, 2.8 * sz);
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? prop.color : '#FFF8EB';
        ctx.fillRect((-72 + i * 24) * sz, -58 * sz, 24 * sz, 36 * sz);
        ctx.strokeRect((-72 + i * 24) * sz, -58 * sz, 24 * sz, 36 * sz);
      }
      // Cheering crowd dots bobbing underneath!
      for (let i = 0; i < 10; i += 1) {
        const cx = (-60 + i * 13) * sz;
        const bounce = Math.abs(Math.sin(animTime * 6 + i * 0.9)) * 4 * sz;
        ctx.fillStyle = ['#FFD166', '#FF4D6D', '#2EC4B6', '#8E54E9', '#FFF8EB'][i % 5];
        ctx.beginPath();
        ctx.arc(cx, (-14 - bounce) * sz, 5.5 * sz, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (prop.kind === 'windmill') {
      const sz = proj.zoom * (prop.scale || 1);
      ctx.fillStyle = '#FFF8EB';
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = 2.5 * sz;
      ctx.beginPath();
      ctx.moveTo(base.x - 24 * sz, base.y);
      ctx.lineTo(base.x + 24 * sz, base.y);
      ctx.lineTo(base.x + 14 * sz, base.y - 84 * sz);
      ctx.lineTo(base.x - 14 * sz, base.y - 84 * sz);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(base.x, base.y - 78 * sz);
      ctx.rotate(animTime * 0.9);
      for (let i = 0; i < 4; i += 1) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = i % 2 === 0 ? prop.color : '#FFD166';
        roundRect(6 * sz, -7 * sz, 48 * sz, 14 * sz, 5 * sz);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#3A2347';
      ctx.beginPath();
      ctx.arc(0, 0, 8 * sz, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (prop.kind === 'balloon') {
      const floatH = prop.height + Math.sin(animTime * 1.4 + prop.phase) * 16;
      const top = proj.project(prop.x, prop.y, floatH);
      const sz = proj.zoom;
      ctx.fillStyle = 'rgba(42,26,56,0.16)';
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, 26 * sz, 14 * sz, 0, 0, Math.PI * 2);
      ctx.fill();
      // Basket.
      ctx.fillStyle = '#B36D28';
      ctx.fillRect(top.x - 10 * sz, top.y + 30 * sz, 20 * sz, 16 * sz);
      // Striped balloon dome.
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = Math.max(1.8, 2.6 * sz);
      ctx.beginPath();
      ctx.arc(top.x, top.y - 6 * sz, 36 * sz, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = prop.altColor;
      ctx.beginPath();
      ctx.ellipse(top.x, top.y - 6 * sz, 15 * sz, 35 * sz, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawPodiumScene(state, proj) {
    const f = state.track.finish;
    const sorted = [...state.karts].sort((a, b) => a.place - b.place);
    const s = proj.zoom;
    const steps = [
      { rank: 0, ox: 0, oy: 36, h: 66, w: 126, color: '#FFD166', side: '#E09F00', label: '1' },
      { rank: 1, ox: -130, oy: 48, h: 44, w: 114, color: '#DDE5F0', side: '#9EB0C7', label: '2' },
      { rank: 2, ox: 130, oy: 54, h: 30, w: 114, color: '#E09B6B', side: '#B36D3E', label: '3' },
    ];

    // Park 4th-7th karts cheering in a neat foreground arc around the podium.
    const restOffsets = [
      { ox: -255, oy: 122 },
      { ox: -98, oy: 158 },
      { ox: 98, oy: 158 },
      { ox: 255, oy: 122 },
    ];
    for (let i = 3; i < sorted.length; i += 1) {
      const k = sorted[i];
      const off = restOffsets[i - 3] || { ox: 0, oy: 180 };
      const clone = { ...k, x: f.x + off.ox, y: f.y + off.oy, z: Math.abs(Math.sin(state.animTime * 4 + i)) * 8, angle: -Math.PI / 2, spinAngleOffset: 0, spinTimer: 0, drifting: false, boostTimer: 0 };
      drawKartSprite(clone, proj, state.animTime);
    }

    // Draw 3 beveled podium blocks + bouncing winners!
    for (const st of steps) {
      const base = proj.project(f.x + st.ox, f.y + st.oy, 0);
      ctx.fillStyle = PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + 12 * s, st.w * 0.56 * s, 22 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st.side;
      ctx.strokeStyle = '#3A2347';
      ctx.lineWidth = Math.max(2, 2.8 * s);
      roundRect(base.x - st.w * 0.5 * s, base.y - st.h * s, st.w * s, (st.h + 24) * s, 8 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = st.color;
      roundRect(base.x - st.w * 0.5 * s, base.y - (st.h + 10) * s, st.w * s, 20 * s, 6 * s);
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
        drawKartSprite(winner, proj, state.animTime, st.h + 10);
      }
    }

    // Gleaming golden trophy floating beside/above 1st place cleanly below FINISH beam!
    const tr = proj.project(f.x + 68, f.y + 42, 108 + Math.sin(state.animTime * 3.5) * 4);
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

  function drawParticles(particles, proj) {
    const s = proj.zoom;
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const pt = proj.project(p.x, p.y, p.z);
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = p.kind === 'smoke' ? a * 0.55 : a;
      ctx.fillStyle = p.color;
      if (p.kind === 'confetti') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(p.life * 7 + i);
        ctx.fillRect(-p.size * 0.55 * s, -p.size * 0.35 * s, p.size * 1.1 * s, p.size * 0.7 * s);
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, p.size * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawSpeedLines(w, h, boostAmount, animTime) {
    if (boostAmount <= 0.05) return;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 250, 224, ${Math.min(0.55, boostAmount * 0.5)})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i += 1) {
      const ang = (i / 16) * Math.PI * 2 + Math.sin(animTime * 12 + i) * 0.04;
      const r0 = Math.min(w, h) * 0.36;
      const r1 = Math.max(w, h) * 0.72;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + Math.cos(ang) * r0, h * 0.55 + Math.sin(ang) * r0);
      ctx.lineTo(w * 0.5 + Math.cos(ang) * r1, h * 0.55 + Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStar(cx, cy, r, color) {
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

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function shadeColor(hex, delta) {
    const n = Number.parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + delta));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + delta));
    const b = Math.max(0, Math.min(255, (n & 255) + delta));
    return `rgb(${r},${g},${b})`;
  }

  return {
    ctx,
    resize,
    drawWorld(state, w, h) {
      const cy = state.screen === 'menu' ? h * 0.56 : state.screen === 'podium' ? h * 0.58 : h * 0.63;
      const proj = makeProjector(state.camera, w * 0.5, cy);
      drawGroundPlane(state, proj);

      // Depth-sorted 2.5D props, item boxes, hazards, rockets, karts, and finish arch.
      const drawList = [];
      for (const prop of state.track.props) {
        const pt = proj.project(prop.x, prop.y, 0);
        drawList.push({ depth: pt.depth, fn: () => drawProp(prop, proj, state.animTime) });
      }
      for (const box of state.itemWorld.boxes) {
        if (box.respawn > 0) continue;
        const pt = proj.project(box.x, box.y, 0);
        drawList.push({ depth: pt.depth, fn: () => drawItemBox(box, proj, state.animTime) });
      }
      for (const hz of state.itemWorld.hazards) {
        const pt = proj.project(hz.x, hz.y, 0);
        drawList.push({ depth: pt.depth, fn: () => drawBananaHazard(hz, proj, state.animTime) });
      }
      for (const rk of state.itemWorld.rockets) {
        const pt = proj.project(rk.x, rk.y, 0);
        drawList.push({ depth: pt.depth, fn: () => drawRocketProjectile(rk, proj) });
      }
      const finDepth = proj.project(state.track.finish.x, state.track.finish.y, 0).depth;
      drawList.push({ depth: finDepth + 20, fn: () => drawFinishGantry(state.track, proj, state) });

      if (state.screen === 'podium') {
        drawList.push({ depth: finDepth + 120, fn: () => drawPodiumScene(state, proj) });
      } else {
        for (const k of state.karts) {
          const pt = proj.project(k.x, k.y, 0);
          drawList.push({ depth: pt.depth + 8, fn: () => drawKartSprite(k, proj, state.animTime) });
        }
      }

      drawList.sort((a, b) => a.depth - b.depth);
      for (let i = 0; i < drawList.length; i += 1) drawList[i].fn();

      drawParticles(state.particles, proj);
      drawSkyBackdrop(w, h, state.animTime);

      const player = state.karts[0];
      if (state.screen === 'race' && player && player.boostTimer > 0) {
        drawSpeedLines(w, h, player.boostTimer, state.animTime);
      }
    },
  };
}
