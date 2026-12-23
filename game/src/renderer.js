/**
 * Thin 2.5D Canvas2D render orchestrator: owns projection math, textures, resize, and
 * depth-sorted dispatch across worldDraw.js, kartDraw.js, and fx.js.
 */
import { CAMERA } from './config.js';
import { createWorldTextures } from './textures.js';
import { drawFinishGantry, drawGroundPlane, drawProp, drawSkyBackdrop } from './worldDraw.js';
import { drawBananaHazard, drawItemBox, drawKartSprite, drawPodiumScene, drawRocketProjectile } from './kartDraw.js';
import { drawParticles, drawSpeedLines } from './fx.js';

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

  return {
    ctx,
    resize,
    drawWorld(state, w, h) {
      const cy = state.screen === 'menu' ? h * 0.56 : state.screen === 'podium' ? h * 0.58 : h * 0.63;
      const proj = makeProjector(state.camera, w * 0.5, cy);
      drawGroundPlane(ctx, state, proj, textures);

      // Depth-sorted 2.5D props, item boxes, hazards, rockets, karts, and finish arch.
      const drawList = [];
      for (const prop of state.track.props) {
        const pt = proj.project(prop.x, prop.y, 0);
        drawList.push({ depth: pt.depth, fn: () => drawProp(ctx, prop, proj, state.animTime, w, h) });
      }
      for (const box of state.itemWorld.boxes) {
        if (box.respawn > 0) continue;
        const pt = proj.project(box.x, box.y, 0);
        drawList.push({ depth: pt.depth, fn: () => drawItemBox(ctx, box, proj, state.animTime) });
      }
      for (const hz of state.itemWorld.hazards) {
        const pt = proj.project(hz.x, hz.y, 0);
        drawList.push({ depth: pt.depth, fn: () => drawBananaHazard(ctx, hz, proj, state.animTime) });
      }
      for (const rk of state.itemWorld.rockets) {
        const pt = proj.project(rk.x, rk.y, 0);
        drawList.push({ depth: pt.depth, fn: () => drawRocketProjectile(ctx, rk, proj, state.animTime) });
      }
      const finDepth = proj.project(state.track.finish.x, state.track.finish.y, 0).depth;
      drawList.push({ depth: finDepth + 20, fn: () => drawFinishGantry(ctx, state.track, proj, state) });

      if (state.screen === 'podium') {
        drawList.push({ depth: finDepth + 120, fn: () => drawPodiumScene(ctx, state, proj) });
      } else {
        for (const k of state.karts) {
          const pt = proj.project(k.x, k.y, 0);
          drawList.push({ depth: pt.depth + 8, fn: () => drawKartSprite(ctx, k, proj, state.animTime, 0, state.screen === 'race') });
        }
      }

      drawList.sort((a, b) => a.depth - b.depth);
      for (let i = 0; i < drawList.length; i += 1) drawList[i].fn();

      drawParticles(ctx, state.particles, proj);
      drawSkyBackdrop(ctx, w, h, state.animTime, state.camera.angle);

      const player = state.karts[0];
      if (state.screen === 'race' && player && player.boostTimer > 0) {
        drawSpeedLines(ctx, w, h, player.boostTimer, state.animTime);
      }
    },
  };
}
