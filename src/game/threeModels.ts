import * as THREE from 'three';
import { getAircraftById, getVehicleById } from '../data/gameCatalog';
import type { CharacterAppearanceSpec, CityBuilding, WeaponId } from '../types/game';

export interface CharacterRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  weaponMeshes?: Record<WeaponId, THREE.Object3D>;
  muzzleFlash?: THREE.Mesh;
}

export interface VehicleRig {
  group: THREE.Group;
  chassisGroup: THREE.Group;
  isAircraft: boolean;
  isTwoWheeler?: boolean;
  riderGroup?: THREE.Group;
  doorPivot?: THREE.Group;
  wheels?: THREE.Mesh[];
  tailLights?: THREE.MeshBasicMaterial;
  sirenRed?: THREE.MeshBasicMaterial;
  sirenBlue?: THREE.MeshBasicMaterial;
  beaconAmber?: THREE.MeshBasicMaterial;
  smokeCloud?: THREE.Mesh;
  propeller?: THREE.Object3D;
  propellers?: THREE.Object3D[];
  afterburner?: THREE.Mesh;
  gearGroup?: THREE.Object3D;
  cargoMesh?: THREE.Object3D;
  armPivot?: THREE.Object3D;
  harvesterReel?: THREE.Object3D;
  mixerDrum?: THREE.Object3D;
  modAeroGroup1?: THREE.Object3D;
  modAeroGroup2?: THREE.Object3D;
}

export interface AnimalRig {
  group: THREE.Group;
  legs: THREE.Mesh[];
  head: THREE.Object3D;
}

export function createSignTexture(
  text: string,
  bgHex: string,
  fgHex: string,
  accentHex?: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    if (accentHex) {
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 102, 512, 26);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.font = 'bold 38px "Barlow Condensed", sans-serif';
    ctx.fillStyle = fgHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, accentHex ? 52 : 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNameplateSprite(
  displayName: string,
  subtitle: string,
  accentHex: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 384, 112);

    ctx.fillStyle = 'rgba(11, 16, 24, 0.84)';
    ctx.beginPath();
    ctx.roundRect(14, 10, 356, 86, 18);
    ctx.fill();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(14, 10, 356, 86, 18);
    ctx.stroke();

    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayName.slice(0, 20), 192, 40);

    ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = accentHex;
    ctx.fillText(subtitle.slice(0, 26), 192, 72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(24, 7.2, 1);
  sprite.position.set(0, 27.5, 0);
  sprite.renderOrder = 20;
  return sprite;
}

export function createHumanRig(
  spec: CharacterAppearanceSpec,
  isPolice = false
): CharacterRig {
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  bodyRoot.scale.set(spec.bodyWidthScale, spec.bodyHeightScale, spec.bodyWidthScale);
  group.add(bodyRoot);

  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skinHex, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isPolice ? '#0F172A' : spec.pantsHex,
    roughness: 0.82,
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.9 });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: isPolice ? '#0F172A' : spec.jacketHex,
    roughness: 0.62,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: isPolice ? '#38BDF8' : spec.shirtHex,
    roughness: 0.55,
  });

  // Articulated Left & Right Legs (hip pivot at y=8.2)
  const makeLeg = (zOffset: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(0, 8.2, zOffset);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.3, 4.4, 8), pantsMat);
    thigh.position.y = -2.1;
    thigh.castShadow = true;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.1, 3.8, 8), pantsMat);
    calf.position.y = -5.9;
    calf.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.5, 2.5), shoeMat);
    shoe.position.set(0.6, -7.6, 0);
    legPivot.add(thigh, calf, shoe);
    return legPivot;
  };

  const leftLeg = makeLeg(-2.05);
  const rightLeg = makeLeg(2.05);
  bodyRoot.add(leftLeg, rightLeg);

  // Pelvis & Sculpted Torso
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.1, 2.4, 10), pantsMat);
  pelvis.position.set(0, 8.8, 0);
  pelvis.scale.set(0.75, 1, 1.25);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.2, 7.6, 10), jacketMat);
  torso.position.set(0, 13.4, 0);
  torso.scale.set(0.74, 1, 1.28);
  torso.castShadow = true;

  // Front Shirt V / Vest Accent
  const shirtPanel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.2, 3.2), shirtMat);
  shirtPanel.position.set(2.35, 13.5, 0);

  // Belt
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.35, 1.0, 10),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 })
  );
  belt.position.set(0, 9.9, 0);
  belt.scale.set(0.76, 1, 1.26);

  bodyRoot.add(pelvis, torso, shirtPanel, belt);

  // Articulated Arms (shoulder pivot at y=16.5)
  const makeArm = (zOffset: number, withProp = false): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 16.4, zOffset);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(1.45, 8, 8), jacketMat);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.1, 3.8, 8), jacketMat);
    upper.position.y = -1.9;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 0.92, 3.4, 8), skinMat);
    forearm.position.y = -5.1;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(1.05, 8, 8), skinMat);
    hand.position.y = -7.0;
    armPivot.add(shoulder, upper, forearm, hand);

    if (withProp && spec.propKind) {
      const propMat = new THREE.MeshStandardMaterial({
        color:
          spec.propKind === 'wrench' || spec.propKind === 'chisel' || spec.propKind === 'pipe'
            ? 0x94a3b8
            : spec.propKind === 'wheat'
              ? 0xeab308
              : spec.propKind === 'book'
                ? 0x065f46
                : 0x78350f,
        metalness: 0.45,
        roughness: 0.5,
      });
      if (spec.propKind === 'book') {
        const book = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 0.6), propMat);
        book.position.set(1.2, -7.0, 0);
        armPivot.add(book);
      } else if (spec.propKind === 'bucket') {
        const bucket = new THREE.Mesh(
          new THREE.CylinderGeometry(1.3, 1.0, 2.2, 8),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6 })
        );
        bucket.position.set(0.6, -8.2, 0);
        armPivot.add(bucket);
      } else if (spec.propKind !== 'helmet') {
        const tool = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 0.7), propMat);
        tool.position.set(1.8, -7.2, 0);
        armPivot.add(tool);
      }
    }
    return armPivot;
  };

  const leftArm = makeArm(-5.15, false);
  const rightArm = makeArm(5.15, true);

  // Attach weapon models to rightArm hand pivot so switching weapons updates immediately
  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(1.2, -6.9, 0.2);

  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.28 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.78, roughness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 });

  const wFist = new THREE.Group();
  const wBat = new THREE.Group();
  const batBody = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.32, 8.2, 8), woodMat);
  batBody.rotation.z = -Math.PI * 0.48;
  batBody.position.set(3.8, 0.4, 0);
  wBat.add(batBody);

  const wPistol = new THREE.Group();
  const pGrip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.7), darkMetal);
  pGrip.position.set(0.3, -0.5, 0);
  const pSlide = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 0.75), gunMetal);
  pSlide.position.set(1.4, 0.45, 0);
  wPistol.add(pGrip, pSlide);

  const wShotgun = new THREE.Group();
  const sStock = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.3, 0.8), woodMat);
  sStock.position.set(0.2, 0.1, 0);
  const sBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 6.8, 8), gunMetal);
  sBarrel.rotation.z = Math.PI * 0.5;
  sBarrel.position.set(4.1, 0.65, 0);
  const sPump = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 0.9), woodMat);
  sPump.position.set(3.8, 0.15, 0);
  wShotgun.add(sStock, sBarrel, sPump);

  const wSmg = new THREE.Group();
  const smgBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 0.85), darkMetal);
  smgBody.position.set(1.6, 0.3, 0);
  const smgMag = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 0.65), gunMetal);
  smgMag.position.set(2.0, -1.0, 0);
  const smgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.5, 8), gunMetal);
  smgBarrel.rotation.z = Math.PI * 0.5;
  smgBarrel.position.set(4.4, 0.45, 0);
  wSmg.add(smgBody, smgMag, smgBarrel);

  const wSniper = new THREE.Group();
  const snStock = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.3, 0.85), darkMetal);
  snStock.position.set(0.6, 0.1, 0);
  const snBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 9.2, 8), gunMetal);
  snBarrel.rotation.z = Math.PI * 0.5;
  snBarrel.position.set(5.4, 0.55, 0);
  const snScope = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.8, 8), gunMetal);
  snScope.rotation.z = Math.PI * 0.5;
  snScope.position.set(2.3, 1.25, 0);
  wSniper.add(snStock, snBarrel, snScope);

  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  muzzleFlash.position.set(6.5, 0.5, 0);
  muzzleFlash.visible = false;

  const weaponMeshes: Record<WeaponId, THREE.Object3D> = {
    yumruk: wFist,
    sopa: wBat,
    tabanca: wPistol,
    pompali: wShotgun,
    otomatik: wSmg,
    keskin: wSniper,
  };
  Object.values(weaponMeshes).forEach((m) => {
    m.visible = false;
    weaponAnchor.add(m);
  });
  weaponAnchor.add(muzzleFlash);
  rightArm.add(weaponAnchor);

  bodyRoot.add(leftArm, rightArm);

  // Neck + Sculpted Head Facing +X
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 2.0, 8), skinMat);
  neck.position.set(0, 17.8, 0);
  bodyRoot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 20.5, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(2.9, 14, 12), skinMat);
  cranium.scale.set(1.04, 1.12, 0.96);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.62, 6, 6);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.2, 0, -2.78);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.position.set(-0.2, 0, 2.78);
  headGroup.add(earL, earR);

  // Eyes, Brows & Nose facing +X
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  for (const ez of [-0.95, 0.95]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 6), scleraMat);
    eye.position.set(2.62, 0.45, ez);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), pupilMat);
    pupil.position.set(2.92, 0.45, ez);
    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.25, 0.95),
      new THREE.MeshStandardMaterial({ color: spec.hairHex })
    );
    brow.position.set(2.75, 1.05, ez);
    headGroup.add(eye, pupil, brow);
  }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.65), skinMat);
  nose.position.set(2.95, -0.15, 0);
  headGroup.add(nose);

  // Facial Hair
  const hairMat = new THREE.MeshStandardMaterial({ color: spec.hairHex, roughness: 0.82 });
  if (spec.mustache) {
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 1.75), hairMat);
    stache.position.set(2.85, -0.82, 0);
    headGroup.add(stache);
  }
  if (spec.beard) {
    const beardMesh = new THREE.Mesh(new THREE.SphereGeometry(2.35, 10, 8), hairMat);
    beardMesh.scale.set(0.85, 0.72, 0.88);
    beardMesh.position.set(0.75, -1.55, 0);
    headGroup.add(beardMesh);
  }

  // Distinct Hairstyles (CRITICAL: Muammer = bald on top with hair on sides!)
  if (isPolice) {
    const capDome = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 3.05, 1.9, 12), hairMat);
    capDome.position.set(0, 1.9, 0);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.35, 4.6),
      new THREE.MeshStandardMaterial({ color: 0x090d14 })
    );
    visor.position.set(2.2, 1.15, 0);
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.9, 0.9),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    badge.position.set(2.95, 2.0, 0);
    headGroup.add(capDome, visor, badge);
  } else if (spec.hairStyle === 'bald_sides') {
    // Smooth bald scalp exposed on top; unmistakable hair band around left, right & back sides!
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 0.9), hairMat);
    sideL.position.set(-0.35, 0.55, -2.55);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 0.9), hairMat);
    sideR.position.set(-0.35, 0.55, 2.55);
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 4.9), hairMat);
    backHair.position.set(-2.45, 0.45, 0);
    headGroup.add(sideL, sideR, backHair);
  } else if (spec.hairStyle === 'takke') {
    const takkeMat = new THREE.MeshStandardMaterial({
      color: spec.hatHex || '#F8FAFC',
      roughness: 0.72,
    });
    const takke = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.8, 1.75, 14), takkeMat);
    takke.position.set(-0.1, 2.15, 0);
    headGroup.add(takke);
  } else if (spec.hairStyle === 'hardhat') {
    const hatMat = new THREE.MeshStandardMaterial({
      color: spec.hatHex || '#F97316',
      roughness: 0.35,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hatMat
    );
    dome.position.set(0, 1.25, 0);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.45, 0.35, 14), hatMat);
    brim.position.set(0.4, 1.25, 0);
    headGroup.add(dome, brim);
  } else if (spec.hairStyle === 'cap' || spec.hairStyle === 'flatcap') {
    const hatMat = new THREE.MeshStandardMaterial({
      color: spec.hatHex || '#B45309',
      roughness: 0.65,
    });
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(3.05, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hatMat
    );
    crown.position.set(-0.1, 1.2, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 4.4), hatMat);
    visor.position.set(2.3, 1.2, 0);
    headGroup.add(crown, visor);
  } else if (spec.hairStyle === 'slick') {
    const topHair = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.75, 4.9), hairMat);
    topHair.position.set(-0.2, 2.25, 0);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.85, 3.8), hairMat);
    crest.position.set(0.3, 3.0, 0);
    headGroup.add(topHair, crest);
  } else {
    const topHair = new THREE.Mesh(
      new THREE.SphereGeometry(3.02, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hairMat
    );
    topHair.position.set(-0.1, 0.9, 0);
    headGroup.add(topHair);
  }

  bodyRoot.add(headGroup);

  return {
    group,
    bodyRoot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    weaponMeshes,
    muzzleFlash,
  };
}

export function setCharacterWeaponVisual(
  rig: CharacterRig,
  weaponId: WeaponId,
  muzzleFlashTimer = 0
) {
  if (!rig.weaponMeshes) return;
  (Object.keys(rig.weaponMeshes) as WeaponId[]).forEach((wid) => {
    rig.weaponMeshes![wid].visible = wid === weaponId;
  });
  if (rig.muzzleFlash) {
    rig.muzzleFlash.visible = muzzleFlashTimer > 0 && weaponId !== 'yumruk' && weaponId !== 'sopa';
    if (rig.muzzleFlash.visible) {
      const tipX = weaponId === 'keskin' ? 9.8 : weaponId === 'pompali' ? 7.6 : weaponId === 'otomatik' ? 6.0 : 3.6;
      rig.muzzleFlash.position.x = tipX;
      rig.muzzleFlash.scale.setScalar(0.85 + Math.random() * 0.65);
    }
  }
}

