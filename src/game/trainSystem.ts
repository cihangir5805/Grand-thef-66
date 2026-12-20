export interface TrainStationDef {
  id: string;
  name: string;
  shortName: string;
  x: number;
  y: number;
  /** Arc-length position along the closed railway loop */
  s: number;
  /** Side of the platform relative to track normal */
  platformSide: 1 | -1;
  /** Facing angle along track tangent */
  angle: number;
  description: string;
}

export interface TrainState {
  /** Locomotive front arc-length position along the closed loop */
  s: number;
  /** Signed speed along the track (positive = clockwise, negative = reverse) */
  speed: number;
  occupiedByPlayer: boolean;
  lastStationId: string;
  nextStationId: string;
  totalTrips: number;
  hornTimer: number;
  /** Cached world coordinates for rendering/proximity checks */
  x: number;
  y: number;
  z: number;
  angle: number;
  coaches: Array<{ x: number; y: number; z: number; angle: number }>;
}

export const TRAIN_REWARD_CASH = 2500;
export const TRAIN_REWARD_RESPECT = 35;
export const TRAIN_MAX_SPEED = 360;
export const TRAIN_CAR_SPACING = 112;
export const TRAIN_TRACK_Y_BASE = 1.6;
export const TRAIN_BRIDGE_Y = 6.2;

// Closed perimeter railway loop encircling Merkez, Airport, Yenişehir & Crossing the Bay on a West Steel Bridge
export const TRAIN_LOOP_BOUNDS = {
  xMin: 175,
  xMax: 6160,
  yMin: 110,
  yMax: 5880,
  cornerRadius: 190,
};

interface TrackSample {
  x: number;
  y: number;
  s: number;
  angle: number;
}

function buildTrackLoop(): { samples: TrackSample[]; totalLength: number } {
  const { xMin, xMax, yMin, yMax, cornerRadius: r } = TRAIN_LOOP_BOUNDS;
  const pts: Array<[number, number]> = [];

  const addArc = (cx: number, cy: number, startAng: number, endAng: number, steps = 10) => {
    for (let i = 0; i <= steps; i++) {
      const a = startAng + ((endAng - startAng) * i) / steps;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };

  // Clockwise loop starting from NW tangent going East along north edge
  // 1. Top edge (y = yMin, moving +X)
  for (let x = xMin + r; x <= xMax - r; x += 120) pts.push([x, yMin]);
  // NE corner arc
  addArc(xMax - r, yMin + r, -Math.PI * 0.5, 0);
  // 2. East edge (x = xMax, moving +Y)
  for (let y = yMin + r; y <= yMax - r; y += 120) pts.push([xMax, y]);
  // SE corner arc
  addArc(xMax - r, yMax - r, 0, Math.PI * 0.5);
  // 3. South edge (y = yMax, moving -X)
  for (let x = xMax - r; x >= xMin + r; x -= 120) pts.push([x, yMax]);
  // SW corner arc
  addArc(xMin + r, yMax - r, Math.PI * 0.5, Math.PI);
  // 4. West edge (x = xMin, moving -Y)
  for (let y = yMax - r; y >= yMin + r; y -= 120) pts.push([xMin, y]);
  // NW corner arc
  addArc(xMin + r, yMin + r, Math.PI, Math.PI * 1.5);

  // Deduplicate adjacent identical points and compute arc length
  const clean: Array<[number, number]> = [];
  for (const p of pts) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1) {
      clean.push(p);
    }
  }
  if (clean.length > 1) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 1) {
      clean.pop();
    }
  }

  const samples: TrackSample[] = [];
  let accum = 0;
  for (let i = 0; i < clean.length; i++) {
    const curr = clean[i];
    const next = clean[(i + 1) % clean.length];
    const prev = clean[(i - 1 + clean.length) % clean.length];
    if (i > 0) {
      accum += Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    }
    const angle = Math.atan2(next[1] - curr[1], next[0] - curr[0]);
    samples.push({ x: curr[0], y: curr[1], s: accum, angle });
  }
  const last = clean[clean.length - 1];
  const first = clean[0];
  const totalLength = accum + Math.hypot(first[0] - last[0], first[1] - last[1]);

  return { samples, totalLength };
}

const TRACK_DATA = buildTrackLoop();
export const TRAIN_TRACK_SAMPLES = TRACK_DATA.samples;
export const TRAIN_TRACK_LENGTH = TRACK_DATA.totalLength;

export function wrapTrackS(s: number): number {
  const L = TRAIN_TRACK_LENGTH;
  return ((s % L) + L) % L;
}

export function isTrackOnBridge(x: number, y: number): boolean {
  return x < 340 && y >= 2005 && y <= 2615;
}

export function sampleTrainTrack(rawS: number): {
  x: number;
  y: number;
  z: number;
  angle: number;
} {
  const s = wrapTrackS(rawS);
  const samples = TRAIN_TRACK_SAMPLES;
  const n = samples.length;

  let idx = 0;
  while (idx < n - 1 && samples[idx + 1].s <= s) {
    idx++;
  }

  const a = samples[idx];
  const b = samples[(idx + 1) % n];
  const segEnd = idx === n - 1 ? TRAIN_TRACK_LENGTH : b.s;
  const segLen = Math.max(0.001, segEnd - a.s);
  const t = Math.max(0, Math.min(1, (s - a.s) / segLen));

  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const angle = Math.atan2(b.y - a.y, b.x - a.x);

  // Smooth ramp up onto the west steel railway bridge across the salty bay
  let z = TRAIN_TRACK_Y_BASE;
  if (x < 340) {
    if (y >= 2045 && y <= 2575) {
      z = TRAIN_BRIDGE_Y;
    } else if (y > 1920 && y < 2045) {
      const k = (y - 1920) / 125;
      z = TRAIN_TRACK_Y_BASE + (TRAIN_BRIDGE_Y - TRAIN_TRACK_Y_BASE) * k;
    } else if (y > 2575 && y < 2700) {
      const k = 1 - (y - 2575) / 125;
      z = TRAIN_TRACK_Y_BASE + (TRAIN_BRIDGE_Y - TRAIN_TRACK_Y_BASE) * k;
    }
  }

  return { x, y, z, angle };
}

