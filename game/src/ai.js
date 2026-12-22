/**
 * Rival AI driver steering: racing line look-ahead, corner drift detection,
 * shortcut routing, hazard avoidance, and smart comeback item usage.
 */
import { ITEMS } from './config.js';
import { normalizeAngle } from './physics.js';

export function computeAiInput(kart, track, itemWorld, karts, raceTime, rng) {
  const player = karts.find((k) => k.isPlayer);
  const gapToPlayer = player ? kart.progress - player.progress : 0;

  // Mild dynamic pacing keeps packs close and races thrilling without breaking fairness.
  const paceAdjust = gapToPlayer > 0.25 ? 0.90 : gapToPlayer < -0.25 ? 1.06 : 1.0;
  const throttle = Math.min(1, kart.aiSkill * paceAdjust);

  // Check if this AI is on the lagoon boardwalk shortcut window.
  let tx = 0;
  let ty = 0;
  const onLagoonApproach = kart.trackU > 0.27 && kart.trackU < 0.44 && (kart.id === 'sage' || kart.place >= 4 || kart.index % 3 === 0);
  if (onLagoonApproach) {
    const nearLag = track.nearestLagoon(kart.x, kart.y);
    const nextIdx = Math.min(track.lagoonPath.length - 1, nearLag.idx + 4);
    tx = track.lagoonPath[nextIdx].x;
    ty = track.lagoonPath[nextIdx].y;
  } else {
    const lookAhead = 0.048 + Math.min(0.018, kart.speed / 28000);
    const sample = track.pointOnSpline(kart.trackU + lookAhead);
    const laneOffset = kart.aiBias + Math.sin(raceTime * 0.7 + kart.index * 1.9) * 32;
    tx = sample.x + sample.nx * Math.max(-88, Math.min(88, laneOffset));
    ty = sample.y + sample.ny * Math.max(-88, Math.min(88, laneOffset));
  }

  // Steer gently around nearby banana peels and oil slicks.
  for (const h of itemWorld.hazards) {
    const d = Math.hypot(h.x - kart.x, h.y - kart.y);
    if (d < 150 && d > 1) {
      tx -= (h.x - kart.x) * 0.75;
      ty -= (h.y - kart.y) * 0.75;
    }
  }

  const desired = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = normalizeAngle(desired - kart.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.55));
  const drift = Math.abs(diff) > 0.42 && kart.speed > 260 && kart.z < 2;

  // Decide whether to trigger held item.
  let useItem = false;
  if (kart.item !== ITEMS.NONE && kart.itemCooldown <= 0 && !kart.finished) {
    if (kart.item === ITEMS.BOOST && Math.abs(diff) < 0.28) useItem = rng.next() < 0.045;
    else if (kart.item === ITEMS.SHIELD) useItem = rng.next() < 0.03;
    else if (kart.item === ITEMS.BANANA) {
      const chased = karts.some((o) => o.id !== kart.id && Math.hypot(o.x - kart.x, o.y - kart.y) < 190 && o.progress < kart.progress);
      useItem = chased && rng.next() < 0.08;
    } else if (kart.item === ITEMS.ROCKET) {
      const target = karts.some((o) => {
        if (o.id === kart.id) return false;
        const dx = o.x - kart.x;
        const dy = o.y - kart.y;
        const dist = Math.hypot(dx, dy);
        const dot = (dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle)) / (dist || 1);
        return dist < 680 && dist > 90 && dot > 0.78;
      });
      useItem = target && rng.next() < 0.07;
    }
  }

  return { steer, throttle, drift, useItem };
}
