/**
 * Closed Catmull-Rom circuit builder for Marigold Boardwalk, with two boardwalk shortcuts,
 * surface classification, boost pads, ramps, oil slicks, item box rows, and scenic prop scatter.
 */
import { createRandom } from './config.js';

const MAIN_CONTROL_POINTS = [
  { x: -1160, y: 420 },
  { x: -1160, y: -120 },
  { x: -1100, y: -680 },
  { x: -660, y: -1120 },
  { x: -100, y: -1160 },
  { x: 460, y: -1380 },
  { x: 1080, y: -1160 },
  { x: 1280, y: -560 },
  { x: 1060, y: -20 },
  { x: 650, y: 260 },
  { x: 960, y: 760 },
  { x: 520, y: 1140 },
  { x: -120, y: 1020 },
  { x: -640, y: 1140 },
  { x: -1060, y: 860 },
];

const SHORTCUT_LAGOON_POINTS = [
  { x: -140, y: -1140 },
  { x: 180, y: -920 },
  { x: 600, y: -840 },
  { x: 960, y: -740 },
  { x: 1245, y: -560 },
];

const SHORTCUT_APEX_POINTS = [
  { x: -720, y: 1090 },
  { x: -820, y: 810 },
  { x: -975, y: 625 },
  { x: -1072, y: 472 },
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function sampleClosedSpline(points, totalSamples) {
  const n = points.length;
  const raw = [];
  for (let i = 0; i < totalSamples; i += 1) {
    const f = (i / totalSamples) * n;
    const idx = Math.floor(f);
    const t = f - idx;
    const p0 = points[(idx - 1 + n) % n];
    const p1 = points[idx % n];
    const p2 = points[(idx + 1) % n];
    const p3 = points[(idx + 2) % n];
    raw.push(catmullRom(p0, p1, p2, p3, t));
  }
  const samples = [];
  let length = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const prev = raw[(i - 1 + raw.length) % raw.length];
    const cur = raw[i];
    const next = raw[(i + 1) % raw.length];
    if (i > 0) length += Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const ux = tx / len;
    const uy = ty / len;
    samples.push({ x: cur.x, y: cur.y, tx: ux, ty: uy, nx: -uy, ny: ux, angle: Math.atan2(uy, ux), dist: length, u: 0 });
  }
  const last = raw[raw.length - 1];
  const first = raw[0];
  length += Math.hypot(first.x - last.x, first.y - last.y);
  for (let i = 0; i < samples.length; i += 1) samples[i].u = samples[i].dist / length;
  return { samples, length };
}

function sampleOpenSpline(points, totalSamples) {
  const n = points.length;
  const raw = [];
  for (let i = 0; i <= totalSamples; i += 1) {
    const f = (i / totalSamples) * (n - 1);
    const idx = Math.min(n - 2, Math.floor(f));
    const t = f - idx;
    const p0 = points[Math.max(0, idx - 1)];
    const p1 = points[idx];
    const p2 = points[idx + 1];
    const p3 = points[Math.min(n - 1, idx + 2)];
    raw.push(catmullRom(p0, p1, p2, p3, t));
  }
  return raw.map((cur, i) => {
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    return { x: cur.x, y: cur.y, tx: tx / len, ty: ty / len, nx: -ty / len, ny: tx / len, angle: Math.atan2(ty, tx) };
  });
}

function pointOnSpline(samples, u) {
  const wrapped = ((u % 1) + 1) % 1;
  const idx = Math.floor(wrapped * samples.length) % samples.length;
  return samples[idx];
}

function nearestOnPolyline(samples, x, y, closed) {
  let bestDistSq = Infinity;
  let bestIdx = 0;
  let bestSigned = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    const dx = x - s.x;
    const dy = y - s.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
      bestSigned = dx * s.nx + dy * s.ny;
    }
  }
  return { idx: bestIdx, sample: samples[bestIdx], dist: Math.sqrt(bestDistSq), signedOffset: bestSigned, u: closed ? samples[bestIdx].u : bestIdx / (samples.length - 1) };
}