function findNearestTrackS(tx: number, ty: number): number {
  let bestS = 0;
  let bestDist = Infinity;
  for (const smp of TRAIN_TRACK_SAMPLES) {
    const d = Math.hypot(smp.x - tx, smp.y - ty);
    if (d < bestDist) {
      bestDist = d;
      bestS = smp.s;
    }
  }
  return bestS;
}

export function distanceToTrainTrack(px: number, py: number): number {
  const { xMin, xMax, yMin, yMax } = TRAIN_LOOP_BOUNDS;
  const dx = Math.max(Math.abs(px - xMin), 0);
  const dLeft = py >= yMin && py <= yMax ? dx : Infinity;
  const dRight = py >= yMin && py <= yMax ? Math.abs(px - xMax) : Infinity;
  const dTop = px >= xMin && px <= xMax ? Math.abs(py - yMin) : Infinity;
  const dBot = px >= xMin && px <= xMax ? Math.abs(py - yMax) : Infinity;
  return Math.min(dLeft, dRight, dTop, dBot);
}

// 4 Distinct Train Stations on different sides of the island (no profession required!)
export const TRAIN_STATIONS: TrainStationDef[] = (() => {
  const defs: Array<{
    id: string;
    name: string;
    shortName: string;
    x: number;
    y: number;
    platformSide: 1 | -1;
    description: string;
  }> = [
    {
      id: 'st_west',
      name: 'Batı / Liman İstasyonu',
      shortName: 'Batı Garı',
      x: 175,
      y: 1520,
      platformSide: 1,
      description: 'Merkez ve Tez Deniz Limanı yakınındaki ana batı tren istasyonu. Meslek gerekmeden binip sürün!',
    },
    {
      id: 'st_north',
      name: 'Kuzey / Havalimanı İstasyonu',
      shortName: 'Kuzey Garı',
      x: 2080,
      y: 110,
      platformSide: 1,
      description: 'Kuzey sahil hattı ve Havalimanı kavşağı tren istasyonu.',
    },
    {
      id: 'st_east',
      name: 'Doğu / Yenişehir İstasyonu',
      shortName: 'Doğu Garı',
      x: 6160,
      y: 3960,
      platformSide: -1,
      description: 'Yenişehir tarlaları ve sanayi bölgesi arasındaki doğu tren istasyonu.',
    },
    {
      id: 'st_south',
      name: 'Güney / Sahil İstasyonu',
      shortName: 'Güney Garı',
      x: 2560,
      y: 5880,
      platformSide: -1,
      description: 'Güney tuzlu deniz manzaralı sahil tren istasyonu.',
    },
  ];

  return defs.map((d) => {
    const s = findNearestTrackS(d.x, d.y);
    const pose = sampleTrainTrack(s);
    return {
      ...d,
      x: pose.x,
      y: pose.y,
      s,
      angle: pose.angle,
    };
  });
})();

export function getNextStation(lastStationId: string, speedSign = 1): TrainStationDef {
  const idx = TRAIN_STATIONS.findIndex((st) => st.id === lastStationId);
  if (idx < 0) return TRAIN_STATIONS[0];
  const step = speedSign >= 0 ? 1 : -1;
  return TRAIN_STATIONS[(idx + step + TRAIN_STATIONS.length) % TRAIN_STATIONS.length];
}

export function createInitialTrainState(): TrainState {
  const startStation = TRAIN_STATIONS[0]; // West / Harbor Station right near town
  const startS = startStation.s;
  const loco = sampleTrainTrack(startS);
  const c1 = sampleTrainTrack(startS - TRAIN_CAR_SPACING);
  const c2 = sampleTrainTrack(startS - TRAIN_CAR_SPACING * 2);

  return {
    s: startS,
    speed: 0,
    occupiedByPlayer: false,
    lastStationId: startStation.id,
    nextStationId: TRAIN_STATIONS[1].id,
    totalTrips: 0,
    hornTimer: 0,
    x: loco.x,
    y: loco.y,
    z: loco.z,
    angle: loco.angle,
    coaches: [
      { x: c1.x, y: c1.y, z: c1.z, angle: c1.angle },
      { x: c2.x, y: c2.y, z: c2.z, angle: c2.angle },
    ],
  };
}

export function syncTrainPose(train: TrainState): void {
  const loco = sampleTrainTrack(train.s);
  train.x = loco.x;
  train.y = loco.y;
  train.z = loco.z;
  train.angle = loco.angle;
  for (let i = 0; i < train.coaches.length; i++) {
    const pose = sampleTrainTrack(train.s - TRAIN_CAR_SPACING * (i + 1));
    train.coaches[i].x = pose.x;
    train.coaches[i].y = pose.y;
    train.coaches[i].z = pose.z;
    train.coaches[i].angle = pose.angle;
  }
}

export function getCircularTrackDistance(sA: number, sB: number): number {
  const diff = Math.abs(wrapTrackS(sA) - wrapTrackS(sB));
  return Math.min(diff, TRAIN_TRACK_LENGTH - diff);
}
