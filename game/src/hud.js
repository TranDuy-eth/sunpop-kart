/**
 * Crisp candy-cartoon Canvas2D HUD, minimap, start menu with selectable racers over the grid,
 * speedometer with drift charge meter, pause modal, and podium results card.
 */
import { DRIFT, ITEMS, PALETTE, RACERS, TOTAL_LAPS, TRACK_NAME } from './config.js';

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

function formatTime(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s - m * 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`;
}

export function createHud() {
  let buttons = [];

  function addBtn(x, y, w, h, action) {
    buttons.push({ x, y, w, h, action });
  }

  function pill(ctx, x, y, w, h, r, fill, stroke = PALETTE.uiInk, shadowY = 3) {
    if (shadowY > 0) {
      ctx.fillStyle = PALETTE.uiInk;
      ctx.beginPath();
      ctx.roundRect(x, y + shadowY, w, h, r);
      ctx.fill();
    }
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
  }

  function drawItemIcon(ctx, kind, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = PALETTE.uiInk;
    ctx.lineWidth = 2.2;
    if (kind === ITEMS.ROCKET) {
      ctx.rotate(-0.65);
      ctx.fillStyle = '#FF9F1C';
      ctx.beginPath(); ctx.moveTo(-12 * s, -5 * s); ctx.lineTo(-22 * s, 0); ctx.lineTo(-12 * s, 5 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FF4D4D';
      ctx.beginPath(); ctx.roundRect(-12 * s, -7 * s, 26 * s, 14 * s, 7 * s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(-3 * s, -7 * s, 8 * s, 14 * s);
    } else if (kind === ITEMS.BANANA) {
      ctx.fillStyle = '#FFE047';
      for (const a of [-0.6, 0.6, Math.PI]) {
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(0, -12 * s); ctx.quadraticCurveTo(9 * s, 0, 11 * s, 9 * s); ctx.quadraticCurveTo(0, 4 * s, 0, -4 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    } else if (kind === ITEMS.BOOST) {
      ctx.fillStyle = '#FF9F1C';
      ctx.beginPath();
      ctx.moveTo(4 * s, -14 * s); ctx.lineTo(-9 * s, 2 * s); ctx.lineTo(0, 2 * s);
      ctx.lineTo(-5 * s, 15 * s); ctx.lineTo(10 * s, -2 * s); ctx.lineTo(1 * s, -2 * s);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (kind === ITEMS.SHIELD) {
      ctx.fillStyle = '#3ED8FF';
      ctx.beginPath();
      ctx.arc(0, 0, 13 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.arc(-3 * s, -3 * s, 7 * s, -Math.PI * 0.9, -Math.PI * 0.35); ctx.stroke();
    }
    ctx.restore();
  }

  function drawMinimap(ctx, track, karts, x, y, size) {
    pill(ctx, x, y, size, size, 16, 'rgba(255, 248, 235, 0.90)', PALETTE.uiInk, 3);
    const pad = 14;
    const wb = track.worldBounds;
    const spanX = wb.maxX - wb.minX - 600;
    const spanY = wb.maxY - wb.minY - 500;
    const mapX = (wx) => x + pad + ((wx - (wb.minX + 300)) / spanX) * (size - pad * 2);
    const mapY = (wy) => y + pad + ((wy - (wb.minY + 250)) / spanY) * (size - pad * 2);

    // Main track loop outline.
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    track.samples.forEach((s, i) => {
      if (i === 0) ctx.moveTo(mapX(s.x), mapY(s.y));
      else ctx.lineTo(mapX(s.x), mapY(s.y));
    });
    ctx.closePath();
    ctx.strokeStyle = PALETTE.uiInk;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#6B5D7A';
    ctx.lineWidth = 5.5;
    ctx.stroke();

    // Dotted shortcut boardwalk routes on minimap!
    ctx.strokeStyle = '#FFB703';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 3]);
    for (const path of [track.lagoonPath, track.apexPath]) {
      ctx.beginPath();
      path.forEach((s, i) => {
        if (i === 0) ctx.moveTo(mapX(s.x), mapY(s.y));
        else ctx.lineTo(mapX(s.x), mapY(s.y));
      });
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Finish line tick.
    const f = track.finish;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = PALETTE.uiInk;
    ctx.lineWidth = 1.5;
    ctx.fillRect(mapX(f.x) - 5, mapY(f.y) - 2.5, 10, 5);
    ctx.strokeRect(mapX(f.x) - 5, mapY(f.y) - 2.5, 10, 5);

    // All 7 colored kart dots (player last with crisp pulsing white ring).
    for (let i = karts.length - 1; i >= 0; i -= 1) {
      const k = karts[i];
      const kx = mapX(k.x);
      const ky = mapY(k.y);
      ctx.fillStyle = k.racer.color;
      ctx.strokeStyle = k.isPlayer ? '#FFFFFF' : PALETTE.uiInk;
      ctx.lineWidth = k.isPlayer ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.arc(kx, ky, k.isPlayer ? 5.2 : 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRaceHud(ctx, state, w, h) {
    const player = state.karts[0];
    if (!player) return;
    const compact = w < 640;

    // Top-left: POS, LAP, and Timer cluster.
    const posW = compact ? 74 : 92;
    pill(ctx, 14, 12, posW, 56, 16, PALETTE.uiCream);
    ctx.fillStyle = player.place === 1 ? '#FFB703' : PALETTE.uiCoral;
    ctx.font = `900 ${compact ? 26 : 32}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ordinal(player.place), 14 + posW * 0.5, 34);
    ctx.fillStyle = PALETTE.uiInk;
    ctx.font = '800 10px "Trebuchet MS", sans-serif';
    ctx.fillText(`OF ${state.karts.length}`, 14 + posW * 0.5, 55);

    pill(ctx, 14 + posW + 8, 12, 98, 32, 12, '#FFF8EB');
    ctx.fillStyle = PALETTE.uiInk;
    ctx.font = '900 14px "Trebuchet MS", sans-serif';
    ctx.fillText(`LAP ${player.lap}/${TOTAL_LAPS}`, 14 + posW + 57, 29);

    pill(ctx, 14 + posW + 8, 48, 98, 22, 10, '#3A2347', '#3A2347', 0);
    ctx.fillStyle = '#FFF8EB';
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillText(formatTime(state.raceTime), 14 + posW + 57, 59);

    // Top-center: ITEM bubble (clickable!).
    const itemSize = 62;
    const ix = w * 0.5 - itemSize * 0.5;
    pill(ctx, ix, 10, itemSize, itemSize, 16, player.item === ITEMS.NONE ? 'rgba(255,248,235,0.85)' : '#FFE9A8');
    if (player.item !== ITEMS.NONE) {
      drawItemIcon(ctx, player.item, w * 0.5, 39, 1.05);
    } else {
      ctx.fillStyle = 'rgba(58,35,71,0.42)';
      ctx.font = '900 11px "Trebuchet MS", sans-serif';
      ctx.fillText('ITEM', w * 0.5, 41);
    }
    ctx.fillStyle = PALETTE.uiInk;
    ctx.font = '900 9px "Trebuchet MS", sans-serif';
    ctx.fillText(player.item === ITEMS.NONE ? 'SPACE' : player.item.toUpperCase(), w * 0.5, 64);
    addBtn(ix, 10, itemSize, itemSize, { type: 'useItem' });

    // Top-right: Crisp rounded Minimap + compact Pause/Mute buttons.
    const mapSize = compact ? 92 : 112;
    drawMinimap(ctx, state.track, state.karts, w - mapSize - 14, 12, mapSize);
    pill(ctx, w - mapSize - 48, 12, 28, 28, 9, PALETTE.uiCream, PALETTE.uiInk, 2);
    ctx.fillStyle = PALETTE.uiInk;
    ctx.font = '900 12px "Trebuchet MS", sans-serif';
    ctx.fillText(state.muted ? 'M' : '♪', w - mapSize - 34, 27);
    addBtn(w - mapSize - 48, 12, 28, 28, { type: 'mute' });

    pill(ctx, w - mapSize - 48, 46, 28, 28, 9, PALETTE.uiCream, PALETTE.uiInk, 2);
    ctx.fillStyle = PALETTE.uiInk;
    ctx.fillText('II', w - mapSize - 34, 61);
    addBtn(w - mapSize - 48, 46, 28, 28, { type: 'pause' });

    // Bottom-right: Speedometer Arc + Drift Charge Pill.
    const spW = 122;
    const spH = 68;
    const sx = w - spW - 14;
    const sy = h - spH - 12;
    pill(ctx, sx, sy, spW, spH, 18, PALETTE.uiCream);
    const kmh = Math.round(player.speed * 0.25);
    const ratio = Math.min(1, kmh / 190);
    ctx.beginPath();
    ctx.arc(sx + spW * 0.5, sy + 52, 34, Math.PI * 1.05, Math.PI * 1.95);
    ctx.strokeStyle = '#E8DAC2';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx + spW * 0.5, sy + 52, 34, Math.PI * 1.05, Math.PI * (1.05 + ratio * 0.9));
    ctx.strokeStyle = player.boostTimer > 0 ? '#FF4D6D' : player.drifting ? DRIFT.tierColors[player.driftTier] : '#2EC4B6';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = PALETTE.uiInk;
    ctx.font = '900 22px "Trebuchet MS", sans-serif';
    ctx.fillText(String(kmh), sx + spW * 0.5, sy + 42);
    ctx.font = '800 9px "Trebuchet MS", sans-serif';
    ctx.fillText('KM/H', sx + spW * 0.5, sy + 58);

    if (player.drifting && player.driftTier > 0) {
      const by = sy - 35;
      pill(ctx, sx - 6, by, spW + 6, 25, 11, DRIFT.tierColors[player.driftTier], PALETTE.uiInk, 2);
      ctx.fillStyle = PALETTE.uiInk;
      ctx.font = '900 10.5px "Trebuchet MS", sans-serif';
      ctx.fillText(`DRIFT x${player.driftTier} BOOST`, sx + spW * 0.5 - 12, by + 13);
      for (let t = 0; t < 3; t += 1) {
        ctx.fillStyle = t < player.driftTier ? '#FFF8EB' : 'rgba(58,35,71,0.32)';
        ctx.strokeStyle = PALETTE.uiInk;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sx + spW - 26 + t * 9, by + 12.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Compact bottom-left micro controls-hint pill (subtle so the cover art breathes).
    if (!compact) {
      const hint = 'WASD · Shift Drift · Space Item';
      ctx.font = '800 9.5px "Trebuchet MS", sans-serif';
      const hw = Math.round(ctx.measureText(hint).width + 16);
      ctx.fillStyle = 'rgba(255,248,235,0.88)';
      ctx.strokeStyle = 'rgba(58,35,71,0.68)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(12, h - 27, hw, 18, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.uiInk;
      ctx.textAlign = 'left';
      ctx.fillText(hint, 20, h - 18);
      ctx.textAlign = 'center';
    }

    // Countdown banner.
    if (state.screen === 'countdown') {
      const n = Math.max(1, Math.ceil(state.countdown));
      pill(ctx, w * 0.5 - 64, h * 0.30, 128, 72, 22, '#FFD166');
      ctx.fillStyle = PALETTE.uiInk;
      ctx.font = '900 44px "Trebuchet MS", sans-serif';
      ctx.fillText(String(n), w * 0.5, h * 0.30 + 38);
    }

    // Lap / Wrong way / Toast callouts.
    if (player.wrongWay) {
      pill(ctx, w * 0.5 - 86, 86, 172, 32, 14, '#FF4D6D');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 16px "Trebuchet MS", sans-serif';
      ctx.fillText('WRONG WAY!', w * 0.5, 103);
    } else if (state.lapBannerTimer > 0) {
      pill(ctx, w * 0.5 - 98, 86, 196, 36, 16, '#FFD166');
      ctx.fillStyle = PALETTE.uiInk;
      ctx.font = '900 19px "Trebuchet MS", sans-serif';
      ctx.fillText(state.lapBannerText, w * 0.5, 105);
    } else if (state.toastTimer > 0 && state.toastText) {
      pill(ctx, w * 0.5 - 78, 84, 156, 26, 12, state.toastColor);
      ctx.fillStyle = PALETTE.uiInk;
      ctx.font = '900 13px "Trebuchet MS", sans-serif';
      ctx.fillText(state.toastText, w * 0.5, 98);
    }
  }

  function drawMenuHud(ctx, state, w, h) {
    // Top title emblem floating cleanly over the sunny sky above the 7-kart grid.
    const titleW = Math.min(400, w - 32);
    const tx = w * 0.5 - titleW * 0.5;
    pill(ctx, tx, 14, titleW, 66, 24, '#FFF8EB', PALETTE.uiInk, 4);
    ctx.fillStyle = '#FF4D6D';
    ctx.font = `900 ${Math.min(34, Math.floor(titleW * 0.095))}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SUNPOP KART', w * 0.5, 38);
    ctx.fillStyle = PALETTE.uiInk;
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillText(`${TRACK_NAME.toUpperCase()}  •  7 RACERS  •  3 LAPS`, w * 0.5, 63);

    // Compact bottom Kart Select bar + Play Race CTA leaving all 7 grid karts clear!
    const barW = Math.min(720, w - 24);
    const barH = 88;
    const bx = w * 0.5 - barW * 0.5;
    const by = h - barH - 10;
    pill(ctx, bx, by, barW, barH, 18, 'rgba(255, 248, 235, 0.94)', PALETTE.uiInk, 4);

    const playW = Math.min(138, barW * 0.22);
    const cardsArea = barW - playW - 28;
    const cardW = cardsArea / RACERS.length - 6;
    for (let i = 0; i < RACERS.length; i += 1) {
      const r = RACERS[i];
      const cx = bx + 12 + i * (cardW + 6);
      const cy = by + 9;
      const sel = state.selectedRacer === i;
      pill(ctx, cx, cy, cardW, 70, 11, sel ? '#FFE9A8' : '#FFFFFF', sel ? '#FF4D6D' : PALETTE.uiInk, sel ? 3 : 1);
      ctx.fillStyle = r.color;
      ctx.strokeStyle = PALETTE.uiInk;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + cardW * 0.5, cy + 18, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 11px "Trebuchet MS", sans-serif';
      ctx.fillText(String(r.number), cx + cardW * 0.5, cy + 19);
      ctx.fillStyle = PALETTE.uiInk;
      ctx.font = '900 10.5px "Trebuchet MS", sans-serif';
      ctx.fillText(r.name, cx + cardW * 0.5, cy + 38);
      const spdFrac = (r.topSpeed - 515) / 60;
      ctx.fillStyle = '#E8DAC2';
      ctx.fillRect(cx + 8, cy + 49, cardW - 16, 5);
      ctx.fillStyle = r.color;
      ctx.fillRect(cx + 8, cy + 49, Math.max(8, (cardW - 16) * spdFrac), 5);
      ctx.fillStyle = 'rgba(58,35,71,0.72)';
      ctx.font = '800 8px "Trebuchet MS", sans-serif';
      ctx.fillText(r.tagline, cx + cardW * 0.5, cy + 62);
      addBtn(cx, cy, cardW, 70, { type: 'selectKart', index: i });
    }

    const px = bx + barW - playW - 12;
    const py = by + 13;
    pill(ctx, px, py, playW, 62, 15, '#2EC4B6', PALETTE.uiInk, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 18px "Trebuchet MS", sans-serif';
    ctx.fillText('RACE!', px + playW * 0.5, py + 24);
    ctx.font = '800 10px "Trebuchet MS", sans-serif';
    ctx.fillText('ENTER / CLICK', px + playW * 0.5, py + 44);
    addBtn(px, py, playW, 62, { type: 'play' });
  }

  function drawPodiumHud(ctx, state, w, h) {
    const sorted = [...state.karts].sort((a, b) => a.place - b.place);
    const player = state.karts[0];
    const bannerW = Math.min(390, w - 32);
    pill(ctx, w * 0.5 - bannerW * 0.5, 12, bannerW, 56, 20, '#FFD166', PALETTE.uiInk, 4);
    ctx.fillStyle = PALETTE.uiInk;
    ctx.font = '900 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(player && player.place === 1 ? '1ST PLACE VICTORY!' : `FINISHED ${ordinal(player ? player.place : 1).toUpperCase()}!`, w * 0.5, 34);
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillText(`${TRACK_NAME.toUpperCase()}  •  ${formatTime(state.raceTime)}`, w * 0.5, 55);

    // Compact bottom standings bar keeping podium, winners, and celebrating crowd visible!
    const cardW = Math.min(720, w - 24);
    const cardH = 108;
    const cx = w * 0.5 - cardW * 0.5;
    const cy = h - cardH - 10;
    pill(ctx, cx, cy, cardW, cardH, 18, 'rgba(255, 248, 235, 0.94)', PALETTE.uiInk, 4);

    // All 7 standings in two crisp columns + action buttons on right.
    const tableW = cardW - 170;
    const colW = tableW * 0.5;
    for (let i = 0; i < sorted.length; i += 1) {
      const k = sorted[i];
      const col = i < 4 ? 0 : 1;
      const row = i < 4 ? i : i - 4;
      const rx = cx + 14 + col * colW;
      const ry = cy + 16 + row * 23;
      if (k.isPlayer) {
        ctx.fillStyle = '#FFE9A8';
        ctx.beginPath();
        ctx.roundRect(rx - 4, ry - 8, colW - 16, 20, 6);
        ctx.fill();
      }
      ctx.fillStyle = k.racer.color;
      ctx.beginPath();
      ctx.arc(rx + 26, ry + 2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.uiInk;
      ctx.font = '900 11.5px "Trebuchet MS", sans-serif';
      ctx.fillText(`${ordinal(i + 1)}`, rx, ry + 3);
      ctx.fillText(`${k.name}`, rx + 38, ry + 3);
      ctx.textAlign = 'right';
      ctx.font = '800 10.5px "Trebuchet MS", sans-serif';
      const tm = k.finished ? formatTime(k.finishTime) : 'RACING';
      ctx.fillText(`${tm} · ${k.driftsBoosted} drifts`, rx + colW - 22, ry + 3);
    }
    ctx.textAlign = 'center';

    const btnX = cx + cardW - 148;
    pill(ctx, btnX, cy + 14, 134, 36, 12, '#2EC4B6', PALETTE.uiInk, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 14px "Trebuchet MS", sans-serif';
    ctx.fillText('RACE AGAIN', btnX + 67, cy + 33);
    addBtn(btnX, cy + 14, 134, 36, { type: 'restart' });

    pill(ctx, btnX, cy + 58, 134, 36, 12, '#FF9F1C', PALETTE.uiInk, 3);
    ctx.fillStyle = PALETTE.uiInk;
    ctx.font = '900 13px "Trebuchet MS", sans-serif';
    ctx.fillText('KART SELECT', btnX + 67, cy + 77);
    addBtn(btnX, cy + 58, 134, 36, { type: 'menu' });
  }

  function drawPauseOverlay(ctx, w, h) {
    ctx.fillStyle = 'rgba(58, 35, 71, 0.45)';
    ctx.fillRect(0, 0, w, h);
    const pw = 250;
    const ph = 186;
    const px = w * 0.5 - pw * 0.5;
    const py = h * 0.5 - ph * 0.5;
    pill(ctx, px, py, pw, ph, 22, PALETTE.uiCream, PALETTE.uiInk, 4);
    ctx.fillStyle = PALETTE.uiInk;
    ctx.font = '900 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', w * 0.5, py + 34);

    pill(ctx, px + 30, py + 60, pw - 60, 34, 12, '#2EC4B6');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 14px "Trebuchet MS", sans-serif';
    ctx.fillText('RESUME', w * 0.5, py + 78);
    addBtn(px + 30, py + 60, pw - 60, 34, { type: 'resume' });

    pill(ctx, px + 30, py + 102, pw - 60, 32, 12, '#FFD166');
    ctx.fillStyle = PALETTE.uiInk;
    ctx.fillText('RESTART', w * 0.5, py + 119);
    addBtn(px + 30, py + 102, pw - 60, 32, { type: 'restart' });

    pill(ctx, px + 30, py + 142, pw - 60, 32, 12, '#FF9F1C');
    ctx.fillText('MENU', w * 0.5, py + 159);
    addBtn(px + 30, py + 142, pw - 60, 32, { type: 'menu' });
  }

  return {
    hitTest(x, y) {
      for (let i = buttons.length - 1; i >= 0; i -= 1) {
        const b = buttons[i];
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.action;
      }
      return null;
    },
    drawHud(ctx, state, w, h) {
      buttons = [];
      ctx.save();
      if (state.screen === 'menu') drawMenuHud(ctx, state, w, h);
      else if (state.screen === 'podium') drawPodiumHud(ctx, state, w, h);
      else {
        drawRaceHud(ctx, state, w, h);
        if (state.screen === 'paused') drawPauseOverlay(ctx, w, h);
      }
      ctx.restore();
    },
  };
}
