import {
  CITY_BUILDINGS,
  CITY_LOCATIONS,
  DEALERSHIP_SPAWN_SPOT,
  ROAD_LINES_X,
  ROAD_LINES_Y,
  ROAD_WIDTH,
  WORLD_COLLIDERS,
  WORLD_SIZE,
} from './cityWorld';
import {
  AIRPORT_APRON,
  AIRPORT_BOUNDS,
  AIRPORT_EAST_APRON,
  AIRPORT_RUNWAY,
  AIRPORT_RUNWAY_CROSS,
  BAY_BOUNDS,
  DIRT_ROAD_POINTS,
  HARBOR_BOUNDS,
  POWER_PLANT_BOUNDS,
  QUARRY_BOUNDS,
  SEHITLIK_BOUNDS,
  YENISEHIR_BOUNDS,
  YENISEHIR_FIELDS,
  YENISEHIR_ROAD_X,
  YENISEHIR_ROAD_Y,
  getTerrainHeight,
} from './terrain';
import { TRAIN_STATIONS, TRAIN_TRACK_SAMPLES, type TrainState } from './trainSystem';
import {
  getAircraftById,
  getRoleById,
  getVehicleById,
  getWeaponById,
  isAircraftType,
} from '../data/gameCatalog';
import type {
  CharacterAppearanceSpec,
  CityBuilding,
  FarmAnimal,
  FieldPlotState,
  GraphicsQuality,
  InteriorDefinition,
  InteriorNpc,
  InteriorProp,
  MissionStep,
  NpcPedestrian,
  ProjectileTracer,
  RoomMember,
  WeaponId,
  WorkplaceNpc,
  WorldParticle,
  WorldVehicle,
} from '../types/game';

export interface RenderState {
  player: {
    x: number;
    y: number;
    z?: number;
    angle: number;
    inVehicle: boolean;
    roleId: string;
    name: string;
    walkPhase: number;
    attackTimer?: number;
    hitTimer?: number;
    speed: number;
    selectedWeapon?: WeaponId;
    muzzleFlashTimer?: number;
  };
  camera: {
    x: number;
    y: number;
  };
  vehicles: WorldVehicle[];
  pedestrians: NpcPedestrian[];
  workplaceNpcs?: WorkplaceNpc[];
  farmAnimals?: FarmAnimal[];
  fieldStates?: FieldPlotState[];
  tracers?: ProjectileTracer[];
  particles?: WorldParticle[];
  remoteMembers: Array<
    RoomMember & {
      renderX: number;
      renderY: number;
      renderZ?: number;
    }
  >;
  activeMissionStep: MissionStep | null;
  nearLocationId: string | null;
  nearDoorId: string | null;
  train?: TrainState;
  quality: GraphicsQuality;
  timeSec: number;
}

export interface InteriorRenderState {
  interior: InteriorDefinition;
  player: {
    x: number;
    y: number;
    angle: number;
    walkPhase: number;
    roleId: string;
    name: string;
  };
  npcs: InteriorNpc[];
  nearPropId: string | null;
  nearExit: boolean;
  isWorkingCashier: boolean;
  timeSec: number;
}

const ISO_SCALE_X = 0.86;
const ISO_SCALE_Y = 0.43;

export function worldToIso(wx: number, wy: number): { ix: number; iy: number } {
  return {
    ix: (wx - wy) * ISO_SCALE_X,
    iy: (wx + wy) * ISO_SCALE_Y,
  };
}

export function isoVectorToWorld(dx: number, dy: number): { wx: number; wy: number } {
  const ux = dx / ISO_SCALE_X;
  const uy = dy / ISO_SCALE_Y;
  return {
    wx: (ux + uy) * 0.5,
    wy: (uy - ux) * 0.5,
  };
}