export function createDetailedVehicleRig(
  type: string,
  overrideColor?: string,
  isPoliceFlag = false
): VehicleRig {
  const def = getVehicleById(type);
  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  const primaryColor = overrideColor || def.colorPrimary;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.28,
    metalness: 0.52,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.2,
    metalness: 0.72,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.35,
    metalness: 0.8,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });

  // 1. MOTORCYCLES (motor, bmw_s1000rr, yamaha_r7, yamaha_r6) & BICYCLE (bisiklet)
  const isSuperbike = type === 'bmw_s1000rr' || type === 'yamaha_r7' || type === 'yamaha_r6';
  if (type === 'motor' || type === 'bisiklet' || isSuperbike) {
    const isBike = type === 'bisiklet';
    const wheels: THREE.Mesh[] = [];
    const wRadius = isBike ? 4.3 : isSuperbike ? 4.3 : 4.0;
    const fTube = isBike ? 0.65 : isSuperbike ? 1.25 : 1.35;
    const rTube = isBike ? 0.65 : isSuperbike ? 1.85 : 1.35;
    const frontWheelGeo = new THREE.TorusGeometry(wRadius, fTube, 10, 18);
    const rearWheelGeo = new THREE.TorusGeometry(wRadius, rTube, 10, 18);
    const discGeo = new THREE.CylinderGeometry(wRadius * 0.62, wRadius * 0.62, 0.35, 14);
    discGeo.rotateX(Math.PI * 0.5);

    const wFront = new THREE.Mesh(frontWheelGeo, tireMat);
    wFront.position.set(isBike ? 8.5 : isSuperbike ? 10.2 : 9.2, wRadius + 0.5, 0);
    wFront.add(new THREE.Mesh(discGeo, rimMat));
    wFront.castShadow = true;

    const wRear = new THREE.Mesh(rearWheelGeo, tireMat);
    wRear.position.set(isBike ? -8.5 : isSuperbike ? -10.2 : -9.2, wRadius + 0.5, 0);
    wRear.add(new THREE.Mesh(discGeo, rimMat));
    wRear.castShadow = true;
    group.add(wFront, wRear);
    wheels.push(wFront, wRear);

    if (isSuperbike) {
      // Sculpted sportbike chassis, swingarm & full side fairings
      const swingarm = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.8, 3.6), metalMat);
      swingarm.position.set(-5.8, wRadius + 1.0, 0);
      const bellyPan = new THREE.Mesh(new THREE.BoxGeometry(15.5, 3.4, 5.2), darkMat);
      bellyPan.position.set(0.5, wRadius + 1.8, 0);
      const sideFairingL = new THREE.Mesh(new THREE.BoxGeometry(13.5, 5.2, 1.2), bodyMat);
      sideFairingL.position.set(3.2, wRadius + 4.4, -3.1);
      sideFairingL.rotation.z = 0.08;
      const sideFairingR = new THREE.Mesh(new THREE.BoxGeometry(13.5, 5.2, 1.2), bodyMat);
      sideFairingR.position.set(3.2, wRadius + 4.4, 3.1);
      sideFairingR.rotation.z = 0.08;
      chassisGroup.add(swingarm, bellyPan, sideFairingL, sideFairingR);

      // Brand-specific color accents (BMW M Motorsport red/blue stripe, Yamaha sharp blue/dark trim)
      const accentHex = type === 'bmw_s1000rr' ? 0xe11d48 : type === 'yamaha_r7' ? 0x38bdf8 : 0xfacc15;
      const accentStripeL = new THREE.Mesh(
        new THREE.BoxGeometry(11.5, 0.9, 0.35),
        new THREE.MeshBasicMaterial({ color: accentHex })
      );
      accentStripeL.position.set(3.0, wRadius + 5.2, -3.8);
      const accentStripeR = accentStripeL.clone();
      accentStripeR.position.z = 3.8;
      chassisGroup.add(accentStripeL, accentStripeR);

      // Muscular fuel tank & nose cowl
      const tank = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.8, 5.8), bodyMat);
      tank.position.set(1.6, wRadius + 6.9, 0);
      const noseCowl = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.2, 5.6), bodyMat);
      noseCowl.position.set(8.6, wRadius + 7.2, 0);
      noseCowl.rotation.z = -0.26;

      // Tinted racing bubble windscreen
      const windscreen = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.8, 4.2),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.85, transparent: true, opacity: 0.82 })
      );
      windscreen.position.set(7.2, wRadius + 10.1, 0);
      windscreen.rotation.z = -0.58;

      // Aggressive high-swept racing tail & rider saddle
      const seat = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.3, 4.2), darkMat);
      seat.position.set(-4.2, wRadius + 6.4, 0);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 3.8), bodyMat);
      tail.position.set(-8.6, wRadius + 8.1, 0);
      tail.rotation.z = 0.28;

      // Clip-on handlebars & upside-down golden forks
      const forkMat = new THREE.MeshStandardMaterial({ color: type === 'bmw_s1000rr' ? 0xd4af37 : 0x334155, metalness: 0.85, roughness: 0.25 });
      for (const fz of [-1.8, 1.8]) {
        const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 10.2, 8), forkMat);
        fork.position.set(8.2, wRadius + 5.0, fz);
        fork.rotation.z = 0.32;
        chassisGroup.add(fork);
      }
      const handle = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 9.6), darkMat);
      handle.position.set(5.4, wRadius + 8.8, 0);

      // Angled Titanium Racing Exhaust Canister
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 8.8, 10), rimMat);
      exhaust.position.set(-5.8, wRadius + 2.8, 3.5);
      exhaust.rotation.z = Math.PI * 0.5 - 0.32;

      chassisGroup.add(tank, noseCowl, windscreen, seat, tail, handle, exhaust);

      // Twin angular LED headlights
      const headMat = new THREE.MeshBasicMaterial({ color: type === 'bmw_s1000rr' ? 0xe0f2fe : 0xfef08a });
      for (const hz of [-1.5, 1.5]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.15, 1.75), headMat);
        hl.position.set(11.6, wRadius + 7.1, hz);
        chassisGroup.add(hl);
      }
      const tailLights = new THREE.MeshBasicMaterial({ color: 0xff2222 });
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 2.8), tailLights);
      tl.position.set(-12.2, wRadius + 9.0, 0);
      chassisGroup.add(tl);

      // Toggleable Pink Yemeksepeti Delivery Thermal Box
      const cargoMesh = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 6.8, 6.8),
        new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.42 })
      );
      cargoMesh.position.set(-8.6, wRadius + 12.2, 0);
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(7.4, 1.4, 7.0),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      cargoMesh.add(band);
      cargoMesh.castShadow = true;
      cargoMesh.visible = false;
      chassisGroup.add(cargoMesh);

      // Tucked Racing Rider Figure
      const riderGroup = new THREE.Group();
      const riderSuitColor = type === 'bmw_s1000rr' ? 0x0f172a : type === 'yamaha_r7' ? 0x1e3a8a : 0x18181b;
      const riderJacket = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 7.2, 5.4),
        new THREE.MeshStandardMaterial({ color: riderSuitColor, roughness: 0.45 })
      );
      riderJacket.position.set(-1.4, wRadius + 10.1, 0);
      riderJacket.rotation.z = -0.52;
      const riderHelmet = new THREE.Mesh(
        new THREE.SphereGeometry(2.45, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.35 })
      );
      riderHelmet.position.set(1.2, wRadius + 13.9, 0);
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.1, 3.0),
        new THREE.MeshBasicMaterial({ color: 0x020617 })
      );
      visor.position.set(2.9, wRadius + 14.0, 0);
      riderGroup.add(riderJacket, riderHelmet, visor);
      riderGroup.visible = false;
      chassisGroup.add(riderGroup);

      return {
        group,
        chassisGroup,
        isAircraft: false,
        isTwoWheeler: true,
        riderGroup,
        wheels,
        tailLights,
        cargoMesh,
      };
    }

    // Classic motorcycle / bicycle
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(isBike ? 15 : 16, isBike ? 1.4 : 4.2, isBike ? 1.2 : 4.2),
      bodyMat
    );
    frame.position.set(0, wRadius + 2.8, 0);
    chassisGroup.add(frame);

    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(isBike ? 5.2 : 7.5, isBike ? 1.2 : 3.2, isBike ? 2.2 : 4.6),
      isBike ? darkMat : bodyMat
    );
    tank.position.set(2.5, wRadius + 5.2, 0);
    chassisGroup.add(tank);

    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 9.5, 6), metalMat);
    fork.position.set(isBike ? 7.2 : 7.6, wRadius + 4.8, 0);
    fork.rotation.z = 0.28;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 8.8), metalMat);
    handle.position.set(isBike ? 5.8 : 6.1, wRadius + 9.2, 0);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(isBike ? 3.8 : 6.5, 1.4, isBike ? 2.4 : 3.8), darkMat);
    seat.position.set(-3.4, wRadius + 5.5, 0);
    chassisGroup.add(fork, handle, seat);

    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const hl = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 8), headMat);
    hl.position.set(isBike ? 8.2 : 9.4, wRadius + 7.2, 0);
    const tailLights = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 2.2), tailLights);
    tl.position.set(isBike ? -9.5 : -10.5, wRadius + 5.5, 0);
    chassisGroup.add(hl, tl);

    const riderGroup = new THREE.Group();
    const riderJacket = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 7.0, 5.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    riderJacket.position.set(-2.0, wRadius + 9.6, 0);
    riderJacket.rotation.z = -0.25;
    const riderHead = new THREE.Mesh(
      new THREE.SphereGeometry(2.3, 10, 10),
      new THREE.MeshStandardMaterial({
        color: isBike ? 0xe0ac8b : 0x111827,
        roughness: 0.35,
      })
    );
    riderHead.position.set(-0.6, wRadius + 14.5, 0);
    riderGroup.add(riderJacket, riderHead);
    riderGroup.visible = false;
    chassisGroup.add(riderGroup);

    return {
      group,
      chassisGroup,
      isAircraft: false,
      isTwoWheeler: true,
      riderGroup,
      wheels,
      tailLights,
    };
  }

  // 2. WAREHOUSE FORKLIFT (forklift)
  if (type === 'forklift') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(22, 8.5, 16), bodyMat);
    body.position.set(-2, 6.8, 0);
    body.castShadow = true;
    chassisGroup.add(body);

    const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(7, 9.5, 15.8), darkMat);
    counterWeight.position.set(-10.5, 7.2, 0);
    chassisGroup.add(counterWeight);

    // Overhead ROPS Safety Cage
    for (const [px, pz] of [
      [4, -6.5],
      [4, 6.5],
      [-9, -6.5],
      [-9, 6.5],
    ]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(1.1, 11, 1.1), darkMat);
      post.position.set(px, 16, pz);
      chassisGroup.add(post);
    }
    const cageRoof = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.0, 14.2), darkMat);
    cageRoof.position.set(-2.5, 21.5, 0);
    chassisGroup.add(cageRoof);

    // Front Lift Mast & Steel Forks
    for (const mz of [-4.5, 4.5]) {
      const mast = new THREE.Mesh(new THREE.BoxGeometry(1.8, 22, 1.8), darkMat);
      mast.position.set(10.5, 12.5, mz);
      const forkBlade = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.9, 2.0), metalMat);
      forkBlade.position.set(16.5, 2.2, mz);
      chassisGroup.add(mast, forkBlade);
    }

    const wheels: THREE.Mesh[] = [];
    const wGeo = new THREE.CylinderGeometry(3.2, 3.2, 2.6, 12);
    wGeo.rotateX(Math.PI * 0.5);
    for (const [wx, wz] of [
      [7, 8],
      [7, -8],
      [-9, 7.5],
      [-9, -7.5],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 3.2, wz);
      group.add(w);
      wheels.push(w);
    }
    const beaconAmber = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.8, 8), beaconAmber);
    beacon.position.set(-2.5, 22.8, 0);
    chassisGroup.add(beacon);

    return {
      group,
      chassisGroup,
      isAircraft: false,
      wheels,
      beaconAmber,
    };
  }

  // 2B. FARM TRACTORS (traktor, nh_60_66s, mf_6s, mf_5s, nh_t110, nh_t55)
  const isTractorType =
    type === 'traktor' ||
    type === 'nh_60_66s' ||
    type === 'mf_6s' ||
    type === 'mf_5s' ||
    type === 'nh_t110' ||
    type === 'nh_t55';
  if (isTractorType) {
    const isModernCab = type === 'mf_6s' || type === 'mf_5s' || type === 'nh_t110';
    const isCompact = type === 'nh_t55';
    const isMF = type === 'mf_6s' || type === 'mf_5s';
    const isNH60 = type === 'nh_60_66s';
    const hoodScale = isCompact ? 0.86 : isModernCab ? 1.12 : 1.0;
    const stripeHex = isMF ? 0xe2e8f0 : isNH60 ? 0xf8fafc : 0x0f172a;
    const rimHex = isMF ? 0xd1d5db : type === 'traktor' ? 0xe5e7eb : 0xf8fafc;

    const engineHood = new THREE.Mesh(
      new THREE.BoxGeometry(19 * hoodScale, isModernCab ? 9.6 : 8.5, isCompact ? 10.2 : 11.8),
      bodyMat
    );
    engineHood.position.set(6.5 * hoodScale, isCompact ? 9.4 : 10.8, 0);
    if (type === 'mf_5s') {
      engineHood.rotation.z = -0.14; // Iconic steep-visibility sloped MF 5S nose
    } else if (isModernCab) {
      engineHood.rotation.z = -0.05;
    }
    engineHood.castShadow = true;
    chassisGroup.add(engineHood);

    // Branded side hood stripe
    const hoodStripe = new THREE.Mesh(
      new THREE.BoxGeometry(15.5 * hoodScale, 1.4, (isCompact ? 10.6 : 12.2)),
      new THREE.MeshBasicMaterial({ color: stripeHex })
    );
    hoodStripe.position.set(6.5 * hoodScale, isModernCab ? 12.2 : 11.4, 0);
    chassisGroup.add(hoodStripe);

    const chassisBase = new THREE.Mesh(
      new THREE.BoxGeometry(28 * hoodScale, 4.5, 13 * (isCompact ? 0.9 : 1)),
      darkMat
    );
    chassisBase.position.set(0, 6.2, 0);
    chassisGroup.add(chassisBase);

    // Front Cast-Iron Counterweight Block
    const weightBlock = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 4.4, 9.6),
      darkMat
    );
    weightBlock.position.set(17.6 * hoodScale, 7.6, 0);
    chassisGroup.add(weightBlock);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.6, 9.2), metalMat);
    grille.position.set(16.1 * hoodScale, 10.4, 0);
    chassisGroup.add(grille);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, isModernCab ? 12.5 : 9.8, 8), darkMat);
    exhaust.position.set(9.2 * hoodScale, isModernCab ? 20.5 : 18, 4.8);
    chassisGroup.add(exhaust);

    // Glazed Modern Cabin (MF 6S, MF 5S, NH T110) OR Classic ROPS + Canopy (NH 60-66S, T55, traktor)
    const cabGlassMat = new THREE.MeshStandardMaterial({
      color: 0x0b1628,
      roughness: 0.14,
      metalness: 0.8,
      transparent: true,
      opacity: 0.78,
    });
    if (isModernCab) {
      const glassCab = new THREE.Mesh(new THREE.BoxGeometry(13.2, 11.5, 13.8), cabGlassMat);
      glassCab.position.set(-5.8, 17.0, 0);
      glassCab.castShadow = true;
      chassisGroup.add(glassCab);
    }
    for (const [px, pz] of [
      [0.2, -6.4],
      [0.2, 6.4],
      [-11.6, -6.4],
      [-11.6, 6.4],
    ]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(1.0, 13.0, 1.0), darkMat);
      post.position.set(px, 15.8, pz);
      chassisGroup.add(post);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.7, 15.4), isMF ? bodyMat : new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
    roof.position.set(-5.7, 23.0, 0);
    roof.castShadow = true;
    chassisGroup.add(roof);

    // Sculpted Rear Wheel Fenders
    for (const fz of [-9.4, 9.4]) {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(14.2, 2.4, 5.2), bodyMat);
      fender.position.set(-6.5, 14.4, fz);
      chassisGroup.add(fender);
    }

    // Rear 3-Point Hitch & Soil Tiller Bar
    const hitch = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.6, 4.2), metalMat);
    hitch.position.set(-15.5, 4.5, 0);
    const tillerBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 17.5), darkMat);
    tillerBar.position.set(-18.5, 3.8, 0);
    chassisGroup.add(hitch, tillerBar);

    // Soil Cargo Mound (visible when loaded with farm soil)
    const cargoMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(4.4, 0),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.96 })
    );
    cargoMesh.scale.set(0.95, 0.6, 1.85);
    cargoMesh.position.set(-18.5, 6.2, 0);
    cargoMesh.visible = false;
    chassisGroup.add(cargoMesh);

    const wheels: THREE.Mesh[] = [];
    const bigR = isCompact ? 6.2 : isModernCab ? 8.2 : 7.4;
    const smallR = isCompact ? 3.8 : isModernCab ? 4.9 : 4.3;
    const bigGeo = new THREE.CylinderGeometry(bigR, bigR, isModernCab ? 5.2 : 4.5, 16);
    bigGeo.rotateX(Math.PI * 0.5);
    const bigRim = new THREE.CylinderGeometry(bigR * 0.52, bigR * 0.52, (isModernCab ? 5.5 : 4.8), 10);
    bigRim.rotateX(Math.PI * 0.5);
    const smallGeo = new THREE.CylinderGeometry(smallR, smallR, 3.1, 14);
    smallGeo.rotateX(Math.PI * 0.5);
    const smallRim = new THREE.CylinderGeometry(smallR * 0.52, smallR * 0.52, 3.3, 10);
    smallRim.rotateX(Math.PI * 0.5);
    const rimMatTr = new THREE.MeshStandardMaterial({ color: rimHex, metalness: 0.55, roughness: 0.35 });

    for (const wz of [-9.4, 9.4]) {
      const rw = new THREE.Mesh(bigGeo, tireMat);
      rw.position.set(-6.5, bigR, wz);
      rw.add(new THREE.Mesh(bigRim, rimMatTr));
      rw.castShadow = true;
      group.add(rw);
      wheels.push(rw);
    }
    for (const wz of [-7.8, 7.8]) {
      const fw = new THREE.Mesh(smallGeo, tireMat);
      fw.position.set(11.4 * hoodScale, smallR, wz);
      fw.add(new THREE.Mesh(smallRim, rimMatTr));
      fw.castShadow = true;
      group.add(fw);
      wheels.push(fw);
    }

    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tailLights = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
    for (const pz of [-4.0, 4.0]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 2.2), headMat);
      hl.position.set(16.1 * hoodScale, 11.8, pz);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.5, 1.8), tailLights);
      tl.position.set(-14.2, 9.0, pz);
      chassisGroup.add(hl, tl);
    }
    const beaconAmber = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 2.0, 8), beaconAmber);
    beacon.position.set(-5.7, 24.4, 0);
    chassisGroup.add(beacon);

    return {
      group,
      chassisGroup,
      isAircraft: false,
      wheels,
      tailLights,
      beaconAmber,
      cargoMesh,
    };
  }

  // 2B2. COMBINE HARVESTERS (New Holland CX5.90 & TC5080)
  if (type === 'nh_590' || type === 'nh_5080') {
    const isCX590 = type === 'nh_590';
    const scale = isCX590 ? 1.08 : 0.96;
    const nhBlueMat = new THREE.MeshStandardMaterial({ color: 0x004b93, roughness: 0.42 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });

    // Main Combine Threshing Body (Iconic New Holland Yellow)
    const hull = new THREE.Mesh(new THREE.BoxGeometry(44 * scale, 18.5 * scale, 22 * scale), bodyMat);
    hull.position.set(-4, 15.5 * scale, 0);
    hull.castShadow = true;
    chassisGroup.add(hull);

    // Side Brand Stripe
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(40 * scale, 3.2, 22.4 * scale),
      isCX590 ? nhBlueMat : whiteMat
    );
    stripe.position.set(-4, 16.2 * scale, 0);
    chassisGroup.add(stripe);

    // Elevated Grain Tank Hopper on top
    const hopper = new THREE.Mesh(new THREE.BoxGeometry(22 * scale, 8.5 * scale, 21.2 * scale), isCX590 ? darkMat : whiteMat);
    hopper.position.set(-2, 27.5 * scale, 0);
    hopper.castShadow = true;
    chassisGroup.add(hopper);

    // Panoramic Forward Glass Operator Cab
    const cabGlassMat = new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.14, metalness: 0.86 });
    const cab = new THREE.Mesh(new THREE.BoxGeometry(12.5 * scale, 11.2 * scale, 13.5 * scale), cabGlassMat);
    cab.position.set(14.5 * scale, 22.2 * scale, 0);
    cab.castShadow = true;
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(14 * scale, 2.0, 14.8 * scale), whiteMat);
    cabRoof.position.set(14.2 * scale, 28.4 * scale, 0);
    chassisGroup.add(cab, cabRoof);

    // Swinging Grain Unloading Auger Pipe
    const auger = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 34 * scale, 10), bodyMat);
    auger.rotation.z = Math.PI * 0.5;
    auger.position.set(-14 * scale, 25.5 * scale, -13.5 * scale);
    auger.castShadow = true;
    chassisGroup.add(auger);

    // Wide Front Feeder House & Grain Cutter Header + Spinning Reel
    const feeder = new THREE.Mesh(new THREE.BoxGeometry(14 * scale, 6.2, 11 * scale), darkMat);
    feeder.position.set(20 * scale, 9.2, 0);
    feeder.rotation.z = -0.3;
    const headerW = isCX590 ? 48 : 38;
    const headerBar = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, headerW), bodyMat);
    headerBar.position.set(27.5 * scale, 5.2, 0);
    headerBar.castShadow = true;
    chassisGroup.add(feeder, headerBar);

    // Spinning Front Reel Assembly
    const harvesterReel = new THREE.Group();
    harvesterReel.position.set(29.8 * scale, 8.8, 0);
    const reelShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, headerW * 0.96, 8),
      darkMat
    );
    reelShaft.rotation.x = Math.PI * 0.5;
    harvesterReel.add(reelShaft);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const tineBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, headerW * 0.95), isCX590 ? nhBlueMat : whiteMat);
      tineBar.position.set(Math.cos(ang) * 3.6, Math.sin(ang) * 3.6, 0);
      harvesterReel.add(tineBar);
    }
    chassisGroup.add(harvesterReel);

    // Giant Front Drive Tires & Smaller Rear Steer Tires
    const wheels: THREE.Mesh[] = [];
    const frontR = 8.4 * scale;
    const rearR = 5.2 * scale;
    const fGeo = new THREE.CylinderGeometry(frontR, frontR, 5.6, 16);
    fGeo.rotateX(Math.PI * 0.5);
    const fRim = new THREE.CylinderGeometry(frontR * 0.52, frontR * 0.52, 5.9, 10);
    fRim.rotateX(Math.PI * 0.5);
    const rGeo = new THREE.CylinderGeometry(rearR, rearR, 3.8, 14);
    rGeo.rotateX(Math.PI * 0.5);
    const rRim = new THREE.CylinderGeometry(rearR * 0.52, rearR * 0.52, 4.0, 10);
    rRim.rotateX(Math.PI * 0.5);
    const rimMatH = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.35 });

    for (const wz of [-12.5 * scale, 12.5 * scale]) {
      const fw = new THREE.Mesh(fGeo, tireMat);
      fw.position.set(9.5 * scale, frontR, wz);
      fw.add(new THREE.Mesh(fRim, rimMatH));
      fw.castShadow = true;
      group.add(fw);
      wheels.push(fw);
    }
    for (const wz of [-10.5 * scale, 10.5 * scale]) {
      const rw = new THREE.Mesh(rGeo, tireMat);
      rw.position.set(-16.5 * scale, rearR, wz);
      rw.add(new THREE.Mesh(rRim, rimMatH));
      rw.castShadow = true;
      group.add(rw);
      wheels.push(rw);
    }

    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tailLights = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
    for (const pz of [-5.8, 5.8]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.8, 2.8), headMat);
      hl.position.set(20.6 * scale, 26.8 * scale, pz);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 2.6), tailLights);
      tl.position.set(-26.2 * scale, 12.0 * scale, pz);
      chassisGroup.add(hl, tl);
    }
    const beaconAmber = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 2.4, 8), beaconAmber);
    beacon.position.set(14.2 * scale, 30.4 * scale, 0);
    chassisGroup.add(beacon);

    // Harvested Golden Wheat Cargo inside Hopper
    const cargoMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(6.8, 0),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.9 })
    );
    cargoMesh.scale.set(1.4, 0.55, 1.15);
    cargoMesh.position.set(-2, 32.5 * scale, 0);
    cargoMesh.visible = false;
    chassisGroup.add(cargoMesh);

    return {
      group,
      chassisGroup,
      isAircraft: false,
      wheels,
      tailLights,
      beaconAmber,
      harvesterReel,
      cargoMesh,
    };
  }

  // 2C. TRACKED HYDRAULIC EXCAVATOR (ekskavator)
  if (type === 'ekskavator') {
    // Heavy Steel Crawler Tracks
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88, metalness: 0.45 });
    for (const tz of [-9.5, 9.5]) {
      const track = new THREE.Mesh(new THREE.BoxGeometry(31, 5.8, 5.2), trackMat);
      track.position.set(0, 2.9, tz);
      track.castShadow = true;
      group.add(track);
      for (const tx of [-12.5, 12.5]) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 5.3, 10), metalMat);
        roller.rotation.x = Math.PI * 0.5;
        roller.position.set(tx, 2.9, tz);
        group.add(roller);
      }
    }

    // Upper Rotating House & Counterweight
    const house = new THREE.Mesh(new THREE.BoxGeometry(26, 9.5, 18.5), bodyMat);
    house.position.set(-3, 10.6, 0);
    house.castShadow = true;
    const counterweight = new THREE.Mesh(new THREE.BoxGeometry(8.5, 9.2, 18.8), darkMat);
    counterweight.position.set(-14.5, 10.6, 0);
    chassisGroup.add(house, counterweight);

    // Operator Glass Cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(11.5, 12.2, 7.6), darkMat);
    cab.position.set(2.5, 16.5, -5.2);
    cab.castShadow = true;
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.4, 8.2), bodyMat);
    cabRoof.position.set(2.5, 22.8, -5.2);
    chassisGroup.add(cab, cabRoof);

    // Articulated Hydraulic Boom, Stick & Digging Bucket
    const armPivot = new THREE.Group();
    armPivot.position.set(7.5, 13.5, 3.2);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(22, 3.8, 3.2), bodyMat);
    boom.position.set(9.5, 6.2, 0);
    boom.rotation.z = 0.58;
    boom.castShadow = true;
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 13, 8), rimMat);
    piston.position.set(8.2, 2.6, 0);
    piston.rotation.z = -0.82;
    const stick = new THREE.Mesh(new THREE.BoxGeometry(17, 2.9, 2.6), bodyMat);
    stick.position.set(22.2, 5.2, 0);
    stick.rotation.z = -0.88;
    stick.castShadow = true;
    const bucket = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.8, 6.2), darkMat);
    bucket.position.set(28.5, -2.5, 0);
    bucket.rotation.z = 0.35;
    bucket.castShadow = true;
    armPivot.add(boom, piston, stick, bucket);
    chassisGroup.add(armPivot);

    // Soil inside bucket when scooping
    const cargoMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(3.5, 0),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.96 })
    );
    cargoMesh.position.set(29.8, -0.5, 0);
    cargoMesh.visible = false;
    armPivot.add(cargoMesh);

    const beaconAmber = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 2.2, 8), beaconAmber);
    beacon.position.set(2.5, 24.4, -5.2);
    chassisGroup.add(beacon);

    return {
      group,
      chassisGroup,
      isAircraft: false,
      beaconAmber,
      cargoMesh,
      armPivot,
    };
  }

  // 2D. HEAVY DUMP TRUCK (damperli_kamyon)
  if (type === 'damperli_kamyon') {
    // Long Steel Frame Chassis
    const frame = new THREE.Mesh(new THREE.BoxGeometry(56, 4.2, 18.5), darkMat);
    frame.position.set(0, 6.2, 0);
    chassisGroup.add(frame);

    // Forward Heavy Cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(17.5, 14.5, 21.5), bodyMat);
    cab.position.set(19.5, 14.8, 0);
    cab.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.2, 18.5), darkMat);
    windshield.position.set(28.0, 17.5, 0);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.5, 14.5), metalMat);
    grille.position.set(28.1, 10.6, 0);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 22.8), darkMat);
    bumper.position.set(28.8, 6.4, 0);
    chassisGroup.add(cab, windshield, grille, bumper);

    // Steel Dump Bed (Open Top)
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.5 });
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(36, 2.0, 22.5), bedMat);
    bedFloor.position.set(-10.5, 9.2, 0);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(36, 11.2, 1.8), bedMat);
    sideL.position.set(-10.5, 14.6, -10.4);
    sideL.castShadow = true;
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(36, 11.2, 1.8), bedMat);
    sideR.position.set(-10.5, 14.6, 10.4);
    sideR.castShadow = true;
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 12.2, 22.5), bedMat);
    frontWall.position.set(6.8, 15.2, 0);
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 11.2, 22.5), bodyMat);
    tailgate.position.set(-27.8, 14.6, 0);
    chassisGroup.add(bedFloor, sideL, sideR, frontWall, tailgate);

    // Toggleable Loaded Soil / Aggregate Mound inside Dump Bed
    const cargoMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(9.2, 1),
      new THREE.MeshStandardMaterial({ color: 0x7c4d25, roughness: 0.96 })
    );
    cargoMesh.scale.set(1.75, 0.55, 0.95);
    cargoMesh.position.set(-10.5, 17.8, 0);
    cargoMesh.castShadow = true;
    cargoMesh.visible = false;
    chassisGroup.add(cargoMesh);

    // 6 Heavy Truck Wheels
    const wheels: THREE.Mesh[] = [];
    const wGeo = new THREE.CylinderGeometry(4.8, 4.8, 3.6, 14);
    wGeo.rotateX(Math.PI * 0.5);
    const rimGeo = new THREE.CylinderGeometry(2.5, 2.5, 3.85, 10);
    rimGeo.rotateX(Math.PI * 0.5);
    for (const [wx, wz] of [
      [20.5, 11.2],
      [20.5, -11.2],
      [-6.5, 11.2],
      [-6.5, -11.2],
      [-19.5, 11.2],
      [-19.5, -11.2],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 4.8, wz);
      w.add(new THREE.Mesh(rimGeo, rimMat));
      w.castShadow = true;
      group.add(w);
      wheels.push(w);
    }

    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tailLights = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
    for (const pz of [-7.5, 7.5]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 3.6), headMat);
      hl.position.set(28.5, 8.8, pz);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 3.6), tailLights);
      tl.position.set(-28.8, 9.0, pz);
      chassisGroup.add(hl, tl);
    }
    const beaconAmber = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 2.0, 8), beaconAmber);
    beacon.position.set(19.5, 23.0, 0);
    chassisGroup.add(beacon);

    return {
      group,
      chassisGroup,
      isAircraft: false,
      wheels,
      tailLights,
      beaconAmber,
      cargoMesh,
    };
  }

  // 2E. DETACHABLE HEAVY CARGO / SOIL TRAILER (romork)
  if (type === 'romork') {
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.56, metalness: 0.48 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(36, 2.8, 17.5), darkMat);
    frame.position.set(-2, 5.2, 0);
    chassisGroup.add(frame);

    // Steel Drawbar Tongue & Hitch Coupler pointing forward (+X)
    const tongueL = new THREE.Mesh(new THREE.BoxGeometry(16, 1.3, 1.3), metalMat);
    tongueL.position.set(22, 5.4, -3.2);
    tongueL.rotation.y = 0.24;
    const tongueR = new THREE.Mesh(new THREE.BoxGeometry(16, 1.3, 1.3), metalMat);
    tongueR.position.set(22, 5.4, 3.2);
    tongueR.rotation.y = -0.24;
    const hitchRing = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.6, 10), rimMat);
    hitchRing.position.set(29.5, 5.4, 0);
    chassisGroup.add(tongueL, tongueR, hitchRing);

    // Open Dump Box with Painted Sideboards
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(38, 1.6, 21.6), bedMat);
    bedFloor.position.set(-2, 7.6, 0);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(38, 8.6, 1.5), bodyMat);
    sideL.position.set(-2, 12.0, -10.0);
    sideL.castShadow = true;
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(38, 8.6, 1.5), bodyMat);
    sideR.position.set(-2, 12.0, 10.0);
    sideR.castShadow = true;
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 9.2, 21.6), bedMat);
    frontWall.position.set(16.2, 12.3, 0);
    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8.6, 21.6), bodyMat);
    tailgate.position.set(-20.2, 12.0, 0);
    chassisGroup.add(bedFloor, sideL, sideR, frontWall, tailgate);

    // Toggleable Loaded Soil / Cargo Mound
    const cargoMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(8.8, 1),
      new THREE.MeshStandardMaterial({ color: 0x7c4d25, roughness: 0.96 })
    );
    cargoMesh.scale.set(1.85, 0.52, 0.94);
    cargoMesh.position.set(-2, 14.8, 0);
    cargoMesh.castShadow = true;
    cargoMesh.visible = false;
    chassisGroup.add(cargoMesh);

    // Dual Heavy Trailer Axles
    const wheels: THREE.Mesh[] = [];
    const wGeo = new THREE.CylinderGeometry(4.4, 4.4, 3.2, 14);
    wGeo.rotateX(Math.PI * 0.5);
    const rimGeo = new THREE.CylinderGeometry(2.3, 2.3, 3.45, 10);
    rimGeo.rotateX(Math.PI * 0.5);
    for (const [wx, wz] of [
      [-12.5, 10.8],
      [-12.5, -10.8],
      [2.5, 10.8],
      [2.5, -10.8],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 4.4, wz);
      w.add(new THREE.Mesh(rimGeo, rimMat));
      w.castShadow = true;
      group.add(w);
      wheels.push(w);
    }

    const tailLights = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
    for (const pz of [-7.2, 7.2]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 3.4), tailLights);
      tl.position.set(-21.2, 7.6, pz);
      chassisGroup.add(tl);
    }

    return {
      group,
      chassisGroup,
      isAircraft: false,
      wheels,
      tailLights,
      cargoMesh,
    };
  }

  // 2F. MERCEDES-BENZ TRAVEGO 16 LUXURY COACH BUS (mercedes_travego)
  if (type === 'mercedes_travego') {
    const coachLen = 84;
    const coachW = 24.5;
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16 });
    const glassBandMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, metalness: 0.85, roughness: 0.08 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });

    // Lower skirt & luggage bay chassis
    const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(coachLen, 8.8, coachW), bodyMat);
    lowerSkirt.position.set(0, 8.4, 0);
    lowerSkirt.castShadow = true;
    lowerSkirt.receiveShadow = true;
    chassisGroup.add(lowerSkirt);

    // Side luggage compartment dark seam strip + chrome beltline
    for (const sz of [-coachW * 0.5 - 0.12, coachW * 0.5 + 0.12]) {
      const luggageTrim = new THREE.Mesh(new THREE.BoxGeometry(coachLen * 0.62, 1.2, 0.25), trimMat);
      luggageTrim.position.set(-1, 6.2, sz);
      const chromeBelt = new THREE.Mesh(new THREE.BoxGeometry(coachLen * 0.96, 0.65, 0.28), chromeMat);
      chromeBelt.position.set(0, 12.6, sz);
      chassisGroup.add(luggageTrim, chromeBelt);
    }

    // Upper passenger deck shell
    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(coachLen - 1.2, 12.5, coachW - 0.4), bodyMat);
    upperBody.position.set(-0.4, 19.0, 0);
    upperBody.castShadow = true;
    chassisGroup.add(upperBody);

    // Panoramic tinted side window band
    for (const sz of [-(coachW - 0.2) * 0.5 - 0.1, (coachW - 0.2) * 0.5 + 0.1]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(coachLen * 0.88, 7.6, 0.28), glassBandMat);
      sideGlass.position.set(0.8, 19.2, sz);
      chassisGroup.add(sideGlass);
    }

    // Subtle vertical window pillars
    for (const px of [-26, -13, 0, 13, 26]) {
      for (const sz of [-coachW * 0.5 - 0.15, coachW * 0.5 + 0.15]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.8, 0.35), trimMat);
        pillar.position.set(px, 19.2, sz);
        chassisGroup.add(pillar);
      }
    }

    // Rounded aerodynamic roof & twin climate control AC pods
    const roof = new THREE.Mesh(new THREE.BoxGeometry(coachLen - 3, 2.2, coachW - 1.4), bodyMat);
    roof.position.set(-0.4, 26.2, 0);
    roof.castShadow = true;
    const acPodFront = new THREE.Mesh(new THREE.BoxGeometry(14, 1.8, 11), trimMat);
    acPodFront.position.set(14, 28.0, 0);
    const acPodRear = new THREE.Mesh(new THREE.BoxGeometry(16, 1.9, 11.5), trimMat);
    acPodRear.position.set(-14, 28.0, 0);
    chassisGroup.add(roof, acPodFront, acPodRear);

    // Tall curved front panoramic windshield + destination LED strip
    const frontWindshield = new THREE.Mesh(new THREE.BoxGeometry(0.6, 11.8, coachW - 2.6), glassBandMat);
    frontWindshield.position.set(coachLen * 0.5 - 0.3, 18.6, 0);
    const destBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 1.4, 12.0),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    destBar.position.set(coachLen * 0.5 - 0.15, 24.4, 0);
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.6, coachW + 0.2), trimMat);
    frontBumper.position.set(coachLen * 0.5 - 0.2, 5.6, 0);
    const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.2, 13.5), trimMat);
    frontGrille.position.set(coachLen * 0.5 + 0.05, 9.6, 0);
    // Chrome Mercedes-style circular emblem & three-point spokes
    const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.26, 8, 18), chromeMat);
    emblemRing.rotation.y = Math.PI * 0.5;
    emblemRing.position.set(coachLen * 0.5 + 0.55, 9.7, 0);
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.65, 0.28), chromeMat);
      spoke.position.set(coachLen * 0.5 + 0.55, 9.7, 0);
      spoke.rotation.x = s * ((Math.PI * 2) / 3);
      chassisGroup.add(spoke);
    }
    chassisGroup.add(frontWindshield, destBar, frontBumper, frontGrille, emblemRing);

    // Tall Coach Side Wing Mirrors
    for (const mz of [-coachW * 0.5 - 1.6, coachW * 0.5 + 1.6]) {
      const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 2.2), trimMat);
      mirrorArm.position.set(coachLen * 0.5 - 0.4, 19.6, mz * 0.96);
      const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 1.2), trimMat);
      mirrorHousing.position.set(coachLen * 0.5 + 1.6, 17.5, mz);
      chassisGroup.add(mirrorArm, mirrorHousing);
    }

    // Rear black window accent & wide coach taillights
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.2, coachW - 3.6), glassBandMat);
    rearGlass.position.set(-coachLen * 0.5 + 0.2, 19.8, 0);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.2, coachW + 0.1), trimMat);
    rearBumper.position.set(-coachLen * 0.5 + 0.2, 5.4, 0);
    chassisGroup.add(rearGlass, rearBumper);

    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tailLights = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
    for (const lz of [-8.8, 8.8]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 4.6), headMat);
      hl.position.set(coachLen * 0.5 + 0.35, 8.0, lz);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 4.8), tailLights);
      tl.position.set(-coachLen * 0.5 - 0.2, 8.8, lz);
      chassisGroup.add(hl, tl);
    }

    // 3-Axle Heavy Coach Wheels (front steer + twin rear drive/tag axles)
    const wheels: THREE.Mesh[] = [];
    const wGeo = new THREE.CylinderGeometry(4.5, 4.5, 3.0, 14);
    wGeo.rotateX(Math.PI * 0.5);
    const hubGeo = new THREE.CylinderGeometry(2.5, 2.5, 3.25, 10);
    hubGeo.rotateX(Math.PI * 0.5);
    for (const [wx, wz] of [
      [25.5, coachW * 0.5 - 0.5],
      [25.5, -coachW * 0.5 + 0.5],
      [-14.5, coachW * 0.5 - 0.5],
      [-14.5, -coachW * 0.5 + 0.5],
      [-26.5, coachW * 0.5 - 0.5],
      [-26.5, -coachW * 0.5 + 0.5],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 4.5, wz);
      w.add(new THREE.Mesh(hubGeo, chromeMat));
      w.castShadow = true;
      group.add(w);
      wheels.push(w);
    }

    return {
      group,
      chassisGroup,
      isAircraft: false,
      wheels,
      tailLights,
    };
  }

  // 2G. MERCEDES-BENZ AROCS 4-AXLE READY-MIX CONCRETE TRUCK (beton_mikseri)
  if (type === 'beton_mikseri') {
    const truckLen = 78;
    const truckW = 23.5;
    const cabLen = 22;
    const darkChassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.4 });
    const drumMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.25 });
    const spiralMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4, metalness: 0.3 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
    const beaconAmber = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    // Heavy 4-Axle Ladder Frame Chassis
    const frame = new THREE.Mesh(new THREE.BoxGeometry(truckLen, 5.5, 14.5), darkChassisMat);
    frame.position.set(-2, 7.8, 0);
    frame.castShadow = true;
    chassisGroup.add(frame);

    // Front Mercedes Arocs Cab
    const cabGroup = new THREE.Group();
    cabGroup.position.set(truckLen * 0.5 - cabLen * 0.5 - 2, 8.5, 0);

    const cabLower = new THREE.Mesh(new THREE.BoxGeometry(cabLen, 9, truckW), bodyMat);
    cabLower.position.set(0, 4.5, 0);
    cabLower.castShadow = true;

    const cabUpper = new THREE.Mesh(new THREE.BoxGeometry(cabLen - 2, 11, truckW - 1), bodyMat);
    cabUpper.position.set(-1, 14.5, 0);
    cabUpper.castShadow = true;

    // Windshield & Side Windows
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7.5, truckW - 3.2), glassMat);
    windshield.position.set(cabLen * 0.5 - 1.8, 15.2, 0);

    for (const sz of [-truckW * 0.5 + 0.3, truckW * 0.5 - 0.3]) {
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.2, 0.4), glassMat);
      sideWin.position.set(-1.2, 15.2, sz);
      cabGroup.add(sideWin);
    }

    // Heavy Grille, Bumper & Sun Visor
    const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.2, 7.2, 15), darkChassisMat);
    frontGrille.position.set(cabLen * 0.5 + 0.1, 4.8, 0);
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(3.5, 4.2, truckW + 0.8), darkChassisMat);
    frontBumper.position.set(cabLen * 0.5 + 0.5, 2.2, 0);
    const sunVisor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, truckW - 1.5), darkChassisMat);
    sunVisor.position.set(cabLen * 0.5 - 0.8, 20.4, 0);

    // Amber Rotating Beacon on Cab Roof
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 2.0, 8), beaconAmber);
    beacon.position.set(-1, 21.0, 0);

    cabGroup.add(cabLower, cabUpper, windshield, frontGrille, frontBumper, sunVisor, beacon);
    chassisGroup.add(cabGroup);

    // Pressurized Water Tank behind Cab
    const waterTank = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 15, 12), chromeMat);
    waterTank.rotation.x = Math.PI * 0.5;
    waterTank.position.set(13.5, 17.5, 0);
    waterTank.castShadow = true;
    chassisGroup.add(waterTank);

    // Mixer Drum Cradle & Frame
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(46, 4.5, 18), darkChassisMat);
    cradle.position.set(-14, 10.5, 0);
    chassisGroup.add(cradle);

    // Rotating Concrete Drum Group (tilted up at rear by ~14 deg)
    const drumPivot = new THREE.Group();
    drumPivot.position.set(-14, 18.5, 0);
    drumPivot.rotation.z = -0.24;

    const drumCenter = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 20, 16), drumMat);
    drumCenter.rotation.z = Math.PI * 0.5;
    drumCenter.castShadow = true;

    const drumFrontCone = new THREE.Mesh(new THREE.ConeGeometry(9.6, 14, 16), drumMat);
    drumFrontCone.rotation.z = -Math.PI * 0.5;
    drumFrontCone.position.set(17, 0, 0);
    drumFrontCone.castShadow = true;

    const drumRearCone = new THREE.Mesh(new THREE.ConeGeometry(9.6, 15, 16), drumMat);
    drumRearCone.rotation.z = Math.PI * 0.5;
    drumRearCone.position.set(-17.5, 0, 0);
    drumRearCone.castShadow = true;

    // Orange Spiral Mixing Stripes
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(9.65 - i * 1.5, 0.45, 6, 16), spiralMat);
      ring.rotation.y = Math.PI * 0.5 + i * 0.8;
      ring.position.x = -8 + i * 8;
      drumPivot.add(ring);
    }

    drumPivot.add(drumCenter, drumFrontCone, drumRearCone);
    chassisGroup.add(drumPivot);

    // Rear Concrete Feed Hopper & Swiveling Discharge Chute
    const feedHopper = new THREE.Mesh(new THREE.BoxGeometry(6.5, 8.5, 8.5), darkChassisMat);
    feedHopper.position.set(-35.5, 22.0, 0);

    const dischargeChute = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.2, 4.5), spiralMat);
    dischargeChute.rotation.z = 0.42;
    dischargeChute.position.set(-39.5, 14.5, -2.5);

    const ladder = new THREE.Mesh(new THREE.BoxGeometry(1.2, 14, 3.2), chromeMat);
    ladder.position.set(-32.0, 15.5, truckW * 0.5 - 1.2);

    chassisGroup.add(feedHopper, dischargeChute, ladder);

    // 4 Heavy Axles (8 large industrial wheels)
    const wheels: THREE.Mesh[] = [];
    const wGeo = new THREE.CylinderGeometry(4.6, 4.6, 3.2, 14);
    wGeo.rotateX(Math.PI * 0.5);
    const hubGeo = new THREE.CylinderGeometry(2.4, 2.4, 3.4, 8);
    hubGeo.rotateX(Math.PI * 0.5);

    for (const [wx, wz] of [
      [26, truckW * 0.5 - 0.2],
      [26, -truckW * 0.5 + 0.2],
      [14, truckW * 0.5 - 0.2],
      [14, -truckW * 0.5 + 0.2],
      [-16, truckW * 0.5 - 0.2],
      [-16, -truckW * 0.5 + 0.2],
      [-28, truckW * 0.5 - 0.2],
      [-28, -truckW * 0.5 + 0.2],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 4.6, wz);
      w.add(new THREE.Mesh(hubGeo, darkChassisMat));
      w.castShadow = true;
      group.add(w);
      wheels.push(w);
    }

    const mixerTailMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    for (const bz of [-truckW * 0.36, truckW * 0.36]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 3.8), mixerTailMat);
      tl.position.set(-37.0, 9.5, bz);
      chassisGroup.add(tl);
    }

    return {
      group,
      chassisGroup,
      isAircraft: false,
      wheels,
      tailLights: mixerTailMat,
      beaconAmber,
      mixerDrum: drumPivot,
    };
  }

  // 3. SCULPTED CARS / SUVS / HATCHBACKS / COUPES (Tofaş Doğan SLX, BMW M3, Hyundai ix35, Peugeot 307, Renault Megane 4)
  const isVan = type === 'van';
  const isIx35 = type === 'ix35';
  const isSuv = isIx35 || type === 'havalimani_araci';
  const isTofas = type === 'tofas';
  const isBmwM3 = type === 'bmw_m3';
  const isPeugeot307 = type === 'peugeot_307';
  const isMegane4 = type === 'megane_4';
  const isPolice = isPoliceFlag || type === 'police';
  const isAirportService = type === 'havalimani_araci';

  const length = isVan ? 44 : isIx35 ? 42.5 : isSuv ? 41 : isPeugeot307 ? 36 : isMegane4 ? 41 : isBmwM3 ? 40 : isTofas ? 40.5 : 38;
  const width = isVan ? 21.5 : isIx35 ? 21.8 : isSuv ? 21.0 : isBmwM3 ? 20.2 : isMegane4 ? 19.8 : isTofas ? 18.6 : 18.8;
  const bodyH = isVan ? 11.2 : isIx35 ? 9.8 : isSuv ? 9.4 : isBmwM3 ? 6.8 : isMegane4 ? 7.0 : isTofas ? 7.2 : 7.4;
  const groundClearance = isIx35 ? 4.8 : isSuv ? 4.3 : isBmwM3 ? 2.4 : isMegane4 ? 2.7 : isTofas ? 2.9 : 3.0;

  // Main Lower Body
  const lowerChassis = new THREE.Mesh(new THREE.BoxGeometry(length, bodyH, width), bodyMat);
  lowerChassis.position.y = bodyH * 0.5 + groundClearance;
  lowerChassis.castShadow = true;
  lowerChassis.receiveShadow = true;
  chassisGroup.add(lowerChassis);

  // Subtle Sculpted Hood Slope & Rear Deck
  const hoodLen = isPeugeot307 ? length * 0.24 : isTofas ? length * 0.31 : isIx35 ? length * 0.29 : length * 0.3;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(hoodLen, isBmwM3 ? 1.5 : isTofas ? 0.65 : 1.0, width * 0.92), bodyMat);
  hood.position.set(length * 0.5 - hoodLen * 0.5 - 0.4, groundClearance + bodyH + (isTofas ? 0.15 : 0.25), 0);
  hood.rotation.z = isBmwM3 || isMegane4 ? -0.06 : isTofas ? -0.01 : isIx35 ? -0.05 : -0.03;
  chassisGroup.add(hood);

  // Classic Tofaş flat boxy trunk lid & character crease
  if (isTofas) {
    const trunkDeck = new THREE.Mesh(new THREE.BoxGeometry(length * 0.26, 0.75, width * 0.92), bodyMat);
    trunkDeck.position.set(-length * 0.5 + length * 0.13 + 0.3, groundClearance + bodyH + 0.22, 0);
    trunkDeck.castShadow = true;
    chassisGroup.add(trunkDeck);
    // Crisp hood center bulge crease
    const hoodRib = new THREE.Mesh(new THREE.BoxGeometry(hoodLen * 0.88, 0.28, width * 0.36), bodyMat);
    hoodRib.position.set(hood.position.x, hood.position.y + 0.35, 0);
    chassisGroup.add(hoodRib);
  }

  // Power dome bulge on BMW M3 hood
  if (isBmwM3) {
    const powerDome = new THREE.Mesh(new THREE.BoxGeometry(hoodLen * 0.72, 0.9, width * 0.34), bodyMat);
    powerDome.position.set(hood.position.x - 0.5, hood.position.y + 0.6, 0);
    chassisGroup.add(powerDome);
  }

  // Police white doors OR Airport Follow-Me side stripe
  if (isPolice || isAirportService) {
    const bandColor = isPolice ? 0xf8fafc : 0x111827;
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(length * 0.48, bodyH * 0.72, width + 0.35),
      new THREE.MeshStandardMaterial({ color: bandColor, roughness: 0.35 })
    );
    band.position.y = bodyH * 0.5 + groundClearance;
    chassisGroup.add(band);
  }

  // Classic Tofaş Doğan SLX black molding, chrome trim bar, door handles & mudflaps
  if (isTofas) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(length * 0.98, 1.0, width + 0.4), darkMat);
    trim.position.y = groundClearance + 2.75;
    const chromeBar = new THREE.Mesh(new THREE.BoxGeometry(length * 0.98, 0.38, width + 0.46), rimMat);
    chromeBar.position.y = groundClearance + 3.45;
    const beltStrip = new THREE.Mesh(new THREE.BoxGeometry(length * 0.98, 0.26, width + 0.25), darkMat);
    beltStrip.position.y = groundClearance + bodyH - 0.7;
    chassisGroup.add(trim, chromeBar, beltStrip);
    for (const sz of [-width * 0.49, width * 0.49]) {
      for (const mx of [-length * 0.44, length * 0.21]) {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 2.4), darkMat);
        flap.position.set(mx, groundClearance - 0.35, sz);
        chassisGroup.add(flap);
      }
    }
  }

  // Hyundai ix35 dark plastic lower SUV body cladding & sculpted side rocker skirt
  if (isIx35) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(length * 0.99, 2.1, width + 0.32), darkMat);
    skirt.position.y = groundClearance + 1.05;
    const silverRocker = new THREE.Mesh(new THREE.BoxGeometry(length * 0.48, 0.55, width + 0.55), rimMat);
    silverRocker.position.y = groundClearance + 1.1;
    const crease = new THREE.Mesh(new THREE.BoxGeometry(length * 0.72, 0.45, width + 0.38), bodyMat);
    crease.position.set(-1.0, groundClearance + bodyH * 0.72, 0);
    crease.rotation.z = -0.06;
    chassisGroup.add(skirt, silverRocker, crease);
  }

  // Flared wheel arch eyebrows
  const archX = length * 0.32;
  for (const [ax, az] of [
    [archX, width * 0.5],
    [archX, -width * 0.5],
    [-archX, width * 0.5],
    [-archX, -width * 0.5],
  ]) {
    const arch = new THREE.Mesh(
      new THREE.BoxGeometry(isSuv ? 10.2 : isTofas ? 8.8 : 8.4, isIx35 ? 2.0 : 1.5, isIx35 ? 1.8 : 1.3),
      isSuv ? darkMat : bodyMat
    );
    arch.position.set(ax, groundClearance + (isIx35 ? 4.4 : isSuv ? 4.2 : 3.4), az);
    chassisGroup.add(arch);
  }

  // Pivoting Driver Door
  const doorPivot = new THREE.Group();
  doorPivot.position.set(length * 0.12, bodyH * 0.5 + groundClearance, -width * 0.5 - 0.15);
  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(length * 0.32, bodyH * 0.8, 0.7),
    isPolice
      ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
      : bodyMat
  );
  doorPanel.position.set(-length * 0.16, 0, 0);
  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(isIx35 ? 2.2 : 1.7, isIx35 ? 1.6 : 1.4, isIx35 ? 2.5 : 2.0), isBmwM3 || isTofas ? darkMat : bodyMat);
  mirrorL.position.set(-1.5, bodyH * 0.45, -1.0);
  doorPivot.add(doorPanel, mirrorL);
  chassisGroup.add(doorPivot);

  const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(isIx35 ? 2.2 : 1.7, isIx35 ? 1.6 : 1.4, isIx35 ? 2.5 : 2.0), isBmwM3 || isTofas ? darkMat : bodyMat);
  mirrorR.position.set(length * 0.12 - 1.5, bodyH * 0.95 + groundClearance, width * 0.5 + 1.15);
  chassisGroup.add(mirrorR);

  // Sculpted Cabin Greenhouse with Sloped Windshield & Rear Glass
  const cabinLen = isVan ? length * 0.74 : isIx35 ? length * 0.62 : isSuv ? length * 0.6 : isPeugeot307 ? length * 0.58 : isBmwM3 ? length * 0.46 : isTofas ? length * 0.49 : length * 0.5;
  const cabinH = isVan ? 8.0 : isIx35 ? 6.9 : isSuv ? 6.8 : isBmwM3 ? 5.2 : isTofas ? 6.35 : 5.9;
  const cabinX = isVan ? -2 : isIx35 ? -3.0 : isSuv ? -2.8 : isPeugeot307 ? -4.2 : isMegane4 ? -1.4 : isBmwM3 ? -1.6 : isTofas ? -0.9 : -1.8;
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.12,
    metalness: 0.84,
  });

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(cabinLen, cabinH, width * (isTofas ? 0.86 : 0.84)),
    glassMat
  );
  cabin.position.set(cabinX, bodyH + groundClearance + cabinH * 0.42, 0);
  cabin.castShadow = true;
  chassisGroup.add(cabin);

  // Body-colored B & C pillars on Tofaş for unmistakable 3-box sedan profile
  if (isTofas) {
    for (const pz of [-width * 0.435, width * 0.435]) {
      for (const px of [cabinX - cabinLen * 0.47, cabinX - 0.1, cabinX + cabinLen * 0.47]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(px === cabinX - cabinLen * 0.47 ? 1.85 : 0.9, cabinH, 0.55),
          bodyMat
        );
        pillar.position.set(px, cabin.position.y, pz);
        chassisGroup.add(pillar);
      }
    }
  }

  // Sloped Front Windshield
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, cabinH * 1.05, width * 0.82),
    glassMat
  );
  windshield.position.set(cabinX + cabinLen * 0.5 + (isTofas ? 1.0 : 1.4), cabin.position.y - 0.1, 0);
  windshield.rotation.z = isPeugeot307 ? -0.58 : isTofas ? -0.32 : isIx35 ? -0.48 : -0.44;
  chassisGroup.add(windshield);

  // Sloped Rear Window
  const rearGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, cabinH * 1.0, width * 0.82),
    glassMat
  );
  rearGlass.position.set(cabinX - cabinLen * 0.5 - (isPeugeot307 ? 0.6 : isTofas ? 0.95 : 1.3), cabin.position.y - 0.15, 0);
  rearGlass.rotation.z = isPeugeot307 ? 0.2 : isTofas ? 0.26 : isIx35 ? 0.34 : isBmwM3 || isMegane4 ? 0.48 : 0.35;
  chassisGroup.add(rearGlass);

  // Painted Roof Cap & SUV Roof Rails
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(cabinLen * (isTofas ? 0.98 : 0.92), 0.95, width * (isTofas ? 0.86 : 0.83)),
    isBmwM3 ? darkMat : bodyMat
  );
  roofCap.position.set(cabin.position.x, cabin.position.y + cabinH * 0.48, 0);
  chassisGroup.add(roofCap);

  if (isTofas) {
    // Classic roof rain gutter rails
    for (const rz of [-width * 0.435, width * 0.435]) {
      const drip = new THREE.Mesh(new THREE.BoxGeometry(cabinLen * 0.98, 0.3, 0.35), rimMat);
      drip.position.set(cabin.position.x, roofCap.position.y + 0.1, rz);
      chassisGroup.add(drip);
    }
  }

  if (isSuv) {
    for (const rz of [-width * 0.34, width * 0.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(cabinLen * 0.82, 0.85, 0.95), rimMat);
      rail.position.set(cabin.position.x - 0.3, roofCap.position.y + 0.82, rz);
      chassisGroup.add(rail);
    }
    if (isIx35) {
      // Crossbars + sculpted rear hatch roof spoiler + silver skid plates + dual exhaust tips
      for (const cx of [cabin.position.x - cabinLen * 0.22, cabin.position.x + cabinLen * 0.16]) {
        const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, width * 0.68), darkMat);
        crossbar.position.set(cx, roofCap.position.y + 1.1, 0);
        chassisGroup.add(crossbar);
      }
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, width * 0.78), bodyMat);
      spoiler.position.set(cabin.position.x - cabinLen * 0.52, roofCap.position.y + 0.1, 0);
      spoiler.rotation.z = 0.08;
      chassisGroup.add(spoiler);
      for (const ez of [-width * 0.27, width * 0.27]) {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.8, 8), rimMat);
        tip.rotation.z = Math.PI * 0.5;
        tip.position.set(-length * 0.5 - 0.85, groundClearance + 1.0, ez);
        chassisGroup.add(tip);
      }
    }
    const skidF = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.65, width * 0.58), rimMat);
    skidF.position.set(length * 0.5 + 0.75, groundClearance + 0.85, 0);
    const skidR = skidF.clone();
    skidR.position.x = -length * 0.5 - 0.68;
    chassisGroup.add(skidF, skidR);
  }

  // BMW M3 GT Lip Spoiler + Quad Exhaust Tips
  if (isBmwM3) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, width * 0.86), darkMat);
    wing.position.set(-length * 0.5 + 1.8, groundClearance + bodyH + 1.6, 0);
    chassisGroup.add(wing);
    for (const ez of [-5.2, -3.6, 3.6, 5.2]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.8, 8), rimMat);
      pipe.rotation.z = Math.PI * 0.5;
      pipe.position.set(-length * 0.5 - 0.9, groundClearance + 0.9, ez);
      chassisGroup.add(pipe);
    }
  }

  // Front Grille & Bumpers
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(isTofas ? 2.1 : 1.8, isTofas ? 2.3 : 2.5, width * 0.99),
    isTofas ? darkMat : isIx35 ? darkMat : darkMat
  );
  frontBumper.position.set(length * 0.5 + 0.6, groundClearance + 1.3, 0);
  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(isTofas ? 1.9 : 1.5, isTofas ? 2.2 : 2.4, width * 0.99),
    darkMat
  );
  rearBumper.position.set(-length * 0.5 - 0.5, groundClearance + 1.3, 0);
  chassisGroup.add(frontBumper, rearBumper);

  if (isTofas) {
    // Iconic Tofaş chrome bumper strips + rubber bumper guards + slatted black grille + red center badge
    const fChrome = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.55, width * 0.99), rimMat);
    fChrome.position.set(length * 0.5 + 0.72, groundClearance + 1.75, 0);
    const rChrome = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.55, width * 0.99), rimMat);
    rChrome.position.set(-length * 0.5 - 0.62, groundClearance + 1.75, 0);
    const tofasGrille = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.35, width * 0.44), darkMat);
    tofasGrille.position.set(length * 0.5 + 0.25, groundClearance + bodyH * 0.61, 0);
    const slat1 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, width * 0.42), rimMat);
    slat1.position.set(length * 0.5 + 0.3, groundClearance + bodyH * 0.69, 0);
    const slat2 = slat1.clone();
    slat2.position.y = groundClearance + bodyH * 0.53;
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 1.3), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    emblem.position.set(length * 0.5 + 0.35, groundClearance + bodyH * 0.61, 0);
    // Classic rear TR/66 plate recess
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 5.2), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    plate.position.set(-length * 0.5 - 0.35, groundClearance + bodyH * 0.58, 0);
    chassisGroup.add(fChrome, rChrome, tofasGrille, slat1, slat2, emblem, plate);
  } else if (isIx35) {
    // Signature Hyundai ix35 hexagonal chrome-barred grille + emblem + fog-light pods
    const hexUpper = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.5, width * 0.34), darkMat);
    hexUpper.position.set(length * 0.5 + 0.26, groundClearance + bodyH * 0.65, 0);
    const hexLower = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.6, width * 0.46), darkMat);
    hexLower.position.set(length * 0.5 + 0.3, groundClearance + bodyH * 0.36, 0);
    const chromeWing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.55, width * 0.44), rimMat);
    chromeWing.position.set(length * 0.5 + 0.36, groundClearance + bodyH * 0.62, 0);
    const hyBadge = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.0, 1.7), rimMat);
    hyBadge.position.set(length * 0.5 + 0.4, groundClearance + bodyH * 0.62, 0);
    chassisGroup.add(hexUpper, hexLower, chromeWing, hyBadge);
    for (const fz of [-width * 0.38, width * 0.38]) {
      const fogPod = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 2.4), darkMat);
      fogPod.position.set(length * 0.5 + 0.38, groundClearance + 2.15, fz);
      const fogBulb = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 1.1), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      fogBulb.position.set(length * 0.5 + 0.44, groundClearance + 2.15, fz);
      chassisGroup.add(fogPod, fogBulb);
    }
    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 5.2), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    rearPlate.position.set(-length * 0.5 - 0.35, groundClearance + bodyH * 0.52, 0);
    chassisGroup.add(rearPlate);
  } else if (isBmwM3) {
    // Iconic BMW Double Kidney Grille
    for (const gz of [-2.4, 2.4]) {
      const kidney = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.8, 3.2), darkMat);
      kidney.position.set(length * 0.5 + 0.35, groundClearance + bodyH * 0.52, gz);
      const surround = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.1, 3.5), rimMat);
      surround.position.set(length * 0.5 + 0.25, groundClearance + bodyH * 0.52, gz);
      chassisGroup.add(surround, kidney);
    }
  } else {
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, width * 0.46), metalMat);
    grille.position.set(length * 0.5 + 0.25, groundClearance + bodyH * 0.55, 0);
    chassisGroup.add(grille);
  }

  // Wheels
  const wheels: THREE.Mesh[] = [];
  const wheelR = isIx35 ? 4.65 : isSuv ? 4.3 : isBmwM3 ? 3.8 : 3.6;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, isIx35 || isBmwM3 ? 3.1 : 2.6, 16);
  wheelGeo.rotateX(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, isIx35 || isBmwM3 ? 3.25 : 2.75, isTofas ? 8 : 10);
  rimGeo.rotateX(Math.PI * 0.5);

  const wx = length * 0.32;
  const wz = width * 0.49;
  for (const [px, pz] of [
    [wx, wz],
    [wx, -wz],
    [-wx, wz],
    [-wx, -wz],
  ]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(px, wheelR, pz);
    w.add(new THREE.Mesh(rimGeo, isBmwM3 ? darkMat : rimMat));
    group.add(w);
    wheels.push(w);
  }

  // Headlights & Taillights (Tofaş boxy amber-cornered, ix35 swept LEDs, Megane 4 C-LED DRLs)
  const headMat = new THREE.MeshBasicMaterial({ color: isBmwM3 || isMegane4 || isIx35 ? 0xe0f2fe : 0xfef08a });
  const tailLights = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  for (const pz of [-width * 0.34, width * 0.34]) {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, isTofas ? 2.25 : isIx35 ? 1.85 : isMegane4 ? 1.8 : 2.0, isTofas ? 4.35 : isIx35 ? 4.6 : 3.6),
      headMat
    );
    hl.position.set(length * 0.5 + 0.32, groundClearance + bodyH * (isIx35 ? 0.68 : 0.62), pz);
    if (isIx35) hl.rotation.x = pz > 0 ? -0.14 : 0.14;
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, isTofas ? 2.15 : isIx35 ? 1.9 : 1.8, isMegane4 ? 5.6 : isTofas ? 4.8 : isIx35 ? 5.2 : 3.8),
      tailLights
    );
    tl.position.set(-length * 0.5 - 0.32, groundClearance + bodyH * (isIx35 ? 0.66 : 0.61), pz);
    chassisGroup.add(hl, tl);

    if (isTofas) {
      // Unmistakable Tofaş amber corner turn signals front & rear
      const fAmber = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 1.35), amberMat);
      fAmber.position.set(length * 0.5 + 0.34, groundClearance + bodyH * 0.62, pz > 0 ? width * 0.44 : -width * 0.44);
      const rAmber = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 4.75), amberMat);
      rAmber.position.set(-length * 0.5 - 0.34, groundClearance + bodyH * 0.72, pz);
      chassisGroup.add(fAmber, rAmber);
    }

    if (isMegane4) {
      const drl = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 3.0, 0.8),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      drl.position.set(length * 0.5 + 0.4, groundClearance + bodyH * 0.42, pz * 1.15);
      chassisGroup.add(drl);
    }
  }

  // Toggleable Pink Yemeksepeti Delivery Roof Carrier (visible when cargoType === 'food_order')
  const cargoMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 5.2, 7.8),
    new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.42 })
  );
  cargoMesh.position.set(cabinX, roofCap.position.y + 3.2, 0);
  const cBand = new THREE.Mesh(
    new THREE.BoxGeometry(8.0, 1.1, 8.0),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  cargoMesh.add(cBand);
  cargoMesh.visible = false;
  chassisGroup.add(cargoMesh);

  // Police Lightbar or Airport Follow-Me Amber Beacon
  let sirenRed: THREE.MeshBasicMaterial | undefined;
  let sirenBlue: THREE.MeshBasicMaterial | undefined;
  let beaconAmber: THREE.MeshBasicMaterial | undefined;

  if (isPolice) {
    sirenRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    sirenBlue = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
    const barR = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 4.5), sirenRed);
    barR.position.set(-1.5, roofCap.position.y + 1.3, -2.5);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 4.5), sirenBlue);
    barB.position.set(-1.5, roofCap.position.y + 1.3, 2.5);
    chassisGroup.add(barR, barB);
  } else if (isAirportService) {
    beaconAmber = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 7.2), beaconAmber);
    bar.position.set(-2.5, roofCap.position.y + 1.5, 0);
    chassisGroup.add(bar);
  }

  const smokeCloud = new THREE.Mesh(
    new THREE.DodecahedronGeometry(4.5, 0),
    new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 })
  );
  smokeCloud.position.set(length * 0.32, bodyH + 6, 0);
  smokeCloud.visible = false;
  chassisGroup.add(smokeCloud);

  // Toggleable Car/SUV Visual Modifications (bodyKit: 1 = Spor Aero, 2 = Yarış GT)
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.25,
    metalness: 0.65,
  });
  const exhaustGlowMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.2,
    metalness: 0.9,
  });

  // Level 1: Spor Aero (front lip splitter, side skirts, sporty rear lip spoiler, dual chrome exhaust)
  const modAeroGroup1 = new THREE.Group();
  const fSplitter1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.55, width + 1.0), carbonMat);
  fSplitter1.position.set(length * 0.5 + 1.0, groundClearance + 0.35, 0);
  modAeroGroup1.add(fSplitter1);
  for (const sz of [-width * 0.5 - 0.35, width * 0.5 + 0.35]) {
    const skirt1 = new THREE.Mesh(new THREE.BoxGeometry(length * 0.56, 0.65, 0.95), carbonMat);
    skirt1.position.set(0, groundClearance + 0.55, sz);
    modAeroGroup1.add(skirt1);
  }
  const rearLip1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, width * 0.88), carbonMat);
  rearLip1.position.set(-length * 0.5 + 1.4, groundClearance + bodyH + 0.85, 0);
  modAeroGroup1.add(rearLip1);
  for (const ez of [-width * 0.22, width * 0.22]) {
    const pipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.2, 10), exhaustGlowMat);
    pipe1.rotation.z = Math.PI * 0.5;
    pipe1.position.set(-length * 0.5 - 1.15, groundClearance + 0.85, ez);
    modAeroGroup1.add(pipe1);
  }
  modAeroGroup1.visible = false;
  chassisGroup.add(modAeroGroup1);

  // Level 2: Yarış GT (wide splitter + corner canards, twin-strut tall GT wing, diffuser, quad hypercar exhaust)
  const modAeroGroup2 = new THREE.Group();
  const fSplitter2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.65, width + 2.4), carbonMat);
  fSplitter2.position.set(length * 0.5 + 1.5, groundClearance + 0.25, 0);
  modAeroGroup2.add(fSplitter2);
  for (const cz of [-width * 0.5 - 0.9, width * 0.5 + 0.9]) {
    const canard = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 1.3), bodyMat);
    canard.position.set(length * 0.5 + 0.7, groundClearance + 1.6, cz);
    canard.rotation.x = cz > 0 ? 0.25 : -0.25;
    modAeroGroup2.add(canard);
  }
  const wingStrutL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.6, 0.55), carbonMat);
  wingStrutL.position.set(-length * 0.5 + 1.2, groundClearance + bodyH + 2.6, -width * 0.24);
  const wingStrutR = wingStrutL.clone();
  wingStrutR.position.z = width * 0.24;
  const gtWing = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.65, width + 2.2), carbonMat);
  gtWing.position.set(-length * 0.5 + 1.0, groundClearance + bodyH + 5.0, 0);
  gtWing.rotation.z = 0.08;
  modAeroGroup2.add(wingStrutL, wingStrutR, gtWing);
  for (const ez of [-width * 0.36, width * 0.36]) {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.2, 0.45), bodyMat);
    endplate.position.set(-length * 0.5 + 1.0, groundClearance + bodyH + 4.9, ez * 1.48);
    modAeroGroup2.add(endplate);
  }
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, width * 0.72), carbonMat);
  diffuser.position.set(-length * 0.5 - 0.9, groundClearance + 0.9, 0);
  modAeroGroup2.add(diffuser);
  for (const ez of [-width * 0.28, -width * 0.14, width * 0.14, width * 0.28]) {
    const pipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 2.6, 10), exhaustGlowMat);
    pipe2.rotation.z = Math.PI * 0.5;
    pipe2.position.set(-length * 0.5 - 1.35, groundClearance + 0.95, ez);
    modAeroGroup2.add(pipe2);
  }
  modAeroGroup2.visible = false;
  chassisGroup.add(modAeroGroup2);

  return {
    group,
    chassisGroup,
    isAircraft: false,
    doorPivot,
    wheels,
    tailLights,
    sirenRed,
    sirenBlue,
    beaconAmber,
    smokeCloud,
    cargoMesh,
    modAeroGroup1,
    modAeroGroup2,
  };
}

