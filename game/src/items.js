/**
 * Item boxes, comeback-weighted roulette pickups, dropped bananas, honey rockets, boost bursts, and shields.
 */
import { ITEMS } from './config.js';
import { applyBoost, triggerSpin } from './physics.js';

export function createItemWorld(track) {
  return {
    boxes: track.itemSpawns.map((s) => ({ id: s.id, x: s.x, y: s.y, u: s.u, isShortcut: s.isShortcut, respawn: 0, phase: s.id * 0.65 })),
    hazards: [],
    rockets: [],
    nextId: 1,
  };
}

export function rollComebackItem(place, rng) {
  const r = rng.next();
  if (place <= 1) {
    if (r < 0.48) return ITEMS.BANANA;
    if (r < 0.80) return ITEMS.SHIELD;
    return ITEMS.BOOST;
  }
  if (place <= 3) {
    if (r < 0.30) return ITEMS.ROCKET;
    if (r < 0.56) return ITEMS.BANANA;
    if (r < 0.80) return ITEMS.BOOST;
    return ITEMS.SHIELD;
  }
  // Trailing karts get comeback-heavy Rockets and Boosts!
  if (r < 0.46) return ITEMS.ROCKET;
  if (r < 0.80) return ITEMS.BOOST;
  return ITEMS.SHIELD;
}

export function useKartItem(kart, itemWorld, karts, effects) {
  if (kart.item === ITEMS.NONE || kart.spinTimer > 0) return false;
  const used = kart.item;
  kart.item = ITEMS.NONE;
  kart.itemCooldown = 0.25;

  if (used === ITEMS.BOOST) {
    applyBoost(kart, 1.35, 285);
    if (effects?.onBoost) effects.onBoost(kart, 3);
  } else if (used === ITEMS.SHIELD) {
    kart.shieldTimer = 6.5;
    if (effects?.onShield) effects.onShield(kart);
  } else if (used === ITEMS.BANANA) {
    const bx = kart.x - Math.cos(kart.angle) * 44;
    const by = kart.y - Math.sin(kart.angle) * 44;
    itemWorld.hazards.push({ id: itemWorld.nextId++, kind: ITEMS.BANANA, ownerId: kart.id, x: bx, y: by, age: 0 });
    if (effects?.onItemUse) effects.onItemUse(kart, used);
  } else if (used === ITEMS.ROCKET) {
    const rx = kart.x + Math.cos(kart.angle) * 44;
    const ry = kart.y + Math.sin(kart.angle) * 44;
    // Target the closest rival kart ahead within a generous cone.
    let targetId = null;
    let bestScore = Infinity;
    for (const k of karts) {
      if (k.id === kart.id || k.finished) continue;
      const dx = k.x - kart.x;
      const dy = k.y - kart.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 950 || dist < 40) continue;
      const dot = (dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle)) / dist;
      if (dot > 0.35 && dist < bestScore) {
        bestScore = dist;
        targetId = k.id;
      }
    }
    itemWorld.rockets.push({
      id: itemWorld.nextId++,
      ownerId: kart.id,
      targetId,
      x: rx,
      y: ry,
      angle: kart.angle,
      speed: Math.max(790, kart.speed + 360),
      life: 2.6,
    });
    if (effects?.onItemUse) effects.onItemUse(kart, used);
  }
  return true;
}

export function stepItemWorld(itemWorld, karts, dt, rng, effects) {
  // Update respawning item boxes and check pickups.
  for (const box of itemWorld.boxes) {
    box.phase += dt * 3.1;
    if (box.respawn > 0) {
      box.respawn = Math.max(0, box.respawn - dt);
      continue;
    }
    for (const k of karts) {
      if (k.z > 48) continue;
      if (Math.hypot(k.x - box.x, k.y - box.y) < 42) {
        box.respawn = 4.2;
        if (k.item === ITEMS.NONE) {
          k.item = rollComebackItem(k.place, rng);
          if (effects?.onPickup) effects.onPickup(k, k.item, box);
        } else {
          if (effects?.onPickup) effects.onPickup(k, null, box);
        }
        break;
      }
    }
  }

  // Update dropped bananas.
  for (let i = itemWorld.hazards.length - 1; i >= 0; i -= 1) {
    const h = itemWorld.hazards[i];
    h.age += dt;
    let consumed = false;
    for (const k of karts) {
      if (k.z > 24) continue;
      if (h.ownerId === k.id && h.age < 0.85) continue;
      if (Math.hypot(k.x - h.x, k.y - h.y) < 34) {
        const res = triggerSpin(k, 0.72);
        if (res === 'spun') {
          const owner = karts.find((c) => c.id === h.ownerId);
          if (owner && owner.id !== k.id) owner.hitsDealt += 1;
          if (effects?.onSpin) effects.onSpin(k, 'banana');
        } else if (res === 'shielded' && effects?.onShieldPop) {
          effects.onShieldPop(k);
        }
        consumed = true;
        break;
      }
    }
    if (consumed || h.age > 32) itemWorld.hazards.splice(i, 1);
  }

  // Update homing honey rockets.
  for (let i = itemWorld.rockets.length - 1; i >= 0; i -= 1) {
    const r = itemWorld.rockets[i];
    r.life -= dt;
    if (r.targetId) {
      const target = karts.find((k) => k.id === r.targetId);
      if (target) {
        const want = Math.atan2(target.y - r.y, target.x - r.x);
        let diff = want - r.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        r.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
      }
    }
    r.x += Math.cos(r.angle) * r.speed * dt;
    r.y += Math.sin(r.angle) * r.speed * dt;

    let hit = false;
    for (const k of karts) {
      if (k.id === r.ownerId && r.life > 2.35) continue;
      if (Math.hypot(k.x - r.x, k.y - r.y) < 38) {
        const res = triggerSpin(k, 0.72);
        if (res === 'spun') {
          const owner = karts.find((c) => c.id === r.ownerId);
          if (owner && owner.id !== k.id) owner.hitsDealt += 1;
          if (effects?.onSpin) effects.onSpin(k, 'rocket');
        } else if (res === 'shielded' && effects?.onShieldPop) {
          effects.onShieldPop(k);
        }
        hit = true;
        break;
      }
    }
    if (hit || r.life <= 0) itemWorld.rockets.splice(i, 1);
  }
}
