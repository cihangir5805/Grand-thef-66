import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSRPass } from 'three/addons/postprocessing/SSRPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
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
  getTerrainSlope,
  getTerrainSurface,
  fractalNoise2D,
} from './terrain';
import {
  TRAIN_BRIDGE_Y,
  TRAIN_STATIONS,
  TRAIN_TRACK_SAMPLES,
  TRAIN_TRACK_Y_BASE,
  type TrainState,
} from './trainSystem';
import { getRoleById } from '../data/gameCatalog';
import {
  AnimalRig,
  CharacterRig,
  VehicleRig,
  addArchitecturalLandmarkDetails,
  createAircraftRig,
  createDetailedVehicleRig,
  createFarmAnimalRig,
  createHumanRig,
  createNameplateSprite,
  createSignTexture,
  setCharacterWeaponVisual,
} from './threeModels';
import type {
  FarmAnimal,
  FieldPlotState,
  GraphicsQuality,
  InteriorDefinition,
  InteriorNpc,
  MissionStep,
  NpcPedestrian,
  ProjectileTracer,
  RoomMember,
  WeaponId,
  WeatherMode,
  WorkplaceNpc,
  WorldParticle,
  WorldVehicle,
} from '../types/game';

export interface ThreeWorldSyncState {
  player: {
    x: number;
    y: number;
    z: number;
    angle: number;
    inVehicle: boolean;
    roleId: string;
    name: string;
    walkPhase: number;
    attackTimer: number;
    hitTimer: number;
    speed: number;
    isBraking: boolean;
    isJumping?: boolean;
    selectedWeapon?: WeaponId;
    muzzleFlashTimer?: number;
  };
  cameraYaw: number;
  cameraPitch: number;
  cameraShake: number;
  timeOfDay: number; // 0..24
  weather: Exclude<WeatherMode, 'auto'>;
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
  nearDoorId: string | null;
  activeInterior: InteriorDefinition | null;
  interiorPlayer: {
    x: number;
    y: number;
    angle: number;
    walkPhase: number;
  };
  interiorNpcs: InteriorNpc[];
  train?: TrainState;
  quality: GraphicsQuality;
  timeSec: number;
}

const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _skyColor = new THREE.Color();
const _daySky = new THREE.Color(0x5fa2dd);
const _goldenSky = new THREE.Color(0xdc8c52);
const _sunsetSky = new THREE.Color(0xb8523d);
const _nightSky = new THREE.Color(0x0b121e);
const _rainSky = new THREE.Color(0x283546);
const _fogTint = new THREE.Color(0xd4deea);
const _tempVec = new THREE.Vector3();
const _tempVec2 = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();

function createRunwayTexture(northLabel: string, southLabel: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#141821';
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle weathered asphalt strips
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(28, 0, 456, 1024);

    // Edge solid white lines
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(18, 0, 10, 1024);
    ctx.fillRect(484, 0, 10, 1024);

    // Piano keys thresholds (top & bottom)
    for (let x = 44; x < 468; x += 36) {
      ctx.fillRect(x, 22, 18, 64);
      ctx.fillRect(x, 938, 18, 64);
    }

    // Touchdown tire skid marks
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(160, 120, 46, 150);
    ctx.fillRect(306, 120, 46, 150);
    ctx.fillRect(160, 754, 46, 150);
    ctx.fillRect(306, 754, 46, 150);

    // Center dashed line
    ctx.fillStyle = '#F8FAFC';
    for (let y = 185; y < 840; y += 64) {
      ctx.fillRect(249, y, 14, 34);
    }

    // Runway designation numbers
    ctx.font = '800 62px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(southLabel, 256, 130);
    ctx.save();
    ctx.translate(256, 894);
    ctx.rotate(Math.PI);
    ctx.fillText(northLabel, 0, 0);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|softpipe|angle.*swiftshader/i.test(rendererStr);
  } catch {
    return false;
  }
}

