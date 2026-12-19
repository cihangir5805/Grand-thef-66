export type TerrainSurface = 'asphalt' | 'runway' | 'dirt' | 'grass' | 'rock' | 'water';

export const WORLD_SIZE = 6000;
export const ROAD_LINES_X = [320, 720, 1120, 1520, 1920, 2320];
export const ROAD_LINES_Y = [320, 720, 1120, 1520, 1920];
export const ROAD_WIDTH = 132;

export const AIRPORT_BOUNDS = {
  xMin: 2430,
  xMax: 4120,
  yMin: 260,
  yMax: 2000,
};

export const AIRPORT_APRON = {
  x: 2460,
  y: 400,
  w: 540,
  h: 1520,
};

// Main North-South Runway 18/36
export const AIRPORT_RUNWAY = {
  x: 3120,
  y: 340,
  w: 240,
  h: 1580,
};

// Secondary East-West Runway 09/27
export const AIRPORT_RUNWAY_CROSS = {
  x: 3180,
  y: 1080,
  w: 860,
  h: 195,
};

// Southern river/bay channel bridged at x = 1120 & eastern countryside road link
export const BAY_BOUNDS = {
  xMin: 0,
  xMax: 2440,
  yMin: 2060,
  yMax: 2560,
  bridgeX: 1120,
  bridgeHalfW: 76,
};

// Expanded World & West Continent (Batı Ada Kıtası) Road Network
export const DIRT_ROAD_POINTS: Array<[number, number]> = [
  [1120, 2560],
  [1120, 2980],
  [1640, 2980],
  [2150, 3260],
  [2560, 2980],
  [3420, 3110],
  [3620, 2460],
  [2920, 2380],
  [3620, 2460],
  [4280, 2120],
  [4380, 1280],
  [4260, 520],
  [3820, 180],
  [2600, 180],
  [2320, 320],
  // West Continent (Batı Ada Kıtası) Extension Roads
  [-400, 1200],
  [-1200, 1500],
  [-2200, 2200],
  [-3000, 3100],
  [-2400, 4200],
  [-1400, 4800],
  [400, 5200],
  [1800, 5400],
];

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

export function distanceToDirtRoad(x: number, y: number): number {
  let minD = Infinity;
  for (let i = 0; i < DIRT_ROAD_POINTS.length - 1; i++) {
    const [ax, ay] = DIRT_ROAD_POINTS[i];
    const [bx, by] = DIRT_ROAD_POINTS[i + 1];
    const d = distToSegment(x, y, ax, ay, bx, by);
    if (d < minD) minD = d;
  }
  return minD;
}

export function isOnPavedRoad(x: number, y: number): boolean {
  const half = ROAD_WIDTH * 0.5;
  for (const ly of ROAD_LINES_Y) {
    if (x >= 80 && x <= 2420 && Math.abs(y - ly) <= half) return true;
  }
  for (const lx of ROAD_LINES_X) {
    if (y >= 80 && y <= 2040 && Math.abs(x - lx) <= half) return true;
  }
  // Airport apron & taxiways
  if (
    x >= AIRPORT_APRON.x &&
    x <= AIRPORT_APRON.x + AIRPORT_APRON.w &&
    y >= AIRPORT_APRON.y &&
    y <= AIRPORT_APRON.y + AIRPORT_APRON.h
  ) {
    return true;
  }
  // East parking pads off cross runway
  if (x >= 3360 && x <= 3860 && y >= 860 && y <= 1520) return true;
  // Connector roads from town to airport
  if (x >= 2320 && x <= 2500 && y >= 1150 && y <= 1290) return true;
  if (x >= 2320 && x <= 2500 && y >= 1650 && y <= 1780) return true;
  // Southern concrete bridge over bay
  if (
    Math.abs(x - BAY_BOUNDS.bridgeX) <= BAY_BOUNDS.bridgeHalfW &&
    y >= 1980 &&
    y <= 2600
  ) {
    return true;
  }
  return false;
}

export function isOnRunway(x: number, y: number): boolean {
  const onMain =
    x >= AIRPORT_RUNWAY.x - AIRPORT_RUNWAY.w * 0.5 &&
    x <= AIRPORT_RUNWAY.x + AIRPORT_RUNWAY.w * 0.5 &&
    y >= AIRPORT_RUNWAY.y &&
    y <= AIRPORT_RUNWAY.y + AIRPORT_RUNWAY.h;
  if (onMain) return true;

  return (
    x >= AIRPORT_RUNWAY_CROSS.x &&
    x <= AIRPORT_RUNWAY_CROSS.x + AIRPORT_RUNWAY_CROSS.w &&
    y >= AIRPORT_RUNWAY_CROSS.y &&
    y <= AIRPORT_RUNWAY_CROSS.y + AIRPORT_RUNWAY_CROSS.h
  );
}