export function renderIsometricWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
) {
  const camElev = getTerrainHeight(state.camera.x, state.camera.y);
  const camIso = worldToIso(state.camera.x, state.camera.y);
  const offsetX = width * 0.5 - camIso.ix;
  const offsetY = height * 0.5 - camIso.iy + camElev * 0.65;

  ctx.fillStyle = '#0B1017';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(offsetX, offsetY);

  drawGroundAndRoads(ctx, state.quality, state.timeSec, state.fieldStates, state.train);
  drawInteractiveZones(
    ctx,
    state.activeMissionStep,
    state.nearLocationId,
    state.nearDoorId,
    state.timeSec
  );

  type DrawItem = { depth: number; draw: () => void };
  const drawList: DrawItem[] = [];

  for (const col of WORLD_COLLIDERS) {
    const pIso = worldToIso(col.x, col.y);
    const sx = pIso.ix + offsetX;
    const sy = pIso.iy + offsetY;
    if (sx < -120 || sx > width + 120 || sy < -120 || sy > height + 120) continue;
    const elev = getTerrainHeight(col.x, col.y);
    drawList.push({
      depth: col.x + col.y + 4,
      draw: () => drawWorldCollider2D(ctx, col.kind, col.x, col.y, elev, col.scale),
    });
  }

  for (const b of CITY_BUILDINGS) {
    const bCenterIso = worldToIso(b.x + b.w * 0.5, b.y + b.h * 0.5);
    const sx = bCenterIso.ix + offsetX;
    const sy = bCenterIso.iy + offsetY;
    if (sx < -440 || sx > width + 440 || sy < -440 || sy > height + 480) continue;

    const baseElev = getTerrainHeight(b.x + b.w * 0.5, b.y + b.h * 0.5);
    drawList.push({
      depth: b.x + b.w + b.y + b.h,
      draw: () => drawBuilding(ctx, b, state.quality, baseElev),
    });
  }

  for (const v of state.vehicles) {
    const terrainH = getTerrainHeight(v.x, v.y);
    const vIso = worldToIso(v.x, v.y);
    const sx = vIso.ix + offsetX;
    const sy = vIso.iy + offsetY - ((v.z || 0) + terrainH) * 0.9;
    if (sx < -220 || sx > width + 220 || sy < -220 || sy > height + 220) continue;

    const altitudeBias = (v.z || 0) > 10 ? 3500 : 12;
    drawList.push({
      depth: v.x + v.y + altitudeBias,
      draw: () =>
        v.isAircraft
          ? drawIsoAircraft(ctx, v, state.timeSec)
          : drawIsoVehicle(ctx, v, state.quality, state.timeSec, terrainH),
    });
  }

  for (const ped of state.pedestrians) {
    const pIso = worldToIso(ped.x, ped.y);
    const sx = pIso.ix + offsetX;
    const sy = pIso.iy + offsetY;
    if (sx < -100 || sx > width + 100 || sy < -100 || sy > height + 100) continue;
    const elev = getTerrainHeight(ped.x, ped.y);
    drawList.push({
      depth: ped.x + ped.y + 8,
      draw: () =>
        drawIsoCharacter(
          ctx,
          ped.x,
          ped.y,
          elev,
          ped.coatColor,
          ped.isPolice ? '#38BDF8' : '#94A3B8',
          ped.walkPhase,
          ped.isPolice ? 'Polis' : '',
          0,
          ped.hitTimer > 0
        ),
    });
  }

  if (state.workplaceNpcs) {
    for (const wNpc of state.workplaceNpcs) {
      const nIso = worldToIso(wNpc.x, wNpc.y);
      const sx = nIso.ix + offsetX;
      const sy = nIso.iy + offsetY;
      if (sx < -150 || sx > width + 150 || sy < -150 || sy > height + 150) continue;
      const elev = getTerrainHeight(wNpc.x, wNpc.y);
      drawList.push({
        depth: wNpc.x + wNpc.y + 9,
        draw: () =>
          drawIsoCharacter(
            ctx,
            wNpc.x,
            wNpc.y,
            elev,
            wNpc.appearance.jacketHex,
            '#E5A93C',
            0,
            wNpc.name,
            0,
            false,
            wNpc.appearance
          ),
      });
    }
  }

  if (state.farmAnimals) {
    for (const a of state.farmAnimals) {
      const aIso = worldToIso(a.x, a.y);
      const sx = aIso.ix + offsetX;
      const sy = aIso.iy + offsetY;
      if (sx < -100 || sx > width + 100 || sy < -100 || sy > height + 100) continue;
      const elev = getTerrainHeight(a.x, a.y);
      drawList.push({
        depth: a.x + a.y + 7,
        draw: () => drawIsoAnimal(ctx, a.x, a.y, elev, a.species),
      });
    }
  }

  for (const m of state.remoteMembers) {
    const rIso = worldToIso(m.renderX, m.renderY);
    const sx = rIso.ix + offsetX;
    const sy = rIso.iy + offsetY;
    if (sx < -180 || sx > width + 180 || sy < -180 || sy > height + 180) continue;

    const roleDef = getRoleById(m.role);
    const elev = getTerrainHeight(m.renderX, m.renderY) + (m.renderZ ?? m.z ?? 0);
    const isAir = isAircraftType(m.vehicleType);
    if (m.inVehicle && m.vehicleType !== 'none') {
      const color = isAir
        ? getAircraftById(m.vehicleType).colorPrimary
        : getVehicleById(m.vehicleType).colorPrimary;
      drawList.push({
        depth: m.renderX + m.renderY + 12,
        draw: () => {
          const fakeVeh: WorldVehicle = {
            id: m.uid,
            type: m.vehicleType === 'none' ? 'tofas' : m.vehicleType,
            isAircraft: isAir,
            isPolice: m.vehicleType === 'police',
            x: m.renderX,
            y: m.renderY,
            z: isAir ? 15 : 0,
            pitch: 0,
            roll: 0,
            gearDown: true,
            angle: m.angle,
            speed: 0,
            health: 100,
            doorOpenTimer: 0,
            isTraffic: false,
            color,
            occupiedByPlayer: true,
          };
          if (isAir) drawIsoAircraft(ctx, fakeVeh, state.timeSec);
          else drawIsoVehicle(ctx, fakeVeh, state.quality, state.timeSec, elev);
          drawFloatingNameplate(
            ctx,
            m.renderX,
            m.renderY,
            (m.displayName || '').trim() || 'Oyuncu',
            roleDef.profession,
            roleDef.accentHex,
            elev * 0.65 + (isAir ? 28 : 16)
          );
        },
      });
    } else {
      drawList.push({
        depth: m.renderX + m.renderY + 10,
        draw: () => {
          drawIsoCharacter(
            ctx,
            m.renderX,
            m.renderY,
            elev,
            roleDef.coatHex,
            roleDef.accentHex,
            m.animState === 'walk' || m.animState === 'run' ? state.timeSec * 6 : 0,
            '',
            0,
            false,
            roleDef.appearance
          );
          drawFloatingNameplate(
            ctx,
            m.renderX,
            m.renderY,
            (m.displayName || '').trim() || 'Oyuncu',
            roleDef.profession,
            roleDef.accentHex,
            elev * 0.65
          );
        },
      });
    }
  }

  const playerElev = getTerrainHeight(state.player.x, state.player.y) + (state.player.z || 0);
  if (!state.player.inVehicle) {
    const roleDef = getRoleById(state.player.roleId);
    drawList.push({
      depth: state.player.x + state.player.y + 10,
      draw: () => {
        drawIsoCharacter(
          ctx,
          state.player.x,
          state.player.y,
          playerElev,
          roleDef.coatHex,
          roleDef.accentHex,
          state.player.walkPhase,
          state.player.name,
          state.player.attackTimer ?? 0,
          (state.player.hitTimer ?? 0) > 0,
          roleDef.appearance,
          state.player.selectedWeapon,
          state.player.muzzleFlashTimer ?? 0,
          state.player.angle
        );
      },
    });
  } else {
    const roleDef = getRoleById(state.player.roleId);
    const zLift = playerElev * 0.65;
    drawList.push({
      depth: state.player.x + state.player.y + (zLift > 10 ? 3505 : 16),
      draw: () => {
        drawFloatingNameplate(
          ctx,
          state.player.x,
          state.player.y,
          state.player.name,
          roleDef.profession,
          '#E5A93C',
          zLift
        );
      },
    });
  }

  drawList.sort((a, b) => a.depth - b.depth);
  for (const item of drawList) {
    item.draw();
  }

  // Bullet tracers in 2D isometric space
  if (state.tracers && state.tracers.length > 0) {
    ctx.save();
    for (const tr of state.tracers) {
      const p1 = worldToIso(tr.x1, tr.y1);
      const p2 = worldToIso(tr.x2, tr.y2);
      const alpha = Math.max(0.15, tr.life / Math.max(0.01, tr.maxLife));
      ctx.strokeStyle = tr.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(p1.ix, p1.iy - 14 - tr.z1 * 0.65);
      ctx.lineTo(p2.ix, p2.iy - 14 - tr.z2 * 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Sparks, smoke, tire dust, and explosion particles
  if (state.particles && state.particles.length > 0) {
    ctx.save();
    for (const pt of state.particles) {
      const pp = worldToIso(pt.x, pt.y);
      const alpha = Math.max(0, pt.life / Math.max(0.01, pt.maxLife));
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pp.ix, pp.iy - pt.z * 0.7, pt.size * (0.6 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function renderInterior2D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: InteriorRenderState
) {
  const { interior } = state;
  ctx.fillStyle = '#090D14';
  ctx.fillRect(0, 0, width, height);

  const scale = Math.min((width - 36) / interior.width, (height - 130) / interior.height, 1.35);
  const ox = (width - interior.width * scale) * 0.5;
  const oy = (height - interior.height * scale) * 0.5 - 10;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  ctx.fillStyle = interior.wallColor;
  ctx.beginPath();
  ctx.roundRect(-14, -22, interior.width + 28, interior.height + 34, 14);
  ctx.fill();

  ctx.fillStyle = interior.floorColor;
  ctx.beginPath();
  ctx.roundRect(0, 0, interior.width, interior.height, 8);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < interior.width; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, interior.height);
    ctx.stroke();
  }
  for (let gy = 40; gy < interior.height; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(interior.width, gy);
    ctx.stroke();
  }

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(14, -18, interior.width - 28, 28);
  ctx.font = '700 14px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.fillText(interior.name.toUpperCase(), interior.width * 0.5, 1);

  const exitPulse = 0.7 + Math.sin(state.timeSec * 4) * 0.2;
  ctx.fillStyle = state.nearExit ? '#E5A93C' : `rgba(229, 169, 60, ${exitPulse * 0.55})`;
  ctx.beginPath();
  ctx.roundRect(interior.exitDoorX - 44, interior.exitDoorY - 14, 88, 26, 5);
  ctx.fill();
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.fillText('ÇIKIŞ KAPISI', interior.exitDoorX, interior.exitDoorY + 3);

  for (const prop of interior.props) {
    drawInteriorProp2D(ctx, prop, state.nearPropId === prop.id, state.timeSec);
  }

  if (state.isWorkingCashier) {
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(445, 225, 160, 100);
    ctx.setLineDash([]);
  }

  for (const npc of state.npcs) {
    drawTopDownPerson(ctx, npc.x, npc.y, npc.shirtColor, '#E2B49A', npc.name, 0);
  }

  const roleDef = getRoleById(state.player.roleId);
  drawTopDownPerson(
    ctx,
    state.player.x,
    state.player.y,
    roleDef.coatHex,
    roleDef.accentHex,
    state.player.name,
    state.player.walkPhase
  );

  ctx.restore();
}

function drawInteriorProp2D(
  ctx: CanvasRenderingContext2D,
  prop: InteriorProp,
  isNear: boolean,
  timeSec: number
) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.roundRect(prop.x + 4, prop.y + 5, prop.w, prop.h, 5);
  ctx.fill();

  ctx.fillStyle = prop.color;
  ctx.beginPath();
  ctx.roundRect(prop.x, prop.y, prop.w, prop.h, 5);
  ctx.fill();

  if (prop.kind === 'shelf') {
    ctx.fillStyle = prop.accentColor || '#E5A93C';
    for (let sx = prop.x + 12; sx < prop.x + prop.w - 14; sx += 24) {
      ctx.fillRect(sx, prop.y + 8, 16, 12);
      ctx.fillRect(sx, prop.y + prop.h - 18, 16, 10);
    }
  } else if (prop.kind === 'fridge') {
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(prop.x + 8, prop.y + 8, prop.w - 16, prop.h - 16);
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2;
    ctx.strokeRect(prop.x + 8, prop.y + 8, prop.w - 16, prop.h - 16);
  } else if (prop.kind === 'checkout') {
    ctx.fillStyle = '#090D14';
    ctx.fillRect(prop.x + 10, prop.y + 12, prop.w * 0.55, prop.h - 24);
    ctx.fillStyle = prop.accentColor || '#38BDF8';
    ctx.fillRect(prop.x + prop.w * 0.7, prop.y + 14, 24, 20);
  } else if (prop.kind === 'gun_rack') {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(prop.x + 6, prop.y + 6, prop.w - 12, prop.h - 12);
    ctx.fillStyle = prop.accentColor || '#E5A93C';
    for (let gx = prop.x + 12; gx < prop.x + prop.w - 14; gx += 18) {
      ctx.fillRect(gx, prop.y + 10, 6, prop.h - 20);
    }
  }

  if (isNear) {
    const pulse = 2 + Math.sin(timeSec * 6);
    ctx.strokeStyle = '#E5A93C';
    ctx.lineWidth = Math.max(2, pulse);
    ctx.beginPath();
    ctx.roundRect(prop.x - 3, prop.y - 3, prop.w + 6, prop.h + 6, 7);
    ctx.stroke();
  }

  if (prop.label) {
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const textW = Math.min(prop.w + 30, ctx.measureText(prop.label).width + 12);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.beginPath();
    ctx.roundRect(prop.x + prop.w * 0.5 - textW * 0.5, prop.y - 16, textW, 14, 4);
    ctx.fill();
    ctx.fillStyle = isNear ? '#FDE68A' : '#E2E8F0';
    ctx.fillText(prop.label, prop.x + prop.w * 0.5, prop.y - 6);
  }

  ctx.restore();
}

function drawTopDownPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  coatColor: string,
  accentColor: string,
  name: string,
  walkPhase: number
) {
  const bob = Math.sin(walkPhase) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 4, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coatColor;
  ctx.beginPath();
  ctx.roundRect(x - 11, y - 9 + bob * 0.5, 22, 18, 6);
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#E2B49A';
  ctx.beginPath();
  ctx.arc(x, y - 2, 7.5, 0, Math.PI * 2);
  ctx.fill();

  if (name) {
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(name, x + 1, y - 15);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(name, x, y - 16);
  }
}

function drawGroundAndRoads(
  ctx: CanvasRenderingContext2D,
  _quality: GraphicsQuality,
  timeSec: number,
  fieldStates?: FieldPlotState[],
  train?: TrainState
) {
  // Expansive Surrounding Sea (eliminates dark void outside the island)
  drawIsoQuad(ctx, -3200, -3200, WORLD_SIZE + 6400, WORLD_SIZE + 6400, '#0A3E63');
  drawIsoQuad(ctx, -28, -28, WORLD_SIZE + 56, WORLD_SIZE + 56, '#948063');
  drawIsoQuad(ctx, 0, 0, WORLD_SIZE, WORLD_SIZE, '#1D2B22');
  drawIsoQuad(ctx, 80, 120, 2360, 1950, '#151B26');
  drawIsoQuad(ctx, 1365, 1170, 240, 260, '#22472B'); // Şehir Parkı

  // Expanded GTA-style International Airport Complex
  drawIsoQuad(
    ctx,
    AIRPORT_BOUNDS.xMin,
    AIRPORT_BOUNDS.yMin,
    AIRPORT_BOUNDS.xMax - AIRPORT_BOUNDS.xMin,
    AIRPORT_BOUNDS.yMax - AIRPORT_BOUNDS.yMin,
    '#1F2937'
  );
  drawIsoQuad(ctx, AIRPORT_APRON.x, AIRPORT_APRON.y, AIRPORT_APRON.w, AIRPORT_APRON.h, '#2C3748');
  drawIsoQuad(ctx, AIRPORT_EAST_APRON.x, AIRPORT_EAST_APRON.y, AIRPORT_EAST_APRON.w, AIRPORT_EAST_APRON.h, '#293444'); // East Widebody & Fighter Apron

  // Runway 18/36 (North-South)
  drawIsoQuad(
    ctx,
    AIRPORT_RUNWAY.x - AIRPORT_RUNWAY.w * 0.5,
    AIRPORT_RUNWAY.y,
    AIRPORT_RUNWAY.w,
    AIRPORT_RUNWAY.h,
    '#0E121B'
  );

  // Cross Runway 09/27 (East-West)
  drawIsoQuad(
    ctx,
    AIRPORT_RUNWAY_CROSS.x,
    AIRPORT_RUNWAY_CROSS.y,
    AIRPORT_RUNWAY_CROSS.w,
    AIRPORT_RUNWAY_CROSS.h,
    '#101520'
  );

  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
  ctx.lineWidth = 3;
  ctx.setLineDash([28, 24]);
  const rStart = worldToIso(AIRPORT_RUNWAY.x, AIRPORT_RUNWAY.y + 70);
  const rEnd = worldToIso(AIRPORT_RUNWAY.x, AIRPORT_RUNWAY.y + AIRPORT_RUNWAY.h - 70);
  ctx.beginPath();
  ctx.moveTo(rStart.ix, rStart.iy);
  ctx.lineTo(rEnd.ix, rEnd.iy);
  ctx.stroke();

  const crStart = worldToIso(
    AIRPORT_RUNWAY_CROSS.x + 60,
    AIRPORT_RUNWAY_CROSS.y + AIRPORT_RUNWAY_CROSS.h * 0.5
  );
  const crEnd = worldToIso(
    AIRPORT_RUNWAY_CROSS.x + AIRPORT_RUNWAY_CROSS.w - 60,
    AIRPORT_RUNWAY_CROSS.y + AIRPORT_RUNWAY_CROSS.h * 0.5
  );
  ctx.beginPath();
  ctx.moveTo(crStart.ix, crStart.iy);
  ctx.lineTo(crEnd.ix, crEnd.iy);
  ctx.stroke();

  // Yellow taxiway lines connecting apron to runway
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  for (const ty of [480, 920, 1460, 1840]) {
    const t1 = worldToIso(AIRPORT_APRON.x + 70, ty);
    const t2 = worldToIso(AIRPORT_RUNWAY.x - 120, ty);
    ctx.beginPath();
    ctx.moveTo(t1.ix, t1.iy);
    ctx.lineTo(t2.ix, t2.iy);
    ctx.stroke();
  }
  ctx.restore();

  // Salty Sea Bay with white sea-foam wave crests & crystalline salt sheen
  drawIsoQuad(
    ctx,
    BAY_BOUNDS.xMin,
    BAY_BOUNDS.yMin,
    BAY_BOUNDS.xMax - BAY_BOUNDS.xMin,
    BAY_BOUNDS.yMax - BAY_BOUNDS.yMin,
    '#0B4164'
  );
  ctx.strokeStyle = 'rgba(241, 248, 255, 0.32)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const wy = BAY_BOUNDS.yMin + 45 + i * 82;
    const p1 = worldToIso(120 + Math.sin(timeSec + i) * 32, wy);
    const p2 = worldToIso(2380, wy);
    ctx.beginPath();
    ctx.moveTo(p1.ix, p1.iy);
    ctx.lineTo(p2.ix, p2.iy);
    ctx.stroke();
  }
  // White salt-crust shoreline strips
  drawIsoQuad(ctx, BAY_BOUNDS.xMin, BAY_BOUNDS.yMin, BAY_BOUNDS.xMax - BAY_BOUNDS.xMin, 14, 'rgba(244,249,255,0.55)');
  drawIsoQuad(ctx, BAY_BOUNDS.xMin, BAY_BOUNDS.yMax - 14, BAY_BOUNDS.xMax - BAY_BOUNDS.xMin, 14, 'rgba(244,249,255,0.55)');

  // Coastal Harbor (Tez Deniz Limanı & Tuzla) + Piers + Salt Pan
  drawIsoQuad(ctx, HARBOR_BOUNDS.xMin, HARBOR_BOUNDS.yMin, HARBOR_BOUNDS.xMax - HARBOR_BOUNDS.xMin, 115, '#64748B');
  drawIsoQuad(ctx, HARBOR_BOUNDS.pier1X - 23, HARBOR_BOUNDS.yMin + 100, 46, HARBOR_BOUNDS.pierEndY - (HARBOR_BOUNDS.yMin + 100), '#785535');
  drawIsoQuad(ctx, HARBOR_BOUNDS.pier2X - 23, HARBOR_BOUNDS.yMin + 100, 46, HARBOR_BOUNDS.pierEndY - (HARBOR_BOUNDS.yMin + 100), '#785535');
  drawIsoQuad(ctx, HARBOR_BOUNDS.saltPanX, HARBOR_BOUNDS.saltPanY, HARBOR_BOUNDS.saltPanW, HARBOR_BOUNDS.saltPanH, '#DFF4FF');
  // White salt crystal mounds
  const saltMound = worldToIso(HARBOR_BOUNDS.saltPanX + 60, HARBOR_BOUNDS.saltPanY + 35);
  ctx.fillStyle = '#F8FBFF';
  ctx.beginPath();
  ctx.arc(saltMound.ix, saltMound.iy, 14, 0, Math.PI * 2);
  ctx.fill();

  // Exact Ship Fleet: 1 Large Cargo + 1 Medium Ferry + 3 Small Boats (Fishing, Speedboat, Tugboat)
  const drawBoat2D = (wx: number, wy: number, size: number, hullColor: string, deckColor: string) => {
    const bp = worldToIso(wx, wy);
    ctx.save();
    ctx.translate(bp.ix, bp.iy);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.52, 2, size * 0.65, size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hullColor;
    ctx.fillRect(-size * 0.5, -size * 0.22, size, size * 0.44);
    ctx.fillStyle = deckColor;
    ctx.fillRect(-size * 0.28, -size * 0.36, size * 0.56, size * 0.28);
    ctx.restore();
  };
  // 1 Large Container Ship
  drawBoat2D(625 + Math.sin(timeSec * 0.14) * 210, 2435, 76, '#1E293B', '#DC2626');
  // 1 Medium Turkish Vapur Ferry
  drawBoat2D(1785 + Math.cos(timeSec * 0.2) * 340, 2305, 48, '#F1F5F9', '#0369A1');
  // 3 Small Ships (Fishing, Speedboat, Tug)
  drawBoat2D(435 + Math.sin(timeSec * 0.26) * 110, 2285, 24, '#1E40AF', '#F8FAFC');
  drawBoat2D(770 + Math.cos(timeSec * 0.36) * 130, 2280, 19, '#F8FAFC', '#0284C7');
  drawBoat2D(-180 + Math.cos(timeSec * 0.26) * 90, 2310 + Math.sin(timeSec * 0.26) * 95, 22, '#991B1B', '#F59E0B');

  // Perimeter Railway Loop & 4 Stations
  ctx.save();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 14;
  ctx.beginPath();
  TRAIN_TRACK_SAMPLES.forEach((smp, i) => {
    const p = worldToIso(smp.x, smp.y);
    if (i === 0) ctx.moveTo(p.ix, p.iy);
    else ctx.lineTo(p.ix, p.iy);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.stroke();
  ctx.restore();

  for (const st of TRAIN_STATIONS) {
    drawIsoQuad(ctx, st.x - 55, st.y - 24, 110, 48, '#991B1B');
  }

  // Exclusive Dealership Delivery Bay
  drawIsoQuad(ctx, DEALERSHIP_SPAWN_SPOT.x - 55, DEALERSHIP_SPAWN_SPOT.y - 30, 110, 60, 'rgba(15,23,42,0.85)');

  // Multi-Car Drivable Train in 2D
  if (train) {
    const drawCar2D = (tx: number, ty: number, tang: number, isLoco: boolean) => {
      const tp = worldToIso(tx, ty);
      ctx.save();
      ctx.translate(tp.ix, tp.iy);
      const isoAng = Math.atan2(
        (Math.cos(tang) + Math.sin(tang)) * ISO_SCALE_Y,
        (Math.cos(tang) - Math.sin(tang)) * ISO_SCALE_X
      );
      ctx.rotate(isoAng);
      ctx.fillStyle = isLoco ? '#B91C1C' : '#E2E8F0';
      ctx.fillRect(-34, -10, 68, 20);
      ctx.fillStyle = isLoco ? '#FACC15' : '#B91C1C';
      ctx.fillRect(isLoco ? 24 : -34, -10, isLoco ? 10 : 68, isLoco ? 20 : 5);
      ctx.restore();
    };
    train.coaches.forEach((c) => drawCar2D(c.x, c.y, c.angle, false));
    drawCar2D(train.x, train.y, train.angle, true);
  }

  // West Railway Bridge Deck
  drawIsoQuad(ctx, 152, 2045, 46, 530, '#334155');

  drawIsoQuad(
    ctx,
    BAY_BOUNDS.bridgeX - BAY_BOUNDS.bridgeHalfW,
    1980,
    BAY_BOUNDS.bridgeHalfW * 2,
    620,
    '#252D3D'
  );

  ctx.save();
  ctx.strokeStyle = '#6B4F35';
  ctx.lineWidth = 52;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  DIRT_ROAD_POINTS.forEach(([dx, dy], idx) => {
    const p = worldToIso(dx, dy);
    if (idx === 0) ctx.moveTo(p.ix, p.iy);
    else ctx.lineTo(p.ix, p.iy);
  });
  ctx.stroke();
  ctx.restore();

  const half = ROAD_WIDTH / 2;
  const sw = half + 21;

  for (const ly of ROAD_LINES_Y) {
    drawIsoQuad(ctx, 80, ly - sw, 2340, sw * 2, '#212836');
    drawIsoQuad(ctx, 80, ly - half, 2340, ROAD_WIDTH, '#12161F');
  }
  for (const lx of ROAD_LINES_X) {
    drawIsoQuad(ctx, lx - sw, 80, sw * 2, 1980, '#212836');
    drawIsoQuad(ctx, lx - half, 80, ROAD_WIDTH, 1980, '#12161F');
  }

  drawIsoQuad(ctx, 2320, 1150, 180, 140, '#18202C');
  drawIsoQuad(ctx, 2320, 1650, 180, 130, '#18202C');

  // Industrial Highway linking Airport -> Quarry -> Power Plant -> Yenişehir
  drawIsoQuad(ctx, 4660 - half, 1115, ROAD_WIDTH, 4385, '#12161F');
  drawIsoQuad(ctx, 4020, 1180 - half, 706, ROAD_WIDTH, '#12161F');
  drawIsoQuad(ctx, 2850, 2280 - 58, 1876, 116, '#18202C');

  // Quarry Pit & Soil Mounds
  drawIsoQuad(
    ctx,
    QUARRY_BOUNDS.xMin,
    QUARRY_BOUNDS.yMin,
    QUARRY_BOUNDS.xMax - QUARRY_BOUNDS.xMin,
    QUARRY_BOUNDS.yMax - QUARRY_BOUNDS.yMin,
    '#6B4A2E'
  );
  drawIsoQuad(ctx, QUARRY_BOUNDS.xMin + 60, QUARRY_BOUNDS.yMin + 70, 220, 170, '#8B623D');

  // Power Plant Concrete Yard
  drawIsoQuad(
    ctx,
    POWER_PLANT_BOUNDS.xMin,
    POWER_PLANT_BOUNDS.yMin,
    POWER_PLANT_BOUNDS.xMax - POWER_PLANT_BOUNDS.xMin,
    POWER_PLANT_BOUNDS.yMax - POWER_PLANT_BOUNDS.yMin,
    '#293548'
  );

  // 2nd City: Yenişehir Sanayi & Liman Basin & Roads
  drawIsoQuad(
    ctx,
    YENISEHIR_BOUNDS.xMin,
    YENISEHIR_BOUNDS.yMin,
    YENISEHIR_BOUNDS.xMax - YENISEHIR_BOUNDS.xMin,
    YENISEHIR_BOUNDS.yMax - YENISEHIR_BOUNDS.yMin,
    '#151B26'
  );
  for (const ry of YENISEHIR_ROAD_Y) {
    drawIsoQuad(ctx, YENISEHIR_BOUNDS.xMin, ry - sw, YENISEHIR_BOUNDS.xMax - YENISEHIR_BOUNDS.xMin, sw * 2, '#212836');
    drawIsoQuad(ctx, YENISEHIR_BOUNDS.xMin, ry - half, YENISEHIR_BOUNDS.xMax - YENISEHIR_BOUNDS.xMin, ROAD_WIDTH, '#12161F');
  }
  for (const rx of YENISEHIR_ROAD_X) {
    drawIsoQuad(ctx, rx - sw, YENISEHIR_BOUNDS.yMin, sw * 2, YENISEHIR_BOUNDS.yMax - YENISEHIR_BOUNDS.yMin, '#212836');
    drawIsoQuad(ctx, rx - half, YENISEHIR_BOUNDS.yMin, ROAD_WIDTH, YENISEHIR_BOUNDS.yMax - YENISEHIR_BOUNDS.yMin, '#12161F');
  }

  // Step-by-Step Interactive Agricultural Crop Fields (Yenişehir 4 leveled plots only)
  const plotList = YENISEHIR_FIELDS.map((f, idx) => ({ id: `yeni_${idx}`, ...f }));
  for (const f of plotList) {
    const fs = fieldStates?.find((s) => s.id === f.id);
    const phase = fs?.phase ?? (f.id === 'yeni_0' ? 'ready' : f.id === 'yeni_2' ? 'plowed' : f.id === 'yeni_3' ? 'sown' : 'idle');
    const bg =
      phase === 'ready'
        ? '#CA9A17'
        : phase === 'sown'
          ? '#2D6A32'
          : phase === 'plowed'
            ? '#4B3322'
            : '#7C6244';
    const stripe =
      phase === 'ready'
        ? '#FACC15'
        : phase === 'sown'
          ? '#4ADE80'
          : phase === 'plowed'
            ? '#2E1E14'
            : '#624D34';
    drawIsoQuad(ctx, f.x, f.y, f.w, f.h, bg);
    for (let sy = f.y + 28; sy < f.y + f.h - 20; sy += 42) {
      drawIsoQuad(ctx, f.x + 16, sy, f.w - 32, 10, stripe);
    }
  }

  // Sacred Landmark: Kasaba Şehitliği Courtyard, Gravestones & Turkish Flag
  drawIsoQuad(ctx, SEHITLIK_BOUNDS.x - 105, SEHITLIK_BOUNDS.y - 95, 210, 190, '#2B5B36');
  drawIsoQuad(ctx, SEHITLIK_BOUNDS.x - 95, SEHITLIK_BOUNDS.y - 85, 190, 170, '#94A3B8');
  drawIsoQuad(ctx, SEHITLIK_BOUNDS.x - 82, SEHITLIK_BOUNDS.y - 72, 164, 144, '#366D42');
  // Marble monument & rows of gravestones
  for (let gx = -56; gx <= 56; gx += 28) {
    for (let gy = -42; gy <= 42; gy += 36) {
      if (gx === 0 && gy === -6) continue;
      const gp = worldToIso(SEHITLIK_BOUNDS.x + gx, SEHITLIK_BOUNDS.y + gy);
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(gp.ix - 3, gp.iy - 10, 6, 10);
    }
  }
  const flagPos = worldToIso(SEHITLIK_BOUNDS.x, SEHITLIK_BOUNDS.y - 12);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(flagPos.ix - 1.5, flagPos.iy - 52, 3, 52);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(flagPos.ix + 1.5, flagPos.iy - 50, 22, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(flagPos.ix + 10, flagPos.iy - 43, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = 'rgba(229, 169, 60, 0.42)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 16]);
  for (const ly of ROAD_LINES_Y) {
    const hStart = worldToIso(110, ly);
    const hEnd = worldToIso(2390, ly);
    ctx.beginPath();
    ctx.moveTo(hStart.ix, hStart.iy);
    ctx.lineTo(hEnd.ix, hEnd.iy);
    ctx.stroke();
  }
  for (const lx of ROAD_LINES_X) {
    const vStart = worldToIso(lx, 110);
    const vEnd = worldToIso(lx, 2030);
    ctx.beginPath();
    ctx.moveTo(vStart.ix, vStart.iy);
    ctx.lineTo(vEnd.ix, vEnd.iy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIsoQuad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string
) {
  const p0 = worldToIso(x, y);
  const p1 = worldToIso(x + w, y);
  const p2 = worldToIso(x + w, y + h);
  const p3 = worldToIso(x, y + h);

  ctx.beginPath();
  ctx.moveTo(p0.ix, p0.iy);
  ctx.lineTo(p1.ix, p1.iy);
  ctx.lineTo(p2.ix, p2.iy);
  ctx.lineTo(p3.ix, p3.iy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawWorldCollider2D(
  ctx: CanvasRenderingContext2D,
  kind: string,
  x: number,
  y: number,
  elev: number,
  scale: number
) {
  const p = worldToIso(x, y);
  const lift = elev * 0.65;
  if (kind === 'tree') {
    ctx.fillStyle = '#452A19';
    ctx.fillRect(p.ix - 3 * scale, p.iy - 14 * scale - lift, 6 * scale, 14 * scale);
    ctx.fillStyle = '#1B4332';
    ctx.beginPath();
    ctx.arc(p.ix, p.iy - 22 * scale - lift, 12 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'rock') {
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.ellipse(p.ix, p.iy - 6 * scale - lift, 15 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(p.ix - 12, p.iy - 16 - lift, 24, 14);
  }
}

function drawInteractiveZones(
  ctx: CanvasRenderingContext2D,
  activeMissionStep: MissionStep | null,
  nearLocationId: string | null,
  nearDoorId: string | null,
  timeSec: number
) {
  for (const loc of CITY_LOCATIONS) {
    const elev = getTerrainHeight(loc.x, loc.y) * 0.65;
    const p = worldToIso(loc.x, loc.y);
    const isNear = nearLocationId === loc.id;
    const pulse = 1 + Math.sin(timeSec * 3.5) * 0.08;

    ctx.save();
    ctx.translate(p.ix, p.iy - elev);
    ctx.scale(1, 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, loc.radius * 0.52 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = isNear ? 'rgba(229, 169, 60, 0.28)' : 'rgba(148, 163, 184, 0.14)';
    ctx.fill();
    ctx.lineWidth = isNear ? 3 : 2;
    ctx.strokeStyle = isNear ? '#E5A93C' : 'rgba(229, 169, 60, 0.55)';
    ctx.stroke();
    ctx.restore();

    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isNear ? '#FDE68A' : 'rgba(241, 245, 249, 0.78)';
    ctx.fillText(loc.name, p.ix, p.iy - 22 - elev);
  }

  for (const b of CITY_BUILDINGS) {
    if (!b.enterableId || b.doorX === undefined || b.doorY === undefined) continue;
    const dp = worldToIso(b.doorX, b.doorY);
    const isNear = nearDoorId === b.enterableId;
    const pulse = 1 + Math.sin(timeSec * 4.5) * 0.12;

    ctx.save();
    ctx.translate(dp.ix, dp.iy);
    ctx.scale(1, 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = isNear ? 'rgba(52, 211, 153, 0.42)' : 'rgba(56, 189, 248, 0.22)';
    ctx.fill();
    ctx.lineWidth = isNear ? 3 : 2;
    ctx.strokeStyle = isNear ? '#34D399' : '#38BDF8';
    ctx.stroke();
    ctx.restore();

    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isNear ? '#6EE7B7' : '#BAE6FD';
    ctx.fillText('GİRİŞ', dp.ix, dp.iy - 14);
  }

  if (activeMissionStep) {
    const elev = getTerrainHeight(activeMissionStep.targetX, activeMissionStep.targetY) * 0.65;
    const mp = worldToIso(activeMissionStep.targetX, activeMissionStep.targetY);
    const pulse = 1 + Math.sin(timeSec * 5) * 0.15;

    ctx.save();
    ctx.translate(mp.ix, mp.iy - elev);
    ctx.scale(1, 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, 52 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(229, 169, 60, 0.25)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FBBF24';
    ctx.stroke();
    ctx.restore();

    const grad = ctx.createLinearGradient(mp.ix, mp.iy - elev, mp.ix, mp.iy - elev - 90);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(mp.ix - 10, mp.iy - elev - 90, 20, 90);
  }
}

function drawBuilding(
  ctx: CanvasRenderingContext2D,
  b: CityBuilding,
  quality: GraphicsQuality,
  baseElev = 0
) {
  const b0 = worldToIso(b.x, b.y);
  const b1 = worldToIso(b.x + b.w, b.y);
  const b2 = worldToIso(b.x + b.w, b.y + b.h);
  const b3 = worldToIso(b.x, b.y + b.h);
  const lift = baseElev * 0.65;
  const z = b.height;

  if (quality === 'yuksek') {
    ctx.beginPath();
    ctx.moveTo(b1.ix, b1.iy - lift);
    ctx.lineTo(b1.ix + 24, b1.iy + 12 - lift);
    ctx.lineTo(b2.ix + 24, b2.iy + 12 - lift);
    ctx.lineTo(b3.ix + 16, b3.iy + 10 - lift);
    ctx.lineTo(b2.ix, b2.iy - lift);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(b3.ix, b3.iy - lift);
  ctx.lineTo(b2.ix, b2.iy - lift);
  ctx.lineTo(b2.ix, b2.iy - z - lift);
  ctx.lineTo(b3.ix, b3.iy - z - lift);
  ctx.closePath();
  ctx.fillStyle = b.wallColor;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(b2.ix, b2.iy - lift);
  ctx.lineTo(b1.ix, b1.iy - lift);
  ctx.lineTo(b1.ix, b1.iy - z - lift);
  ctx.lineTo(b2.ix, b2.iy - z - lift);
  ctx.closePath();
  ctx.fillStyle = b.sideColor;
  ctx.fill();
  ctx.stroke();

  if (b.windowGlow) {
    const rows = Math.max(2, Math.floor(z / 30));
    ctx.fillStyle = b.windowGlow;
    ctx.globalAlpha = 0.45;
    for (let r = 1; r < rows; r++) {
      const wy = r * 26 + lift;
      for (let c = 0.2; c <= 0.8; c += 0.3) {
        const lx = b3.ix + (b2.ix - b3.ix) * c;
        const ly = b3.iy + (b2.iy - b3.iy) * c - wy;
        ctx.fillRect(lx - 4, ly - 5, 8, 6);

        const rx = b2.ix + (b1.ix - b2.ix) * c;
        const ry = b2.iy + (b1.iy - b2.iy) * c - wy;
        ctx.fillRect(rx - 4, ry - 5, 8, 6);
      }
    }
    ctx.globalAlpha = 1;
  }

  ctx.beginPath();
  ctx.moveTo(b0.ix, b0.iy - z - lift);
  ctx.lineTo(b1.ix, b1.iy - z - lift);
  ctx.lineTo(b2.ix, b2.iy - z - lift);
  ctx.lineTo(b3.ix, b3.iy - z - lift);
  ctx.closePath();
  ctx.fillStyle = b.roofColor;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.stroke();

  const roofCenterX = (b0.ix + b2.ix) * 0.5;
  const roofCenterY = (b0.iy + b2.iy) * 0.5 - z - lift;

  if (b.brandKind === 'mosque') {
    ctx.fillStyle = '#065F46';
    ctx.beginPath();
    ctx.arc(roofCenterX, roofCenterY - 8, 28, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(b1.ix - 12, b1.iy - z - lift - 65, 10, 65);
  }

  if (b.hasHelipad) {
    ctx.save();
    ctx.translate(roofCenterX, roofCenterY);
    ctx.scale(1, 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.strokeStyle = '#E5A93C';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  if (b.brandKind === 'hospital') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(roofCenterX - 12, roofCenterY - 4, 24, 8);
    ctx.fillRect(roofCenterX - 4, roofCenterY - 12, 8, 24);
  }

  if (b.brandKind === 'airport_tower') {
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.arc(roofCenterX, roofCenterY - 14, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(roofCenterX - 10, roofCenterY - 30, 20, 4);
  }

  if (b.brandKind === 'fuel_depot') {
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(roofCenterX - 14, roofCenterY - 4, 11, 0, Math.PI * 2);
    ctx.arc(roofCenterX + 14, roofCenterY - 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(roofCenterX - 20, roofCenterY - 6, 40, 4);
  }

  if (b.brandKind === 'gunshop') {
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(roofCenterX, roofCenterY - 6, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (b.brandKind === 'power_plant') {
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(roofCenterX - 18, roofCenterY - 12, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(roofCenterX + 12, roofCenterY - 38, 10, 38);
  }

  if (b.brandKind === 'port_crane') {
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(roofCenterX - 30, roofCenterY - 14);
    ctx.lineTo(roofCenterX + 34, roofCenterY - 26);
    ctx.stroke();
  }

  if (b.brandKind === 'yemeksepeti') {
    ctx.fillStyle = '#DB2777';
    ctx.fillRect(roofCenterX - 16, roofCenterY - 18, 32, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(roofCenterX - 16, roofCenterY - 11, 32, 3);
  }

  if (b.label) {
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle =
      b.brandKind === 'a101'
        ? '#0369A1'
        : b.brandKind === 'bim'
          ? '#DC2626'
          : b.brandKind === 'hospital'
            ? '#B91C1C'
            : b.brandKind === 'gunshop'
              ? '#FBBF24'
              : b.brandKind === 'yemeksepeti'
                ? '#FBCFE8'
                : 'rgba(253, 230, 138, 0.95)';
    ctx.fillText(b.label, roofCenterX, roofCenterY + 2);
  }
}

function drawIsoVehicle(
  ctx: CanvasRenderingContext2D,
  v: WorldVehicle,
  quality: GraphicsQuality,
  timeSec: number,
  terrainH = 0
) {
  const pos = worldToIso(v.x, v.y);
  const vehDef = getVehicleById(v.type);
  const bodyColor = v.color || vehDef.colorPrimary;
  const lift = terrainH * 0.65;

  const dirIso = worldToIso(Math.cos(v.angle), Math.sin(v.angle));
  const screenAngle = Math.atan2(dirIso.iy, dirIso.ix);

  const isTwoWheeler =
    v.type === 'motor' ||
    v.type === 'bisiklet' ||
    v.type === 'bmw_s1000rr' ||
    v.type === 'yamaha_r7' ||
    v.type === 'yamaha_r6';
  const isDump = v.type === 'damperli_kamyon';
  const isMixer = v.type === 'beton_mikseri';
  const isBus = v.type === 'mercedes_travego';
  const isTrailer = v.type === 'romork' || Boolean(v.isTrailer);
  const isExcavator = v.type === 'ekskavator';
  const isHarvester = v.type === 'nh_590' || v.type === 'nh_5080';
  const isTractor =
    v.type === 'traktor' ||
    v.type === 'nh_60_66s' ||
    v.type === 'mf_6s' ||
    v.type === 'mf_5s' ||
    v.type === 'nh_t110' ||
    v.type === 'nh_t55';
  const length = isBus
    ? 76
    : isMixer
      ? 56
      : isHarvester
        ? 44
        : isDump
          ? 52
        : isTrailer
          ? 40
          : isExcavator
            ? 34
            : isTractor
              ? 32
              : v.type === 'van'
                ? 42
                : isTwoWheeler
                  ? 24
                  : v.type === 'forklift'
                    ? 28
                    : 36;
  const width = isBus
    ? 24
    : isMixer
      ? 23
      : isHarvester
        ? 26
        : isDump
          ? 23
          : isTrailer
            ? 21
            : isExcavator
              ? 22
              : isTractor
                ? 20
                : v.type === 'van'
                  ? 21
                  : isTwoWheeler
                    ? 8
                    : v.type === 'forklift'
                      ? 16
                      : 18;

  ctx.save();
  ctx.translate(pos.ix, pos.iy - lift);

  if (quality === 'yuksek') {
    ctx.save();
    ctx.translate(3, 5);
    ctx.rotate(screenAngle);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(-length * 0.5, -width * 0.5, length, width, 4);
    ctx.fill();
    ctx.restore();
  }

  ctx.rotate(screenAngle);

  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-length * 0.5, -width * 0.5, length, width, isTwoWheeler ? 3 : 4);
  ctx.fill();
  ctx.strokeStyle = v.health < 45 ? '#EF4444' : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = v.health < 45 ? 1.8 : 1;
  ctx.stroke();

  if (v.type === 'forklift') {
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(length * 0.5, -width * 0.35, 10, 2.5);
    ctx.fillRect(length * 0.5, width * 0.35 - 2.5, 10, 2.5);
  } else if (isBus) {
    // Luxury coach windshield + twin roof AC units + side glass border
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(length * 0.42, -width * 0.44, 6, width * 0.88);
    ctx.fillStyle = '#334155';
    ctx.fillRect(8, -width * 0.24, 12, width * 0.48);
  } else if (isMixer) {
    // Heavy cab + rotating concrete drum with spiral stripes + discharge chute
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(length * 0.28, -width * 0.42, 8, width * 0.84);
    // Concrete Drum
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(-length * 0.12, 0, length * 0.34, width * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    // Orange spiral strip
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-length * 0.12, 0, width * 0.32, 0, Math.PI * 1.5);
    ctx.stroke();
    // Discharge chute
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(-length * 0.52, -4, 9, 8);
  } else if (isDump) {
    // Steel dump bed + cab windshield + optional loaded brown soil mound
    ctx.fillStyle = '#334155';
    ctx.fillRect(-length * 0.48, -width * 0.44, length * 0.62, width * 0.88);
    if (v.hasCargo) {
      ctx.fillStyle = '#7C4D25';
      ctx.beginPath();
      ctx.ellipse(-length * 0.18, 0, length * 0.26, width * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(length * 0.25, -width * 0.36, 7, width * 0.72);
  } else if (isExcavator) {
    // Steel tracks + extended hydraulic boom & bucket
    ctx.fillStyle = '#111827';
    ctx.fillRect(-length * 0.48, -width * 0.52, length * 0.9, 4.5);
    ctx.fillRect(-length * 0.48, width * 0.52 - 4.5, length * 0.9, 4.5);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(length * 0.18, -3, 22, 6);
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(length * 0.18 + 20, -6, 8, 12);
    if (v.hasCargo) {
      ctx.fillStyle = '#7C4D25';
      ctx.beginPath();
      ctx.arc(length * 0.18 + 26, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isHarvester) {
    // Wide front grain reel header + unloading auger + cab
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(length * 0.14, -width * 0.34, 9, width * 0.68);
    ctx.fillStyle = '#004B93';
    ctx.fillRect(length * 0.45, -width * 0.72, 8, width * 1.44);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(-length * 0.42, -width * 0.56, 22, 4);
  } else if (isTractor) {
    // Big rear tires + tiller bar + optional loaded soil
    ctx.fillStyle = '#111827';
    ctx.fillRect(-length * 0.36, -width * 0.56, 12, 4.5);
    ctx.fillRect(-length * 0.36, width * 0.56 - 4.5, 12, 4.5);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(-length * 0.62, -width * 0.45, 5, width * 0.9);
    if (v.hasCargo) {
      ctx.fillStyle = '#7C4D25';
      ctx.beginPath();
      ctx.arc(-length * 0.62, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (!isTwoWheeler) {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-length * 0.18, -width * 0.36, length * 0.4, width * 0.72, 2);
    ctx.fill();
    if (v.type === 'bmw_m3') {
      // Rear GT wing
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-length * 0.48, -width * 0.42, 3, width * 0.84);
    }
    if (v.type === 'megane_4') {
      // C-shaped LED DRL accent
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(length * 0.44, -width * 0.42, 2, 4);
      ctx.fillRect(length * 0.44, width * 0.42 - 4, 2, 4);
    }
  }

  if (v.hasCargo && v.cargoType === 'food_order') {
    ctx.fillStyle = '#DB2777';
    ctx.fillRect(-length * 0.38, -4.5, 9, 9);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-length * 0.38, -1, 9, 2);
  }

  if (v.isPolice || v.type === 'police') {
    const flash = Math.floor(timeSec * 8) % 2 === 0;
    ctx.fillStyle = flash ? '#EF4444' : '#3B82F6';
    ctx.fillRect(-3, -width * 0.38, 6, width * 0.38);
    ctx.fillStyle = flash ? '#3B82F6' : '#EF4444';
    ctx.fillRect(-3, 0, 6, width * 0.38);
  }

  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(length * 0.44, -width * 0.38, 3, 3.5);
  ctx.fillRect(length * 0.44, width * 0.38 - 3.5, 3, 3.5);

  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-length * 0.5, -width * 0.36, 2.5, 3.5);
  ctx.fillRect(-length * 0.5, width * 0.36 - 3.5, 2.5, 3.5);

  ctx.restore();
}

function drawIsoAircraft(
  ctx: CanvasRenderingContext2D,
  v: WorldVehicle,
  timeSec: number
) {
  const pos = worldToIso(v.x, v.y);
  const airDef = getAircraftById(v.type);
  const rig = airDef.rigClass;
  const span = Math.max(56, airDef.wingspan * 68);
  const fuseLen = Math.max(54, airDef.length * 64);
  const zLift = (v.z || 0) * 1.35;
  const altScale = 1 + Math.min(0.45, (v.z || 0) / 380);

  const dirIso = worldToIso(Math.cos(v.angle), Math.sin(v.angle));
  const screenAngle = Math.atan2(dirIso.iy, dirIso.ix);

  ctx.save();
  ctx.translate(pos.ix, pos.iy);
  ctx.rotate(screenAngle);
  ctx.fillStyle = `rgba(0,0,0,${Math.max(0.16, 0.44 - (v.z || 0) * 0.0012)})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, fuseLen * 0.5, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(-2, 0, 10, span * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(pos.ix, pos.iy - zLift);
  ctx.scale(altScale, altScale);
  ctx.rotate(screenAngle);

  // Seaplane pontoons under fuselage
  if (rig === 'seaplane') {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-14, -15, 32, 4.5);
    ctx.fillRect(-14, 10.5, 32, 4.5);
  }

  // Main Wings by Rig Class
  ctx.fillStyle = v.color || airDef.colorPrimary;
  ctx.strokeStyle = airDef.colorAccent;
  ctx.lineWidth = 1.5;

  if (rig === 'fighter' || rig === 'jet') {
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-14, -span * 0.48);
    ctx.lineTo(-22, -span * 0.44);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-22, span * 0.44);
    ctx.lineTo(-14, span * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (rig === 'airliner' || rig === 'cargo') {
    ctx.beginPath();
    ctx.moveTo(14, -7);
    ctx.lineTo(-10, -span * 0.52);
    ctx.lineTo(-22, -span * 0.49);
    ctx.lineTo(-6, 7);
    ctx.lineTo(-22, span * 0.49);
    ctx.lineTo(-10, span * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.roundRect(-8, -span * 0.5, rig === 'glider' ? 11 : 17, span, 4);
    ctx.fill();
    ctx.stroke();
    if (rig === 'biplane') {
      ctx.fillStyle = airDef.colorAccent;
      ctx.beginPath();
      ctx.roundRect(4, -span * 0.45, 13, span * 0.9, 3);
      ctx.fill();
    }
  }

  // Tailplane
  ctx.fillStyle = airDef.colorPrimary;
  ctx.beginPath();
  ctx.roundRect(-fuseLen * 0.5, -14, 10, 28, 3);
  ctx.fill();

  // Fuselage
  ctx.fillStyle = v.color || airDef.colorPrimary;
  ctx.beginPath();
  ctx.ellipse(0, 0, fuseLen * 0.52, rig === 'cargo' || rig === 'airliner' ? 10 : 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cockpit glass
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(fuseLen * 0.22, 0, 9.5, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Afterburner glow on jet & fighter
  if ((rig === 'jet' || rig === 'fighter') && v.speed > 40) {
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(-fuseLen * 0.54, 0, 4.5 + Math.sin(timeSec * 30) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Propellers (single nose prop or multi-engine wing props)
  const bladeLen = v.speed > 5 ? 9 + Math.sin(timeSec * 45) * 3.5 : 10;
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.2;
  if (rig === 'prop' || rig === 'biplane' || rig === 'seaplane') {
    ctx.beginPath();
    ctx.moveTo(fuseLen * 0.52, -bladeLen);
    ctx.lineTo(fuseLen * 0.52, bladeLen);
    ctx.stroke();
  } else if (rig === 'twin' || rig === 'cargo') {
    for (const wy of [-span * 0.24, span * 0.24]) {
      ctx.beginPath();
      ctx.moveTo(11, wy - bladeLen * 0.75);
      ctx.lineTo(11, wy + bladeLen * 0.75);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawIsoAnimal(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  elev: number,
  species: 'cow' | 'sheep' | 'chicken'
) {
  const pos = worldToIso(wx, wy);
  const lift = elev * 0.65;
  ctx.save();
  ctx.translate(pos.ix, pos.iy - lift);
  if (species === 'cow') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-7, -9, 14, 8);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-4, -9, 5, 6);
    ctx.fillRect(5, -11, 5, 5);
  } else if (species === 'sheep') {
    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.arc(0, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.arc(5, -7, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(1, -8, 2, 2);
  }
  ctx.restore();
}

function drawIsoCharacter(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  elev: number,
  coatColor: string,
  accentColor: string,
  walkPhase: number,
  nameLabel: string,
  attackTimer: number,
  isHit: boolean,
  appearance?: CharacterAppearanceSpec,
  weaponId?: WeaponId,
  muzzleFlashTimer = 0,
  facingAngle = 0
) {
  const pos = worldToIso(wx, wy);
  const lift = elev * 0.65;
  const bob = Math.abs(Math.sin(walkPhase)) * 2.5;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(pos.ix, pos.iy + 2 - lift, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const legOffset = Math.sin(walkPhase) * 3;
  ctx.strokeStyle = appearance?.pantsHex || '#0F172A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pos.ix - 3, pos.iy - 6 - lift);
  ctx.lineTo(pos.ix - 3 + legOffset, pos.iy + 1 - lift);
  ctx.moveTo(pos.ix + 3, pos.iy - 6 - lift);
  ctx.lineTo(pos.ix + 3 - legOffset, pos.iy + 1 - lift);
  ctx.stroke();

  ctx.fillStyle = isHit ? '#EF4444' : coatColor;
  ctx.beginPath();
  ctx.roundRect(pos.ix - 6, pos.iy - 19 - bob - lift, 12, 14, 3);
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const headY = pos.iy - 24 - bob - lift;
  ctx.fillStyle = appearance?.skinHex || '#E2B49A';
  ctx.beginPath();
  ctx.arc(pos.ix, headY, 4.8, 0, Math.PI * 2);
  ctx.fill();

  if (appearance?.hairStyle === 'bald_sides') {
    ctx.fillStyle = appearance.hairHex;
    ctx.fillRect(pos.ix - 5.2, headY - 1.5, 2.2, 3);
    ctx.fillRect(pos.ix + 3.0, headY - 1.5, 2.2, 3);
  } else if (appearance?.hairStyle === 'takke') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(pos.ix - 3.8, headY - 6, 7.6, 3.2);
  } else if (appearance?.hairStyle === 'hardhat') {
    ctx.fillStyle = appearance.hatHex || '#F97316';
    ctx.beginPath();
    ctx.arc(pos.ix, headY - 2, 5.2, Math.PI, 0);
    ctx.fill();
  }

  // Held weapon & muzzle flash in 2D mode
  if (weaponId && weaponId !== 'yumruk') {
    const dirIso = worldToIso(Math.cos(facingAngle), Math.sin(facingAngle));
    const scrAng = Math.atan2(dirIso.iy, dirIso.ix);
    const wDef = getWeaponById(weaponId);
    const wLen = weaponId === 'sopa' ? 13 : weaponId === 'tabanca' ? 9 : weaponId === 'keskin' ? 18 : 14;
    ctx.save();
    ctx.translate(pos.ix + Math.cos(scrAng) * 5, pos.iy - 14 - bob - lift + Math.sin(scrAng) * 3);
    ctx.rotate(scrAng);
    ctx.fillStyle = wDef.colorHex;
    ctx.fillRect(0, -1.6, wLen, 3.2);
    if (muzzleFlashTimer > 0) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(wLen + 3, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (attackTimer > 0 && (!weaponId || weaponId === 'yumruk' || weaponId === 'sopa')) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pos.ix, pos.iy - 14 - lift, 16, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  }

  if (nameLabel) {
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(nameLabel, pos.ix, pos.iy - 34 - lift);
  }
}

function drawFloatingNameplate(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  name: string,
  roleTitle: string,
  accentHex: string,
  zLift = 0
) {
  const pos = worldToIso(wx, wy);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(name, pos.ix, pos.iy - 36 - zLift);
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = accentHex;
  ctx.fillText(roleTitle, pos.ix, pos.iy - 25 - zLift);
  ctx.restore();
}