export function createAircraftRig(type: string, overrideColor?: string): VehicleRig {
  const def = getAircraftById(type);
  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: overrideColor || def.colorPrimary,
    roughness: 0.28,
    metalness: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.colorAccent,
    roughness: 0.32,
    metalness: 0.45,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.85,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.28 });

  const rc = def.rigClass;
  const L = def.length;
  const W = def.wingspan;
  const fuseLen = 52 * L;
  const fuseR = rc === 'airliner' || rc === 'cargo' ? 6.6 : rc === 'glider' ? 3.2 : 4.5;

  // Fuselage
  const fuseGeo = new THREE.CylinderGeometry(fuseR * 0.86, fuseR, fuseLen, 14);
  fuseGeo.rotateZ(-Math.PI * 0.5);
  const fuselage = new THREE.Mesh(fuseGeo, bodyMat);
  fuselage.position.y = rc === 'seaplane' ? 12.5 : 10.5;
  fuselage.castShadow = true;
  chassisGroup.add(fuselage);

  // Nose Cone
  const noseLen = rc === 'fighter' ? 18 : rc === 'airliner' || rc === 'jet' ? 14 : 11;
  const noseGeo = new THREE.ConeGeometry(fuseR * 0.86, noseLen, 14);
  noseGeo.rotateZ(-Math.PI * 0.5);
  const nose = new THREE.Mesh(noseGeo, rc === 'fighter' || rc === 'airliner' ? bodyMat : accentMat);
  nose.position.set(fuseLen * 0.5 + noseLen * 0.5, fuselage.position.y, 0);
  chassisGroup.add(nose);

  // Accent livery stripe along fuselage
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(fuseLen * 0.85, 1.4, fuseR * 1.98),
    accentMat
  );
  stripe.position.set(0, fuselage.position.y, 0);
  chassisGroup.add(stripe);

  // Cockpit Canopy
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(15 * L, fuseR * 0.9, fuseR * 1.25),
    glassMat
  );
  canopy.position.set(fuseLen * 0.24, fuselage.position.y + fuseR * 0.85, 0);
  chassisGroup.add(canopy);

  // Wings per archetype
  const span = 66 * W;
  if (rc === 'fighter') {
    // Delta Swept Wing
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(26, 1.2, span * 0.48), bodyMat);
    wingL.position.set(-4, fuselage.position.y - 0.5, -span * 0.26);
    wingL.rotation.y = 0.34;
    wingL.castShadow = true;
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(26, 1.2, span * 0.48), bodyMat);
    wingR.position.set(-4, fuselage.position.y - 0.5, span * 0.26);
    wingR.rotation.y = -0.34;
    wingR.castShadow = true;
    chassisGroup.add(wingL, wingR);
  } else if (rc === 'biplane') {
    const lowWing = new THREE.Mesh(new THREE.BoxGeometry(13, 1.2, span * 0.92), bodyMat);
    lowWing.position.set(3, fuselage.position.y - 2.2, 0);
    lowWing.castShadow = true;
    const topWing = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, span), accentMat);
    topWing.position.set(4, fuselage.position.y + 7.2, 0);
    topWing.castShadow = true;
    chassisGroup.add(lowWing, topWing);
    for (const sz of [-span * 0.32, span * 0.32]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 9.4, 6), metalMat);
      strut.position.set(3.5, fuselage.position.y + 2.5, sz);
      chassisGroup.add(strut);
    }
  } else {
    const wingY =
      rc === 'prop' || rc === 'cargo' || rc === 'seaplane'
        ? fuselage.position.y + fuseR * 0.72
        : fuselage.position.y - 0.6;
    const chord = rc === 'glider' ? 9.5 : rc === 'airliner' || rc === 'cargo' ? 20 : 15;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(chord, 1.5, span), bodyMat);
    wing.position.set(2, wingY, 0);
    wing.castShadow = true;
    chassisGroup.add(wing);

    // Wingtip accent plates
    for (const wz of [-span * 0.5, span * 0.5]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(chord * 0.85, 2.2, 1.8), accentMat);
      tip.position.set(2, wingY + 0.4, wz);
      chassisGroup.add(tip);
    }
  }

  // Double-Deck Upper Fuselage Hump on Airbus A380!
  if (type === 'plane_a380') {
    const upperGeo = new THREE.CylinderGeometry(fuseR * 0.72, fuseR * 0.76, fuseLen * 0.88, 14);
    upperGeo.rotateZ(-Math.PI * 0.5);
    const upperDeck = new THREE.Mesh(upperGeo, bodyMat);
    upperDeck.position.set(-2, fuselage.position.y + fuseR * 0.62, 0);
    upperDeck.castShadow = true;
    chassisGroup.add(upperDeck);
  }

  // Distinctive Airbus BelugaXL Whale Super-Transporter Upper Cargo Hump & Smiling Cockpit Livery
  if (type === 'plane_beluga') {
    const whaleGeo = new THREE.SphereGeometry(fuseR * 1.48, 16, 12);
    whaleGeo.scale(fuseLen * 0.032, 1.18, 0.96);
    const whaleHump = new THREE.Mesh(whaleGeo, bodyMat);
    whaleHump.position.set(fuseLen * 0.04, fuselage.position.y + fuseR * 1.06, 0);
    whaleHump.castShadow = true;
    chassisGroup.add(whaleHump);

    // Blue XL forehead cap & whale eyes/smile accents
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const ez of [-fuseR * 0.85, fuseR * 0.85]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(1.35, 8, 8), eyeMat);
      eye.position.set(fuseLen * 0.45, fuselage.position.y + fuseR * 0.62, ez);
      chassisGroup.add(eye);
    }
    const smile = new THREE.Mesh(new THREE.BoxGeometry(10, 0.95, fuseR * 1.5), eyeMat);
    smile.position.set(fuseLen * 0.47, fuselage.position.y - fuseR * 0.25, 0);
    chassisGroup.add(smile);

    // Twin horizontal tail endplates (BelugaXL signature fins)
    for (const ez of [-12 * W, 12 * W]) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(9 * L, 9.5, 1.3), accentMat);
      endplate.position.set(-fuseLen * 0.44, fuselage.position.y + 1.8, ez);
      chassisGroup.add(endplate);
    }
  }

  // Distinct Airbus A320neo Black Bandit Cockpit Mask & Hürkuş Stepped Tandem Canopy
  if (type === 'plane_a320neo') {
    const mask = new THREE.Mesh(
      new THREE.BoxGeometry(8, 2.6, fuseR * 1.48),
      glassMat
    );
    mask.position.set(fuseLen * 0.43, fuselage.position.y + fuseR * 0.42, 0);
    chassisGroup.add(mask);
  }
  if (type === 'plane_hurkus') {
    const rearCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(10, fuseR * 0.72, fuseR * 1.05),
      glassMat
    );
    rearCanopy.position.set(fuseLen * 0.04, fuselage.position.y + fuseR * 0.92, 0);
    chassisGroup.add(rearCanopy);
  }

  // F-16 Ventral Chin Air Intake
  if (type === 'plane_f16') {
    const intake = new THREE.Mesh(
      new THREE.BoxGeometry(16, 3.2, 5.2),
      metalMat
    );
    intake.position.set(fuseLen * 0.16, fuselage.position.y - fuseR * 0.82, 0);
    chassisGroup.add(intake);
  }

  // Wingtip Navigation Lights (Red port, Green starboard)
  const navPort = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  navPort.position.set(2, fuselage.position.y + 1, -span * 0.5);
  const navStbd = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  navStbd.position.set(2, fuselage.position.y + 1, span * 0.5);
  chassisGroup.add(navPort, navStbd);

  // Tail Assembly
  const tailX = -fuseLen * 0.44;
  const tailH = new THREE.Mesh(new THREE.BoxGeometry(9 * L, 1.2, 24 * W), bodyMat);
  tailH.position.set(tailX, fuselage.position.y + 1.5, 0);
  chassisGroup.add(tailH);

  // Single Vertical Tail on F-16; Canted Twin Tails on F-35 & TAI KAAN
  if (rc === 'fighter' && type !== 'plane_f16') {
    for (const tz of [-4.4, 4.4]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(12, 12.5, 1.2), type === 'plane_kaan' ? accentMat : bodyMat);
      fin.position.set(tailX, fuselage.position.y + 7.2, tz);
      fin.rotation.x = tz < 0 ? 0.3 : -0.3;
      chassisGroup.add(fin);
    }
  } else {
    const tailV = new THREE.Mesh(new THREE.BoxGeometry(10.5 * L, 12.5 * L, 1.5), accentMat);
    tailV.position.set(tailX, fuselage.position.y + 7.0 * L, 0);
    chassisGroup.add(tailV);
  }

  // Fire Tanker Belly Pod on plane_fire
  if (type === 'plane_fire') {
    const bellyTank = new THREE.Mesh(new THREE.BoxGeometry(24, 3.6, 8.5), accentMat);
    bellyTank.position.set(2, fuselage.position.y - fuseR - 0.8, 0);
    chassisGroup.add(bellyTank);
  }

  // Landing Gear OR Seaplane Pontoons
  const gearGroup = new THREE.Group();
  const strutMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.9 });

  const gearWheels: THREE.Mesh[] = [];
  if (rc === 'seaplane') {
    for (const pz of [-9.5, 9.5]) {
      const pontoon = new THREE.Mesh(new THREE.BoxGeometry(36, 3.8, 4.8), accentMat);
      pontoon.position.set(4, 2.2, pz);
      const strutF = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 9, 6), strutMat);
      strutF.position.set(10, 6.5, pz);
      const strutR = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 9, 6), strutMat);
      strutR.position.set(-4, 6.5, pz);
      gearGroup.add(pontoon, strutF, strutR);
    }
  } else {
    const wheelR = type === 'plane_bush' ? 3.8 : rc === 'airliner' || rc === 'cargo' ? 3.2 : 2.3;
    const gearSpan = rc === 'airliner' || rc === 'cargo' ? 14 : 10;
    for (const [gx, gz] of [
      [fuseLen * 0.3, 0],
      [-4, -gearSpan],
      [-4, gearSpan],
    ]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 7.5, 8), strutMat);
      strut.position.set(gx, 4.8, gz);
      const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 2.0, 10);
      tireGeo.rotateX(Math.PI * 0.5);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.position.set(gx, wheelR, gz);
      gearGroup.add(strut, tire);
      gearWheels.push(tire);
    }
  }
  chassisGroup.add(gearGroup);

  // Propellers & Jet Engines
  const propellers: THREE.Object3D[] = [];
  let afterburner: THREE.Mesh | undefined;

  const makeProp = (px: number, py: number, pz: number, bladeLen: number) => {
    const propGroup = new THREE.Group();
    propGroup.position.set(px, py, pz);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 8), accentMat);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, bladeLen, 1.7), metalMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.7, bladeLen), metalMat);
    propGroup.add(hub, b1, b2);
    chassisGroup.add(propGroup);
    propellers.push(propGroup);
  };

  if (rc === 'prop' || rc === 'biplane' || rc === 'seaplane') {
    makeProp(fuseLen * 0.5 + noseLen + 0.5, fuselage.position.y, 0, 16);
  } else if (rc === 'twin') {
    for (const ez of [-14 * W, 14 * W]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(12, 4.2, 4.4), accentMat);
      pod.position.set(5, fuselage.position.y - 0.5, ez);
      chassisGroup.add(pod);
      makeProp(11.5, fuselage.position.y - 0.5, ez, 12.5);
    }
  } else if (rc === 'cargo') {
    if (type === 'plane_beluga') {
      // Twin massive Rolls-Royce Trent 700 high-bypass turbofans under wings
      const podGeo = new THREE.CylinderGeometry(4.3, 4.6, 17, 12);
      podGeo.rotateZ(-Math.PI * 0.5);
      for (const ez of [-span * 0.21, span * 0.21]) {
        const pod = new THREE.Mesh(podGeo, accentMat);
        pod.position.set(6, fuselage.position.y - 3.6, ez);
        chassisGroup.add(pod);
      }
    } else {
      for (const ez of [-16 * W, -30 * W, 16 * W, 30 * W]) {
        const pod = new THREE.Mesh(new THREE.BoxGeometry(11, 3.8, 3.8), accentMat);
        pod.position.set(6, fuselage.position.y + fuseR * 0.5, ez);
        chassisGroup.add(pod);
        makeProp(12, fuselage.position.y + fuseR * 0.5, ez, 11.5);
      }
    }
  } else if (rc === 'airliner') {
    const isA380 = type === 'plane_a380';
    const isNeo = type === 'plane_a320neo' || type === 'plane_b787';
    const podR = isA380 ? 4.4 : isNeo ? 4.1 : 3.4;
    const podGeo = new THREE.CylinderGeometry(podR, podR * 1.06, isA380 ? 18 : 15, 12);
    podGeo.rotateZ(-Math.PI * 0.5);
    const engineZs = isA380
      ? [-span * 0.19, -span * 0.35, span * 0.19, span * 0.35]
      : [-span * 0.22, span * 0.22];
    for (const pz of engineZs) {
      const pod = new THREE.Mesh(podGeo, accentMat);
      pod.position.set(5, fuselage.position.y - 3.8, pz);
      chassisGroup.add(pod);
    }
  } else if (rc === 'jet' || rc === 'fighter') {
    const podGeo = new THREE.CylinderGeometry(2.6, 2.8, 14, 10);
    podGeo.rotateZ(-Math.PI * 0.5);
    if (rc === 'jet') {
      for (const pz of [-9, 9]) {
        const pod = new THREE.Mesh(podGeo, accentMat);
        pod.position.set(-16 * L, fuselage.position.y + 1.5, pz);
        chassisGroup.add(pod);
      }
    }
    const abGeo = new THREE.ConeGeometry(type === 'plane_kaan' ? 2.4 : 3.2, 14, 10);
    abGeo.rotateZ(Math.PI * 0.5);
    afterburner = new THREE.Mesh(
      abGeo,
      new THREE.MeshBasicMaterial({ color: type === 'plane_f35' || type === 'plane_kaan' ? 0x38bdf8 : 0xf97316, transparent: true, opacity: 0.88 })
    );
    afterburner.position.set(-fuseLen * 0.5 - 6, fuselage.position.y, 0);
    afterburner.visible = false;
    chassisGroup.add(afterburner);
  }

  return {
    group,
    chassisGroup,
    isAircraft: true,
    propeller: propellers[0],
    propellers,
    afterburner,
    gearGroup,
    wheels: gearWheels,
  };
}