export function isInsideAirport(x: number, y: number): boolean {
  return (
    x >= AIRPORT_BOUNDS.xMin &&
    x <= AIRPORT_BOUNDS.xMax &&
    y >= AIRPORT_BOUNDS.yMin &&
    y <= AIRPORT_BOUNDS.yMax
  );
}

export function isWaterAt(x: number, y: number): boolean {
  if (
    x >= BAY_BOUNDS.xMin &&
    x <= BAY_BOUNDS.xMax &&
    y >= BAY_BOUNDS.yMin &&
    y <= BAY_BOUNDS.yMax
  ) {
    if (Math.abs(x - BAY_BOUNDS.bridgeX) <= BAY_BOUNDS.bridgeHalfW) return false;
    return true;
  }
  return false;
}

/**
 * Deterministic terrain elevation: flat in the urban town basin & expanded international airport,
 * gentle plateaus at Çiftlik, Hayvan Çiftliği, Beton Santrali, and Mermer Atölyesi,
 * rising into scenic Turkish mountains & hills along the outer edges.
 */
export function getTerrainHeight(x: number, y: number): number {
  if (x >= 120 && x <= 4140 && y >= 140 && y <= 2040) {
    return 0;
  }
  if (x <= BAY_BOUNDS.xMax && y >= BAY_BOUNDS.yMin && y <= BAY_BOUNDS.yMax) {
    return Math.abs(x - BAY_BOUNDS.bridgeX) <= BAY_BOUNDS.bridgeHalfW ? 2.5 : -4;
  }

  const dxEast = Math.max(0, x - 4140);
  const dySouth = Math.max(0, y - 2560);
  const dyNorth = Math.max(0, 140 - y);
  const dxWest = Math.max(0, 120 - x);
  const edgeDist = Math.max(dxEast, dySouth, dyNorth, dxWest);

  const blend = Math.min(1, edgeDist / 260);
  if (blend <= 0) return 0;

  const ridge1 = Math.sin(x * 0.0028 + 0.4) * Math.cos(y * 0.0025 - 0.3);
  const ridge2 = Math.sin(x * 0.0061 - y * 0.0049) * 0.45;
  const valley = Math.cos((x + y) * 0.0018) * 0.5 + 0.5;
  const baseHills = 38 + ridge1 * 72 + ridge2 * 40 + valley * 58;

  const roadDist = distanceToDirtRoad(x, y);
  const roadSmooth = roadDist < 95 ? Math.max(0.38, roadDist / 95) : 1;

  // Flatten farm, livestock, concrete plant, marble workshop & construction plateaus
  const plateaus: Array<[number, number, number, number]> = [
    [1640, 2900, 210, 0.25], // Çiftlik
    [2560, 2900, 210, 0.28], // Hayvan Çiftliği
    [2920, 2280, 200, 0.22], // Beton Santrali
    [3420, 3020, 195, 0.46], // Mermer Atölyesi
    [2150, 3220, 185, 0.45], // Güney Yayla Şantiyesi
  ];

  let plateauFactor = 1;
  for (const [px, py, rad, mult] of plateaus) {
    if (Math.hypot(x - px, y - py) < rad) {
      plateauFactor = Math.min(plateauFactor, mult);
    }
  }

  return Math.max(0, baseHills * blend * roadSmooth * plateauFactor);
}

export function getTerrainSlope(x: number, y: number): { gx: number; gy: number } {
  const step = 12;
  const hx1 = getTerrainHeight(x - step, y);
  const hx2 = getTerrainHeight(x + step, y);
  const hy1 = getTerrainHeight(x, y - step);
  const hy2 = getTerrainHeight(x, y + step);
  return {
    gx: (hx2 - hx1) / (2 * step),
    gy: (hy2 - hy1) / (2 * step),
  };
}

export function getTerrainSurface(x: number, y: number): TerrainSurface {
  if (isWaterAt(x, y)) return 'water';
  if (isOnRunway(x, y)) return 'runway';
  if (isOnPavedRoad(x, y)) return 'asphalt';
  if (distanceToDirtRoad(x, y) <= 58) return 'dirt';
  const h = getTerrainHeight(x, y);
  if (h > 64) return 'rock';
  return 'grass';
}

export function getSurfacePhysics(surface: TerrainSurface): {
  grip: number;
  speedMultiplier: number;
  drag: number;
} {
  switch (surface) {
    case 'asphalt':
    case 'runway':
      return { grip: 1.0, speedMultiplier: 1.0, drag: 0.21 };
    case 'dirt':
      return { grip: 0.74, speedMultiplier: 0.87, drag: 0.33 };
    case 'grass':
      return { grip: 0.78, speedMultiplier: 0.83, drag: 0.37 };
    case 'rock':
      return { grip: 0.62, speedMultiplier: 0.72, drag: 0.45 };
    case 'water':
      return { grip: 0.4, speedMultiplier: 0.4, drag: 0.8 };
  }
}
