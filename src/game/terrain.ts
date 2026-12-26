export type TerrainSurface = 'asphalt' | 'runway' | 'dirt' | 'grass' | 'rock' | 'water';

export const WORLD_SIZE = 6400;
export const ROAD_LINES_X = [320, 720, 1120, 1520, 1920, 2320];
export const ROAD_LINES_Y = [320, 720, 1120, 1520, 1920];
export const ROAD_WIDTH = 132;

export const AIRPORT_BOUNDS = {
  xMin: 2430,
  xMax: 4280,
  yMin: 160,
  yMax: 2800,
};

export const AIRPORT_APRON = {
  x: 2460,
  y: 360,
  w: 540,
  h: 1600,
};

// Extended Main North-South Runway 18/36 (long-haul ready for A380, B787 & fighters)
export const AIRPORT_RUNWAY = {
  x: 3190,
  y: 180,
  w: 260,
  h: 2580,
};

// Extended Secondary East-West Runway 09/27
export const AIRPORT_RUNWAY_CROSS = {
  x: 3190,
  y: 1080,
  w: 1030,
  h: 210,
};

// East Widebody & Military Jet Apron Pads (north & south of cross runway)
export const AIRPORT_EAST_APRON = {
  x: 3400,
  y: 380,
  w: 720,
  h: 1820,
};

// Southern river/bay channel bridged at x = 1120
export const BAY_BOUNDS = {
  xMin: 0,
  xMax: 2440,
  yMin: 2060,
  yMax: 2560,
  bridgeX: 1120,
  bridgeHalfW: 76,
};

// Tez Deniz Limanı & Tuzla (Coastal Harbor & Salt Pan on northwest bay edge)
export const HARBOR_BOUNDS = {
  xMin: 255,
  xMax: 940,
  yMin: 1965,
  yMax: 2135,
  pier1X: 390,
  pier2X: 690,
  pierEndY: 2215,
  saltPanX: 280,
  saltPanY: 1975,
  saltPanW: 165,
  saltPanH: 72,
  lighthouseX: 265,
  lighthouseY: 2075,
};

// Sacred Landmark: Kasaba Şehitliği (strictly kept clear of dirt roads)
export const SEHITLIK_BOUNDS = {
  x: 1320,
  y: 2760,
  radius: 150,
};

// Toprak ve Agrega Ocağı (Soil & Aggregate Quarry)
export const QUARRY_BOUNDS = {
  xMin: 4320,
  xMax: 4960,
  yMin: 1960,
  yMax: 2560,
  centerX: 4620,
  centerY: 2240,
};

// Termik & Enerji Santrali (Power Plant & Aggregate Drop-off)
export const POWER_PLANT_BOUNDS = {
  xMin: 4400,
  xMax: 4980,
  yMin: 3060,
  yMax: 3580,
  centerX: 4680,
  centerY: 3320,
};

// 2nd City District: Yenişehir Sanayi & Liman
export const YENISEHIR_BOUNDS = {
  xMin: 4380,
  xMax: 6080,
  yMin: 4040,
  yMax: 5740,
};

export const YENISEHIR_ROAD_X = [4660, 5200, 5740];
export const YENISEHIR_ROAD_Y = [4320, 4860, 5400];

// Yemeksepeti Courier Hub inside Yenişehir 2nd City (north of y=4320 road, east of x=5200 road)
export const YEMEKSEPETI_BOUNDS = {
  x: 5470,
  y: 4295,
  hubX: 5470,
  hubY: 4255,
};

// Agricultural Field Plots around Yenişehir outskirts (4 leveled plots)
export const YENISEHIR_FIELDS: Array<{ x: number; y: number; w: number; h: number; crop: 'wheat' | 'green' }> = [
  { x: 5140, y: 3200, w: 420, h: 280, crop: 'wheat' },
  { x: 5620, y: 3200, w: 400, h: 280, crop: 'green' },
  { x: 5140, y: 3540, w: 420, h: 290, crop: 'green' },
  { x: 5620, y: 3540, w: 400, h: 290, crop: 'wheat' },
];

