/**
 * Offscreen procedural CanvasPattern generators giving the cartoon world painted surface texture.
 */
import { createRandom, PALETTE } from './config.js';

function makeTile(size, drawFn) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  return c;
}

export function createWorldTextures(targetCtx) {
  const rng = createRandom(20261222);

  const grassCanvas = makeTile(256, (ctx, s) => {
    ctx.fillStyle = PALETTE.grassBase;
    ctx.fillRect(0, 0, s, s);
    // Warm mowed diagonal meadow stripes.
    ctx.fillStyle = PALETTE.grassStripe;
    for (let i = -s; i < s * 2; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 32, 0);
      ctx.lineTo(i + 32 - s, s);
      ctx.lineTo(i - s, s);
      ctx.closePath();
      ctx.fill();
    }
    // Painted grass tufts and tiny buttercup daisies.
    for (let i = 0; i < 90; i += 1) {
      const x = rng.range(4, s - 4);
      const y = rng.range(4, s - 4);
      ctx.fillStyle = i % 3 === 0 ? PALETTE.grassLight : '#5DB867';
      ctx.beginPath();
      ctx.ellipse(x, y, rng.range(3, 6), rng.range(1.6, 3), rng.range(-0.4, 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 16; i += 1) {
      const x = rng.range(10, s - 10);
      const y = rng.range(10, s - 10);
      ctx.fillStyle = i % 3 === 0 ? '#FFF6DC' : i % 3 === 1 ? '#FFE066' : '#FFB5C2';
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FF9F1C';
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const sandCanvas = makeTile(192, (ctx, s) => {
    ctx.fillStyle = PALETTE.sandBase;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = PALETTE.sandLight;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let y = 16; y < s; y += 32) {
      ctx.beginPath();
      for (let x = 0; x <= s; x += 24) {
        const wy = y + Math.sin((x / s) * Math.PI * 2) * 5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 65; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.sandShade : '#FFF0CA';
      ctx.beginPath();
      ctx.arc(rng.range(4, s - 4), rng.range(4, s - 4), rng.range(1, 2.8), 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const roadCanvas = makeTile(128, (ctx, s) => {
    ctx.fillStyle = PALETTE.roadBase;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 240; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,244,220,0.06)' : 'rgba(24,14,34,0.12)';
      ctx.fillRect(rng.range(0, s), rng.range(0, s), rng.range(1, 3), rng.range(1, 3));
    }
    ctx.fillStyle = 'rgba(255, 214, 175, 0.04)';
    ctx.fillRect(0, 0, s, s * 0.25);
  });

  return {
    grass: targetCtx.createPattern(grassCanvas, 'repeat'),
    sand: targetCtx.createPattern(sandCanvas, 'repeat'),
    road: targetCtx.createPattern(roadCanvas, 'repeat'),
  };
}
