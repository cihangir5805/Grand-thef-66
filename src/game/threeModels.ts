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

  // 1. MOTORCYCLE (motor) & BICYCLE (bisiklet)
  if (type === 'motor' || type === 'bisiklet') {
    const isBike = type === 'bisiklet';
    const wheels: THREE.Mesh[] = [];
    const wRadius = isBike ? 4.3 : 4.0;
    const wTube = isBike ? 0.65 : 1.35;
    const wheelGeo = new THREE.TorusGeometry(wRadius, wTube, 8, 16);

    const wFront = new THREE.Mesh(wheelGeo, tireMat);
    wFront.position.set(isBike ? 8.5 : 9.2, wRadius + 0.6, 0);
    wFront.castShadow = true;
    const wRear = new THREE.Mesh(wheelGeo, tireMat);
    wRear.position.set(isBike ? -8.5 : -9.2, wRadius + 0.6, 0);
    wRear.castShadow = true;
    group.add(wFront, wRear);
    wheels.push(wFront, wRear);

    // Frame & Fork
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

    // Seated Rider Figure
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

  // 3. CARS / SUVS / VANS / TOFAŞ / IX35 / AIRPORT FOLLOW-ME / POLICE
  const isVan = type === 'van';
  const isSuv = type === 'ix35' || type === 'havalimani_araci';
  const isTofas = type === 'tofas';
  const isPolice = isPoliceFlag || type === 'police';
  const isAirportService = type === 'havalimani_araci';

  const length = isVan ? 44 : isSuv ? 40 : 38;
  const width = isVan ? 21.5 : isSuv ? 20.5 : 18.8;
  const bodyH = isVan ? 11.2 : isSuv ? 9.2 : 7.6;
  const groundClearance = isSuv ? 4.2 : 3.0;

  const lowerChassis = new THREE.Mesh(new THREE.BoxGeometry(length, bodyH, width), bodyMat);
  lowerChassis.position.y = bodyH * 0.5 + groundClearance;
  lowerChassis.castShadow = true;
  lowerChassis.receiveShadow = true;
  chassisGroup.add(lowerChassis);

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

  // Classic Tofaş Şahin black side molding & three-box trunk silhouette
  if (isTofas) {
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(length * 0.96, 1.0, width + 0.3),
      darkMat
    );
    trim.position.y = groundClearance + 2.8;
    chassisGroup.add(trim);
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
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.8), darkMat);
  mirror.position.set(-1.5, bodyH * 0.42, -0.9);
  doorPivot.add(doorPanel, mirror);
  chassisGroup.add(doorPivot);

  // Cabin Greenhouse
  const cabinLen = isVan ? length * 0.74 : isSuv ? length * 0.58 : length * 0.48;
  const cabinH = isVan ? 8.0 : isSuv ? 6.8 : 6.2;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(cabinLen, cabinH, width * 0.84),
    darkMat
  );
  cabin.position.set(isVan ? -2 : isSuv ? -2.8 : -1.8, bodyH + groundClearance + cabinH * 0.44, 0);
  cabin.castShadow = true;
  chassisGroup.add(cabin);

  // Painted Roof Cap & SUV Roof Rails
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(cabinLen * 0.86, 0.9, width * 0.82),
    bodyMat
  );
  roofCap.position.set(cabin.position.x, cabin.position.y + cabinH * 0.48, 0);
  chassisGroup.add(roofCap);

  if (isSuv) {
    for (const rz of [-width * 0.34, width * 0.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(cabinLen * 0.75, 0.8, 0.9), metalMat);
      rail.position.set(cabin.position.x, roofCap.position.y + 0.7, rz);
      chassisGroup.add(rail);
    }
  }

  // Front Grille & Bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, width * 0.97), darkMat);
  frontBumper.position.set(length * 0.5 + 0.5, groundClearance + 1.4, 0);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, width * 0.97), darkMat);
  rearBumper.position.set(-length * 0.5 - 0.4, groundClearance + 1.4, 0);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, width * 0.45), metalMat);
  grille.position.set(length * 0.5 + 0.25, groundClearance + bodyH * 0.55, 0);
  chassisGroup.add(frontBumper, rearBumper, grille);

  // Wheels
  const wheels: THREE.Mesh[] = [];
  const wheelR = isSuv ? 4.2 : 3.6;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 2.6, 14);
  wheelGeo.rotateX(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, 2.75, 10);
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
    w.add(new THREE.Mesh(rimGeo, rimMat));
    group.add(w);
    wheels.push(w);
  }

  // Headlights & Taillights
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tailLights = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
  for (const pz of [-width * 0.34, width * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(1, 2.1, 3.4), headMat);
    hl.position.set(length * 0.5 + 0.25, groundClearance + bodyH * 0.62, pz);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1, 2.1, 3.4), tailLights);
    tl.position.set(-length * 0.5 - 0.25, groundClearance + bodyH * 0.62, pz);
    chassisGroup.add(hl, tl);
  }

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

  if (rc === 'fighter') {
    for (const tz of [-4.2, 4.2]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(11, 11, 1.2), accentMat);
      fin.position.set(tailX, fuselage.position.y + 6.5, tz);
      fin.rotation.x = tz < 0 ? 0.22 : -0.22;
      chassisGroup.add(fin);
    }
  } else {
    const tailV = new THREE.Mesh(new THREE.BoxGeometry(10.5 * L, 12 * L, 1.5), accentMat);
    tailV.position.set(tailX, fuselage.position.y + 6.8 * L, 0);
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
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 2.0, 10), tireMat);
      tire.rotation.x = Math.PI * 0.5;
      tire.position.set(gx, wheelR, gz);
      gearGroup.add(strut, tire);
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
    for (const ez of [-16 * W, -30 * W, 16 * W, 30 * W]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(11, 3.8, 3.8), accentMat);
      pod.position.set(6, fuselage.position.y + fuseR * 0.5, ez);
      chassisGroup.add(pod);
      makeProp(12, fuselage.position.y + fuseR * 0.5, ez, 11.5);
    }
  } else if (rc === 'airliner') {
    const podGeo = new THREE.CylinderGeometry(3.6, 3.8, 15, 12);
    podGeo.rotateZ(-Math.PI * 0.5);
    for (const pz of [-22, 22]) {
      const pod = new THREE.Mesh(podGeo, accentMat);
      pod.position.set(5, fuselage.position.y - 3.6, pz);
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
    const abGeo = new THREE.ConeGeometry(3.2, 12, 10);
    abGeo.rotateZ(Math.PI * 0.5);
    afterburner = new THREE.Mesh(
      abGeo,
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
    );
    afterburner.position.set(-fuseLen * 0.5 - 5, fuselage.position.y, 0);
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