export function buildTrack(seed = 7) {
  const rng = createRandom(seed * 9137 + 17);
  const { samples, length } = sampleClosedSpline(MAIN_CONTROL_POINTS, 260);
  const lagoonPath = sampleOpenSpline(SHORTCUT_LAGOON_POINTS, 42);
  const apexPath = sampleOpenSpline(SHORTCUT_APEX_POINTS, 26);
  const roadHalfWidth = 136;
  const curbWidth = 22;
  const shortcutHalfWidth = 68;
  const apexHalfWidth = 60;

  const lagoonPool = { x: 470, y: -1020, rx: 470, ry: 230, rot: 0.14 };
  // Decorative foaming coastal coves strictly outside the driving corridor.
  const sideCoves = [
    { x: -1690, y: 500, rx: 122, ry: 78, rot: -0.2 },
    { x: -1695, y: -115, rx: 128, ry: 82, rot: 0.2 },
    { x: 520, y: -415, rx: 126, ry: 82, rot: 0.34 },
  ];
  const sandZones = [
    { x: -1160, y: -960, rx: 320, ry: 170, rot: -0.6 },
    { x: 1080, y: -1040, rx: 430, ry: 260, rot: 0.4 },
    { x: -860, y: 740, rx: 280, ry: 190, rot: 0.2 },
    { x: 850, y: 780, rx: 290, ry: 220, rot: -0.35 },
  ];

  // Finish line sits at u = 0.055 heading due north on the west straight.
  const finishU = 0.06;
  const finish = pointOnSpline(samples, finishU);

  const boostPads = [
    { u: 0.088, offset: 0, width: 76, length: 92 },
    { u: 0.23, offset: -40, width: 70, length: 90 },
    { u: 0.47, offset: 36, width: 72, length: 90 },
    { u: 0.67, offset: 0, width: 76, length: 92 },
    { u: 0.964, offset: -58, width: 68, length: 88 },
  ].map((p) => {
    const s = pointOnSpline(samples, p.u);
    return { x: s.x + s.nx * p.offset, y: s.y + s.ny * p.offset, angle: s.angle, width: p.width, length: p.length, isShortcut: false };
  });

  // Add boost pads on both shortcuts!
  const lagMid = lagoonPath[8];
  boostPads.push({ x: lagMid.x, y: lagMid.y, angle: lagMid.angle, width: 66, length: 88, isShortcut: true });
  const apexMid = apexPath[10];
  boostPads.push({ x: apexMid.x, y: apexMid.y, angle: apexMid.angle, width: 60, length: 78, isShortcut: true });

  const ramps = [
    { u: 0.125, offset: -62, width: 72, length: 88, power: 465 },
    { u: 0.415, offset: -54, width: 72, length: 88, power: 470 },
    { u: 0.575, offset: 48, width: 72, length: 88, power: 470 },
  ].map((r) => {
    const s = pointOnSpline(samples, r.u);
    return { x: s.x + s.nx * r.offset, y: s.y + s.ny * r.offset, angle: s.angle, width: r.width, length: r.length, power: r.power };
  });
  const lagJump = lagoonPath[22];
  ramps.push({ x: lagJump.x, y: lagJump.y, angle: lagJump.angle, width: 78, length: 94, power: 530 });

  const oilSlicks = [
    { u: 0.19, offset: 58, rx: 52, ry: 30 },
    { u: 0.34, offset: -52, rx: 54, ry: 32 },
    { u: 0.62, offset: -54, rx: 58, ry: 32 },
    { u: 0.78, offset: 48, rx: 50, ry: 30 },
    { u: 0.945, offset: 66, rx: 46, ry: 28 },
  ].map((o) => {
    const s = pointOnSpline(samples, o.u);
    return { x: s.x + s.nx * o.offset, y: s.y + s.ny * o.offset, rx: o.rx, ry: o.ry, angle: s.angle + 0.3 };
  });

  const itemBoxRows = [
    { u: 0.102, count: 4, spread: 64 },
    { u: 0.205, count: 4, spread: 64 },
    { u: 0.32, count: 4, spread: 62 },
    { u: 0.515, count: 4, spread: 62 },
    { u: 0.715, count: 4, spread: 64 },
    { u: 0.000, count: 4, spread: 56 },
  ];
  const itemSpawns = [];
  let boxId = 0;
  for (const row of itemBoxRows) {
    const s = pointOnSpline(samples, row.u);
    for (let i = 0; i < row.count; i += 1) {
      const off = (i - (row.count - 1) / 2) * row.spread;
      itemSpawns.push({ id: boxId++, x: s.x + s.nx * off, y: s.y + s.ny * off, u: row.u, isShortcut: false });
    }
  }
  const lagItem = lagoonPath[16];
  itemSpawns.push({ id: boxId++, x: lagItem.x, y: lagItem.y, u: 0.36, isShortcut: true });

  // Staggered 2-by-2 starting grid just behind the finish line (clear of item rows!).
  const gridSlots = [];
  for (let i = 0; i < 7; i += 1) {
    const back = 72 + i * 48;
    const lane = (i % 2 === 0 ? -1 : 1) * 58;
    const u = ((finishU - back / length) + 1) % 1;
    const s = pointOnSpline(samples, u);
    gridSlots.push({ x: s.x + s.nx * lane, y: s.y + s.ny * lane, angle: s.angle, u });
  }

  // Helper to check lagoon ellipse membership.
  function inEllipse(x, y, e, scale = 1) {
    const dx = x - e.x;
    const dy = y - e.y;
    const c = Math.cos(-e.rot);
    const s = Math.sin(-e.rot);
    const lx = (dx * c - dy * s) / (e.rx * scale);
    const ly = (dx * s + dy * c) / (e.ry * scale);
    return lx * lx + ly * ly <= 1;
  }

  function classifySurface(x, y) {
    const lag = nearestOnPolyline(lagoonPath, x, y, false);
    if (lag.dist <= shortcutHalfWidth) return 'boardwalk';
    const apx = nearestOnPolyline(apexPath, x, y, false);
    if (apx.dist <= apexHalfWidth) return 'boardwalk';

    for (const o of oilSlicks) {
      const dx = x - o.x;
      const dy = y - o.y;
      const c = Math.cos(-o.angle);
      const sn = Math.sin(-o.angle);
      const lx = (dx * c - dy * sn) / o.rx;
      const ly = (dx * sn + dy * c) / o.ry;
      if (lx * lx + ly * ly <= 1) return 'oil';
    }

    const main = nearestOnPolyline(samples, x, y, true);
    if (main.dist <= roadHalfWidth - 10) return 'road';
    if (main.dist <= roadHalfWidth + curbWidth) return 'curb';

    if (inEllipse(x, y, lagoonPool, 0.94)) return 'water';
    for (const z of sandZones) {
      if (inEllipse(x, y, z, 1)) return 'sand';
    }
    return 'grass';
  }

  // Scenic props scattered safely outside road, shortcuts, and lagoon.
  const props = [];
  const standLeft = { x: finish.x - 245, y: finish.y - 30, angle: finish.angle + Math.PI / 2, kind: 'grandstand', color: '#FF5D73' };
  const standRight = { x: finish.x + 245, y: finish.y + 40, angle: finish.angle - Math.PI / 2, kind: 'grandstand', color: '#2EC4B6' };
  const standSouth = { x: 460, y: 1380, angle: -Math.PI / 2, kind: 'grandstand', color: '#FF9F1C' };
  props.push(standLeft, standRight, standSouth);

  props.push(
    { x: -1620, y: -420, angle: 0, kind: 'windmill', color: '#FF9F1C', scale: 1.2 },
    { x: 1580, y: 380, angle: 0.4, kind: 'windmill', color: '#FF4D6D', scale: 1.1 },
    { x: -1535, y: 555, kind: 'lighthouse', scale: 0.94 },
    { x: -805, y: 315, kind: 'ferrisWheel', scale: 1.02 },
    { x: -1415, y: 675, kind: 'bunting', color: '#FF4D6D', scale: 0.95 },
    { x: -825, y: 485, kind: 'bunting', color: '#2EC4B6', scale: 0.92 },
    { x: -1485, y: 245, kind: 'bunting', color: '#FF9F1C', scale: 0.95 },
    { x: -615, y: 260, kind: 'bunting', color: '#8E54E9', scale: 0.95 },
    { x: 580, y: -550, kind: 'bunting', color: '#FF4D6D', scale: 0.95 },
    { x: -1625, y: 635, kind: 'umbrella', color: '#FF4D6D', scale: 0.94, towel: true },
    { x: -1485, y: 425, kind: 'umbrella', color: '#2EC4B6', scale: 0.92, towel: true },
    { x: -735, y: 565, kind: 'umbrella', color: '#FF9F1C', scale: 0.98, towel: true },
    { x: -760, y: 710, kind: 'umbrella', color: '#8E54E9', scale: 0.95, towel: true },
    { x: -1515, y: -75, kind: 'umbrella', color: '#FFD166', scale: 0.95, towel: true },
    { x: -650, y: -35, kind: 'umbrella', color: '#FF4D6D', scale: 0.95, towel: true },
    { x: -710, y: 120, kind: 'umbrella', color: '#2EC4B6', scale: 0.96, towel: true },
    { x: -1615, y: 125, kind: 'palm', scale: 1.02 },
    { x: 465, y: -495, kind: 'umbrella', color: '#2EC4B6', scale: 1.0, towel: true },
    { x: 645, y: -445, kind: 'umbrella', color: '#FF9F1C', scale: 0.95, towel: true },
    { x: -1720, y: 580, kind: 'palm', scale: 1.05 },
    { x: -1560, y: 195, kind: 'palm', scale: 0.95 },
    { x: 390, y: -420, kind: 'palm', scale: 1.0 },
    { x: -580, y: -460, angle: 0, kind: 'balloon', color: '#FF4D6D', altColor: '#FFD166', height: 240, phase: 0.4 },
    { x: 240, y: 520, angle: 0, kind: 'balloon', color: '#2EC4B6', altColor: '#FFF3E4', height: 265, phase: 1.7 },
    { x: -1680, y: 960, angle: 0, kind: 'balloon', color: '#8E54E9', altColor: '#FFD166', height: 220, phase: 2.8 },
    { x: 760, y: -1580, angle: 0, kind: 'balloon', color: '#FF9F1C', altColor: '#FFF3E4', height: 245, phase: 4.1 },
  );

  // Add festive striped umbrellas and lollipop candy trees.
  const umbrellaColors = ['#FF4D6D', '#2EC4B6', '#FF9F1C', '#8E54E9', '#FFD166'];
  for (let i = 0; i < 180; i += 1) {
    const px = rng.range(-1820, 1820);
    const py = rng.range(-1740, 1580);
    const main = nearestOnPolyline(samples, px, py, true);
    if (main.dist < roadHalfWidth + 88) continue;
    if (nearestOnPolyline(lagoonPath, px, py, false).dist < shortcutHalfWidth + 68) continue;
    if (nearestOnPolyline(apexPath, px, py, false).dist < apexHalfWidth + 68) continue;
    if (inEllipse(px, py, lagoonPool, 1.02)) continue;
    if (sideCoves.some((c) => inEllipse(px, py, c, 1.28))) continue;
    if (props.some((p) => Math.hypot(p.x - px, p.y - py) < (p.kind === 'grandstand' ? 165 : p.kind === 'ferrisWheel' || p.kind === 'lighthouse' ? 130 : 105))) continue;
    const onSand = sandZones.some((z) => inEllipse(px, py, z, 0.96));
    if (onSand) {
      props.push({ x: px, y: py, kind: i % 3 === 0 ? 'palm' : 'umbrella', color: umbrellaColors[i % umbrellaColors.length], scale: rng.range(0.85, 1.2) });
    } else {
      const r = rng.next();
      const kind = r < 0.56 ? 'tree' : r < 0.80 ? 'bush' : 'candyPost';
      props.push({ x: px, y: py, kind, color: r < 0.25 ? '#FF758F' : r < 0.5 ? '#52B788' : '#38B000', altColor: umbrellaColors[i % umbrellaColors.length], scale: rng.range(0.82, 1.25) });
    }
  }

  return {
    name: 'Marigold Boardwalk',
    samples,
    length,
    lagoonPath,
    apexPath,
    roadHalfWidth,
    curbWidth,
    shortcutHalfWidth,
    apexHalfWidth,
    lagoonPool,
    sideCoves,
    sandZones,
    finish,
    finishU,
    boostPads,
    ramps,
    oilSlicks,
    itemSpawns,
    gridSlots,
    props,
    worldBounds: { minX: -2050, maxX: 2050, minY: -1950, maxY: 1850 },
    pointOnSpline: (u) => pointOnSpline(samples, u),
    nearestMain: (x, y) => nearestOnPolyline(samples, x, y, true),
    nearestLagoon: (x, y) => nearestOnPolyline(lagoonPath, x, y, false),
    nearestApex: (x, y) => nearestOnPolyline(apexPath, x, y, false),
    classifySurface,
  };
}