// Clean, strictly positive rural & mountain dirt road network (zero overlap with Kasaba Şehitliği)
export const DIRT_ROAD_POINTS: Array<[number, number]> = [
  [1120, 2560], // bridge south landing (200px west of Şehitlik center 1320,2760)
  [1120, 3120], // runs straight south past Şehitlik
  [1640, 3120], // south of Battal's farm (360px+ south of Şehitlik)
  [2150, 3340], // Güney Yayla Şantiyesi
  [2560, 3120], // Hayvan Çiftliği
  [3420, 3180], // Mermer Atölyesi
  [3680, 2580], // Seyir Tepesi
  [4240, 2320], // approach to Toprak ve Agrega Ocağı
  [4580, 2260], // Toprak ve Agrega Ocağı apron
  [4480, 1460], // east perimeter of airport
  [4320, 560],  // northeast scenic bend
  [3820, 190],  // north mountain bypass
  [2600, 190],  // north bypass toward town
  [2320, 320],  // connects to town northeast avenue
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
  // East widebody & fighter parking pads off cross runway
  if (
    x >= AIRPORT_EAST_APRON.x &&
    x <= AIRPORT_EAST_APRON.x + AIRPORT_EAST_APRON.w &&
    y >= AIRPORT_EAST_APRON.y &&
    y <= AIRPORT_EAST_APRON.y + AIRPORT_EAST_APRON.h
  ) {
    return true;
  }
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
  // East Industrial Highway linking Airport -> Quarry -> Power Plant -> Yenişehir
  if (Math.abs(x - 4660) <= half && y >= 1115 && y <= 5500) return true;
  // Airport Cross-Runway East connector to Industrial Highway
  if (x >= 4020 && x <= 4726 && Math.abs(y - 1180) <= half) return true;
  // Concrete Plant East connector to Industrial Highway
  if (x >= 2850 && x <= 4726 && Math.abs(y - 2280) <= 58) return true;
  // 2nd City (Yenişehir) Grid Roads
  for (const rx of YENISEHIR_ROAD_X) {
    if (y >= 4040 && y <= 5740 && Math.abs(x - rx) <= half) return true;
  }
  for (const ry of YENISEHIR_ROAD_Y) {
    if (x >= 4380 && x <= 6080 && Math.abs(y - ry) <= half) return true;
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

export function isInsideYeniSehir(x: number, y: number): boolean {
  return (
    x >= YENISEHIR_BOUNDS.xMin &&
    x <= YENISEHIR_BOUNDS.xMax &&
    y >= YENISEHIR_BOUNDS.yMin &&
    y <= YENISEHIR_BOUNDS.yMax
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
    // Allow walking/driving across west steel railway trestle bridge
    if (Math.abs(x - 175) <= 34) return false;
    return true;
  }
  return false;
}

// Deterministic 2D value noise with smooth interpolation. No runtime dependency or random state.
function hashNoise2D(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise2D(x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smoothNoise(x - x0);
  const ty = smoothNoise(y - y0);
  const a = hashNoise2D(x0, y0);
  const b = hashNoise2D(x0 + 1, y0);
  const c = hashNoise2D(x0, y0 + 1);
  const d = hashNoise2D(x0 + 1, y0 + 1);
  const top = a + (b - a) * tx;
  const bottom = c + (d - c) * tx;
  return top + (bottom - top) * ty;
}

export function fractalNoise2D(x: number, y: number, octaves = 4): number {
  let amplitude = 0.5;
  let frequency = 1;
  let total = 0;
  let weight = 0;
  for (let octave = 0; octave < octaves; octave++) {
    total += valueNoise2D(x * frequency, y * frequency) * amplitude;
    weight += amplitude;
    frequency *= 2;
    amplitude *= 0.5;
  }
  return total / weight;
}

/**
 * Deterministic terrain elevation: flat in Merkez, Airport, Industrial Highway, Quarry, Power Plant,
 * Yenişehir 2nd city, and Kasaba Şehitliği; gentle plateaus at rural farms & workshops;
 * rising into scenic Turkish mountains & hills along the outer edges.
 */
export function getTerrainHeight(x: number, y: number): number {
  // Flat Merkez town + Extended Airport basin
  if (x >= 120 && x <= 4280 && y >= 140 && y <= 2040) {
    return 0;
  }
  if (x >= 3020 && x <= 4280 && y >= 140 && y <= 2840) {
    return 0;
  }
  // Flat Yenişehir 2nd city basin
  if (x >= YENISEHIR_BOUNDS.xMin - 80 && x <= YENISEHIR_BOUNDS.xMax + 80 && y >= YENISEHIR_BOUNDS.yMin - 80 && y <= YENISEHIR_BOUNDS.yMax + 80) {
    return 0;
  }
  // Flat Industrial Highway & Quarry / Power Plant corridor
  if (x >= 4260 && x <= 5040 && y >= 1080 && y <= 4120) {
    return 0;
  }
  if (x >= 2800 && x <= 4760 && Math.abs(y - 2280) <= 130) {
    return 0;
  }
  if (x >= 3980 && x <= 4760 && Math.abs(y - 1180) <= 130) {
    return 0;
  }
  // Flat Quarry bounds (Toprak ve Agrega Ocağı) with comfortable margin
  if (
    x >= QUARRY_BOUNDS.xMin - 80 &&
    x <= QUARRY_BOUNDS.xMax + 80 &&
    y >= QUARRY_BOUNDS.yMin - 80 &&
    y <= QUARRY_BOUNDS.yMax + 80
  ) {
    return 0;
  }
  // Strictly leveled Yenişehir Agricultural Fields (+70px margin so tractors/harvesters sit completely flat)
  for (const f of YENISEHIR_FIELDS) {
    if (x >= f.x - 70 && x <= f.x + f.w + 70 && y >= f.y - 70 && y <= f.y + f.h + 70) {
      return 0;
    }
  }
  // Strictly leveled Rural Farm plateau (Battal's farm & surrounding equipment parking)
  if (x >= 1260 && x <= 1940 && y >= 2680 && y <= 3180) {
    return 0;
  }
  // Flat serene Şehitlik grounds
  if (Math.hypot(x - SEHITLIK_BOUNDS.x, y - SEHITLIK_BOUNDS.y) <= SEHITLIK_BOUNDS.radius + 35) {
    return 0;
  }
  // Bay water & bridge (road bridge at x=1120 + west railway bridge at x=175)
  if (x <= BAY_BOUNDS.xMax && y >= BAY_BOUNDS.yMin && y <= BAY_BOUNDS.yMax) {
    if (Math.abs(x - BAY_BOUNDS.bridgeX) <= BAY_BOUNDS.bridgeHalfW) return 2.5;
    if (Math.abs(x - 175) <= 44) return 4.5;
    return -4;
  }
  // Level coastal harbor quay apron
  if (x >= HARBOR_BOUNDS.xMin - 30 && x <= HARBOR_BOUNDS.xMax + 30 && y >= HARBOR_BOUNDS.yMin - 30 && y <= HARBOR_BOUNDS.yMax - 55) {
    return 0;
  }
  // Level perimeter railway loop corridor so tracks never clip inside hills
  if (
    (Math.abs(y - 110) <= 68 && x >= 110 && x <= 6240) ||
    (Math.abs(y - 5880) <= 68 && x >= 110 && x <= 6240) ||
    (Math.abs(x - 175) <= 68 && y >= 100 && y <= 5950) ||
    (Math.abs(x - 6160) <= 68 && y >= 100 && y <= 5950)
  ) {
    return 0;
  }

  const dxEast = Math.max(0, x - 4140);
  const dySouth = Math.max(0, y - 2560);
  const dyNorth = Math.max(0, 140 - y);
  const dxWest = Math.max(0, 120 - x);
  const edgeDist = Math.max(dxEast, dySouth, dyNorth, dxWest);

  const blend = Math.min(1, edgeDist / 260);
  if (blend <= 0) return 0;

  // Smooth transition near Yenişehir, Industrial Corridor, Fields, Farm & Quarry so hills don't abruptly cliff
  const corridorClearX = Math.max(0, Math.min(Math.abs(x - 4660) - 340, 260)) / 260;
  const yeniClear =
    Math.hypot(
      Math.max(0, YENISEHIR_BOUNDS.xMin - x, x - YENISEHIR_BOUNDS.xMax),
      Math.max(0, YENISEHIR_BOUNDS.yMin - y, y - YENISEHIR_BOUNDS.yMax)
    ) / 280;
  const sehitlikClear =
    Math.max(0, Math.hypot(x - SEHITLIK_BOUNDS.x, y - SEHITLIK_BOUNDS.y) - SEHITLIK_BOUNDS.radius) / 180;
  const farmClear =
    Math.hypot(Math.max(0, 1260 - x, x - 1940), Math.max(0, 2680 - y, y - 3180)) / 200;
  const quarryClear =
    Math.hypot(
      Math.max(0, QUARRY_BOUNDS.xMin - 80 - x, x - (QUARRY_BOUNDS.xMax + 80)),
      Math.max(0, QUARRY_BOUNDS.yMin - 80 - y, y - (QUARRY_BOUNDS.yMax + 80))
    ) / 180;
  let fieldClear = 1;
  for (const f of YENISEHIR_FIELDS) {
    const d =
      Math.hypot(
        Math.max(0, f.x - 70 - x, x - (f.x + f.w + 70)),
        Math.max(0, f.y - 70 - y, y - (f.y + f.h + 70))
      ) / 190;
    if (d < fieldClear) fieldClear = d;
  }
  const flatBlend = Math.min(1, corridorClearX, yeniClear, sehitlikClear, farmClear, quarryClear, fieldClear);

  // Multi-octave procedural noise creates broad hills, smaller ridges and natural variation.
  // Coordinates are world-space and deterministic, so every client sees the same terrain.
  const broad = fractalNoise2D(x * 0.0017 + 41.3, y * 0.0017 - 17.8, 4);
  const detail = fractalNoise2D(x * 0.0062 - 9.1, y * 0.0062 + 63.7, 3);
  const ridge = 1 - Math.abs(valueNoise2D(x * 0.0024 + 120.5, y * 0.0024 - 88.2) * 2 - 1);
  const baseHills = 18 + broad * 112 + detail * 30 + ridge * 26;

  const roadDist = distanceToDirtRoad(x, y);
  const roadSmooth = roadDist < 95 ? Math.max(0.35, roadDist / 95) : 1;

  // Flatten livestock, concrete plant, marble workshop & construction plateaus
  const plateaus: Array<[number, number, number, number]> = [
    [2560, 2900, 220, 0.24], // Hayvan Çiftliği
    [2920, 2280, 220, 0.16], // Beton Santrali
    [3420, 3020, 200, 0.42], // Mermer Atölyesi
    [2150, 3220, 195, 0.38], // Güney Yayla Şantiyesi
  ];

  let plateauFactor = 1;
  for (const [px, py, rad, mult] of plateaus) {
    if (Math.hypot(x - px, y - py) < rad) {
      plateauFactor = Math.min(plateauFactor, mult);
    }
  }

  return Math.max(0, baseHills * blend * flatBlend * roadSmooth * plateauFactor);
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
  if (
    x >= QUARRY_BOUNDS.xMin &&
    x <= QUARRY_BOUNDS.xMax &&
    y >= QUARRY_BOUNDS.yMin &&
    y <= QUARRY_BOUNDS.yMax
  ) {
    return 'dirt';
  }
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
      return { grip: 0.76, speedMultiplier: 0.88, drag: 0.32 };
    case 'grass':
      return { grip: 0.78, speedMultiplier: 0.83, drag: 0.37 };
    case 'rock':
      return { grip: 0.62, speedMultiplier: 0.72, drag: 0.45 };
    case 'water':
      return { grip: 0.4, speedMultiplier: 0.4, drag: 0.8 };
  }
}