export class ThreeWorldController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private ssrComposer?: EffectComposer;
  private ssrPass?: SSRPass;
  private ssrOutputPass?: OutputPass;
  private motionBlurPass?: AfterimagePass;
  private emissiveBloomPass?: UnrealBloomPass;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private cityGroup: THREE.Group;
  private interiorGroup: THREE.Group;
  private dynamicGroup: THREE.Group;
  private missionBeacon: THREE.Group;
  private waterMesh!: THREE.Mesh;
  private oceanMesh!: THREE.Mesh;
  private oceanTex?: THREE.CanvasTexture;
  private bayWaterTex?: THREE.CanvasTexture;
  private foamMeshes: THREE.Mesh[] = [];
  private lighthouseBeaconPivot?: THREE.Group;
  private trainLocoGroup?: THREE.Group;
  private trainCoachGroups: THREE.Group[] = [];
  private seaBoats: Array<{
    group: THREE.Group;
    mode: 'line' | 'loop';
    x0: number;
    z0: number;
    x1: number;
    z1: number;
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
    bobAmp: number;
  }> = [];
  private fieldVisuals: Map<
    string,
    {
      baseMat: THREE.MeshStandardMaterial;
      stripeMat: THREE.MeshStandardMaterial;
      cropGroup: THREE.Group;
      lastPhase: string;
    }
  > = new Map();
  private lampBulbsMat!: THREE.MeshBasicMaterial;
  private runwayEdgeMat!: THREE.MeshBasicMaterial;
  private radarDishes: THREE.Object3D[] = [];
  private windsockPivot?: THREE.Group;
  private sehitlikFlagPivot?: THREE.Group;
  private cloudGroup!: THREE.Group;
  private rainPoints!: THREE.Points;
  private tracerPool: THREE.Mesh[] = [];
  private particlePool: THREE.Mesh[] = [];
  private fresnelScanFrames = 0;
  private fresnelMaterials = new WeakSet<THREE.Material>();
  private fogVolumeLayers: Array<{ mesh: THREE.Mesh; material: THREE.ShaderMaterial }> = [];

  private playerRig: CharacterRig;
  private playerRoleId = '';
  private interiorPlayerRig: CharacterRig;
  private interiorRoleId = '';

  private vehicleRigs: Map<
    string,
    {
      rig: VehicleRig;
      color: string;
      type: string;
      gearProgress?: number;
      lastX?: number;
      lastY?: number;
      lastAngle?: number;
      cachedGroundY?: number;
      cachedSlopePitch?: number;
      cachedSlopeRoll?: number;
    }
  > = new Map();
  private lastWeaponKey = '';
  private pedRigs: Map<string, CharacterRig> = new Map();
  private workplaceNpcRigs: Map<string, { rig: CharacterRig; tag: THREE.Sprite }> = new Map();
  private animalRigs: Map<string, AnimalRig> = new Map();
  private remoteRigs: Map<
    string,
    {
      rig: CharacterRig;
      labelSprite: THREE.Sprite;
      displayName: string;
      role: string;
    }
  > = new Map();
  private interiorNpcRigs: Map<string, CharacterRig> = new Map();

  private loadedInteriorId: string | null = null;
  private isSoftwareGl = false;
  private isMobileDevice = false;
  private contextLost = false;
  private disposed = false;
  private rafId = 0;
  private timerId = 0;
  private lastState: ThreeWorldSyncState | null = null;
  private envRT: THREE.WebGLRenderTarget;
  private fogExp: THREE.FogExp2;
  private _seenVehIds = new Set<string>();
  private _seenPedIds = new Set<string>();
  private _seenWpIds = new Set<string>();
  private _seenAnimalIds = new Set<string>();
  private _seenRemoteIds = new Set<string>();

  constructor(container: HTMLElement, quality: GraphicsQuality, initialRoleId = 'erdem') {
    this.container = container;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    this.isSoftwareGl = probeGl ? detectSoftwareGl(probeGl) : false;
    if (probeGl) {
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    }

    // Mobile GPUs can lose the WebGL context when several full-screen effects
    // allocate large render targets at once. Keep the main scene detailed, but
    // reserve the expensive desktop post-processing pipeline for larger devices.
    this.isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isMobileDevice = this.isMobileDevice;
    const useHighEndEffects = !this.isSoftwareGl && quality === 'yuksek';
    const useVolumetricFog = useHighEndEffects && !isMobileDevice;
    const usePostProcessing = useHighEndEffects;

    this.renderer = new THREE.WebGLRenderer({
      antialias: useHighEndEffects,
      powerPreference: 'high-performance',
      stencil: false,
    });

    const maxDpr = this.isSoftwareGl ? 1 : isMobileDevice ? 0.9 : quality === 'yuksek' ? 1.5 : 1.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = useHighEndEffects;
    // Softer shadow edges on supported high-quality devices; low/software modes stay unchanged.
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fogExp = new THREE.FogExp2(0x1e2c42, 0.00028);
    this.scene.background = new THREE.Color(0x1e2c42);
    this.scene.fog = this.fogExp;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(56, width / height, 4.5, 6800);
    this.camera.position.set(1120, 90, 1220);

    this.hemiLight = new THREE.HemisphereLight(0x9ac5f4, 0x262d38, 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    this.keyLight.position.set(1400, 480, 1300);
    if (this.renderer.shadowMap.enabled) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(isMobileDevice ? 512 : 1024, isMobileDevice ? 512 : 1024);
      const d = 380;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.camera.near = 40;
      this.keyLight.shadow.camera.far = 1150;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.035;
    }
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.cityGroup = new THREE.Group();
    this.interiorGroup = new THREE.Group();
    this.interiorGroup.visible = false;
    this.dynamicGroup = new THREE.Group();
    this.missionBeacon = new THREE.Group();

    this.scene.add(this.cityGroup, this.interiorGroup, this.dynamicGroup, this.missionBeacon);

    this.buildTerrainAndRoads();
    this.buildCityBuildingsAndProps();
    this.buildCollidableTreesRocksAndProps();
    this.buildWeatherParticles();
    this.buildSkyCloudsAndFxPools();
    this.buildMissionBeacon();
    // Layered procedural fog is enabled only on real high-quality GPUs.
    if (useVolumetricFog) this.buildVolumetricFog();

    // SSR is restricted to high-quality hardware and rendered at half resolution
    // to keep the extra scene/depth/normal passes affordable on mobile GPUs.
    if (usePostProcessing) {
      this.ssrComposer = new EffectComposer(this.renderer);
      this.ssrComposer.addPass(new RenderPass(this.scene, this.camera));

      this.ssrPass = new SSRPass({
        renderer: this.renderer,
        scene: this.scene,
        camera: this.camera,
        width,
        height,
      });
      this.ssrPass.output = SSRPass.OUTPUT.Default;
      this.ssrPass.maxDistance = isMobileDevice ? 0.09 : 0.12;
      this.ssrPass.thickness = 0.018;
      this.ssrPass.opacity = isMobileDevice ? 0.62 : 0.72;
      this.ssrPass.blur = !isMobileDevice;
      this.ssrPass.distanceAttenuation = true;
      this.ssrPass.fresnel = true;
      this.ssrComposer.addPass(this.ssrPass);

      // Subtle temporal motion blur: only activated while the player is moving in a vehicle.
      this.motionBlurPass = new AfterimagePass();
      this.motionBlurPass.uniforms['damp'].value = 0;
      this.ssrComposer.addPass(this.motionBlurPass);

      // Restrained emissive bloom: bright lamps, beacons and emissive details glow softly.
      const bloomScale = isMobileDevice ? 0.35 : 0.5;
      this.emissiveBloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width * bloomScale)), Math.max(1, Math.floor(height * bloomScale))),
        0.42,
        0.34,
        0.82
      );
      this.ssrComposer.addPass(this.emissiveBloomPass);

      this.ssrOutputPass = new OutputPass();
      this.ssrComposer.addPass(this.ssrOutputPass);
      this.ssrComposer.setSize(width, height);
      this.ssrComposer.setPixelRatio(isMobileDevice ? 0.3 : 0.5);
    }

    const roleDef = getRoleById(initialRoleId);
    this.playerRoleId = roleDef.id;
    this.interiorRoleId = roleDef.id;
    this.playerRig = createHumanRig(roleDef.appearance);
    this.dynamicGroup.add(this.playerRig.group);

    this.interiorPlayerRig = createHumanRig(roleDef.appearance);
    this.interiorGroup.add(this.interiorPlayerRig.group);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    window.addEventListener('resize', this.handleResize);

    this.scheduleNextTick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = () => {
    if (this.disposed) return;
    this.contextLost = false;
    this.renderer.resetState();
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height);
    this.ssrComposer?.setSize(width, height);
    this.emissiveBloomPass?.setSize(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5)));
  };

  public handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.ssrComposer?.setSize(width, height);
    this.emissiveBloomPass?.setSize(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5)));
  };

  private buildTerrainAndRoads() {
    // Generate a compact tangent-space normal map from the same deterministic height field.
    // It adds fine lighting detail without increasing terrain mesh vertices.
    const createTerrainNormalMap = (): THREE.CanvasTexture => {
      const size = 256;
      const sampleStep = 8;
      const strength = 1.65;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Unable to create terrain normal-map canvas context');

      const image = context.createImageData(size, size);
      for (let py = 0; py < size; py++) {
        const v = 1 - py / (size - 1);
        const wz = (1 - v) * WORLD_SIZE;
        for (let px = 0; px < size; px++) {
          const wx = (px / (size - 1)) * WORLD_SIZE;
          const dHdx =
            (getTerrainHeight(wx + sampleStep, wz) -
              getTerrainHeight(wx - sampleStep, wz)) /
            (sampleStep * 2);
          const dHdz =
            (getTerrainHeight(wx, wz + sampleStep) -
              getTerrainHeight(wx, wz - sampleStep)) /
            (sampleStep * 2);

          // PlaneGeometry is rotated -90° around X: tangent +V points toward -Z.
          let nx = -dHdx * strength;
          let ny = dHdz * strength;
          let nz = 1;
          const invLength = 1 / Math.hypot(nx, ny, nz);
          nx *= invLength;
          ny *= invLength;
          nz *= invLength;

          const index = (py * size + px) * 4;
          image.data[index] = Math.round((nx * 0.5 + 0.5) * 255);
          image.data[index + 1] = Math.round((ny * 0.5 + 0.5) * 255);
          image.data[index + 2] = Math.round((nz * 0.5 + 0.5) * 255);
          image.data[index + 3] = 255;
        }
      }

      context.putImageData(image, 0, 0);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.NoColorSpace;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
      return texture;
    };

    // Compact procedural roughness map: grayscale values control PBR micro-surface response.
    // Generated from the existing surface classifier; no extra geometry or runtime dependency.
    const createTerrainRoughnessMap = (): THREE.CanvasTexture => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Unable to create terrain roughness-map canvas context');

      const image = context.createImageData(size, size);
      for (let py = 0; py < size; py++) {
        const wz = (py / (size - 1)) * WORLD_SIZE;
        for (let px = 0; px < size; px++) {
          const wx = (px / (size - 1)) * WORLD_SIZE;
          const surface = getTerrainSurface(wx, wz);
          const base =
            surface === 'water' ? 0.2 :
            surface === 'asphalt' ? 0.74 :
            surface === 'runway' ? 0.82 :
            surface === 'dirt' ? 0.94 :
            surface === 'rock' ? 0.88 : 0.91;
          // Subtle deterministic grain prevents broad surfaces from looking uniformly plastic.
          const grain = (fractalNoise2D(wx * 0.018 + 7.3, wz * 0.018 - 11.9, 2) - 0.5) * 0.08;
          const value = Math.max(0, Math.min(1, base + grain));
          const gray = Math.round(value * 255);
          const index = (py * size + px) * 4;
          image.data[index] = gray;
          image.data[index + 1] = gray;
          image.data[index + 2] = gray;
          image.data[index + 3] = 255;
        }
      }

      context.putImageData(image, 0, 0);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.NoColorSpace;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
      return texture;
    };

    // Lightweight terrain ambient-occlusion map from local height concavity.
    // This is baked once at startup and adds no per-frame post-processing cost.
    const createTerrainAoMap = (): THREE.CanvasTexture => {
      const size = 256;
      const sampleStep = WORLD_SIZE / (size - 1);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Unable to create terrain AO canvas context');

      const image = context.createImageData(size, size);
      for (let py = 0; py < size; py++) {
        const wz = (py / (size - 1)) * WORLD_SIZE;
        for (let px = 0; px < size; px++) {
          const wx = (px / (size - 1)) * WORLD_SIZE;
          const center = getTerrainHeight(wx, wz);
          const surrounding =
            (getTerrainHeight(wx - sampleStep, wz) +
             getTerrainHeight(wx + sampleStep, wz) +
             getTerrainHeight(wx, wz - sampleStep) +
             getTerrainHeight(wx, wz + sampleStep)) * 0.25;
          const concavity = Math.max(0, surrounding - center);
          const ao = Math.max(0.72, Math.min(1, 1 - concavity * 0.018));
          const gray = Math.round(ao * 255);
          const index = (py * size + px) * 4;
          image.data[index] = gray;
          image.data[index + 1] = gray;
          image.data[index + 2] = gray;
          image.data[index + 3] = 255;
        }
      }

      context.putImageData(image, 0, 0);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.NoColorSpace;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
      return texture;
    };

    const terrainNormalMap = createTerrainNormalMap();
    const terrainRoughnessMap = createTerrainRoughnessMap();
    const terrainAoMap = createTerrainAoMap();
    const segs = 96;
    const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
    terrainGeo.rotateX(-Math.PI * 0.5);
    const pos = terrainGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + WORLD_SIZE * 0.5;
      const wz = pos.getZ(i) + WORLD_SIZE * 0.5;
      const h = getTerrainHeight(wx, wz);
      pos.setY(i, h);

      const surface = getTerrainSurface(wx, wz);
      if (wx >= 100 && wx <= 4150 && wz >= 120 && wz <= 2050) {
        c.setHex(0x1b2431);
      } else if (
        wx >= YENISEHIR_BOUNDS.xMin &&
        wx <= YENISEHIR_BOUNDS.xMax &&
        wz >= YENISEHIR_BOUNDS.yMin &&
        wz <= YENISEHIR_BOUNDS.yMax
      ) {
        c.setHex(0x1a2230);
      } else if (
        wx >= QUARRY_BOUNDS.xMin &&
        wx <= QUARRY_BOUNDS.xMax &&
        wz >= QUARRY_BOUNDS.yMin &&
        wz <= QUARRY_BOUNDS.yMax
      ) {
        c.setHex(0x735235);
      } else if (surface === 'dirt') {
        c.setHex(0x826344);
      } else if (surface === 'water') {
        c.setHex(0x0b253a);
      } else if (h > 142) {
        c.setHex(0x94a3b8);
      } else if (h > 64) {
        c.setHex(0x475569);
      } else {
        c.setHex(0x274e31);
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.setAttribute('uv2', terrainGeo.attributes.uv.clone());
    terrainGeo.computeVertexNormals();

    const terrainMesh = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.9,
        roughnessMap: terrainRoughnessMap,
        aoMap: terrainAoMap,
        aoMapIntensity: 0.55,
        metalness: 0.04,
        normalMap: terrainNormalMap,
        normalScale: new THREE.Vector2(0.42, 0.42),
      })
    );
    terrainMesh.position.set(WORLD_SIZE * 0.5, 0, WORLD_SIZE * 0.5);
    terrainMesh.receiveShadow = true;
    this.cityGroup.add(terrainMesh);

    // Procedural Salty Sea Texture (brine blue-turquoise, white seafoam crests & crystalline salt flecks)
    const createSaltySeaTexture = (repeatX: number, repeatY: number): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const g = c.getContext('2d')!;
      g.fillStyle = '#094466';
      g.fillRect(0, 0, 512, 512);

      // Subtle brine depth swells
      for (let i = 0; i < 42; i++) {
        const wx = ((i * 97) % 512);
        const wy = ((i * 131) % 512);
        const rad = 52 + (i % 5) * 18;
        const grd = g.createRadialGradient(wx, wy, 4, wx, wy, rad);
        grd.addColorStop(0, i % 2 === 0 ? 'rgba(14, 116, 144, 0.36)' : 'rgba(6, 55, 86, 0.35)');
        grd.addColorStop(1, 'rgba(9, 68, 102, 0)');
        g.fillStyle = grd;
        g.fillRect(wx - rad, wy - rad, rad * 2, rad * 2);
      }

      // White seafoam streaks & wavy salt-crust lines
      for (let y = 14; y < 512; y += 34) {
        g.strokeStyle = y % 68 === 14 ? 'rgba(241, 248, 255, 0.36)' : 'rgba(186, 230, 253, 0.22)';
        g.lineWidth = y % 68 === 14 ? 2.4 : 1.6;
        g.beginPath();
        for (let x = 0; x <= 512; x += 24) {
          const wave = Math.sin((x / 512) * Math.PI * 4 + y * 0.12) * 5;
          if (x === 0) g.moveTo(x, y + wave);
          else g.lineTo(x, y + wave);
        }
        g.stroke();
      }

      // Sparkling white sea-salt crystal specks floating on the brine
      for (let i = 0; i < 420; i++) {
        const sx = (i * 73 + 29) % 512;
        const sy = (i * 151 + 17) % 512;
        const sz = i % 9 === 0 ? 3.2 : 1.6;
        g.fillStyle = i % 5 === 0 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(224, 242, 254, 0.42)';
        g.fillRect(sx, sy, sz, sz * 0.75);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      return tex;
    };

    // Expansive Outer Salty Ocean Sea (replaces world-edge void with living salty sea horizon)
    this.oceanTex = createSaltySeaTexture(24, 24);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.oceanTex,
      roughness: 0.22,
      metalness: 0.42,
    });
    this.oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(22000, 22000), oceanMat);
    this.oceanMesh.rotation.x = -Math.PI * 0.5;
    this.oceanMesh.position.set(WORLD_SIZE * 0.5, -1.65, WORLD_SIZE * 0.5);
    this.cityGroup.add(this.oceanMesh);

    // Subtle Coastal Sand / Quay Border + White Sea-Salt Foam Crust framing the island perimeter
    const quayMat = new THREE.MeshStandardMaterial({ color: 0xa28c6b, roughness: 0.92 });
    const saltCrustMat = new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.88,
      metalness: 0.05,
      transparent: true,
      opacity: 0.82,
    });
    for (const [qx, qz, qw, qd] of [
      [WORLD_SIZE * 0.5, -28, WORLD_SIZE + 80, 62],
      [WORLD_SIZE * 0.5, WORLD_SIZE + 28, WORLD_SIZE + 80, 62],
      [-28, WORLD_SIZE * 0.5, 62, WORLD_SIZE + 80],
      [WORLD_SIZE + 28, WORLD_SIZE * 0.5, 62, WORLD_SIZE + 80],
    ]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(qw, 6, qd), quayMat);
      skirt.position.set(qx, -2.9, qz);
      this.cityGroup.add(skirt);
    }
    // White salty seafoam rim along island edges
    for (const [fx, fz, fw, fd] of [
      [WORLD_SIZE * 0.5, -66, WORLD_SIZE + 170, 26],
      [WORLD_SIZE * 0.5, WORLD_SIZE + 66, WORLD_SIZE + 170, 26],
      [-66, WORLD_SIZE * 0.5, 26, WORLD_SIZE + 170],
      [WORLD_SIZE + 66, WORLD_SIZE * 0.5, 26, WORLD_SIZE + 170],
    ]) {
      const foam = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), saltCrustMat);
      foam.rotation.x = -Math.PI * 0.5;
      foam.position.set(fx, -1.32, fz);
      this.cityGroup.add(foam);
      this.foamMeshes.push(foam);
    }

    // Salty Bay Water + Shoreline Foam
    this.bayWaterTex = createSaltySeaTexture(8, 3);
    this.waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(BAY_BOUNDS.xMax + 340, BAY_BOUNDS.yMax - BAY_BOUNDS.yMin),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.bayWaterTex,
        roughness: 0.18,
        metalness: 0.44,
      })
    );
    this.waterMesh.rotation.x = -Math.PI * 0.5;
    this.waterMesh.position.set(
      (BAY_BOUNDS.xMax - 340) * 0.5,
      -0.8,
      (BAY_BOUNDS.yMin + BAY_BOUNDS.yMax) * 0.5
    );
    this.cityGroup.add(this.waterMesh);

    // Bay shoreline white salt-foam bands
    for (const [bx, bz, bw, bd] of [
      [(BAY_BOUNDS.xMax + 260) * 0.5, BAY_BOUNDS.yMin + 12, BAY_BOUNDS.xMax + 180, 18],
      [(BAY_BOUNDS.xMax + 260) * 0.5, BAY_BOUNDS.yMax - 12, BAY_BOUNDS.xMax + 180, 18],
    ]) {
      const bFoam = new THREE.Mesh(new THREE.PlaneGeometry(bw, bd), saltCrustMat);
      bFoam.rotation.x = -Math.PI * 0.5;
      bFoam.position.set(bx, -0.52, bz);
      this.cityGroup.add(bFoam);
      this.foamMeshes.push(bFoam);
    }

    // ===== TEZ DENİZ LİMANI & TUZLA (Coastal Harbor, Piers, Salt Pans, Containers, Crane & Lighthouse) =====
    {
      const harborGroup = new THREE.Group();
      const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
      const dockWoodMat = new THREE.MeshStandardMaterial({ color: 0x785535, roughness: 0.9 });
      const pilingMat = new THREE.MeshStandardMaterial({ color: 0x3f2e1f, roughness: 0.95 });
      const steelOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.35 });
      const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
      const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });

      const hw = HARBOR_BOUNDS.xMax - HARBOR_BOUNDS.xMin;
      const hd = 115;
      const quay = new THREE.Mesh(new THREE.BoxGeometry(hw, 4.5, hd), concreteMat);
      quay.position.set(HARBOR_BOUNDS.xMin + hw * 0.5, -0.6, HARBOR_BOUNDS.yMin + hd * 0.5);
      quay.receiveShadow = true;
      harborGroup.add(quay);

      // Two piers extending southward into the salty bay
      for (const pierX of [HARBOR_BOUNDS.pier1X, HARBOR_BOUNDS.pier2X]) {
        const pierLen = HARBOR_BOUNDS.pierEndY - (HARBOR_BOUNDS.yMin + hd - 10);
        const pierCenterZ = HARBOR_BOUNDS.yMin + hd - 10 + pierLen * 0.5;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(46, 3.2, pierLen), dockWoodMat);
        deck.position.set(pierX, 0.8, pierCenterZ);
        deck.receiveShadow = true;
        harborGroup.add(deck);
        // Mooring bollards & pilings
        for (let z = HARBOR_BOUNDS.yMin + hd + 12; z <= HARBOR_BOUNDS.pierEndY - 8; z += 36) {
          for (const sx of [-19, 19]) {
            const pile = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 9, 8), pilingMat);
            pile.position.set(pierX + sx, -2.2, z);
            const bollard = new THREE.Mesh(
              new THREE.CylinderGeometry(1.5, 1.8, 3.2, 8),
              new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 })
            );
            bollard.position.set(pierX + sx, 3.8, z);
            harborGroup.add(pile, bollard);
          }
        }
      }

      // Coastal Tuzla (Salt-Drying Evaporation Basin + Shimmering White Salt Crystal Mounds)
      const panFrame = new THREE.Mesh(
        new THREE.BoxGeometry(HARBOR_BOUNDS.saltPanW + 10, 1.8, HARBOR_BOUNDS.saltPanH + 10),
        concreteMat
      );
      panFrame.position.set(
        HARBOR_BOUNDS.saltPanX + HARBOR_BOUNDS.saltPanW * 0.5,
        1.1,
        HARBOR_BOUNDS.saltPanY + HARBOR_BOUNDS.saltPanH * 0.5
      );
      const brineBed = new THREE.Mesh(
        new THREE.PlaneGeometry(HARBOR_BOUNDS.saltPanW - 4, HARBOR_BOUNDS.saltPanH - 4),
        new THREE.MeshStandardMaterial({ color: 0xdff4ff, roughness: 0.14, metalness: 0.35 })
      );
      brineBed.rotation.x = -Math.PI * 0.5;
      brineBed.position.set(
        HARBOR_BOUNDS.saltPanX + HARBOR_BOUNDS.saltPanW * 0.5,
        2.12,
        HARBOR_BOUNDS.saltPanY + HARBOR_BOUNDS.saltPanH * 0.5
      );
      harborGroup.add(panFrame, brineBed);

      const saltPileMat = new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.65, metalness: 0.08 });
      for (const [sx, sz, sr, sh] of [
        [312, 2012, 16, 11],
        [348, 2014, 13, 9],
        [384, 2010, 18, 12],
      ]) {
        const mound = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 10), saltPileMat);
        mound.position.set(sx, 2 + sh * 0.5, sz);
        harborGroup.add(mound);
      }

      // Harbor Warehouse & Cargo Containers
      const warehouse = new THREE.Mesh(
        new THREE.BoxGeometry(110, 26, 56),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 })
      );
      warehouse.position.set(570, 13.5, 2010);
      const wRoof = new THREE.Mesh(
        new THREE.BoxGeometry(116, 4, 62),
        new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.55 })
      );
      wRoof.position.set(570, 28, 2010);
      harborGroup.add(warehouse, wRoof);

      // Harbor Signboard
      const hSignTex = createSignTexture('TEZ DENİZ LİMANI & TUZLA', '#0369a1', '#f8fafc');
      const hSign = new THREE.Mesh(
        new THREE.PlaneGeometry(76, 15),
        new THREE.MeshBasicMaterial({ map: hSignTex, side: THREE.DoubleSide })
      );
      hSign.position.set(570, 38, 2039);
      harborGroup.add(hSign);

      // Stacked shipping containers
      const cCols = [0xdc2626, 0x2563eb, 0x059669, 0xd97706];
      for (let i = 0; i < 4; i++) {
        const cBox = new THREE.Mesh(
          new THREE.BoxGeometry(36, 14, 16),
          new THREE.MeshStandardMaterial({ color: cCols[i % cCols.length], roughness: 0.65 })
        );
        cBox.position.set(780 + (i % 2) * 42, 8.2 + Math.floor(i / 2) * 14, 2016);
        harborGroup.add(cBox);
      }

      // Harbor Gantry Crane beside Pier 2
      const craneLeg1 = new THREE.Mesh(new THREE.BoxGeometry(6, 58, 6), steelOrangeMat);
      craneLeg1.position.set(666, 29, 2060);
      const craneLeg2 = new THREE.Mesh(new THREE.BoxGeometry(6, 58, 6), steelOrangeMat);
      craneLeg2.position.set(714, 29, 2060);
      const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 98), steelOrangeMat);
      craneBoom.position.set(690, 56, 2100);
      const craneCab = new THREE.Mesh(new THREE.BoxGeometry(14, 12, 14), whitePaintMat);
      craneCab.position.set(690, 48, 2062);
      harborGroup.add(craneLeg1, craneLeg2, craneBoom, craneCab);

      // Classic Red & White Harbor Lighthouse (Deniz Feneri) with Rotating Beacon
      const lhX = HARBOR_BOUNDS.lighthouseX;
      const lhZ = HARBOR_BOUNDS.lighthouseY;
      const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(13, 16, 10, 14), concreteMat);
      lhBase.position.set(lhX, 5, lhZ);
      const lhTower1 = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 12, 22, 14), whitePaintMat);
      lhTower1.position.set(lhX, 21, lhZ);
      const lhStripe = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 10.5, 18, 14), redStripeMat);
      lhStripe.position.set(lhX, 41, lhZ);
      const lhTower2 = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 9.2, 18, 14), whitePaintMat);
      lhTower2.position.set(lhX, 59, lhZ);
      const lhLamp = new THREE.Mesh(
        new THREE.CylinderGeometry(6.2, 6.2, 9, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      lhLamp.position.set(lhX, 72.5, lhZ);
      const lhCap = new THREE.Mesh(new THREE.ConeGeometry(8.8, 11, 12), redStripeMat);
      lhCap.position.set(lhX, 82.5, lhZ);
      harborGroup.add(lhBase, lhTower1, lhStripe, lhTower2, lhLamp, lhCap);

      const beaconPivot = new THREE.Group();
      beaconPivot.position.set(lhX, 72.5, lhZ);
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(16, 130, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beam.rotation.z = -Math.PI * 0.5;
      beam.position.x = 65;
      beaconPivot.add(beam);
      harborGroup.add(beaconPivot);
      this.lighthouseBeaconPivot = beaconPivot;

      this.cityGroup.add(harborGroup);
    }

    // Exclusive Painted Dealership Delivery Bay in front of Oto Galeri
    {
      const bayPad = new THREE.Mesh(
        new THREE.PlaneGeometry(118, 66),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.68,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      bayPad.rotation.x = -Math.PI * 0.5;
      bayPad.position.set(DEALERSHIP_SPAWN_SPOT.x, 0.24, DEALERSHIP_SPAWN_SPOT.y);
      this.cityGroup.add(bayPad);

      const borderMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const bTop = new THREE.Mesh(new THREE.PlaneGeometry(118, 3), borderMat);
      bTop.rotation.x = -Math.PI * 0.5;
      bTop.position.set(DEALERSHIP_SPAWN_SPOT.x, 0.28, DEALERSHIP_SPAWN_SPOT.y - 31.5);
      const bBot = new THREE.Mesh(new THREE.PlaneGeometry(118, 3), borderMat);
      bBot.rotation.x = -Math.PI * 0.5;
      bBot.position.set(DEALERSHIP_SPAWN_SPOT.x, 0.28, DEALERSHIP_SPAWN_SPOT.y + 31.5);
      this.cityGroup.add(bTop, bBot);
    }

    // ===== EXACT HARBOR SHIP FLEET: 1 Large Ship + 1 Medium Ship + 3 Small Ships =====
    const createShipRig = (kind: 'cargo' | 'ferry' | 'fishing' | 'speedboat' | 'tug'): THREE.Group => {
      const g = new THREE.Group();
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
      const darkHullMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58 });
      const redHullMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2, metalness: 0.7 });
      const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });

      if (kind === 'cargo') {
        // 1 LARGE Container Ship
        const hull = new THREE.Mesh(new THREE.BoxGeometry(178, 18, 46), darkHullMat);
        hull.position.y = 7;
        const lower = new THREE.Mesh(new THREE.BoxGeometry(170, 7, 42), redHullMat);
        lower.position.y = 1.8;
        const bow = new THREE.Mesh(new THREE.ConeGeometry(24, 34, 4), darkHullMat);
        bow.rotation.set(0, Math.PI * 0.25, -Math.PI * 0.5);
        bow.scale.set(0.75, 1, 1.32);
        bow.position.set(106, 7.5, 0);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(26, 34, 36), whiteMat);
        bridge.position.set(-62, 31, 0);
        const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7, 30), glassMat);
        win.position.set(-48.5, 39, 0);
        const funnel = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.8, 18, 10), yellowMat);
        funnel.position.set(-68, 54, 0);
        g.add(hull, lower, bow, bridge, win, funnel);
        const containerColors = [0xdc2626, 0x2563eb, 0x059669, 0xd97706, 0x0284c7];
        for (let r = 0; r < 5; r++) {
          for (let c = -1; c <= 1; c++) {
            const box = new THREE.Mesh(
              new THREE.BoxGeometry(21, 10.5, 10.5),
              new THREE.MeshStandardMaterial({ color: containerColors[(r + c + 3) % containerColors.length], roughness: 0.65 })
            );
            box.position.set(-24 + r * 23, 21, c * 11.8);
            g.add(box);
          }
        }
      } else if (kind === 'ferry') {
        // 1 MEDIUM Classic Turkish Vapur Ferry
        const hull = new THREE.Mesh(new THREE.BoxGeometry(96, 11, 28), whiteMat);
        hull.position.y = 4.5;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(98, 2.5, 28.6), new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4 }));
        stripe.position.y = 8.2;
        const deck1 = new THREE.Mesh(new THREE.BoxGeometry(72, 9.5, 22), whiteMat);
        deck1.position.y = 14.5;
        const deck2 = new THREE.Mesh(new THREE.BoxGeometry(50, 8.5, 19), whiteMat);
        deck2.position.y = 23.5;
        const win1 = new THREE.Mesh(new THREE.BoxGeometry(64, 4.4, 22.6), glassMat);
        win1.position.y = 15.5;
        const win2 = new THREE.Mesh(new THREE.BoxGeometry(42, 4.0, 19.6), glassMat);
        win2.position.y = 24.4;
        const funnel = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.1, 15, 10), yellowMat);
        funnel.position.set(-2, 34, 0);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 3.4, 10), redHullMat);
        cap.position.set(-2, 40.5, 0);
        g.add(hull, stripe, deck1, deck2, win1, win2, funnel, cap);
      } else if (kind === 'fishing') {
        // SMALL Ship 1: Blue Fishing Boat
        const hull = new THREE.Mesh(new THREE.BoxGeometry(40, 7.2, 14.5), new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.6 }));
        hull.position.y = 3;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(41, 1.5, 15), redHullMat);
        trim.position.y = 6;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(12.5, 9.5, 10.5), whiteMat);
        cabin.position.set(-6, 10.5, 0);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 19, 6), whiteMat);
        mast.position.set(6, 14.5, 0);
        g.add(hull, trim, cabin, mast);
      } else if (kind === 'tug') {
        // SMALL Ship 2: Harbor Tugboat
        const hull = new THREE.Mesh(new THREE.BoxGeometry(34, 8, 15.5), redHullMat);
        hull.position.y = 3.2;
        const bumper = new THREE.Mesh(new THREE.BoxGeometry(36, 2.2, 17), darkHullMat);
        bumper.position.y = 6.2;
        const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(13, 12, 11.5), yellowMat);
        wheelhouse.position.set(-3, 12.2, 0);
        const win = new THREE.Mesh(new THREE.BoxGeometry(13.5, 4, 10), glassMat);
        win.position.set(-3, 14.2, 0);
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 8, 8), darkHullMat);
        stack.position.set(-11, 15.5, 0);
        g.add(hull, bumper, wheelhouse, win, stack);
      } else {
        // SMALL Ship 3: Sleek Speedboat
        const hull = new THREE.Mesh(new THREE.BoxGeometry(30, 4.4, 11), whiteMat);
        hull.position.y = 1.9;
        const nose = new THREE.Mesh(new THREE.ConeGeometry(6.1, 13, 4), whiteMat);
        nose.rotation.set(0, Math.PI * 0.25, -Math.PI * 0.5);
        nose.scale.set(0.45, 1, 1.2);
        nose.position.set(20.5, 1.9, 0);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(28, 1.1, 11.4), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
        stripe.position.y = 3.1;
        const windshield = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.8, 8.6), glassMat);
        windshield.position.set(2, 5.4, 0);
        windshield.rotation.z = -0.35;
        g.add(hull, nose, stripe, windshield);
      }
      g.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.castShadow = false;
          o.receiveShadow = false;
        }
      });
      return g;
    };

    const shipDefs: Array<{
      kind: 'cargo' | 'ferry' | 'fishing' | 'speedboat' | 'tug';
      mode: 'line' | 'loop';
      x0: number;
      z0: number;
      x1: number;
      z1: number;
      cx: number;
      cz: number;
      rx: number;
      rz: number;
      speed: number;
      phase: number;
      bobAmp: number;
    }> = [
      // 1 LARGE Ship (Container Ship right off the Harbor mouth)
      { kind: 'cargo', mode: 'line', x0: 390, z0: 2435, x1: 860, z1: 2435, cx: 0, cz: 0, rx: 0, rz: 0, speed: 0.09, phase: 0.12, bobAmp: 0.6 },
      // 1 MEDIUM Ship (Classic Turkish Vapur Ferry in the East Bay)
      { kind: 'ferry', mode: 'line', x0: 1360, z0: 2305, x1: 2210, z1: 2305, cx: 0, cz: 0, rx: 0, rz: 0, speed: 0.15, phase: 0.2, bobAmp: 0.55 },
      // 3 SMALL Ships (Fishing boat, Harbor tugboat, Speedboat)
      { kind: 'fishing', mode: 'line', x0: 310, z0: 2285, x1: 560, z1: 2285, cx: 0, cz: 0, rx: 0, rz: 0, speed: 0.22, phase: 0.5, bobAmp: 0.68 },
      { kind: 'speedboat', mode: 'line', x0: 615, z0: 2295, x1: 930, z1: 2265, cx: 0, cz: 0, rx: 0, rz: 0, speed: 0.36, phase: 0.3, bobAmp: 0.45 },
      { kind: 'tug', mode: 'loop', x0: 0, z0: 0, x1: 0, z1: 0, cx: -180, cz: 2310, rx: 105, rz: 145, speed: 0.26, phase: 1.1, bobAmp: 0.62 },
    ];
    for (const def of shipDefs) {
      const grp = createShipRig(def.kind);
      grp.position.set(def.mode === 'line' ? def.x0 : def.cx + def.rx, -1.2, def.mode === 'line' ? def.z0 : def.cz);
      this.cityGroup.add(grp);
      this.seaBoats.push({ group: grp, ...def });
    }

    // ===== PERIMETER RAILWAY LOOP, WEST STEEL BRIDGE, 4 STATIONS & MULTI-CAR DRIVABLE TRAIN =====
    {
      const railSteelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 });
      const tieWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b3523, roughness: 0.92 });
      const ballastMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.95 });
      const railBridgeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.6 });

      const sampleCount = TRAIN_TRACK_SAMPLES.length;
      const tieGeo = new THREE.BoxGeometry(5, 0.9, 28);
      const ballastGeo = new THREE.BoxGeometry(1, 0.6, 36);
      const railGeo = new THREE.BoxGeometry(1, 1.4, 1.7);

      const sleepersMesh = new THREE.InstancedMesh(tieGeo, tieWoodMat, sampleCount * 3);
      sleepersMesh.frustumCulled = false;
      const dummy = new THREE.Object3D();
      let tieIdx = 0;

      for (let i = 0; i < sampleCount; i++) {
        const a = TRAIN_TRACK_SAMPLES[i];
        const b = TRAIN_TRACK_SAMPLES[(i + 1) % sampleCount];
        const dx = b.x - a.x;
        const dz = b.y - a.y;
        const len = Math.hypot(dx, dz);
        const mx = (a.x + b.x) * 0.5;
        const mz = (a.y + b.y) * 0.5;
        const ang = Math.atan2(dz, dx);
        const onBr = a.x < 340 && mz >= 2045 && mz <= 2575;
        const yOff = onBr ? TRAIN_BRIDGE_Y : TRAIN_TRACK_Y_BASE;

        if (!onBr) {
          const bal = new THREE.Mesh(ballastGeo, ballastMat);
          bal.scale.x = len + 6;
          bal.position.set(mx, yOff - 0.9, mz);
          bal.rotation.y = -ang;
          this.cityGroup.add(bal);
        }

        // Twin steel rails (gauge ±8.2)
        const nx = -Math.sin(ang);
        const nz = Math.cos(ang);
        for (const side of [-8.2, 8.2]) {
          const rail = new THREE.Mesh(railGeo, railSteelMat);
          rail.scale.x = len + 3;
          rail.position.set(mx + nx * side, yOff + 0.3, mz + nz * side);
          rail.rotation.y = -ang;
          this.cityGroup.add(rail);
        }

        for (let k = 0; k < 3; k++) {
          const t = (k + 0.5) / 3;
          dummy.position.set(a.x + dx * t, yOff - 0.3, a.y + dz * t);
          dummy.rotation.set(0, -ang, 0);
          dummy.updateMatrix();
          sleepersMesh.setMatrixAt(tieIdx++, dummy.matrix);
        }
      }
      sleepersMesh.instanceMatrix.needsUpdate = true;
      sleepersMesh.computeBoundingSphere();
      this.cityGroup.add(sleepersMesh);

      // West Steel Railway Trestle Bridge across the salty bay (x = 175, y = 2045..2575)
      const rBridgeLen = 540;
      const rDeck = new THREE.Mesh(new THREE.BoxGeometry(52, 4.2, rBridgeLen), railBridgeMat);
      rDeck.position.set(175, TRAIN_BRIDGE_Y - 2.6, 2310);
      this.cityGroup.add(rDeck);
      for (const sx of [-24, 24]) {
        const topChord = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, rBridgeLen), railBridgeMat);
        topChord.position.set(175 + sx, TRAIN_BRIDGE_Y + 26, 2310);
        this.cityGroup.add(topChord);
        for (let z = 2050; z <= 2570; z += 52) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(3.0, 29, 3.0), railBridgeMat);
          post.position.set(175 + sx, TRAIN_BRIDGE_Y + 12, z);
          this.cityGroup.add(post);
          if (sx < 0) {
            const pier = new THREE.Mesh(new THREE.BoxGeometry(44, 16, 12), ballastMat);
            pier.position.set(175, -5, z);
            this.cityGroup.add(pier);
          }
        }
      }

      // 4 Distinct Train Stations on Different Sides (Batı, Kuzey, Doğu, Güney)
      const stRoofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48 });
      const stWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
      const stEdgeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const stPillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 });

      for (const st of TRAIN_STATIONS) {
        const stGrp = new THREE.Group();
        stGrp.position.set(st.x, 0, st.y);
        stGrp.rotation.y = -st.angle;

        const platZ = st.platformSide * 48;
        const platform = new THREE.Mesh(new THREE.BoxGeometry(260, 5.2, 54), ballastMat);
        platform.position.set(0, 2.2, platZ);
        platform.receiveShadow = true;
        stGrp.add(platform);

        const edge = new THREE.Mesh(new THREE.BoxGeometry(260, 0.5, 4.2), stEdgeMat);
        edge.position.set(0, 4.95, st.platformSide * 23);
        stGrp.add(edge);

        const building = new THREE.Mesh(new THREE.BoxGeometry(118, 28, 24), stWallMat);
        building.position.set(0, 18.8, st.platformSide * 58);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(142, 4.5, 48), stRoofMat);
        roof.position.set(0, 34, st.platformSide * 46);
        stGrp.add(building, roof);

        for (const px of [-96, -48, 48, 96]) {
          const pil = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 29, 8), stPillarMat);
          pil.position.set(px, 19, st.platformSide * 30);
          stGrp.add(pil);
        }

        const signTex = createSignTexture(`${st.shortName.toUpperCase()} · TREN İSTASYONU`, '#991b1b', '#fef9c3');
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(112, 16),
          new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
        );
        sign.position.set(0, 45, st.platformSide * 34);
        stGrp.add(sign);

        this.cityGroup.add(stGrp);
      }

      // Composite Multi-Car 3D Train Rig (TCDD-Inspired Locomotive + 2 Passenger Coaches)
      const createTrainCar = (isLoco: boolean): THREE.Group => {
        const g = new THREE.Group();
        const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.34, metalness: 0.32 });
        const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.45 });
        const navyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.4 });
        const glassMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.12, metalness: 0.85 });
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.9 });
        const yellowTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });

        // Bogies & Steel Wheels (grounded directly on rail top)
        for (const bx of [-31, 31]) {
          const bogie = new THREE.Mesh(new THREE.BoxGeometry(20, 4.5, 19), navyMat);
          bogie.position.set(bx, 4.6, 0);
          g.add(bogie);
          for (const wx of [-6.5, 6.5]) {
            for (const wz of [-9.4, 9.4]) {
              const wh = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 2.2, 12), wheelMat);
              wh.rotation.x = Math.PI * 0.5;
              wh.position.set(bx + wx, 3.8, wz);
              g.add(wh);
            }
          }
        }

        if (isLoco) {
          const body = new THREE.Mesh(new THREE.BoxGeometry(92, 24, 24), crimsonMat);
          body.position.set(0, 18.5, 0);
          const nose = new THREE.Mesh(new THREE.BoxGeometry(16, 17, 23.2), silverMat);
          nose.position.set(49, 15.2, 0);
          nose.rotation.z = -0.22;
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(98, 4.2, 24.6), silverMat);
          stripe.position.set(1, 13.5, 0);
          const bumper = new THREE.Mesh(new THREE.BoxGeometry(102, 4.5, 25), yellowTrimMat);
          bumper.position.set(2, 7.6, 0);
          const cabWin = new THREE.Mesh(new THREE.BoxGeometry(10, 9.5, 21), glassMat);
          cabWin.position.set(42, 24.8, 0);
          const roof = new THREE.Mesh(new THREE.BoxGeometry(88, 3.5, 21), navyMat);
          roof.position.set(-1, 31.8, 0);
          // Pantograph frame
          const panto = new THREE.Mesh(new THREE.BoxGeometry(18, 1.4, 12), wheelMat);
          panto.position.set(-18, 36.2, 0);
          const pLeg = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), wheelMat);
          pLeg.position.set(-18, 34, 0);
          // Twin bright LED headlights
          for (const hz of [-7, 7]) {
            const lamp = new THREE.Mesh(
              new THREE.CylinderGeometry(2.2, 2.2, 1.5, 10),
              new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
            );
            lamp.rotation.z = Math.PI * 0.5;
            lamp.position.set(55.5, 13.5, hz);
            g.add(lamp);
          }
          g.add(body, nose, stripe, bumper, cabWin, roof, panto, pLeg);
        } else {
          const body = new THREE.Mesh(new THREE.BoxGeometry(98, 23, 23.4), silverMat);
          body.position.set(0, 18.2, 0);
          const lowerStripe = new THREE.Mesh(new THREE.BoxGeometry(98.6, 5.2, 24), crimsonMat);
          lowerStripe.position.set(0, 10.6, 0);
          const topStripe = new THREE.Mesh(new THREE.BoxGeometry(98.6, 2.6, 24), crimsonMat);
          topStripe.position.set(0, 27.6, 0);
          const roof = new THREE.Mesh(new THREE.BoxGeometry(96, 3.2, 20.5), navyMat);
          roof.position.set(0, 30.8, 0);
          const winBand = new THREE.Mesh(new THREE.BoxGeometry(84, 7.6, 24.2), glassMat);
          winBand.position.set(0, 20.4, 0);
          g.add(body, lowerStripe, topStripe, roof, winBand);
        }
        return g;
      };

      const loco = createTrainCar(true);
      this.dynamicGroup.add(loco);
      this.trainLocoGroup = loco;
      for (let i = 0; i < 2; i++) {
        const coach = createTrainCar(false);
        this.dynamicGroup.add(coach);
        this.trainCoachGroups.push(coach);
      }
    }

    const bridgeLen = 620;
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(BAY_BOUNDS.bridgeHalfW * 2, 4, bridgeLen),
      new THREE.MeshStandardMaterial({ color: 0x252d3d, roughness: 0.75 })
    );
    bridgeDeck.position.set(BAY_BOUNDS.bridgeX, 1.5, 2290);
    bridgeDeck.receiveShadow = true;
    this.cityGroup.add(bridgeDeck);

    const railGeo = new THREE.BoxGeometry(3, 6, bridgeLen);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe5a93c, metalness: 0.5 });
    const rL = new THREE.Mesh(railGeo, railMat);
    rL.position.set(BAY_BOUNDS.bridgeX - BAY_BOUNDS.bridgeHalfW + 2, 5, 2290);
    const rR = new THREE.Mesh(railGeo, railMat);
    rR.position.set(BAY_BOUNDS.bridgeX + BAY_BOUNDS.bridgeHalfW - 2, 5, 2290);
    this.cityGroup.add(rL, rR);

    // Şehir Parkı Green Lawn Patch
    const parkLawn = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 260),
      new THREE.MeshStandardMaterial({
        color: 0x2b5a34,
        roughness: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    parkLawn.rotation.x = -Math.PI * 0.5;
    parkLawn.position.set(1485, 0.85, 1300);
    this.cityGroup.add(parkLawn);

    // Redesigned San Andreas-Style International Airport Complex (Apron, Dual Runways, Taxiways, Edge Lights, Windsock)
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(AIRPORT_APRON.w, AIRPORT_APRON.h),
      new THREE.MeshStandardMaterial({
        color: 0x202938,
        roughness: 0.86,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    apron.rotation.x = -Math.PI * 0.5;
    apron.position.set(
      AIRPORT_APRON.x + AIRPORT_APRON.w * 0.5,
      0.38,
      AIRPORT_APRON.y + AIRPORT_APRON.h * 0.5
    );
    apron.receiveShadow = true;
    this.cityGroup.add(apron);

    // East Widebody & Military Fighter Apron Pad
    const eastApron = new THREE.Mesh(
      new THREE.PlaneGeometry(AIRPORT_EAST_APRON.w, AIRPORT_EAST_APRON.h),
      new THREE.MeshStandardMaterial({
        color: 0x202938,
        roughness: 0.86,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    eastApron.rotation.x = -Math.PI * 0.5;
    eastApron.position.set(
      AIRPORT_EAST_APRON.x + AIRPORT_EAST_APRON.w * 0.5,
      0.32,
      AIRPORT_EAST_APRON.y + AIRPORT_EAST_APRON.h * 0.5
    );
    this.cityGroup.add(eastApron);

    // Main Runway 18 / 36 with Procedural Markings Texture
    const mainRunwayTex = createRunwayTexture('18', '36');
    const runwayMain = new THREE.Mesh(
      new THREE.PlaneGeometry(AIRPORT_RUNWAY.w, AIRPORT_RUNWAY.h),
      new THREE.MeshStandardMaterial({
        map: mainRunwayTex,
        roughness: 0.76,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    runwayMain.rotation.x = -Math.PI * 0.5;
    runwayMain.position.set(AIRPORT_RUNWAY.x, 0.78, AIRPORT_RUNWAY.y + AIRPORT_RUNWAY.h * 0.5);
    runwayMain.receiveShadow = true;
    this.cityGroup.add(runwayMain);

    // Crosswind Runway 09 / 27
    const crossRunwayTex = createRunwayTexture('09', '27');
    const runwayCross = new THREE.Mesh(
      new THREE.PlaneGeometry(AIRPORT_RUNWAY_CROSS.h, AIRPORT_RUNWAY_CROSS.w),
      new THREE.MeshStandardMaterial({
        map: crossRunwayTex,
        roughness: 0.76,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    runwayCross.rotation.x = -Math.PI * 0.5;
    runwayCross.rotation.z = Math.PI * 0.5;
    runwayCross.position.set(
      AIRPORT_RUNWAY_CROSS.x + AIRPORT_RUNWAY_CROSS.w * 0.5,
      0.62,
      AIRPORT_RUNWAY_CROSS.y + AIRPORT_RUNWAY_CROSS.h * 0.5
    );
    runwayCross.receiveShadow = true;
    this.cityGroup.add(runwayCross);

    // Yellow Taxiway Guide Lines connecting Apron & Hangars to Main Runway
    const taxiLineMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    for (const ty of [520, 860, 1175, 1505, 1840]) {
      const tLine = new THREE.Mesh(new THREE.PlaneGeometry(280, 4.5), taxiLineMat);
      tLine.rotation.x = -Math.PI * 0.5;
      tLine.position.set(2890, 0.96, ty);
      this.cityGroup.add(tLine);
    }

    // Town-to-Airport Access Roadways
    for (const cy of [1220, 1715]) {
      const conn = new THREE.Mesh(
        new THREE.PlaneGeometry(210, 128),
        new THREE.MeshStandardMaterial({
          color: 0x151c27,
          roughness: 0.82,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      conn.rotation.x = -Math.PI * 0.5;
      conn.position.set(2405, 0.48, cy);
      this.cityGroup.add(conn);
    }

    // Runway Edge Lights (Instanced)
    const edgeCoords: Array<[number, number]> = [];
    for (let y = AIRPORT_RUNWAY.y + 40; y <= AIRPORT_RUNWAY.y + AIRPORT_RUNWAY.h - 40; y += 110) {
      edgeCoords.push([AIRPORT_RUNWAY.x - AIRPORT_RUNWAY.w * 0.5 + 4, y]);
      edgeCoords.push([AIRPORT_RUNWAY.x + AIRPORT_RUNWAY.w * 0.5 - 4, y]);
    }
    this.runwayEdgeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const rLightGeo = new THREE.SphereGeometry(2.6, 6, 6);
    const rLights = new THREE.InstancedMesh(rLightGeo, this.runwayEdgeMat, edgeCoords.length);
    const lDummy = new THREE.Object3D();
    edgeCoords.forEach(([lx, lz], i) => {
      lDummy.position.set(lx, 2.2, lz);
      lDummy.updateMatrix();
      rLights.setMatrixAt(i, lDummy.matrix);
    });
    this.cityGroup.add(rLights);

    // Animated Airport Windsock near Control Tower
    const wsPole = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.4, 48, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
    );
    wsPole.position.set(2675, 24, 1145);
    this.windsockPivot = new THREE.Group();
    this.windsockPivot.position.set(2675, 47, 1145);
    const sockCone = new THREE.Mesh(
      new THREE.ConeGeometry(3.5, 16, 8),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7 })
    );
    sockCone.rotation.z = -Math.PI * 0.5;
    sockCone.position.x = 8;
    this.windsockPivot.add(sockCone);
    this.cityGroup.add(wsPole, this.windsockPivot);

    // City Roads & Sidewalks (polygonOffset + stepped Y prevents z-fighting flicker)
    const swMat = new THREE.MeshStandardMaterial({
      color: 0x2a3342,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x10141c,
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const swW = ROAD_WIDTH + 42;

    for (const ly of ROAD_LINES_Y) {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(2340, swW), swMat);
      sw.rotation.x = -Math.PI * 0.5;
      sw.position.set(1250, 0.32, ly);
      const rd = new THREE.Mesh(new THREE.PlaneGeometry(2340, ROAD_WIDTH), roadMat);
      rd.rotation.x = -Math.PI * 0.5;
      rd.position.set(1250, 0.62, ly);
      rd.receiveShadow = true;
      this.cityGroup.add(sw, rd);
    }
    for (const lx of ROAD_LINES_X) {
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(swW, 1980), swMat);
      sw.rotation.x = -Math.PI * 0.5;
      sw.position.set(lx, 0.42, 1070);
      const rd = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 1980), roadMat);
      rd.rotation.x = -Math.PI * 0.5;
      rd.position.set(lx, 0.76, 1070);
      rd.receiveShadow = true;
      this.cityGroup.add(sw, rd);
    }

    const dashGeo = new THREE.PlaneGeometry(24, 4);
    dashGeo.rotateX(-Math.PI * 0.5);
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0xe5a93c,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const dashTransforms: Array<[number, number, number]> = [];
    for (const ly of ROAD_LINES_Y) {
      for (let x = 160; x < 2360; x += 64) {
        dashTransforms.push([x, ly, 0]);
      }
    }
    for (const lx of ROAD_LINES_X) {
      for (let y = 160; y < 2000; y += 64) {
        dashTransforms.push([lx, y, Math.PI * 0.5]);
      }
    }
    const dashes = new THREE.InstancedMesh(dashGeo, dashMat, dashTransforms.length);
    const dummy = new THREE.Object3D();
    dashTransforms.forEach(([x, z, rot], idx) => {
      dummy.position.set(x, 1.05, z);
      dummy.rotation.set(0, rot, 0);
      dummy.updateMatrix();
      dashes.setMatrixAt(idx, dummy.matrix);
    });
    this.cityGroup.add(dashes);

    // Crisp White Zebra Crosswalks at City Intersections
    const xwalkGeo = new THREE.PlaneGeometry(18, 6);
    xwalkGeo.rotateX(-Math.PI * 0.5);
    const xwalkMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const xwalkTransforms: Array<[number, number, number]> = [];
    for (const lx of ROAD_LINES_X) {
      for (const ly of ROAD_LINES_Y) {
        const off = ROAD_WIDTH * 0.5 + 14;
        for (let s = -ROAD_WIDTH * 0.36; s <= ROAD_WIDTH * 0.36; s += 16) {
          xwalkTransforms.push([lx + s, ly - off, Math.PI * 0.5]);
          xwalkTransforms.push([lx + s, ly + off, Math.PI * 0.5]);
          xwalkTransforms.push([lx - off, ly + s, 0]);
          xwalkTransforms.push([lx + off, ly + s, 0]);
        }
      }
    }
    const xwalks = new THREE.InstancedMesh(xwalkGeo, xwalkMat, xwalkTransforms.length);
    xwalkTransforms.forEach(([x, z, rot], idx) => {
      dummy.position.set(x, 1.12, z);
      dummy.rotation.set(0, rot, 0);
      dummy.updateMatrix();
      xwalks.setMatrixAt(idx, dummy.matrix);
    });
    this.cityGroup.add(xwalks);

    // Rural & Mountain Dirt Road Ribbons
    const trailMat = new THREE.MeshStandardMaterial({ color: 0x715438, roughness: 0.94 });
    for (let i = 0; i < DIRT_ROAD_POINTS.length - 1; i++) {
      const [ax, az] = DIRT_ROAD_POINTS[i];
      const [bx, bz] = DIRT_ROAD_POINTS[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const midX = (ax + bx) * 0.5;
      const midZ = (az + bz) * 0.5;
      const midY = getTerrainHeight(midX, midZ) + 0.6;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(len, 1.4, 58), trailMat);
      seg.position.set(midX, midY, midZ);
      seg.rotation.y = -Math.atan2(bz - az, bx - ax);
      this.cityGroup.add(seg);
    }

    // Fenced Livestock & Farm Paddocks
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    for (const [fx, fz, fw, fd] of [
      [1640, 2970, 210, 110],
      [2560, 2990, 280, 150],
    ]) {
      const fh = getTerrainHeight(fx, fz);
      const rail1 = new THREE.Mesh(new THREE.BoxGeometry(fw, 3, 3), fenceMat);
      rail1.position.set(fx, fh + 5, fz + fd * 0.5);
      const rail2 = new THREE.Mesh(new THREE.BoxGeometry(3, 3, fd), fenceMat);
      rail2.position.set(fx - fw * 0.5, fh + 5, fz);
      const rail3 = new THREE.Mesh(new THREE.BoxGeometry(3, 3, fd), fenceMat);
      rail3.position.set(fx + fw * 0.5, fh + 5, fz);
      this.cityGroup.add(rail1, rail2, rail3);
    }

    // Industrial Highway linking Airport -> Quarry -> Power Plant -> Yenişehir 2nd City (with sidewalks & center dashes)
    const indHwySw = new THREE.Mesh(new THREE.PlaneGeometry(swW, 4390), swMat);
    indHwySw.rotation.x = -Math.PI * 0.5;
    indHwySw.position.set(4660, 0.25, 3310);
    const indHwy = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 4390), roadMat);
    indHwy.rotation.x = -Math.PI * 0.5;
    indHwy.position.set(4660, 0.44, 3310);
    indHwy.receiveShadow = true;
    const airportEastConn = new THREE.Mesh(new THREE.PlaneGeometry(710, ROAD_WIDTH), roadMat);
    airportEastConn.rotation.x = -Math.PI * 0.5;
    airportEastConn.position.set(4375, 0.44, 1180);
    const concreteEastConn = new THREE.Mesh(new THREE.PlaneGeometry(1880, 116), roadMat);
    concreteEastConn.rotation.x = -Math.PI * 0.5;
    concreteEastConn.position.set(3790, 0.43, 2280);
    this.cityGroup.add(indHwySw, indHwy, airportEastConn, concreteEastConn);

    // 2nd City (Yenişehir Sanayi & Liman) Paved Roads & Sidewalks
    for (const ry of YENISEHIR_ROAD_Y) {
      const ysW = YENISEHIR_BOUNDS.xMax - YENISEHIR_BOUNDS.xMin;
      const ysCx = (YENISEHIR_BOUNDS.xMin + YENISEHIR_BOUNDS.xMax) * 0.5;
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(ysW, swW), swMat);
      sw.rotation.x = -Math.PI * 0.5;
      sw.position.set(ysCx, 0.3, ry);
      const rd = new THREE.Mesh(new THREE.PlaneGeometry(ysW, ROAD_WIDTH), roadMat);
      rd.rotation.x = -Math.PI * 0.5;
      rd.position.set(ysCx, 0.46, ry);
      rd.receiveShadow = true;
      this.cityGroup.add(sw, rd);
    }
    for (const rx of YENISEHIR_ROAD_X) {
      const ysH = YENISEHIR_BOUNDS.yMax - YENISEHIR_BOUNDS.yMin;
      const ysCz = (YENISEHIR_BOUNDS.yMin + YENISEHIR_BOUNDS.yMax) * 0.5;
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(swW, ysH), swMat);
      sw.rotation.x = -Math.PI * 0.5;
      sw.position.set(rx, 0.32, ysCz);
      const rd = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, ysH), roadMat);
      rd.rotation.x = -Math.PI * 0.5;
      rd.position.set(rx, 0.48, ysCz);
      rd.receiveShadow = true;
      this.cityGroup.add(sw, rd);
    }

    // Highway & Yenişehir Dashed Centerlines
    const hwyDashes: Array<[number, number, number]> = [];
    for (let y = 1200; y <= 5420; y += 72) hwyDashes.push([4660, y, Math.PI * 0.5]);
    for (let x = 4060; x <= 4660; x += 72) hwyDashes.push([x, 1180, 0]);
    for (let x = 2900; x <= 4680; x += 72) hwyDashes.push([x, 2280, 0]);
    for (const ry of YENISEHIR_ROAD_Y) {
      for (let x = YENISEHIR_BOUNDS.xMin + 50; x < YENISEHIR_BOUNDS.xMax - 40; x += 72) {
        hwyDashes.push([x, ry, 0]);
      }
    }
    for (const rx of YENISEHIR_ROAD_X) {
      for (let y = YENISEHIR_BOUNDS.yMin + 50; y < YENISEHIR_BOUNDS.yMax - 40; y += 72) {
        hwyDashes.push([rx, y, Math.PI * 0.5]);
      }
    }
    const hwyDashMesh = new THREE.InstancedMesh(dashGeo, dashMat, hwyDashes.length);
    hwyDashes.forEach(([x, z, rot], idx) => {
      dummy.position.set(x, 0.96, z);
      dummy.rotation.set(0, rot, 0);
      dummy.updateMatrix();
      hwyDashMesh.setMatrixAt(idx, dummy.matrix);
    });
    this.cityGroup.add(hwyDashMesh);

    // Toprak ve Agrega Ocağı Soil/Gravel Mounds
    const moundMat = new THREE.MeshStandardMaterial({ color: 0x7c4d25, roughness: 0.96 });
    const gravelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.95 });
    for (const [mx, mz, rad, h, mat] of [
      [4440, 2120, 62, 28, moundMat],
      [4515, 2410, 52, 22, moundMat],
      [4760, 2420, 58, 26, gravelMat],
      [4820, 2240, 44, 19, gravelMat],
    ] as const) {
      const mound = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 9), mat);
      mound.position.set(mx, getTerrainHeight(mx, mz) + h * 0.5, mz);
      mound.castShadow = true;
      mound.receiveShadow = true;
      this.cityGroup.add(mound);
    }

    // Termik & Enerji Santrali Concrete Pad
    const ppPad = new THREE.Mesh(
      new THREE.PlaneGeometry(
        POWER_PLANT_BOUNDS.xMax - POWER_PLANT_BOUNDS.xMin,
        POWER_PLANT_BOUNDS.yMax - POWER_PLANT_BOUNDS.yMin
      ),
      new THREE.MeshStandardMaterial({
        color: 0x263142,
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    ppPad.rotation.x = -Math.PI * 0.5;
    ppPad.position.set(POWER_PLANT_BOUNDS.centerX, 0.52, POWER_PLANT_BOUNDS.centerY);
    ppPad.receiveShadow = true;
    this.cityGroup.add(ppPad);

    // Yenişehir Port BelugaXL Oversized Cargo Drop Pad
    const belugaPad = new THREE.Mesh(
      new THREE.PlaneGeometry(175, 175),
      new THREE.MeshStandardMaterial({
        color: 0x0c4a6e,
        roughness: 0.78,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    belugaPad.rotation.x = -Math.PI * 0.5;
    belugaPad.position.set(5560, 0.56, 5140);
    belugaPad.receiveShadow = true;
    const belugaRing = new THREE.Mesh(
      new THREE.RingGeometry(52, 62, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    belugaRing.rotation.x = -Math.PI * 0.5;
    belugaRing.position.set(5560, 0.9, 5140);
    this.cityGroup.add(belugaPad, belugaRing);

    // Step-by-Step Interactive Agricultural Fields (Yenişehir 4 leveled plots only)
    const fieldPlots: Array<{ id: string; x: number; y: number; w: number; h: number; initPhase: 'idle' | 'plowed' | 'sown' | 'ready' }> =
      YENISEHIR_FIELDS.map((f, idx) => ({
        id: `yeni_${idx}`,
        x: f.x,
        y: f.y,
        w: f.w,
        h: f.h,
        initPhase: (idx === 0 ? 'ready' : idx === 2 ? 'plowed' : idx === 3 ? 'sown' : 'idle') as 'idle' | 'plowed' | 'sown' | 'ready',
      }));
    for (const f of fieldPlots) {
      const fcx = f.x + f.w * 0.5;
      const fcz = f.y + f.h * 0.5;
      const fh = getTerrainHeight(fcx, fcz);
      const baseMat = new THREE.MeshStandardMaterial({
        color: f.initPhase === 'ready' ? 0xc2931e : f.initPhase === 'sown' ? 0x2e6f32 : f.initPhase === 'plowed' ? 0x4b3322 : 0x7c6244,
        roughness: 0.94,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const stripeMat = new THREE.MeshStandardMaterial({
        color: f.initPhase === 'ready' ? 0xe5b82e : f.initPhase === 'sown' ? 0x4ade80 : f.initPhase === 'plowed' ? 0x352216 : 0x624d34,
        roughness: 0.96,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const base = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), baseMat);
      base.rotation.x = -Math.PI * 0.5;
      base.position.set(fcx, fh + 0.5, fcz);
      base.receiveShadow = true;
      this.cityGroup.add(base);

      const stripeGeo = new THREE.PlaneGeometry(f.w - 24, 14);
      for (let sy = f.y + 30; sy < f.y + f.h - 20; sy += 38) {
        const stripe = new THREE.Mesh(stripeGeo, stripeMat);
        stripe.rotation.x = -Math.PI * 0.5;
        stripe.position.set(fcx, fh + 0.85, sy);
        this.cityGroup.add(stripe);
      }

      // 3D golden wheat stalks shown when field phase is 'ready'
      const cropGroup = new THREE.Group();
      const wheatRowMat = new THREE.MeshStandardMaterial({ color: 0xdfb128, roughness: 0.9 });
      for (let sy = f.y + 32; sy < f.y + f.h - 24; sy += 46) {
        const row = new THREE.Mesh(new THREE.BoxGeometry(f.w - 36, 7.2, 10), wheatRowMat);
        row.position.set(fcx, fh + 4.0, sy);
        row.castShadow = false;
        row.receiveShadow = true;
        cropGroup.add(row);
      }
      cropGroup.visible = f.initPhase === 'ready';
      this.cityGroup.add(cropGroup);

      this.fieldVisuals.set(f.id, {
        baseMat,
        stripeMat,
        cropGroup,
        lastPhase: f.initPhase,
      });
    }

    // Sacred Landmark: Kasaba Şehitliği (Memorial Monument, Turkish Flag, Marble Gravestones, Cypress Trees)
    const sehGroup = new THREE.Group();
    sehGroup.position.set(SEHITLIK_BOUNDS.x, getTerrainHeight(SEHITLIK_BOUNDS.x, SEHITLIK_BOUNDS.y), SEHITLIK_BOUNDS.y);

    const outerLawn = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 200),
      new THREE.MeshStandardMaterial({
        color: 0x255933,
        roughness: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    outerLawn.rotation.x = -Math.PI * 0.5;
    outerLawn.position.y = 0.5;
    const stoneWall = new THREE.Mesh(
      new THREE.BoxGeometry(204, 12, 184),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 })
    );
    stoneWall.position.y = -3.8;
    const innerGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(184, 164),
      new THREE.MeshStandardMaterial({
        color: 0x2f6b3e,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    innerGrass.rotation.x = -Math.PI * 0.5;
    innerGrass.position.y = 2.4;
    const marblePath = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 164),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.45,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    );
    marblePath.rotation.x = -Math.PI * 0.5;
    marblePath.position.y = 2.85;
    sehGroup.add(outerLawn, stoneWall, innerGrass, marblePath);

    // Central White Marble Monument Obelisk & Flagpole
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.08 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(36, 8, 36), marbleMat);
    plinth.position.set(0, 6.2, -16);
    const obelisk = new THREE.Mesh(new THREE.BoxGeometry(14, 42, 14), marbleMat);
    obelisk.position.set(0, 28, -16);
    obelisk.castShadow = true;
    const flagPole = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.5, 96, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 })
    );
    flagPole.position.set(0, 48, -16);
    this.sehitlikFlagPivot = new THREE.Group();
    this.sehitlikFlagPivot.position.set(0, 86, -16);
    const flagMesh = new THREE.Mesh(
      new THREE.BoxGeometry(30, 18, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
    );
    flagMesh.position.set(16, 0, 0);
    const crescent = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 4.8, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    crescent.position.set(12, 0, 0.6);
    this.sehitlikFlagPivot.add(flagMesh, crescent);
    sehGroup.add(plinth, obelisk, flagPole, this.sehitlikFlagPivot);

    // Dignified Rows of White Marble Gravestones
    for (const gx of [-62, -34, 34, 62]) {
      for (const gz of [-46, -10, 26, 56]) {
        const graveBase = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 18), marbleMat);
        graveBase.position.set(gx, 3.8, gz);
        const headStone = new THREE.Mesh(new THREE.BoxGeometry(8, 11, 2.5), marbleMat);
        headStone.position.set(gx, 9.2, gz - 7.5);
        headStone.castShadow = true;
        sehGroup.add(graveBase, headStone);
      }
    }

    // Perimeter Cypress Trees around Kasaba Şehitliği
    const cypressMat = new THREE.MeshStandardMaterial({ color: 0x133822, roughness: 0.88 });
    for (const [cx, cz] of [
      [-94, -84],
      [94, -84],
      [-94, 84],
      [94, 84],
      [-94, 0],
      [94, 0],
    ]) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(1.8, 2.4, 16, 6),
        new THREE.MeshStandardMaterial({ color: 0x3b2314 })
      );
      trunk.position.set(cx, 8, cz);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(8.5, 42, 8), cypressMat);
      canopy.position.set(cx, 32, cz);
      canopy.castShadow = true;
      sehGroup.add(trunk, canopy);
    }
    this.cityGroup.add(sehGroup);
  }

  private buildCityBuildingsAndProps() {
    for (const b of CITY_BUILDINGS) {
      const baseH = getTerrainHeight(b.x + b.w * 0.5, b.y + b.h * 0.5);
      const bGroup = new THREE.Group();
      bGroup.position.set(b.x + b.w * 0.5, baseH, b.y + b.h * 0.5);

      const wallMat = new THREE.MeshStandardMaterial({ color: b.wallColor, roughness: 0.72 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.height, b.h), wallMat);
      body.position.y = b.height * 0.5;
      body.castShadow = true;
      body.receiveShadow = true;
      bGroup.add(body);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 4, 3.5, b.h + 4),
        new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.65 })
      );
      roof.position.y = b.height + 1.5;
      bGroup.add(roof);

      // Architectural windows grid on front/side faces for realistic urban look
      if (b.windowGlow && b.brandKind !== 'hangar') {
        const winMat = new THREE.MeshStandardMaterial({
          color: b.windowGlow,
          emissive: b.windowGlow,
          emissiveIntensity: 0.35,
          roughness: 0.2,
        });
        const rows = Math.max(1, Math.min(3, Math.floor((b.height - 20) / 28)));
        for (let r = 0; r < rows; r++) {
          const wy = 22 + r * 26;
          for (const wx of [-b.w * 0.28, 0, b.w * 0.28]) {
            const win = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 1.2), winMat);
            win.position.set(wx, wy, b.h * 0.5 + 0.5);
            bGroup.add(win);
          }
        }
      }

      addArchitecturalLandmarkDetails(bGroup, b);
      bGroup.traverse((child) => {
        if (child.userData?.isRadarDish) {
          this.radarDishes.push(child);
        }
      });

      if (b.label) {
        const bgHex =
          b.brandKind === 'a101'
            ? '#0284C7'
            : b.brandKind === 'bim'
              ? '#B91C1C'
              : b.brandKind === 'hospital'
                ? '#F8FAFC'
                : b.brandKind === 'mosque'
                  ? '#065F46'
                  : b.brandKind === 'gas'
                    ? '#0F766E'
                    : b.brandKind === 'poultry'
                      ? '#991B1B'
                      : b.brandKind === 'gunshop'
                        ? '#78350F'
                        : b.brandKind === 'yemeksepeti'
                          ? '#DB2777'
                          : '#0F172A';
        const fgHex = b.brandKind === 'hospital' ? '#B91C1C' : '#FFFFFF';
        const accentHex =
          b.brandKind === 'a101'
            ? '#38BDF8'
            : b.brandKind === 'bim'
              ? '#1D4ED8'
              : b.brandKind === 'hospital'
                ? '#DC2626'
                : b.brandKind === 'yemeksepeti'
                  ? '#FBCFE8'
                  : '#E5A93C';
        const signTex = createSignTexture(b.label, bgHex, fgHex, accentHex);
        const signMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(b.w * 0.9, 172), 28),
          new THREE.MeshBasicMaterial({ map: signTex })
        );
        signMesh.position.set(0, Math.min(b.height - 12, 48), b.h * 0.5 + 1.4);
        bGroup.add(signMesh);
      }

      if (b.hasHelipad) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(22, 28, 24),
          new THREE.MeshBasicMaterial({ color: 0xe5a93c, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.y = b.height + 3.6;
        bGroup.add(ring);
      }

      if (b.enterableId && b.doorX !== undefined && b.doorY !== undefined) {
        const doorPanel = new THREE.Mesh(
          new THREE.BoxGeometry(28, 24, 3),
          new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            emissive: b.brandKind === 'bim' ? 0xef4444 : b.brandKind === 'gunshop' ? 0xf59e0b : 0x38bdf8,
            emissiveIntensity: 0.45,
          })
        );
        doorPanel.position.set(b.doorX - (b.x + b.w * 0.5), 12, b.h * 0.5 + 0.9);
        bGroup.add(doorPanel);

        const doorPad = new THREE.Mesh(
          new THREE.RingGeometry(12, 18, 20),
          new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
        );
        doorPad.rotation.x = -Math.PI * 0.5;
        doorPad.position.set(b.doorX, baseH + 0.8, b.doorY);
        this.cityGroup.add(doorPad);
      }

      this.cityGroup.add(bGroup);
    }

    for (const loc of CITY_LOCATIONS) {
      const elev = getTerrainHeight(loc.x, loc.y);
      const pad = new THREE.Mesh(
        new THREE.RingGeometry(loc.radius * 0.55, loc.radius * 0.72, 24),
        new THREE.MeshBasicMaterial({
          color: loc.kind === 'hospital' ? 0xef4444 : loc.kind === 'yemeksepeti' ? 0xdb2777 : loc.kind === 'field' ? 0xeab308 : 0xe5a93c,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        })
      );
      pad.rotation.x = -Math.PI * 0.5;
      pad.position.set(loc.x, elev + 0.9, loc.y);
      this.cityGroup.add(pad);
    }
  }

  private buildCollidableTreesRocksAndProps() {
    const trees = WORLD_COLLIDERS.filter((c) => c.kind === 'tree');
    const rocks = WORLD_COLLIDERS.filter((c) => c.kind === 'rock');
    const stalls = WORLD_COLLIDERS.filter((c) => c.kind === 'stall');

    const dummy = new THREE.Object3D();

    if (trees.length > 0) {
      const trunkGeo = new THREE.CylinderGeometry(2.3, 3.4, 20, 7);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x452a19, roughness: 0.9 });
      const canopyGeo = new THREE.ConeGeometry(13.5, 30, 8);
      const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.85 });

      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
      const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, trees.length);
      trunks.castShadow = true;
      canopies.castShadow = true;

      trees.forEach((t, i) => {
        const th = getTerrainHeight(t.x, t.y);
        dummy.position.set(t.x, th + 10 * t.scale, t.y);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.rotation.set(0, t.variant * 1.1, 0);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, th + 26 * t.scale, t.y);
        dummy.updateMatrix();
        canopies.setMatrixAt(i, dummy.matrix);
      });
      this.cityGroup.add(trunks, canopies);
    }

    if (rocks.length > 0) {
      const rockGeo = new THREE.DodecahedronGeometry(16, 0);
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 });
      const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
      rockMesh.castShadow = true;
      rocks.forEach((r, i) => {
        const rh = getTerrainHeight(r.x, r.y);
        dummy.position.set(r.x, rh + 8 * r.scale, r.y);
        dummy.scale.set(r.scale * 1.25, r.scale * 0.85, r.scale);
        dummy.rotation.set(r.variant * 0.4, r.variant * 1.4, 0);
        dummy.updateMatrix();
        rockMesh.setMatrixAt(i, dummy.matrix);
      });
      this.cityGroup.add(rockMesh);
    }

    for (const s of stalls) {
      const sh = getTerrainHeight(s.x, s.y);
      const stallGroup = new THREE.Group();
      stallGroup.position.set(s.x, sh, s.y);
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(30, 10, 18),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
      );
      table.position.y = 5;
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(34, 3, 22),
        new THREE.MeshStandardMaterial({
          color: s.variant % 2 === 0 ? 0xdc2626 : 0xf59e0b,
          roughness: 0.7,
        })
      );
      canopy.position.y = 22;
      stallGroup.add(table, canopy);
      this.cityGroup.add(stallGroup);
    }

    // Streetlights along urban grid
    const poleCoords: Array<[number, number]> = [];
    for (const lx of ROAD_LINES_X) {
      for (const ly of ROAD_LINES_Y) {
        poleCoords.push([lx - ROAD_WIDTH * 0.56, ly + ROAD_WIDTH * 0.56]);
      }
    }
    const poleGeo = new THREE.CylinderGeometry(1.1, 1.5, 34, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65 });
    const bulbGeo = new THREE.SphereGeometry(2.6, 8, 6);
    this.lampBulbsMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

    const poles = new THREE.InstancedMesh(poleGeo, poleMat, poleCoords.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, this.lampBulbsMat, poleCoords.length);
    poleCoords.forEach(([px, pz], idx) => {
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(px, 17, pz);
      dummy.updateMatrix();
      poles.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(px, 34.5, pz);
      dummy.updateMatrix();
      bulbs.setMatrixAt(idx, dummy.matrix);
    });
    this.cityGroup.add(poles, bulbs);
  }

  private buildWeatherParticles() {
    const count = this.isSoftwareGl ? 180 : 450;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 420;
      positions[i * 3 + 1] = Math.random() * 220;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 420;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 2.2,
      transparent: true,
      opacity: 0.65,
    });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  private buildSkyCloudsAndFxPools() {
    this.cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.34,
    });
    const puffGeo = new THREE.DodecahedronGeometry(36, 0);
    for (let i = 0; i < 18; i++) {
      const c = new THREE.Group();
      const cx = ((i * 689 + 210) % 4400) + 200;
      const cz = ((i * 541 + 330) % 4200) + 200;
      c.position.set(cx, 480 + (i % 4) * 35, cz);
      const m1 = new THREE.Mesh(puffGeo, cloudMat);
      m1.scale.set(2.2, 0.55, 1.35);
      const m2 = new THREE.Mesh(puffGeo, cloudMat);
      m2.position.set(34, -4, 10);
      m2.scale.set(1.4, 0.45, 1.0);
      c.add(m1, m2);
      this.cloudGroup.add(c);
    }
    this.scene.add(this.cloudGroup);

    const tracerGeo = new THREE.CylinderGeometry(0.42, 0.42, 1, 6);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(
        tracerGeo,
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 })
      );
      m.visible = false;
      this.tracerPool.push(m);
      this.dynamicGroup.add(m);
    }

    const partGeo = new THREE.DodecahedronGeometry(1.6, 0);
    for (let i = 0; i < 48; i++) {
      const m = new THREE.Mesh(
        partGeo,
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.8 })
      );
      m.visible = false;
      this.particlePool.push(m);
      this.dynamicGroup.add(m);
    }
  }

  private buildMissionBeacon() {
    // Low subtle ground target ring only (no tall sky beam or overhead arrow)
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(24, 34, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 1.4;
    this.missionBeacon.add(ring);
    this.missionBeacon.visible = false;
  }

  private ensurePlayerRigRole(roleId: string) {
    if (this.playerRoleId !== roleId) {
      this.dynamicGroup.remove(this.playerRig.group);
      const roleDef = getRoleById(roleId);
      this.playerRig = createHumanRig(roleDef.appearance);
      this.dynamicGroup.add(this.playerRig.group);
      this.playerRoleId = roleId;
    }
    if (this.interiorRoleId !== roleId) {
      this.interiorGroup.remove(this.interiorPlayerRig.group);
      const roleDef = getRoleById(roleId);
      this.interiorPlayerRig = createHumanRig(roleDef.appearance);
      this.interiorGroup.add(this.interiorPlayerRig.group);
      this.interiorRoleId = roleId;
    }
  }

  private loadInterior3D(interior: InteriorDefinition) {
    if (this.loadedInteriorId === interior.id) return;

    while (this.interiorGroup.children.length > 0) {
      this.interiorGroup.remove(this.interiorGroup.children[0]);
    }
    this.interiorNpcRigs.clear();
    this.interiorGroup.add(this.interiorPlayerRig.group);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(interior.width, interior.height),
      new THREE.MeshStandardMaterial({ color: interior.floorColor, roughness: 0.72 })
    );
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(interior.width * 0.5, 0, interior.height * 0.5);
    floor.receiveShadow = true;
    this.interiorGroup.add(floor);

    const surround = new THREE.Mesh(
      new THREE.PlaneGeometry(2400, 2400),
      new THREE.MeshBasicMaterial({ color: 0x090d14 })
    );
    surround.rotation.x = -Math.PI * 0.5;
    surround.position.set(interior.width * 0.5, -0.5, interior.height * 0.5);
    this.interiorGroup.add(surround);

    const wallMat = new THREE.MeshStandardMaterial({ color: interior.wallColor, roughness: 0.68 });
    const wallH = 68;
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(interior.width + 16, wallH, 10), wallMat);
    northWall.position.set(interior.width * 0.5, wallH * 0.5, -5);
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(10, wallH, interior.height), wallMat);
    westWall.position.set(-5, wallH * 0.5, interior.height * 0.5);
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(10, wallH, interior.height), wallMat);
    eastWall.position.set(interior.width + 5, wallH * 0.5, interior.height * 0.5);
    this.interiorGroup.add(northWall, westWall, eastWall);

    const signTex = createSignTexture(interior.name.toUpperCase(), '#0F172A', '#FFFFFF', interior.accentColor);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(interior.width * 0.7, 320), 46),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(interior.width * 0.5, 42, 1.5);
    this.interiorGroup.add(sign);

    const exitMat = new THREE.Mesh(
      new THREE.PlaneGeometry(88, 28),
      new THREE.MeshBasicMaterial({ color: 0xe5a93c })
    );
    exitMat.rotation.x = -Math.PI * 0.5;
    exitMat.position.set(interior.exitDoorX, 0.6, interior.exitDoorY);
    this.interiorGroup.add(exitMat);

    for (const prop of interior.props) {
      const pGroup = new THREE.Group();
      pGroup.position.set(prop.x + prop.w * 0.5, 0, prop.y + prop.h * 0.5);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(prop.w, prop.height, prop.h),
        new THREE.MeshStandardMaterial({ color: prop.color, roughness: 0.55 })
      );
      base.position.y = prop.height * 0.5;
      base.castShadow = true;
      base.receiveShadow = true;
      pGroup.add(base);

      if (prop.kind === 'shelf') {
        const itemMat = new THREE.MeshStandardMaterial({
          color: prop.accentColor || '#E5A93C',
          roughness: 0.4,
        });
        for (let sx = -prop.w * 0.36; sx <= prop.w * 0.36; sx += 26) {
          const box = new THREE.Mesh(new THREE.BoxGeometry(16, 10, prop.h * 0.6), itemMat);
          box.position.set(sx, prop.height + 5, 0);
          pGroup.add(box);
        }
      } else if (prop.kind === 'fridge') {
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(prop.w - 14, prop.height - 10, 4),
          new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.35,
            roughness: 0.15,
          })
        );
        glass.position.set(0, prop.height * 0.5, prop.h * 0.5 + 1);
        pGroup.add(glass);
      } else if (prop.kind === 'checkout') {
        const belt = new THREE.Mesh(
          new THREE.BoxGeometry(prop.w * 0.55, 4, prop.h * 0.7),
          new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.8 })
        );
        belt.position.set(-prop.w * 0.15, prop.height + 2, 0);
        const monitor = new THREE.Mesh(
          new THREE.BoxGeometry(18, 16, 10),
          new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            emissive: prop.accentColor || '#38BDF8',
            emissiveIntensity: 0.45,
          })
        );
        monitor.position.set(prop.w * 0.25, prop.height + 8, 0);
        pGroup.add(belt, monitor);
      }

      this.interiorGroup.add(pGroup);
    }

    this.loadedInteriorId = interior.id;
  }

  public updateState(state: ThreeWorldSyncState) {
    this.lastState = state;
  }

  private buildVolumetricFog() {
    const vertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
    const fragmentShader = `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 p = vUv * 5.0;
        float n = noise(p + vec2(uTime * 0.018, -uTime * 0.011));
        n = n * 0.62 + noise(p * 2.1 - uTime * 0.012) * 0.38;
        float edge = smoothstep(0.02, 0.28, vUv.y) * (1.0 - smoothstep(0.72, 0.98, vUv.y));
        float wisps = smoothstep(0.28, 0.82, n);
        float alpha = wisps * edge * uIntensity * 0.19;
        gl_FragColor = vec4(uColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `;
    const heights = [7, 18, 31];
    for (let i = 0; i < heights.length; i++) {
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 0 },
          uColor: { value: new THREE.Color(0xb8c7d8) },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.NormalBlending,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = heights[i];
      mesh.renderOrder = 2 + i;
      this.scene.add(mesh);
      this.fogVolumeLayers.push({ mesh, material });
    }
  }

  private updateAtmosphere(state: ThreeWorldSyncState, dt: number) {
    const t = state.timeOfDay;
    const sunAngle = ((t - 6) / 24) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);

    if (sunElev > 0.42) {
      _skyColor.copy(_daySky);
    } else if (sunElev > 0.12) {
      const k = (sunElev - 0.12) / 0.3;
      _skyColor.lerpColors(_goldenSky, _daySky, k);
    } else if (sunElev > -0.14) {
      const k = (sunElev + 0.14) / 0.26;
      _skyColor.lerpColors(_sunsetSky, _goldenSky, k);
    } else {
      const k = Math.min(1, (-0.14 - sunElev) / 0.35);
      _skyColor.lerpColors(_sunsetSky, _nightSky, k);
    }

    if (state.weather === 'yagmurlu') {
      _skyColor.lerp(_rainSky, 0.55);
      this.fogExp.density = 0.00054;
      this.rainPoints.visible = true;
      this.rainPoints.position.set(state.player.x, 0, state.player.y);
      const rPos = this.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rPos.count; i++) {
        let py = rPos.getY(i) - dt * 240;
        if (py < 0) py = 220;
        rPos.setY(i, py);
      }
      rPos.needsUpdate = true;
    } else if (state.weather === 'sisli') {
      _skyColor.lerp(_rainSky, 0.45);
      this.fogExp.density = 0.00084;
      this.rainPoints.visible = false;
    } else {
      this.fogExp.density = 0.00031;
      this.rainPoints.visible = false;
    }

    const fogStrength =
      state.weather === 'sisli' ? 1.0 :
      state.weather === 'yagmurlu' ? 0.68 :
      sunElev < -0.12 ? 0.34 : sunElev < 0.12 ? 0.48 : 0.16;
    for (let i = 0; i < this.fogVolumeLayers.length; i++) {
      const layer = this.fogVolumeLayers[i];
      layer.mesh.position.x = state.player.x;
      layer.mesh.position.z = state.player.y;
      layer.material.uniforms.uTime.value = state.timeSec + i * 17.0;
      layer.material.uniforms.uIntensity.value = fogStrength * (1.0 - i * 0.16);
      layer.material.uniforms.uColor.value.copy(_skyColor).lerp(_fogTint, 0.42);
    }

    (this.scene.background as THREE.Color).copy(_skyColor);
    this.fogExp.color.copy(_skyColor);

    this.keyLight.intensity = sunElev > 0 ? 1.25 + sunElev * 1.15 : 0.48;
    this.keyLight.color.setHex(sunElev < 0.35 && sunElev > -0.1 ? 0xffcf94 : 0xfff1d6);
    this.hemiLight.intensity = sunElev > 0 ? 0.88 : 0.45;
    this.lampBulbsMat.color.setHex(sunElev < 0.14 ? 0xfbbf24 : 0x94a3b8);

    if (this.runwayEdgeMat) {
      const pulse = Math.floor(state.timeSec * 3.5) % 2 === 0;
      this.runwayEdgeMat.color.setHex(sunElev < 0.25 ? (pulse ? 0xfef08a : 0xf59e0b) : 0xdbeafe);
    }

    if (this.cloudGroup) {
      this.cloudGroup.visible = state.weather !== 'yagmurlu';
      this.cloudGroup.position.x = Math.sin(state.timeSec * 0.03) * 140;
    }
  }

  private applyFresnelRimLight() {
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!(material instanceof THREE.MeshStandardMaterial) || this.fresnelMaterials.has(material)) continue;
        this.fresnelMaterials.add(material);
        const previousCompile = material.onBeforeCompile;
        material.onBeforeCompile = (shader, renderer) => {
          previousCompile.call(material, shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <lights_fragment_end>',
            `#include <lights_fragment_end>
              float rimFacing = 1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0);
              float rimStrength = pow(rimFacing, 3.0) * 0.22;
              vec3 rimTint = mix(vec3(0.24, 0.48, 0.78), vec3(0.68, 0.82, 1.0), rimFacing);
              outgoingLight += rimTint * rimStrength;`
          );
        };
        material.customProgramCacheKey = () => 'fresnel-rim-light-v1';
        material.needsUpdate = true;
      }
    });
  }

  private renderFrame(dt: number) {
    if (this.disposed) return;
    const state = this.lastState;
    if (!state) {
      if (this.ssrComposer) this.ssrComposer.render();
    else this.renderer.render(this.scene, this.camera);
      return;
    }

    this.ensurePlayerRigRole(state.player.roleId);

    if (state.activeInterior) {
      this.cityGroup.visible = false;
      this.dynamicGroup.visible = false;
      this.missionBeacon.visible = false;
      this.rainPoints.visible = false;
      this.interiorGroup.visible = true;
      for (const layer of this.fogVolumeLayers) layer.mesh.visible = false;

      this.loadInterior3D(state.activeInterior);
      (this.scene.background as THREE.Color).setHex(0x090d14);
      this.fogExp.color.setHex(0x090d14);
      this.fogExp.density = 0.0002;
      this.keyLight.intensity = 1.8;
      this.hemiLight.intensity = 0.9;

      this.interiorPlayerRig.group.position.set(state.interiorPlayer.x, 0, state.interiorPlayer.y);
      this.interiorPlayerRig.group.rotation.y = -state.interiorPlayer.angle;
      const swing = Math.sin(state.interiorPlayer.walkPhase) * 0.55;
      this.interiorPlayerRig.leftLeg.rotation.z = swing;
      this.interiorPlayerRig.rightLeg.rotation.z = -swing;
      this.interiorPlayerRig.leftArm.rotation.z = -swing * 0.7;
      this.interiorPlayerRig.rightArm.rotation.z = swing * 0.7;

      const seenNpcIds = new Set<string>();
      for (const npc of state.interiorNpcs) {
        seenNpcIds.add(npc.id);
        let rig = this.interiorNpcRigs.get(npc.id);
        if (!rig) {
          const isMuammer = npc.name.includes('Muammer');
          const isImam = npc.role === 'imam';
          rig = createHumanRig({
            hairStyle: isMuammer ? 'bald_sides' : isImam ? 'takke' : 'short',
            hairHex: isMuammer ? '#4B5563' : '#1F2937',
            hatHex: '#F8FAFC',
            skinHex: '#E2B49A',
            shirtHex: npc.shirtColor,
            jacketHex: npc.shirtColor,
            pantsHex: '#1E293B',
            beard: isImam,
            mustache: isMuammer,
            bodyWidthScale: isMuammer ? 1.12 : 1.0,
            bodyHeightScale: 1.0,
          });
          this.interiorNpcRigs.set(npc.id, rig);
          this.interiorGroup.add(rig.group);
        }
        rig.group.position.set(npc.x, 0, npc.y);
      }
      for (const [id, rig] of this.interiorNpcRigs) {
        if (!seenNpcIds.has(id)) {
          this.interiorGroup.remove(rig.group);
          this.interiorNpcRigs.delete(id);
        }
      }

      _camTarget.set(state.interiorPlayer.x, 185, state.interiorPlayer.y + 150);
      _lookTarget.set(state.interiorPlayer.x, 12, state.interiorPlayer.y - 25);
      const damp = 1 - Math.exp(-8 * dt);
      this.camera.position.lerp(_camTarget, damp);
      this.camera.lookAt(_lookTarget);
      this.keyLight.position.set(
        state.activeInterior.width * 0.5,
        280,
        state.activeInterior.height * 0.5 + 120
      );
      this.keyLight.target.position.set(
        state.activeInterior.width * 0.5,
        0,
        state.activeInterior.height * 0.5
      );
    } else {
      this.cityGroup.visible = true;
      this.dynamicGroup.visible = true;
      this.interiorGroup.visible = false;
      for (const layer of this.fogVolumeLayers) layer.mesh.visible = true;

      this.updateAtmosphere(state, dt);
      this.waterMesh.position.y = -0.8 + Math.sin(state.timeSec * 1.6) * 0.2;
      if (this.oceanMesh) {
        this.oceanMesh.position.y = -1.65 + Math.sin(state.timeSec * 1.2 + 0.6) * 0.22;
      }
      if (this.oceanTex) {
        this.oceanTex.offset.x = (state.timeSec * 0.014) % 1;
        this.oceanTex.offset.y = (state.timeSec * 0.008) % 1;
      }
      if (this.bayWaterTex) {
        this.bayWaterTex.offset.x = (state.timeSec * 0.022) % 1;
        this.bayWaterTex.offset.y = Math.sin(state.timeSec * 0.5) * 0.025;
      }
      if (this.lighthouseBeaconPivot) {
        this.lighthouseBeaconPivot.rotation.y = state.timeSec * 0.9;
      }

      // Sync Multi-Car Drivable Train Pose
      if (state.train && this.trainLocoGroup) {
        this.trainLocoGroup.position.set(state.train.x, state.train.z, state.train.y);
        this.trainLocoGroup.rotation.y = -state.train.angle;
        for (let i = 0; i < this.trainCoachGroups.length; i++) {
          const c = state.train.coaches[i];
          if (c) {
            this.trainCoachGroups[i].position.set(c.x, c.z, c.y);
            this.trainCoachGroups[i].rotation.y = -c.angle;
          }
        }
      }

      // Animate Ships & Boats (1 Large + 1 Medium + 3 Small)
      for (const b of this.seaBoats) {
        if (b.mode === 'line') {
          const ping = (Math.sin(state.timeSec * b.speed + b.phase * 6.283) + 1) * 0.5;
          const bx = b.x0 + (b.x1 - b.x0) * ping;
          const bz = b.z0 + (b.z1 - b.z0) * ping;
          const dirSign = Math.cos(state.timeSec * b.speed + b.phase * 6.283) >= 0 ? 1 : -1;
          const ang = Math.atan2((b.z1 - b.z0) * dirSign, (b.x1 - b.x0) * dirSign);
          b.group.position.set(bx, -1.2 + Math.sin(state.timeSec * 1.9 + b.phase * 5) * b.bobAmp, bz);
          b.group.rotation.y = -ang;
          b.group.rotation.x = Math.sin(state.timeSec * 1.5 + b.phase * 4) * 0.025;
        } else {
          const a = state.timeSec * b.speed + b.phase;
          const bx = b.cx + Math.cos(a) * b.rx;
          const bz = b.cz + Math.sin(a) * b.rz;
          const dx = -Math.sin(a) * b.rx;
          const dz = Math.cos(a) * b.rz;
          b.group.position.set(bx, -1.2 + Math.sin(state.timeSec * 2.1 + b.phase) * b.bobAmp, bz);
          b.group.rotation.y = -Math.atan2(dz, dx);
          b.group.rotation.x = Math.cos(state.timeSec * 1.7 + b.phase) * 0.03;
        }
      }

      // Live Step-by-Step Agricultural Field Visual Updates
      if (state.fieldStates) {
        for (const fs of state.fieldStates) {
          const fv = this.fieldVisuals.get(fs.id);
          if (!fv || fv.lastPhase === fs.phase) continue;
          fv.lastPhase = fs.phase;
          if (fs.phase === 'idle') {
            fv.baseMat.color.setHex(0x7c6244);
            fv.stripeMat.color.setHex(0x624d34);
            fv.cropGroup.visible = false;
          } else if (fs.phase === 'plowed') {
            fv.baseMat.color.setHex(0x4b3322);
            fv.stripeMat.color.setHex(0x352216);
            fv.cropGroup.visible = false;
          } else if (fs.phase === 'sown') {
            fv.baseMat.color.setHex(0x2e6f32);
            fv.stripeMat.color.setHex(0x4ade80);
            fv.cropGroup.visible = false;
          } else {
            fv.baseMat.color.setHex(0xc2931e);
            fv.stripeMat.color.setHex(0xe5b82e);
            fv.cropGroup.visible = true;
          }
        }
      }

      for (const dish of this.radarDishes) {
        dish.rotation.y += dt * 1.3;
      }
      if (this.windsockPivot) {
        this.windsockPivot.rotation.y = Math.sin(state.timeSec * 1.6) * 0.18 + 0.35;
      }
      if (this.sehitlikFlagPivot) {
        this.sehitlikFlagPivot.rotation.y = Math.sin(state.timeSec * 0.85) * 0.055 + 0.12;
      }

      // Update Vehicles & Aircraft
      const seenVehIds = this._seenVehIds;
      seenVehIds.clear();
      let playerIsAircraft = false;
      for (const v of state.vehicles) {
        seenVehIds.add(v.id);
        let entry = this.vehicleRigs.get(v.id);
        if (!entry || entry.color !== v.color || entry.type !== v.type) {
          if (entry) {
            this.dynamicGroup.remove(entry.rig.group);
          }
          const rig = v.isAircraft
            ? createAircraftRig(v.type, v.color)
            : createDetailedVehicleRig(v.type, v.color, v.isPolice);
          entry = { rig, color: v.color, type: v.type };
          this.vehicleRigs.set(v.id, entry);
          this.dynamicGroup.add(rig.group);
        }
        const rig = entry.rig;
        let groundY = entry.cachedGroundY ?? 0;
        let slopePitch = entry.cachedSlopePitch ?? 0;
        let slopeRoll = entry.cachedSlopeRoll ?? 0;
        const moved =
          entry.lastX === undefined ||
          Math.abs(v.x - entry.lastX) > 0.4 ||
          Math.abs(v.y - (entry.lastY ?? 0)) > 0.4 ||
          Math.abs(v.angle - (entry.lastAngle ?? 0)) > 0.02;
        if (!(v.isAircraft && v.z > 2) && moved) {
          const ch = getTerrainHeight(v.x, v.y);
          const fwdX = Math.cos(v.angle);
          const fwdZ = Math.sin(v.angle);
          const rX = -fwdZ;
          const rZ = fwdX;
          const hF = getTerrainHeight(v.x + fwdX * 16, v.y + fwdZ * 16);
          const hB = getTerrainHeight(v.x - fwdX * 16, v.y - fwdZ * 16);
          const hL = getTerrainHeight(v.x + rX * 9, v.y + rZ * 9);
          const hR = getTerrainHeight(v.x - rX * 9, v.y - rZ * 9);
          const maxCorner = Math.max(ch, hF, hB, hL, hR);
          const avgCorner = (ch + hF + hB + hL + hR) * 0.2;
          // Lift slightly on steep ridges so coarse terrain triangles never bury or hide the car
          groundY = Math.max(ch + 0.35, avgCorner + 0.65, maxCorner * 0.45 + ch * 0.55);
          const slope = getTerrainSlope(v.x, v.y);
          const along = slope.gx * fwdX + slope.gy * fwdZ;
          const across = slope.gx * rX + slope.gy * rZ;
          slopePitch = Math.max(-0.42, Math.min(0.42, Math.atan(along)));
          slopeRoll = Math.max(-0.35, Math.min(0.35, -Math.atan(across)));
          entry.lastX = v.x;
          entry.lastY = v.y;
          entry.lastAngle = v.angle;
          entry.cachedGroundY = groundY;
          entry.cachedSlopePitch = slopePitch;
          entry.cachedSlopeRoll = slopeRoll;
        } else if (v.isAircraft && v.z > 2) {
          groundY = 0;
          slopePitch = 0;
          slopeRoll = 0;
        }
        rig.group.position.set(v.x, groundY + (v.z || 0), v.y);
        rig.group.rotation.order = 'YXZ';
        rig.group.rotation.y = -v.angle;
        rig.group.rotation.x = (v.roll || 0) + slopeRoll;
        rig.group.rotation.z = (v.pitch || 0) + slopePitch;

        // Smooth, subtle suspension feel (no harsh vibration)
        const isFarmRig =
          v.type === 'traktor' ||
          v.type === 'nh_60_66s' ||
          v.type === 'mf_6s' ||
          v.type === 'mf_5s' ||
          v.type === 'nh_t110' ||
          v.type === 'nh_t55' ||
          v.type === 'nh_590' ||
          v.type === 'nh_5080';
        if (!v.isAircraft && Math.abs(v.speed) > (isFarmRig ? 18 : 35)) {
          const targetBounce = isFarmRig
            ? Math.sin(state.timeSec * 5.2 + v.x * 0.04) * 0.1
            : Math.sin(state.timeSec * 8.5 + v.x * 0.03) * 0.045;
          rig.chassisGroup.position.y += (targetBounce - rig.chassisGroup.position.y) * Math.min(1, dt * 8);
        } else {
          rig.chassisGroup.position.y += (0 - rig.chassisGroup.position.y) * Math.min(1, dt * 8);
        }

        if (rig.riderGroup) {
          rig.riderGroup.visible = v.occupiedByPlayer || v.isTraffic;
        }
        if (rig.doorPivot) {
          const targetDoor = v.doorOpenTimer > 0 ? 1.05 : 0;
          rig.doorPivot.rotation.y += (targetDoor - rig.doorPivot.rotation.y) * Math.min(1, dt * 10);
        }
        if (rig.wheels) {
          const rollOnGround = !v.isAircraft || (v.z <= 2.5 && v.gearDown);
          if (rollOnGround && Math.abs(v.speed) > 0.5) {
            const clampedRoll = Math.max(-18, Math.min(18, v.speed * 0.042));
            for (const w of rig.wheels) {
              w.rotation.z -= clampedRoll * dt;
            }
          }
        }
        if (rig.tailLights) {
          const braking = v.occupiedByPlayer && state.player.isBraking;
          rig.tailLights.color.setHex(braking ? 0xff2a2a : 0x991b1b);
        }
        if (rig.sirenRed && rig.sirenBlue) {
          const flash = Math.floor(state.timeSec * 8) % 2 === 0;
          rig.sirenRed.color.setHex(flash ? 0xff2222 : 0x450a0a);
          rig.sirenBlue.color.setHex(flash ? 0x172554 : 0x3b82f6);
        }
        if (rig.beaconAmber) {
          const flash = Math.floor(state.timeSec * 5) % 2 === 0;
          rig.beaconAmber.color.setHex(flash ? 0xfbbf24 : 0x78350f);
        }
        if (rig.mixerDrum) {
          const spinSpeed = Math.abs(v.speed) > 5 ? 4.8 : 2.0;
          rig.mixerDrum.rotation.x += dt * spinSpeed;
        }
        if (rig.smokeCloud) {
          rig.smokeCloud.visible = v.health < 55;
          if (rig.smokeCloud.visible) {
            rig.smokeCloud.position.y = 14 + ((state.timeSec * 12) % 8);
            rig.smokeCloud.rotation.y += dt * 2;
          }
        }
        if (rig.propellers && rig.propellers.length > 0) {
          const spinDelta = dt * (v.occupiedByPlayer || Math.abs(v.speed) > 1 ? 6 + Math.abs(v.speed) * 0.11 : 0);
          for (const prop of rig.propellers) {
            prop.rotation.x += spinDelta;
          }
        } else if (rig.propeller) {
          rig.propeller.rotation.x += dt * (4 + Math.abs(v.speed) * 0.09);
        }
        if (rig.afterburner) {
          rig.afterburner.visible = v.occupiedByPlayer && v.speed > 180;
          if (rig.afterburner.visible) {
            rig.afterburner.scale.y = 0.8 + Math.random() * 0.65;
          }
        }
        if (rig.gearGroup) {
          // Smooth hydraulic landing gear retract/deploy animation (~1.4s cycle)
          const targetGear = v.gearDown ? 1 : 0;
          const prevGear = entry.gearProgress ?? targetGear;
          const nextGear =
            prevGear < targetGear
              ? Math.min(targetGear, prevGear + dt * 0.72)
              : Math.max(targetGear, prevGear - dt * 0.72);
          entry.gearProgress = nextGear;
          const eased = nextGear * nextGear * (3 - 2 * nextGear);
          rig.gearGroup.visible = eased > 0.025;
          rig.gearGroup.position.y = (1 - eased) * 5.8;
          rig.gearGroup.rotation.z = (1 - eased) * 0.62;
          rig.gearGroup.scale.y = 0.25 + eased * 0.75;
        }
        if (rig.cargoMesh) {
          const isHeavyCargoVeh =
            v.type === 'traktor' ||
            v.type === 'nh_60_66s' ||
            v.type === 'mf_6s' ||
            v.type === 'mf_5s' ||
            v.type === 'nh_t110' ||
            v.type === 'nh_t55' ||
            v.type === 'nh_590' ||
            v.type === 'nh_5080' ||
            v.type === 'ekskavator' ||
            v.type === 'damperli_kamyon' ||
            v.type === 'romork';
          rig.cargoMesh.visible =
            Boolean(v.hasCargo) &&
            (isHeavyCargoVeh ? v.cargoType !== 'food_order' : v.cargoType === 'food_order');
        }
        if (rig.harvesterReel) {
          rig.harvesterReel.rotation.z -= dt * (v.occupiedByPlayer && Math.abs(v.speed) > 2 ? 3.8 + Math.abs(v.speed) * 0.04 : 0.35);
        }
        if (rig.armPivot) {
          rig.armPivot.rotation.z =
            v.occupiedByPlayer && Math.abs(v.speed) > 4
              ? Math.sin(state.timeSec * 2.2) * 0.08
              : v.hasCargo
                ? 0.24
                : 0;
        }
        if (rig.modAeroGroup1) {
          rig.modAeroGroup1.visible = (v.bodyKit ?? 0) >= 1;
        }
        if (rig.modAeroGroup2) {
          rig.modAeroGroup2.visible = (v.bodyKit ?? 0) >= 2;
        }
        if (v.occupiedByPlayer && v.isAircraft) {
          playerIsAircraft = true;
        }
      }
      for (const [id, entry] of this.vehicleRigs) {
        if (!seenVehIds.has(id)) {
          this.dynamicGroup.remove(entry.rig.group);
          this.vehicleRigs.delete(id);
        }
      }

      // Update Street Pedestrians & Police NPCs (skip limb animation math beyond 950 units)
      const seenPedIds = this._seenPedIds;
      seenPedIds.clear();
      for (const p of state.pedestrians) {
        seenPedIds.add(p.id);
        let rig = this.pedRigs.get(p.id);
        if (!rig) {
          rig = createHumanRig(
            {
              hairStyle: 'short',
              hairHex: p.hairColor || '#18181B',
              skinHex: p.skinColor,
              shirtHex: p.coatColor,
              jacketHex: p.coatColor,
              pantsHex: '#0F172A',
              bodyWidthScale: 0.98,
              bodyHeightScale: 0.98,
            },
            p.isPolice
          );
          this.pedRigs.set(p.id, rig);
          this.dynamicGroup.add(rig.group);
        }
        const dx = p.x - state.player.x;
        const dy = p.y - state.player.y;
        const distSq = dx * dx + dy * dy;
        const py = getTerrainHeight(p.x, p.y);
        rig.group.position.set(p.x, py, p.y);
        if (distSq > 950 * 950 && !p.isPolice) continue;
        rig.group.rotation.y = -Math.atan2(p.vy, p.vx);
        const pSwing = Math.sin(p.walkPhase) * 0.48;
        rig.leftLeg.rotation.z = pSwing;
        rig.rightLeg.rotation.z = -pSwing;
        rig.leftArm.rotation.z = -pSwing * 0.6;
        rig.rightArm.rotation.z = pSwing * 0.6;
        rig.group.rotation.z = p.hitTimer > 0 ? -0.25 : 0;
      }
      for (const [id, rig] of this.pedRigs) {
        if (!seenPedIds.has(id)) {
          this.dynamicGroup.remove(rig.group);
          this.pedRigs.delete(id);
        }
      }

      // Update Fixed Town Workplace NPCs (Erdem, Lütfi, Battal, Ali Varış, Mustafa, Muammer, Polat, Orhan, Selim, Muhterem + Airport staff)
      if (state.workplaceNpcs) {
        const seenWp = this._seenWpIds;
        seenWp.clear();
        for (const wNpc of state.workplaceNpcs) {
          seenWp.add(wNpc.id);
          let entry = this.workplaceNpcRigs.get(wNpc.id);
          if (!entry) {
            const rig = createHumanRig(wNpc.appearance);
            const tag = createNameplateSprite(wNpc.name, wNpc.title.split('(')[0].trim(), '#E5A93C');
            rig.group.add(tag);
            entry = { rig, tag };
            this.workplaceNpcRigs.set(wNpc.id, entry);
            this.dynamicGroup.add(rig.group);
          }
          const ny = getTerrainHeight(wNpc.x, wNpc.y);
          entry.rig.group.position.set(wNpc.x, ny, wNpc.y);
          entry.rig.group.rotation.y = -wNpc.angle;
          // Gentle idle breathing
          entry.rig.bodyRoot.position.y = Math.sin(state.timeSec * 2.2 + wNpc.x) * 0.25;
          const distToPlayer = Math.hypot(wNpc.x - state.player.x, wNpc.y - state.player.y);
          entry.tag.visible = distToPlayer < 320;
        }
        for (const [id, entry] of this.workplaceNpcRigs) {
          if (!seenWp.has(id)) {
            this.dynamicGroup.remove(entry.rig.group);
            this.workplaceNpcRigs.delete(id);
          }
        }
      }

      // Update Farm Animals (skip distant leg animation beyond 1100 units)
      if (state.farmAnimals) {
        const seenAnimals = this._seenAnimalIds;
        seenAnimals.clear();
        for (const animal of state.farmAnimals) {
          seenAnimals.add(animal.id);
          let rig = this.animalRigs.get(animal.id);
          if (!rig) {
            rig = createFarmAnimalRig(animal.species);
            this.animalRigs.set(animal.id, rig);
            this.dynamicGroup.add(rig.group);
          }
          const ay = getTerrainHeight(animal.x, animal.y);
          rig.group.position.set(animal.x, ay, animal.y);
          const adx = animal.x - state.player.x;
          const ady = animal.y - state.player.y;
          if (adx * adx + ady * ady > 1100 * 1100) continue;
          rig.group.rotation.y = -animal.angle;
          const stride = Math.sin(animal.walkPhase) * 0.35;
          rig.legs.forEach((l, idx) => {
            l.rotation.z = idx % 2 === 0 ? stride : -stride;
          });
        }
        for (const [id, rig] of this.animalRigs) {
          if (!seenAnimals.has(id)) {
            this.dynamicGroup.remove(rig.group);
            this.animalRigs.delete(id);
          }
        }
      }

      // Update Remote Multiplayer Players with Billboarded Overhead Nameplates
      const seenRemoteIds = this._seenRemoteIds;
      seenRemoteIds.clear();
      for (const m of state.remoteMembers) {
        seenRemoteIds.add(m.uid);
        let entry = this.remoteRigs.get(m.uid);
        const roleDef = getRoleById(m.role);
        const safeName = (m.displayName || '').trim() || 'Oyuncu';
        if (!entry || entry.role !== m.role || entry.displayName !== safeName) {
          if (entry) this.dynamicGroup.remove(entry.rig.group);
          const rig = createHumanRig(roleDef.appearance);
          const labelSprite = createNameplateSprite(safeName, roleDef.profession, roleDef.accentHex);
          labelSprite.scale.set(30, 8.8, 1);
          rig.group.add(labelSprite);
          entry = { rig, labelSprite, displayName: safeName, role: m.role };
          this.remoteRigs.set(m.uid, entry);
          this.dynamicGroup.add(rig.group);
        }
        const ry = getTerrainHeight(m.renderX, m.renderY) + (m.renderZ ?? m.z ?? 0);
        entry.rig.group.position.set(m.renderX, ry, m.renderY);
        entry.rig.group.rotation.y = -m.angle;
        entry.labelSprite.position.set(0, m.inVehicle ? 39 : 29, 0);
        const dist = Math.hypot(m.renderX - state.player.x, m.renderY - state.player.y);
        entry.labelSprite.visible = dist < 2400;
        const rSwing =
          m.animState === 'walk' || m.animState === 'run'
            ? Math.sin(state.timeSec * (m.animState === 'run' ? 11 : 7)) * 0.52
            : 0;
        entry.rig.leftLeg.rotation.z = rSwing;
        entry.rig.rightLeg.rotation.z = -rSwing;
        entry.rig.leftArm.rotation.z = -rSwing * 0.65;
        entry.rig.rightArm.rotation.z = rSwing * 0.65;
      }
      for (const [id, entry] of this.remoteRigs) {
        if (!seenRemoteIds.has(id)) {
          this.dynamicGroup.remove(entry.rig.group);
          this.remoteRigs.delete(id);
        }
      }

      // Update Local Player & Weapon Visual (skip redundant child traversal when unchanged)
      const playerGroundY = getTerrainHeight(state.player.x, state.player.y);
      this.playerRig.group.visible = !state.player.inVehicle;
      const activeWep = state.player.selectedWeapon ?? 'yumruk';
      const muzzleOn = (state.player.muzzleFlashTimer ?? 0) > 0;
      const wepKey = `${activeWep}|${muzzleOn ? 1 : 0}|${this.playerRoleId}`;
      if (wepKey !== this.lastWeaponKey) {
        this.lastWeaponKey = wepKey;
        setCharacterWeaponVisual(this.playerRig, activeWep, muzzleOn ? 0.08 : 0);
      }

      if (!state.player.inVehicle) {
        const jumpLift = Math.max(0, state.player.z || 0);
        this.playerRig.group.position.set(state.player.x, playerGroundY + jumpLift, state.player.y);
        this.playerRig.group.rotation.y = -state.player.angle;

        if (jumpLift > 1.2 || state.player.isJumping) {
          this.playerRig.leftLeg.rotation.z = -0.4;
          this.playerRig.rightLeg.rotation.z = 0.45;
          this.playerRig.leftArm.rotation.z = 0.65;
          this.playerRig.rightArm.rotation.z = 0.65;
          this.playerRig.bodyRoot.position.y = Math.min(1.6, jumpLift * 0.04);
        } else {
          const swing = Math.sin(state.player.walkPhase) * (state.player.speed > 130 ? 0.72 : 0.58);
          this.playerRig.leftLeg.rotation.z = swing;
          this.playerRig.rightLeg.rotation.z = -swing;
          this.playerRig.leftArm.rotation.z = -swing * 0.75;

          if (state.player.attackTimer > 0) {
            this.playerRig.rightArm.rotation.z = activeWep === 'sopa' || activeWep === 'yumruk' ? 1.55 : 1.48;
          } else if (activeWep !== 'yumruk' && activeWep !== 'sopa') {
            this.playerRig.rightArm.rotation.z = 1.15;
          } else {
            this.playerRig.rightArm.rotation.z = swing * 0.75;
          }
          this.playerRig.bodyRoot.position.y =
            state.player.speed < 5
              ? Math.sin(state.timeSec * 2.5) * 0.25
              : Math.abs(Math.sin(state.player.walkPhase)) *
                (state.player.speed > 130 ? 1.45 : 0.85);
        }
        this.playerRig.group.rotation.z = state.player.hitTimer > 0 ? -0.22 : 0;
      }

      // Update Pooled Bullet Tracers
      const tracers = state.tracers ?? [];
      for (let i = 0; i < this.tracerPool.length; i++) {
        const mesh = this.tracerPool[i];
        const tr = tracers[i];
        if (!tr) {
          mesh.visible = false;
          continue;
        }
        mesh.visible = true;
        _tempVec.set(tr.x1, tr.z1, tr.y1);
        _tempVec2.set(tr.x2, tr.z2, tr.y2);
        const len = Math.max(1, _tempVec.distanceTo(_tempVec2));
        mesh.position.lerpVectors(_tempVec, _tempVec2, 0.5);
        mesh.scale.set(1, len, 1);
        _tempVec2.sub(_tempVec).normalize();
        _quat.setFromUnitVectors(_upVec, _tempVec2);
        mesh.quaternion.copy(_quat);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.color.set(tr.color);
        mat.opacity = Math.max(0.1, tr.life / Math.max(0.01, tr.maxLife));
      }

      // Update Pooled Spark/Dust/Explosion Particles
      const particles = state.particles ?? [];
      for (let i = 0; i < this.particlePool.length; i++) {
        const mesh = this.particlePool[i];
        const pt = particles[i];
        if (!pt) {
          mesh.visible = false;
          continue;
        }
        mesh.visible = true;
        mesh.position.set(pt.x, pt.z, pt.y);
        const lifeRatio = Math.max(0.1, pt.life / Math.max(0.01, pt.maxLife));
        mesh.scale.setScalar(pt.size * (0.6 + (1 - lifeRatio) * 0.8));
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.color.set(pt.color);
        mat.opacity = lifeRatio * 0.85;
      }

      // Mission Beacon
      if (state.activeMissionStep) {
        const my = getTerrainHeight(state.activeMissionStep.targetX, state.activeMissionStep.targetY);
        this.missionBeacon.visible = true;
        this.missionBeacon.position.set(
          state.activeMissionStep.targetX,
          my,
          state.activeMissionStep.targetY
        );
        this.missionBeacon.rotation.y = 0;
      } else {
        this.missionBeacon.visible = false;
      }

      // Independent Touch Orbit Camera + Dynamic Speed FOV (San Andreas speed feel)
      const targetFov = state.player.inVehicle
        ? 56 + Math.min(14, Math.abs(state.player.speed) * 0.022)
        : 55;
      if (Math.abs(this.camera.fov - targetFov) > 0.25) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
      }

      const inTrain = Boolean(state.train?.occupiedByPlayer);
      const dist = inTrain ? 155 : playerIsAircraft ? 138 : state.player.inVehicle ? 86 : 64;
      const targetY =
        (playerIsAircraft ? state.player.z : inTrain ? (state.train?.z ?? 0) + 18 : playerGroundY + (state.player.z || 0)) +
        (state.player.inVehicle ? 11 : 14);
      const horizDist = dist * Math.cos(state.cameraPitch);
      const camY = targetY + dist * Math.sin(state.cameraPitch);

      const shakeX =
        state.cameraShake > 0.015
          ? Math.sin(state.timeSec * 16) * state.cameraShake * 0.45
          : 0;
      const shakeY =
        state.cameraShake > 0.015
          ? Math.cos(state.timeSec * 13) * state.cameraShake * 0.3
          : 0;

      const desiredCamX = state.player.x - Math.cos(state.cameraYaw) * horizDist + shakeX;
      const desiredCamZ = state.player.y - Math.sin(state.cameraYaw) * horizDist;

      // Sample intermediate terrain heights along camera-to-player ray so hills/dağ/kaya NEVER block/hide the vehicle
      let maxRayGround = getTerrainHeight(desiredCamX, desiredCamZ);
      for (let i = 1; i <= 4; i++) {
        const t = i * 0.2;
        const sx = state.player.x + (desiredCamX - state.player.x) * t;
        const sz = state.player.y + (desiredCamZ - state.player.y) * t;
        const sh = getTerrainHeight(sx, sz);
        if (sh > maxRayGround) maxRayGround = sh;
      }
      const safeCamY = Math.max(maxRayGround + 16, camY + shakeY);

      _camTarget.set(desiredCamX, safeCamY, desiredCamZ);
      _lookTarget.set(state.player.x, targetY, state.player.y);

      const damp = 1 - Math.exp(-12 * dt);
      this.camera.position.lerp(_camTarget, damp);
      this.camera.lookAt(_lookTarget);

      // Snap directional shadow camera target to 8-unit increments to eliminate shadow shimmering
      const snapX = Math.round(state.player.x / 8) * 8;
      const snapZ = Math.round(state.player.y / 8) * 8;
      const snapY = Math.round(playerGroundY / 4) * 4;
      this.keyLight.position.set(snapX + 280, snapY + 460, snapZ + 240);
      this.keyLight.target.position.set(snapX, snapY, snapZ);
    }

    // Scan periodically so newly spawned vehicles, NPCs and props receive the rim shader.
    if (++this.fresnelScanFrames % 30 === 0) this.applyFresnelRimLight();

    if (this.motionBlurPass) {
      const vehicleSpeed = state.player.inVehicle ? Math.abs(state.player.speed) : 0;
      // No trails at low speed; blend a restrained afterimage at higher vehicle speeds.
      const blurAmount = vehicleSpeed < 28 ? 0 : Math.min(0.88, 0.68 + (vehicleSpeed / 260) * 0.2);
      this.motionBlurPass.uniforms['damp'].value = blurAmount;
    }

    if (this.ssrComposer) this.ssrComposer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  private scheduleNextTick() {
    let lastTime = performance.now();

    const step = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.035, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // A lost WebGL context must not receive more draw calls. Wait for the browser
      // to restore it, then resume with freshly sized render targets.
      if (!this.contextLost) this.renderFrame(dt);

      if (this.isSoftwareGl || this.isMobileDevice) {
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          if (sync) gl.deleteSync(sync);
        }
        this.timerId = window.setTimeout(step, this.isMobileDevice ? 33 : 45);
      } else {
        this.rafId = window.requestAnimationFrame(step);
      }
    };

    if (this.isSoftwareGl) {
      this.timerId = window.setTimeout(step, 16);
    } else {
      this.rafId = window.requestAnimationFrame(step);
    }
  }

  public dispose() {
    this.disposed = true;
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    if (this.timerId) window.clearTimeout(this.timerId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m.dispose();
        }
      }
    });
    this.ssrPass?.dispose();
    this.motionBlurPass?.dispose();
    this.emissiveBloomPass?.dispose();
    this.ssrOutputPass?.dispose();
    this.ssrComposer?.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