export function createFarmAnimalRig(species: 'cow' | 'sheep' | 'chicken'): AnimalRig {
  const group = new THREE.Group();
  const legs: THREE.Mesh[] = [];

  if (species === 'cow') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
    const spotMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(13, 6.8, 6.6), whiteMat);
    body.position.y = 7.2;
    body.castShadow = true;
    const spot = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.2, 6.8), spotMat);
    spot.position.set(-1, 7.6, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.0, 4.0), spotMat);
    head.position.set(7.8, 9.2, 0);
    for (const [lx, lz] of [
      [4.5, -2.1],
      [4.5, 2.1],
      [-4.5, -2.1],
      [-4.5, 2.1],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.8, 1.4), whiteMat);
      leg.position.set(lx, 2.4, lz);
      legs.push(leg);
      group.add(leg);
    }
    group.add(body, spot, head);
    return { group, legs, head };
  }

  if (species === 'sheep') {
    const woolMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.95 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(4.4, 0), woolMat);
    body.scale.set(1.25, 0.95, 0.95);
    body.position.y = 5.4;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.8, 2.6), darkMat);
    head.position.set(5.4, 6.6, 0);
    for (const [lx, lz] of [
      [2.6, -1.6],
      [2.6, 1.6],
      [-2.6, -1.6],
      [-2.6, 1.6],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.4, 1.0), darkMat);
      leg.position.set(lx, 1.7, lz);
      legs.push(leg);
      group.add(leg);
    }
    group.add(body, head);
    return { group, legs, head };
  }

  // Chicken
  const featherMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
  const combMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b });
  const body = new THREE.Mesh(new THREE.SphereGeometry(2.1, 8, 8), featherMat);
  body.scale.set(1.25, 1.0, 0.95);
  body.position.y = 3.0;
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 8), featherMat);
  head.position.set(2.2, 4.6, 0);
  const comb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.4), combMat);
  comb.position.set(2.1, 5.7, 0);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.1, 6), beakMat);
  beak.rotation.z = -Math.PI * 0.5;
  beak.position.set(3.5, 4.5, 0);
  for (const lz of [-0.7, 0.7]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.8, 0.4), beakMat);
    leg.position.set(0, 0.9, lz);
    legs.push(leg);
    group.add(leg);
  }
  group.add(body, head, comb, beak);
  return { group, legs, head };
}

