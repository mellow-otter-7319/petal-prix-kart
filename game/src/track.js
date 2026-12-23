// The Petal Prix circuit: a closed Catmull-Rom spline through blossom country,
// sampled once into an arc-length table every other system reads (physics for
// off-road checks, AI for racing lines, the minimap for its outline).
// A gravel shortcut chords the western hairpin: slower surface, shorter line,
// and a pair of boost pads on the exit reward anyone who finds it.

export const TRACK_WIDTH = 196;
export const TOTAL_LAPS = 3;

const CONTROL = [
  [0, -720], [680, -780], [1140, -460], [880, -90], [1240, 290], [820, 690],
  [180, 560], [-240, 830], [-840, 660], [-1140, 170], [-730, -140],
  [-1040, -540], [-460, -770],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

const SAMPLES = [];
{
  const n = CONTROL.length, per = 72;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i], p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < per; j++) SAMPLES.push(catmull(p0, p1, p2, p3, j / per));
  }
}
export const POINTS = SAMPLES.map(([x, y]) => ({ x, y }));
export const COUNT = POINTS.length;
export const SEG = [];
export let LENGTH = 0;
for (let i = 0; i < COUNT; i++) {
  const a = POINTS[i], b = POINTS[(i + 1) % COUNT];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  SEG.push(len); LENGTH += len;
}
export const CUM = [0];
for (let i = 0; i < COUNT; i++) CUM.push(CUM[i] + SEG[i]);

export function pointAt(distance) {
  let d = ((distance % LENGTH) + LENGTH) % LENGTH;
  let lo = 0, hi = COUNT;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (CUM[mid + 1] < d) lo = mid + 1; else hi = mid; }
  const i = lo % COUNT, a = POINTS[i], b = POINTS[(i + 1) % COUNT];
  const t = SEG[i] ? (d - CUM[i]) / SEG[i] : 0;
  const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1;
  return { x: a.x + dx * t, y: a.y + dy * t, tx: dx / m, ty: dy / m, index: i };
}

/** Nearest centreline sample near `hint`, with signed lateral offset (left +). */
export function nearest(x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let k = -46; k <= 46; k++) {
    const i = ((hint + k) % COUNT + COUNT) % COUNT;
    const dx = x - POINTS[i].x, dy = y - POINTS[i].y, d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const a = POINTS[best], b = POINTS[(best + 1) % COUNT];
  const tx = b.x - a.x, ty = b.y - a.y, m = Math.hypot(tx, ty) || 1;
  const lateral = ((x - a.x) * -ty + (y - a.y) * tx) / m;
  return { index: best, dist: Math.sqrt(bestD), lateral, along: CUM[best] };
}

// The shortcut: a gravel chord across the western hairpin (samples near the
// -730,-140 control point). onShortcut() is a capsule test around the chord.
export const SHORTCUT = { ax: -1010, ay: -330, bx: -700, by: 60, width: 118 };
export function onShortcut(x, y) {
  const { ax, ay, bx, by, width } = SHORTCUT;
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < width / 2;
}

/** Item-box rows and boost pads, placed by arc distance so they sit on the road. */
export const ITEM_ROWS = [0.10, 0.34, 0.58, 0.82].map((f) => f * LENGTH);
export const BOOST_PADS = [0.18, 0.42, 0.66, 0.88].map((f) => f * LENGTH);
export const PETAL_ARCS = [0.05, 0.28, 0.52, 0.76].map((f) => f * LENGTH);

/** Deterministic decoration: trees, blossom canopies and flowers off the road. */
export function makeDecor(seed = 7) {
  let s = seed * 2654435761 >>> 0;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const trees = [], flowers = [], tufts = [];
  const clearOfRoad = (x, y, margin) => {
    for (let i = 0; i < COUNT; i += 6) {
      const dx = x - POINTS[i].x, dy = y - POINTS[i].y;
      if (dx * dx + dy * dy < margin * margin) return false;
    }
    return !onShortcut(x, y);
  };
  for (let i = 0; i < 900 && trees.length < 240; i++) {
    const x = -1500 + rnd() * 3000, y = -1050 + rnd() * 2100;
    if (clearOfRoad(x, y, TRACK_WIDTH / 2 + 46)) trees.push({ x, y, r: 26 + rnd() * 30, blossom: rnd() < 0.42, shade: rnd() });
  }
  for (let i = 0; i < 2600 && flowers.length < 700; i++) {
    const x = -1450 + rnd() * 2900, y = -1000 + rnd() * 2000;
    if (clearOfRoad(x, y, TRACK_WIDTH / 2 + 8)) flowers.push({ x, y, c: rnd() });
  }
  for (let i = 0; i < 1600 && tufts.length < 500; i++) {
    const x = -1450 + rnd() * 2900, y = -1000 + rnd() * 2000;
    tufts.push({ x, y, a: rnd() * Math.PI });
  }
  return { trees, flowers, tufts };
}