export function addArchitecturalLandmarkDetails(
  bGroup: THREE.Group,
  b: CityBuilding
): void {
  // Mosque dome + minaret
  if (b.brandKind === 'mosque') {
    const domeMat = new THREE.MeshStandardMaterial({
      color: 0x065f46,
      roughness: 0.35,
      metalness: 0.35,
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 });

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(b.w * 0.34, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      domeMat
    );
    dome.position.set(0, b.height + 2, 0);
    dome.castShadow = true;

    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 12, 8), goldMat);
    finial.position.set(0, b.height + b.w * 0.34 + 6, 0);

    // Slender Minaret at corner
    const minaret = new THREE.Mesh(
      new THREE.CylinderGeometry(7.5, 9.5, b.height + 95, 12),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 })
    );
    minaret.position.set(b.w * 0.42, (b.height + 95) * 0.5, -b.h * 0.38);
    minaret.castShadow = true;

    const balcony = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 10, 4.5, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
    );
    balcony.position.set(b.w * 0.42, b.height + 55, -b.h * 0.38);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(8.2, 26, 12), domeMat);
    spire.position.set(b.w * 0.42, b.height + 108, -b.h * 0.38);

    bGroup.add(dome, finial, minaret, balcony, spire);
    return;
  }

  // Concrete plant silos
  if (b.brandKind === 'concrete') {
    const siloMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.45, roughness: 0.4 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
    for (const sx of [-b.w * 0.24, b.w * 0.24]) {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, b.height + 44, 14), siloMat);
      silo.position.set(sx, (b.height + 44) * 0.5, -b.h * 0.15);
      silo.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(24.6, 24.6, 10, 14), stripeMat);
      band.position.set(sx, b.height + 24, -b.h * 0.15);
      bGroup.add(silo, band);
    }
    return;
  }

  // Airport Control Tower with glass cab & rotating radar dish
  if (b.brandKind === 'airport_tower') {
    const cabMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.48,
      roughness: 0.12,
      metalness: 0.85,
    });
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(b.w * 0.72, b.w * 0.52, 22, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 })
    );
    collar.position.y = b.height + 10;
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.78, b.w * 0.7, 28, 8), cabMat);
    cab.position.y = b.height + 34;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(b.w * 0.62, b.w * 0.84, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    cap.position.y = b.height + 54;

    const radarDish = new THREE.Group();
    radarDish.position.y = b.height + 68;
    radarDish.userData.isRadarDish = true;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2, 16, 6), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
    const bar = new THREE.Mesh(new THREE.BoxGeometry(36, 4.5, 3), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.6 }));
    bar.position.y = 6;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    beacon.position.y = 12;
    radarDish.add(mast, bar, beacon);

    bGroup.add(collar, cab, cap, radarDish);
    return;
  }

  // Airport Open Hangar Arch Roof & Hazard Columns
  if (b.brandKind === 'hangar') {
    const archGeo = new THREE.CylinderGeometry(b.h * 0.5, b.h * 0.5, b.w + 4, 14, 1, false, 0, Math.PI);
    archGeo.rotateZ(Math.PI * 0.5);
    const arch = new THREE.Mesh(
      archGeo,
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.55, roughness: 0.42 })
    );
    arch.position.y = b.height;
    arch.scale.set(1, 0.52, 1);
    const bayDoor = new THREE.Mesh(
      new THREE.BoxGeometry(10, b.height * 0.78, b.h * 0.74),
      new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.9 })
    );
    bayDoor.position.set(b.w * 0.5 + 0.4, b.height * 0.39, 0);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(12, 6, b.h * 0.8),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    stripe.position.set(b.w * 0.5 + 0.5, b.height * 0.82, 0);
    bGroup.add(arch, bayDoor, stripe);
    return;
  }

  // Aviation Fuel Depot Cylindrical Tanks
  if (b.brandKind === 'fuel_depot') {
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.45, roughness: 0.35 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
    for (const tz of [-b.h * 0.24, b.h * 0.24]) {
      const tankGeo = new THREE.CylinderGeometry(20, 20, b.w * 0.75, 14);
      tankGeo.rotateZ(Math.PI * 0.5);
      const tank = new THREE.Mesh(tankGeo, tankMat);
      tank.position.set(0, b.height + 16, tz);
      tank.castShadow = true;
      const bandGeo = new THREE.CylinderGeometry(20.6, 20.6, 12, 14);
      bandGeo.rotateZ(Math.PI * 0.5);
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.set(0, b.height + 16, tz);
      bGroup.add(tank, band);
    }
    return;
  }

  // Power Plant Hyperbolic Cooling Tower & Exhaust Stack
  if (b.brandKind === 'power_plant') {
    const towerMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(32, 48, 128, 18), towerMat);
    tower.position.set(-b.w * 0.25, b.height + 54, -b.h * 0.2);
    tower.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(34, 36, 12, 18), stripeMat);
    stripe.position.set(-b.w * 0.25, b.height + 98, -b.h * 0.2);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(8, 12, 165, 12), towerMat);
    stack.position.set(b.w * 0.32, b.height + 72, -b.h * 0.24);
    stack.castShadow = true;
    const stackCap = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 14, 12), stripeMat);
    stackCap.position.set(b.w * 0.32, b.height + 148, -b.h * 0.24);
    bGroup.add(tower, stripe, stack, stackCap);
    return;
  }

  // Yenişehir Port Container Gantry Crane
  if (b.brandKind === 'port_crane') {
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.45, roughness: 0.45 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 });
    const mastL = new THREE.Mesh(new THREE.BoxGeometry(10, 118, 10), orangeMat);
    mastL.position.set(-b.w * 0.28, b.height + 59, -b.h * 0.2);
    const mastR = new THREE.Mesh(new THREE.BoxGeometry(10, 118, 10), orangeMat);
    mastR.position.set(-b.w * 0.28, b.height + 59, b.h * 0.2);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(b.w * 1.15, 9, 16), orangeMat);
    boom.position.set(b.w * 0.1, b.height + 114, 0);
    boom.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(18, 14, 16), steelMat);
    cabin.position.set(b.w * 0.32, b.height + 102, 0);
    bGroup.add(mastL, mastR, boom, cabin);
    return;
  }

  // Yemeksepeti Magenta Delivery Hub Awning & Roof Beacon Box
  if (b.brandKind === 'yemeksepeti') {
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.4 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfdf2f8, roughness: 0.45 });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.92, 5.5, 28), pinkMat);
    awning.position.set(0, 26, b.h * 0.5 + 14);
    awning.castShadow = true;
    const bagSign = new THREE.Mesh(new THREE.BoxGeometry(36, 26, 24), pinkMat);
    bagSign.position.set(0, b.height + 16, 0);
    const bagStripe = new THREE.Mesh(new THREE.BoxGeometry(38, 6, 26), whiteMat);
    bagStripe.position.set(0, b.height + 16, 0);
    bGroup.add(awning, bagSign, bagStripe);
    return;
  }

  // Turkish pitched terracotta roof for houses, farms, schools
  if (
    b.brandKind === 'house' ||
    b.brandKind === 'farm' ||
    b.brandKind === 'livestock' ||
    b.brandKind === 'school' ||
    b.brandKind === 'poultry' ||
    b.brandKind === 'gunshop'
  ) {
    const roofGeo = new THREE.ConeGeometry(Math.max(b.w, b.h) * 0.72, 26, 4);
    roofGeo.rotateY(Math.PI * 0.25);
    const roofMesh = new THREE.Mesh(
      roofGeo,
      new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.72 })
    );
    roofMesh.scale.set(b.w / Math.max(b.w, b.h), 1, b.h / Math.max(b.w, b.h));
    roofMesh.position.y = b.height + 15;
    roofMesh.castShadow = true;
    bGroup.add(roofMesh);
  }
}
