import * as THREE from 'three';
import type {
  BusModelSpec,
  DoorMechanism,
  DoorRuntimeState,
  DoorSide,
  InteriorConfig,
  LiverySpec,
  VehicleIdentity,
} from '../types/simulator';
import type { DisplayTextures } from './DestinationDisplaySystem';
import type { LiverySystem } from './LiverySystem';

export interface DoorLeafRig {
  doorId: number;
  side: 'right' | 'left';
  leafIndex: 0 | 1;
  pivot: THREE.Group;
  leafMesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  width: number;
  isDouble: boolean;
}

export interface SeatSlot {
  position: THREE.Vector3;
  section: 'front' | 'rear';
  occupied: boolean;
  isStanding: boolean;
}

export interface BuiltBusRig {
  root: THREE.Group;
  frontBody: THREE.Group;
  rearBody: THREE.Group | null;
  bellowsRings: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  allWheelMeshes: THREE.Object3D[];
  steeringWheel: THREE.Group;
  wiperLeft: THREE.Group;
  wiperRight: THREE.Group;
  doorRigs: DoorLeafRig[];
  entryLights: THREE.PointLight[];
  cabinLights: THREE.PointLight[];
  headlightSpots: THREE.SpotLight[];
  headlightMeshes: THREE.Mesh[];
  brakeLightMeshes: THREE.Mesh[];
  reverseLightMeshes: THREE.Mesh[];
  leftBlinkerMeshes: THREE.Mesh[];
  rightBlinkerMeshes: THREE.Mesh[];
  validatorScreenMeshes: THREE.Mesh[];
  dashboardScreenMesh: THREE.Mesh;
  seatSlots: SeatSlot[];
  sidePanelMeshes: THREE.Mesh[];
  plateMeshes: THREE.Mesh[];
  dispose: () => void;
}

export class VehicleModelSystem {
  private liverySystem: LiverySystem;

  constructor(liverySystem: LiverySystem) {
    this.liverySystem = liverySystem;
  }

  buildBus(
    spec: BusModelSpec,
    livery: LiverySpec,
    identity: VehicleIdentity,
    displayTextures: DisplayTextures,
    doorSide: DoorSide,
    interior: InteriorConfig,
    dashboardTexture: THREE.CanvasTexture,
    validatorTexture: THREE.CanvasTexture,
    dirtiness = 0
  ): BuiltBusRig {
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const g = spec.geometry;
    const root = new THREE.Group();
    const frontBody = new THREE.Group();
    root.add(frontBody);

    const sideTexture = track(this.liverySystem.createSidePanelTexture(livery, identity, dirtiness));
    const plateTexture = track(
      this.liverySystem.createLicensePlateTexture(identity.registrationPlate, identity.plateVerified)
    );

    const bodyMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(livery.primaryColor),
        metalness: livery.metallic,
        roughness: livery.roughness + dirtiness * 0.25,
      })
    );
    const secondaryMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(livery.secondaryColor),
        metalness: livery.metallic * 0.8,
        roughness: livery.roughness + 0.08,
      })
    );
    const sidePanelMat = track(
      new THREE.MeshStandardMaterial({
        map: sideTexture,
        metalness: livery.metallic,
        roughness: livery.roughness + dirtiness * 0.2,
      })
    );
    const roofMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(livery.roofColor),
        metalness: 0.15,
        roughness: 0.42,
      })
    );
    const bumperMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(livery.bumperColor),
        metalness: 0.18,
        roughness: 0.45,
      })
    );
    const darkTrimMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x161b22,
        metalness: 0.2,
        roughness: 0.6,
      })
    );
    const chromeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xdbe3ec,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x182b3a,
        transparent: true,
        opacity: 1 - (1 - livery.windowTint) * 0.55,
        roughness: 0.08,
        metalness: 0.1,
        reflectivity: 0.85,
      })
    );
    const windshieldMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x8bb6d6,
        transparent: true,
        opacity: 0.34,
        roughness: 0.06,
        metalness: 0.08,
      })
    );
    const floorMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x2c3340,
        roughness: 0.85,
        metalness: 0.05,
      })
    );
    const seatMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(interior.seatColor || livery.interiorSeatColor),
        roughness: 0.72,
      })
    );
    const prioritySeatMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xea580c,
        roughness: 0.7,
      })
    );
    const poleMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(interior.handrailColor || livery.interiorPoleColor),
        metalness: 0.55,
        roughness: 0.28,
      })
    );
    const tireMat = track(
      new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.9, metalness: 0.05 })
    );
    const rimMat = track(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.82 })
    );

    const headlightColor =
      interior.headlightTint === 'warm_halogen'
        ? 0xfff1c9
        : interior.headlightTint === 'xenon_blue'
          ? 0xdbeafe
          : 0xffffff;
    const headlightMat = track(
      new THREE.MeshStandardMaterial({
        color: headlightColor,
        emissive: headlightColor,
        emissiveIntensity: 0.5,
      })
    );
    const brakeLightMat = track(
      new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.25 })
    );
    const reverseLightMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xffffff, emissiveIntensity: 0.0 })
    );
    const leftBlinkerMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xffa500, emissiveIntensity: 0.0 })
    );
    const rightBlinkerMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xffa500, emissiveIntensity: 0.0 })
    );

    const plateMat = track(new THREE.MeshStandardMaterial({ map: plateTexture, roughness: 0.35 }));
    const frontLedMat = track(
      new THREE.MeshBasicMaterial({ map: displayTextures.front, toneMapped: false })
    );
    const rearLedMat = track(
      new THREE.MeshBasicMaterial({ map: displayTextures.rear, toneMapped: false })
    );
    const sideLedMat = track(
      new THREE.MeshBasicMaterial({ map: displayTextures.side, toneMapped: false })
    );
    const interiorLedMat = track(
      new THREE.MeshBasicMaterial({ map: displayTextures.interior, toneMapped: false })
    );
    const validatorScreenMat = track(
      new THREE.MeshBasicMaterial({ map: validatorTexture, toneMapped: false })
    );
    const dashScreenMat = track(
      new THREE.MeshBasicMaterial({ map: dashboardTexture, toneMapped: false })
    );

    const frontWheelPivots: THREE.Group[] = [];
    const allWheelMeshes: THREE.Object3D[] = [];
    const doorRigs: DoorLeafRig[] = [];
    const entryLights: THREE.PointLight[] = [];
    const cabinLights: THREE.PointLight[] = [];
    const headlightSpots: THREE.SpotLight[] = [];
    const headlightMeshes: THREE.Mesh[] = [];
    const brakeLightMeshes: THREE.Mesh[] = [];
    const reverseLightMeshes: THREE.Mesh[] = [];
    const leftBlinkerMeshes: THREE.Mesh[] = [];
    const rightBlinkerMeshes: THREE.Mesh[] = [];
    const validatorScreenMeshes: THREE.Mesh[] = [];
    const seatSlots: SeatSlot[] = [];
    const sidePanelMeshes: THREE.Mesh[] = [];
    const plateMeshes: THREE.Mesh[] = [];
    const bellowsRings: THREE.Mesh[] = [];

    const frontLen = g.articulated ? (g.frontSectionLengthM ?? 10.5) : g.lengthM;
    const width = g.widthM;
    const halfW = width / 2;
    const floorY = g.floorHeightM;
    const bodyHeight = g.heightM - floorY;
    const roofY = g.heightM;
    const waistY = floorY + bodyHeight * 0.37;
    const winHeight = bodyHeight * 0.48;

    // Helper: create multi-piece 3D wheel
    const buildWheel = (radius: number, isSteerable: boolean, x: number, z: number, parent: THREE.Group) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, radius, z);
      parent.add(pivot);
      if (isSteerable) frontWheelPivots.push(pivot);

      const spinGroup = new THREE.Group();
      pivot.add(spinGroup);
      allWheelMeshes.push(spinGroup);

      const tireGeo = track(new THREE.CylinderGeometry(radius, radius, 0.3, 24));
      tireGeo.rotateZ(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      spinGroup.add(tire);

      const rimGeo = track(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, 0.32, 16));
      rimGeo.rotateZ(Math.PI / 2);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      spinGroup.add(rim);

      const hubGeo = track(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, 0.34, 10));
      hubGeo.rotateZ(Math.PI / 2);
      const hub = new THREE.Mesh(hubGeo, darkTrimMat);
      spinGroup.add(hub);

      // Spoke detail bar so wheel rotation is visibly crisp!
      const spokeGeo = track(new THREE.BoxGeometry(0.35, radius * 0.95, 0.08));
      const spoke = new THREE.Mesh(spokeGeo, darkTrimMat);
      spinGroup.add(spoke);
    };

    // Helper: build section shell (front or articulated rear)
    const buildSection = (
      parent: THREE.Group,
      section: 'front' | 'rear',
      secLen: number,
      hasFrontFace: boolean,
      hasRearFace: boolean
    ) => {
      const halfL = secLen / 2;

      // Chassis undercarriage & anti-slip interior floor
      const floorGeo = track(new THREE.BoxGeometry(width - 0.08, 0.14, secLen - 0.1));
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.position.set(0, floorY, 0);
      floorMesh.receiveShadow = true;
      parent.add(floorMesh);

      // Luggage bay skirt for intercity coaches (higher floor)
      if (g.bodyStyle === 'intercity_coach' && floorY > 0.7) {
        const skirtH = floorY - 0.34;
        const skirtGeo = track(new THREE.BoxGeometry(width - 0.02, skirtH, secLen - 0.4));
        const skirt = new THREE.Mesh(skirtGeo, secondaryMat);
        skirt.position.set(0, 0.34 + skirtH / 2, 0);
        skirt.castShadow = true;
        parent.add(skirt);
      }

      // Roof slab & cant rails
      const roofThick = 0.18;
      const roofGeo = track(new THREE.BoxGeometry(width, roofThick, secLen));
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.set(0, roofY - roofThick / 2, 0);
      roof.castShadow = true;
      roof.receiveShadow = true;
      parent.add(roof);

      // Interior ceiling panel
      const ceilingMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }));
      const ceilGeo = track(new THREE.PlaneGeometry(width - 0.18, secLen - 0.25));
      ceilGeo.rotateX(Math.PI / 2);
      const ceil = new THREE.Mesh(ceilGeo, ceilingMat);
      ceil.position.set(0, roofY - roofThick - 0.01, 0);
      parent.add(ceil);

      // Left & right side lower panels with cutouts for doors
      const sectionDoors = g.doors.filter((d) => d.section === section);
      const lowerH = waistY - floorY;

      const buildSideWall = (side: 'right' | 'left') => {
        const xSign = side === 'right' ? -1 : 1; // +Z forward => right side is -X in Three.js RH coordinates!
        const wallX = xSign * (halfW - 0.04);
        const activeOnThisSide = doorSide === 'both' || doorSide === side;
        const cutouts = activeOnThisSide
          ? sectionDoors
              .map((d) => ({ start: d.zOffset - d.width / 2, end: d.zOffset + d.width / 2 }))
              .sort((a, b) => a.start - b.start)
          : [];

        // Build solid wall segments between door cutouts
        let cursor = -halfL + 0.1;
        const segments: Array<{ z0: number; z1: number }> = [];
        for (const cut of cutouts) {
          if (cut.start > cursor + 0.05) {
            segments.push({ z0: cursor, z1: Math.min(halfL - 0.1, cut.start) });
          }
          cursor = Math.max(cursor, cut.end);
        }
        if (cursor < halfL - 0.12) {
          segments.push({ z0: cursor, z1: halfL - 0.1 });
        }

        for (const seg of segments) {
          const segLen = seg.z1 - seg.z0;
          if (segLen < 0.08) continue;
          const midZ = (seg.z0 + seg.z1) / 2;

          // Lower painted body panel
          const panelGeo = track(new THREE.BoxGeometry(0.08, lowerH, segLen));
          const panelMesh = new THREE.Mesh(panelGeo, sidePanelMat);
          panelMesh.position.set(wallX, floorY + lowerH / 2, midZ);
          panelMesh.castShadow = true;
          panelMesh.receiveShadow = true;
          parent.add(panelMesh);
          sidePanelMeshes.push(panelMesh);

          // Upper panoramic window glass
          const winGeo = track(new THREE.BoxGeometry(0.04, winHeight, segLen - 0.04));
          const winMesh = new THREE.Mesh(winGeo, glassMat);
          winMesh.position.set(wallX, waistY + winHeight / 2, midZ);
          parent.add(winMesh);

          // Window mullions / pillars
          const pillarCount = Math.max(1, Math.floor(segLen / 1.65));
          for (let i = 0; i <= pillarCount; i++) {
            const pz = seg.z0 + (segLen * i) / pillarCount;
            const pilGeo = track(new THREE.BoxGeometry(0.07, winHeight + 0.08, 0.07));
            const pil = new THREE.Mesh(pilGeo, darkTrimMat);
            pil.position.set(wallX, waistY + winHeight / 2, pz);
            parent.add(pil);
          }

          // Top header rail above window
          const topH = roofY - roofThick - (waistY + winHeight);
          if (topH > 0.04) {
            const topGeo = track(new THREE.BoxGeometry(0.08, topH, segLen));
            const topMesh = new THREE.Mesh(topGeo, bodyMat);
            topMesh.position.set(wallX, waistY + winHeight + topH / 2, midZ);
            parent.add(topMesh);
          }
        }

        // Build animated 3D doors in cutouts
        if (activeOnThisSide) {
          for (const d of sectionDoors) {
            const doorH = roofY - roofThick - floorY - 0.06;
            const doorTopY = floorY + doorH / 2 + 0.02;

            // Door frame arch
            const frameTopGeo = track(new THREE.BoxGeometry(0.1, 0.1, d.width + 0.1));
            const frameTop = new THREE.Mesh(frameTopGeo, darkTrimMat);
            frameTop.position.set(wallX, roofY - roofThick - 0.05, d.zOffset);
            parent.add(frameTop);

            // Entry step light
            const entryLight = new THREE.PointLight(0xfff4d6, 0, 3.2);
            entryLight.position.set(wallX + xSign * 0.25, roofY - 0.28, d.zOffset);
            parent.add(entryLight);
            entryLights.push(entryLight);

            const leafCount = d.leaves;
            const leafW = d.width / leafCount - 0.02;
            for (let li = 0; li < leafCount; li++) {
              const leafIdx = li as 0 | 1;
              const hingeZ =
                leafCount === 1
                  ? d.zOffset + d.width / 2
                  : leafIdx === 0
                    ? d.zOffset + d.width / 2
                    : d.zOffset - d.width / 2;

              const pivot = new THREE.Group();
              pivot.position.set(wallX, doorTopY, hingeZ);
              parent.add(pivot);

              // Door leaf mesh (glass upper + painted lower frame)
              const leafGeo = track(new THREE.BoxGeometry(0.06, doorH, leafW));
              const leafMesh = new THREE.Mesh(leafGeo, glassMat);
              const zCenterOffset = leafIdx === 0 ? -leafW / 2 : leafW / 2;
              leafMesh.position.set(0, 0, zCenterOffset);
              leafMesh.castShadow = true;
              pivot.add(leafMesh);

              // Painted door border & center rubber seal
              const frameBotGeo = track(new THREE.BoxGeometry(0.075, lowerH * 0.72, leafW));
              const frameBot = new THREE.Mesh(frameBotGeo, bodyMat);
              frameBot.position.set(0, -doorH / 2 + (lowerH * 0.72) / 2, zCenterOffset);
              pivot.add(frameBot);

              const handleGeo = track(new THREE.BoxGeometry(0.09, 0.5, 0.04));
              const handle = new THREE.Mesh(handleGeo, poleMat);
              handle.position.set(-xSign * 0.04, 0, zCenterOffset);
              pivot.add(handle);

              doorRigs.push({
                doorId: d.id,
                side,
                leafIndex: leafIdx,
                pivot,
                leafMesh,
                baseX: wallX,
                baseZ: hingeZ,
                width: leafW,
                isDouble: leafCount === 2,
              });
            }

            // 3D BakıKart Validator mounted beside boarding/entry doors inside the bus!
            if (d.allowBoarding && section === 'front') {
              const valGroup = new THREE.Group();
              valGroup.position.set(wallX - xSign * 0.34, floorY + 1.18, d.zOffset - d.width * 0.48);
              parent.add(valGroup);

              // Mounting grab pole
              const vPoleGeo = track(new THREE.CylinderGeometry(0.024, 0.024, roofY - floorY - 0.25, 10));
              const vPole = new THREE.Mesh(vPoleGeo, poleMat);
              vPole.position.set(0, 0.15, 0);
              valGroup.add(vPole);

              // BakıKart validator 3D casing (authentic Baku blue/charcoal angled box)
              const boxGeo = track(new THREE.BoxGeometry(0.16, 0.28, 0.12));
              const boxMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.3 }));
              const vBox = new THREE.Mesh(boxGeo, boxMat);
              vBox.position.set(0, 0.05, 0.06);
              vBox.rotation.x = -0.18;
              valGroup.add(vBox);

              // Validator glowing LCD screen + NFC tap target
              const scrGeo = track(new THREE.PlaneGeometry(0.13, 0.22));
              const scr = new THREE.Mesh(scrGeo, validatorScreenMat);
              scr.position.set(0, 0.06, 0.124);
              scr.rotation.x = -0.18;
              valGroup.add(scr);
              validatorScreenMeshes.push(scr);
            }
          }
        }

        // Side Electronic LED Destination Board (right side = boarding side)
        if (section === 'front' && side === 'right') {
          const sideLedGeo = track(new THREE.PlaneGeometry(1.18, 0.24));
          sideLedGeo.rotateY(-Math.PI / 2);
          const sideLed = new THREE.Mesh(sideLedGeo, sideLedMat);
          sideLed.position.set(wallX - 0.05, waistY + winHeight - 0.18, halfL * 0.32);
          parent.add(sideLed);
        }
      };

      buildSideWall('right');
      buildSideWall('left');

      // ==================== DISTINCT FRONT FASCIA ====================
      if (hasFrontFace) {
        const frontZ = halfL;

        // Minibus / Vintage Van hood nose (Sprinter / T1 / GAZ)
        const hasBonnet = g.bodyStyle === 'minibus_sprinter' || g.bodyStyle === 'vintage_van_t1';
        const noseExtra = hasBonnet ? 0.55 : 0;

        // Front lower bumper
        const bumperGeo = track(new THREE.BoxGeometry(width + 0.04, 0.38, 0.24 + noseExtra));
        const bumper = new THREE.Mesh(bumperGeo, bumperMat);
        bumper.position.set(0, floorY + 0.18, frontZ + noseExtra / 2 - 0.04);
        bumper.castShadow = true;
        parent.add(bumper);

        // Front lower mask
        const maskH = waistY - floorY - 0.22;
        const maskGeo = track(new THREE.BoxGeometry(width - 0.02, maskH, 0.18 + noseExtra));
        const mask = new THREE.Mesh(maskGeo, bodyMat);
        mask.position.set(0, floorY + 0.34 + maskH / 2, frontZ + noseExtra / 2 - 0.05);
        mask.castShadow = true;
        parent.add(mask);

        // Brand-specific front grille & styling accents
        const grilleW = g.bodyStyle === 'modern_ev_lowfloor' ? width * 0.72 : width * 0.58;
        const grilleGeo = track(new THREE.BoxGeometry(grilleW, 0.26, 0.06));
        const grilleMat = g.bodyStyle === 'modern_ev_lowfloor' ? darkTrimMat : chromeMat;
        const grille = new THREE.Mesh(grilleGeo, grilleMat);
        grille.position.set(0, floorY + 0.65, frontZ + noseExtra + 0.04);
        parent.add(grille);

        // Manufacturer distinctive front emblem bar / badge
        const badgeGeo = track(new THREE.BoxGeometry(0.42, 0.1, 0.05));
        const badge = new THREE.Mesh(badgeGeo, chromeMat);
        badge.position.set(0, waistY - 0.12, frontZ + noseExtra + 0.05);
        parent.add(badge);

        // Sloped panoramic front windshield
        const wsH = winHeight + 0.16;
        const wsGeo = track(new THREE.BoxGeometry(width - 0.1, wsH, 0.06));
        const ws = new THREE.Mesh(wsGeo, windshieldMat);
        ws.position.set(0, waistY + wsH / 2 - 0.04, frontZ - Math.sin(g.windshieldSlope) * 0.35);
        ws.rotation.x = -g.windshieldSlope;
        parent.add(ws);

        // Front A-pillars
        for (const sx of [-1, 1]) {
          const apGeo = track(new THREE.BoxGeometry(0.11, wsH + 0.15, 0.12));
          const ap = new THREE.Mesh(apGeo, darkTrimMat);
          ap.position.set(sx * (halfW - 0.06), waistY + wsH / 2, frontZ - 0.08);
          ap.rotation.x = -g.windshieldSlope;
          parent.add(ap);
        }

        // Front Electronic LED Destination Header Box
        const ledBoxH = 0.34;
        const ledBoxGeo = track(new THREE.BoxGeometry(width - 0.12, ledBoxH, 0.18));
        const ledBox = new THREE.Mesh(ledBoxGeo, darkTrimMat);
        ledBox.position.set(0, roofY - roofThick - ledBoxH / 2 + 0.03, frontZ - Math.sin(g.windshieldSlope) * 0.62);
        parent.add(ledBox);

        const frontLedGeo = track(new THREE.PlaneGeometry(width - 0.28, ledBoxH - 0.06));
        const frontLed = new THREE.Mesh(frontLedGeo, frontLedMat);
        frontLed.position.set(0, roofY - roofThick - ledBoxH / 2 + 0.03, frontZ - Math.sin(g.windshieldSlope) * 0.62 + 0.1);
        parent.add(frontLed);

        // Model-specific headlights & turn signals
        for (const sx of [-1, 1]) {
          let hlW = 0.34;
          let hlH = 0.14;
          if (g.headlightStyle === 'byd_led_bar') { hlW = 0.56; hlH = 0.09; }
          else if (g.headlightStyle === 'bmc_angular' || g.headlightStyle === 'otokar_sharp') { hlW = 0.42; hlH = 0.16; }
          else if (g.headlightStyle === 'iveco_smile') { hlW = 0.38; hlH = 0.18; }
          else if (g.headlightStyle === 'mercedes_round') { hlW = 0.28; hlH = 0.22; }
          else if (g.headlightStyle === 'classic_square' || g.headlightStyle === 'daewoo_rect') { hlW = 0.32; hlH = 0.18; }

          const hlGeo = track(new THREE.BoxGeometry(hlW, hlH, 0.08));
          const hl = new THREE.Mesh(hlGeo, headlightMat);
          hl.position.set(sx * (halfW - 0.32), floorY + 0.48, frontZ + noseExtra + 0.05);
          if (g.headlightStyle === 'otokar_sharp' || g.headlightStyle === 'bmc_angular') {
            hl.rotation.z = sx * 0.15;
          }
          parent.add(hl);
          headlightMeshes.push(hl);

          // Front turn signal lamp
          const blGeo = track(new THREE.BoxGeometry(0.14, 0.08, 0.07));
          const bl = new THREE.Mesh(blGeo, sx > 0 ? leftBlinkerMat : rightBlinkerMat);
          bl.position.set(sx * (halfW - 0.12), floorY + 0.62, frontZ + noseExtra + 0.04);
          parent.add(bl);
          if (sx > 0) leftBlinkerMeshes.push(bl);
          else rightBlinkerMeshes.push(bl);

          // Exterior bus side mirrors on extended arms
          const armGeo = track(new THREE.BoxGeometry(0.28, 0.04, 0.05));
          const arm = new THREE.Mesh(armGeo, darkTrimMat);
          arm.position.set(sx * (halfW + 0.13), waistY + 0.72, frontZ - 0.05);
          parent.add(arm);

          const mirGeo = track(new THREE.BoxGeometry(0.12, 0.42, 0.08));
          const mir = new THREE.Mesh(mirGeo, darkTrimMat);
          mir.position.set(sx * (halfW + 0.25), waistY + 0.56, frontZ + 0.06);
          parent.add(mir);
        }

        // Front license plate
        const fpGeo = track(new THREE.PlaneGeometry(0.54, 0.135));
        const fp = new THREE.Mesh(fpGeo, plateMat);
        fp.position.set(0, floorY + 0.2, frontZ + noseExtra + 0.09);
        parent.add(fp);
        plateMeshes.push(fp);

        // Real spotlight cones for night driving
        for (const sx of [-1, 1]) {
          const spot = new THREE.SpotLight(headlightColor, 0, 58, Math.PI / 5, 0.45, 1.3);
          spot.position.set(sx * (halfW - 0.35), floorY + 0.5, frontZ + noseExtra + 0.15);
          const target = new THREE.Object3D();
          target.position.set(sx * 1.4, 0, frontZ + 22);
          parent.add(target);
          spot.target = target;
          parent.add(spot);
          headlightSpots.push(spot);
        }
      }

      // ==================== DISTINCT REAR END & ENGINE BAY ====================
      if (hasRearFace) {
        const rearZ = -halfL;
        const rearGeo = track(new THREE.BoxGeometry(width, bodyHeight - roofThick, 0.16));
        const rearPanel = new THREE.Mesh(rearGeo, bodyMat);
        rearPanel.position.set(0, floorY + (bodyHeight - roofThick) / 2, rearZ + 0.04);
        rearPanel.castShadow = true;
        parent.add(rearPanel);

        // Engine compartment ventilation louvers
        const louverGeo = track(new THREE.BoxGeometry(width * 0.72, 0.55, 0.06));
        const louver = new THREE.Mesh(louverGeo, darkTrimMat);
        louver.position.set(0, floorY + 0.72, rearZ - 0.05);
        parent.add(louver);

        // Rear window
        const rWinGeo = track(new THREE.BoxGeometry(width * 0.74, winHeight * 0.58, 0.06));
        const rWin = new THREE.Mesh(rWinGeo, glassMat);
        rWin.position.set(0, waistY + winHeight * 0.48, rearZ - 0.05);
        parent.add(rWin);

        // Rear Electronic LED Route Number Display
        const rLedGeo = track(new THREE.PlaneGeometry(0.68, 0.34));
        rLedGeo.rotateY(Math.PI);
        const rLed = new THREE.Mesh(rLedGeo, rearLedMat);
        rLed.position.set(0, roofY - roofThick - 0.24, rearZ - 0.06);
        parent.add(rLed);

        // Rear license plate
        const rpGeo = track(new THREE.PlaneGeometry(0.54, 0.135));
        rpGeo.rotateY(Math.PI);
        const rp = new THREE.Mesh(rpGeo, plateMat);
        rp.position.set(0, floorY + 0.34, rearZ - 0.06);
        parent.add(rp);
        plateMeshes.push(rp);

        // Distinct Taillight Clusters (brake + reverse + turn)
        for (const sx of [-1, 1]) {
          const isVert = g.taillightStyle === 'vertical_led';
          const tlW = isVert ? 0.12 : 0.38;
          const tlH = isVert ? 0.58 : 0.16;
          const tlGeo = track(new THREE.BoxGeometry(tlW, tlH, 0.06));
          const tl = new THREE.Mesh(tlGeo, brakeLightMat);
          tl.position.set(sx * (halfW - 0.22), floorY + 0.85, rearZ - 0.06);
          parent.add(tl);
          brakeLightMeshes.push(tl);

          const revGeo = track(new THREE.BoxGeometry(0.12, 0.1, 0.06));
          const rev = new THREE.Mesh(revGeo, reverseLightMat);
          rev.position.set(sx * (halfW - 0.44), floorY + 0.52, rearZ - 0.06);
          parent.add(rev);
          reverseLightMeshes.push(rev);

          const rBlGeo = track(new THREE.BoxGeometry(0.12, 0.14, 0.06));
          const rBl = new THREE.Mesh(rBlGeo, sx > 0 ? leftBlinkerMat : rightBlinkerMat);
          rBl.position.set(sx * (halfW - 0.22), floorY + 0.48, rearZ - 0.06);
          parent.add(rBl);
          if (sx > 0) leftBlinkerMeshes.push(rBl);
          else rightBlinkerMeshes.push(rBl);
        }
      }

      // ==================== ROOF PODS (EV BATTERIES / CNG TANKS / HVAC) ====================
      if (g.roofPodType === 'ev_battery_front_rear') {
        const podMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.2 }));
        const pod1Geo = track(new THREE.BoxGeometry(width * 0.82, 0.3, secLen * 0.38));
        const pod1 = new THREE.Mesh(pod1Geo, podMat);
        pod1.position.set(0, roofY + 0.15, secLen * 0.22);
        pod1.castShadow = true;
        parent.add(pod1);

        const pod2Geo = track(new THREE.BoxGeometry(width * 0.78, 0.26, secLen * 0.34));
        const pod2 = new THREE.Mesh(pod2Geo, podMat);
        pod2.position.set(0, roofY + 0.13, -secLen * 0.22);
        pod2.castShadow = true;
        parent.add(pod2);

        // Green EV stripe along roof battery pack
        const evAccentGeo = track(new THREE.BoxGeometry(width * 0.84, 0.06, secLen * 0.36));
        const evAccentMat = track(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 }));
        const evAccent = new THREE.Mesh(evAccentGeo, evAccentMat);
        evAccent.position.set(0, roofY + 0.2, secLen * 0.22);
        parent.add(evAccent);
      } else if (g.roofPodType === 'ev_blade_flat') {
        const podGeo = track(new THREE.BoxGeometry(width * 0.88, 0.18, secLen * 0.82));
        const pod = new THREE.Mesh(podGeo, secondaryMat);
        pod.position.set(0, roofY + 0.09, 0);
        parent.add(pod);
        // Pantograph charging rails on roof
        for (const px of [-0.32, 0.32]) {
          const railGeo = track(new THREE.BoxGeometry(0.06, 0.08, 1.8));
          const rail = new THREE.Mesh(railGeo, chromeMat);
          rail.position.set(px, roofY + 0.22, secLen * 0.24);
          parent.add(rail);
        }
      } else if (g.roofPodType === 'cng_long_pod') {
        const podGeo = track(new THREE.BoxGeometry(width * 0.84, 0.36, secLen * 0.66));
        const pod = new THREE.Mesh(podGeo, bodyMat);
        pod.position.set(0, roofY + 0.18, 0.2);
        pod.castShadow = true;
        parent.add(pod);

        // Sloped front aerodynamic fairing of CNG cover
        const noseGeo = track(new THREE.BoxGeometry(width * 0.82, 0.24, 0.7));
        const nose = new THREE.Mesh(noseGeo, secondaryMat);
        nose.position.set(0, roofY + 0.12, secLen * 0.33 + 0.35);
        nose.rotation.x = 0.34;
        parent.add(nose);
      } else if (g.roofPodType === 'ac_unit') {
        const acGeo = track(new THREE.BoxGeometry(width * 0.68, 0.22, Math.min(3.1, secLen * 0.34)));
        const ac = new THREE.Mesh(acGeo, roofMat);
        ac.position.set(0, roofY + 0.11, 0);
        parent.add(ac);
      }

      // ==================== FULL 3D INTERIOR (SEATS, HANDRAILS, LIGHTS) ====================
      const seatRows = Math.max(3, Math.floor((secLen - (hasFrontFace ? 2.6 : 1.0)) / 0.92));
      const startSeatZ = halfL - (hasFrontFace ? 2.4 : 0.7);
      const seatBaseY = floorY + 0.44;
      const seatGeo = track(new THREE.BoxGeometry(0.42, 0.08, 0.42));
      const backGeo = track(new THREE.BoxGeometry(0.42, 0.56, 0.08));

      for (let r = 0; r < seatRows; r++) {
        const sz = startSeatZ - r * 0.88;
        if (sz < -halfL + 0.55) break;

        // Avoid blocking door wells on right side
        const nearRightDoor = sectionDoors.some((d) => Math.abs(d.zOffset - sz) < d.width * 0.68);
        const cols = width > 2.2 ? [-halfW + 0.34, -halfW + 0.8, halfW - 0.8, halfW - 0.34] : [-halfW + 0.34, halfW - 0.34];

        for (let ci = 0; ci < cols.length; ci++) {
          const sx = cols[ci];
          if (sx < 0 && nearRightDoor) continue;
          const isPriority = section === 'front' && r <= 1;
          const sm = isPriority ? prioritySeatMat : seatMat;

          const seat = new THREE.Mesh(seatGeo, sm);
          seat.position.set(sx, seatBaseY, sz);
          parent.add(seat);

          const back = new THREE.Mesh(backGeo, sm);
          back.position.set(sx, seatBaseY + 0.28, sz - 0.18);
          parent.add(back);

          seatSlots.push({
            position: new THREE.Vector3(sx, floorY + 0.05, sz),
            section,
            occupied: false,
            isStanding: false,
          });
        }

        // Standing slot in center aisle
        if (r % 2 === 0) {
          seatSlots.push({
            position: new THREE.Vector3(0, floorY + 0.05, sz),
            section,
            occupied: false,
            isStanding: true,
          });
        }
      }

      // Overhead longitudinal handrails & vertical stanchion poles
      for (const px of [-0.48, 0.48]) {
        const barGeo = track(new THREE.CylinderGeometry(0.018, 0.018, secLen - 1.6, 8));
        barGeo.rotateX(Math.PI / 2);
        const bar = new THREE.Mesh(barGeo, poleMat);
        bar.position.set(px, roofY - 0.46, hasFrontFace ? -0.45 : 0);
        parent.add(bar);

        for (let pz = -halfL + 1.2; pz < halfL - (hasFrontFace ? 2.0 : 0.8); pz += 2.2) {
          const vGeo = track(new THREE.CylinderGeometry(0.018, 0.018, roofY - floorY - 0.22, 8));
          const vPole = new THREE.Mesh(vGeo, poleMat);
          vPole.position.set(px, floorY + (roofY - floorY - 0.22) / 2, pz);
          parent.add(vPole);
        }
      }

      // Interior cabin illumination lights
      const lightZPositions = secLen > 9 ? [-2.6, 0.4, 2.8] : [-1.2, 1.2];
      for (const lz of lightZPositions) {
        const pl = new THREE.PointLight(
          new THREE.Color(interior.cabinLightColor || '#fff7e6'),
          interior.cabinLightIntensity * 0.9,
          7.5
        );
        pl.position.set(0, roofY - 0.3, lz);
        parent.add(pl);
        cabinLights.push(pl);
      }

      // Interior hanging passenger LED info display (in front section)
      if (hasFrontFace) {
        const infoFrameGeo = track(new THREE.BoxGeometry(0.92, 0.26, 0.06));
        const infoFrame = new THREE.Mesh(infoFrameGeo, darkTrimMat);
        infoFrame.position.set(0, roofY - 0.42, halfL - 2.35);
        parent.add(infoFrame);

        const infoScrGeo = track(new THREE.PlaneGeometry(0.86, 0.22));
        infoScrGeo.rotateY(Math.PI); // faces backwards towards passengers!
        const infoScr = new THREE.Mesh(infoScrGeo, interiorLedMat);
        infoScr.position.set(0, roofY - 0.42, halfL - 2.39);
        parent.add(infoScr);
      }
    };

    // Build front body section
    buildSection(frontBody, 'front', frontLen, true, !g.articulated);

    // ==================== DRIVER COCKPIT, STEERING WHEEL & 3D DASHBOARD ====================
    const driverX = halfW - 0.56; // LHD Azerbaijan traffic! Driver is on left (+X when facing +Z)
    const driverZ = frontLen / 2 - 1.25;

    // Driver seat
    const dSeatGeo = track(new THREE.BoxGeometry(0.52, 0.65, 0.52));
    const dSeat = new THREE.Mesh(dSeatGeo, darkTrimMat);
    dSeat.position.set(driverX, floorY + 0.55, driverZ - 0.35);
    frontBody.add(dSeat);

    // Driver glass partition screen
    const partGeo = track(new THREE.BoxGeometry(0.92, 1.5, 0.05));
    const part = new THREE.Mesh(partGeo, glassMat);
    part.position.set(driverX - 0.1, floorY + 1.0, driverZ - 0.82);
    frontBody.add(part);

    // Dashboard console housing
    const dashBaseGeo = track(new THREE.BoxGeometry(1.15, 0.52, 0.58));
    const dashBase = new THREE.Mesh(dashBaseGeo, darkTrimMat);
    dashBase.position.set(driverX - 0.05, floorY + 0.78, driverZ + 0.48);
    frontBody.add(dashBase);

    // Live 3D Instrument Cluster Screen (model-specific EV/CNG/Diesel canvas!)
    const dashScreenGeo = track(new THREE.PlaneGeometry(0.64, 0.24));
    dashScreenGeo.rotateY(Math.PI);
    dashScreenGeo.rotateX(0.32);
    const dashboardScreenMesh = new THREE.Mesh(dashScreenGeo, dashScreenMat);
    dashboardScreenMesh.position.set(driverX, floorY + 1.02, driverZ + 0.32);
    frontBody.add(dashboardScreenMesh);

    // Rotating 3D Steering Column & Steering Wheel
    const steeringWheel = new THREE.Group();
    steeringWheel.position.set(driverX, floorY + 0.96, driverZ + 0.16);
    steeringWheel.rotation.x = 0.62;
    frontBody.add(steeringWheel);

    const wheelRimGeo = track(new THREE.TorusGeometry(0.22, 0.024, 10, 24));
    const wheelRim = new THREE.Mesh(wheelRimGeo, darkTrimMat);
    steeringWheel.add(wheelRim);

    const wheelHubGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12));
    wheelHubGeo.rotateX(Math.PI / 2);
    const wheelHub = new THREE.Mesh(wheelHubGeo, darkTrimMat);
    steeringWheel.add(wheelHub);

    for (const ang of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
      const spGeo = track(new THREE.BoxGeometry(0.03, 0.2, 0.02));
      const sp = new THREE.Mesh(spGeo, chromeMat);
      sp.position.set(Math.sin(ang) * 0.1, Math.cos(ang) * 0.1, 0);
      sp.rotation.z = -ang;
      steeringWheel.add(sp);
    }

    // Windshield wipers (animate during rain!)
    const buildWiper = (x: number) => {
      const wp = new THREE.Group();
      wp.position.set(x, waistY + 0.02, frontLen / 2 + 0.04);
      frontBody.add(wp);
      const bladeGeo = track(new THREE.BoxGeometry(0.03, 0.72, 0.03));
      const blade = new THREE.Mesh(bladeGeo, darkTrimMat);
      blade.position.set(0, 0.36, 0);
      wp.add(blade);
      return wp;
    };
    const wiperLeft = buildWiper(0.55);
    const wiperRight = buildWiper(-0.55);

    // ==================== AXLES & WHEELS (FRONT BODY) ====================
    const frontAxleZ = Math.min(frontLen / 2 - 1.55, spec.physics.wheelbaseM / 2 + 0.35);
    const rearAxleZ = frontAxleZ - spec.physics.wheelbaseM;
    const wheelTrackX = halfW - 0.18;

    buildWheel(g.wheelRadiusM, true, wheelTrackX, frontAxleZ, frontBody);
    buildWheel(g.wheelRadiusM, true, -wheelTrackX, frontAxleZ, frontBody);
    buildWheel(g.wheelRadiusM, false, wheelTrackX, rearAxleZ, frontBody);
    buildWheel(g.wheelRadiusM, false, -wheelTrackX, rearAxleZ, frontBody);

    // Iveco Crealis BRT aerodynamic wheel arch covers
    if (g.wheelArchCovers) {
      for (const wz of [frontAxleZ, rearAxleZ]) {
        for (const sx of [-1, 1]) {
          const covGeo = track(new THREE.BoxGeometry(0.09, g.wheelRadiusM * 1.15, g.wheelRadiusM * 2.1));
          const cov = new THREE.Mesh(covGeo, secondaryMat);
          cov.position.set(sx * (halfW + 0.01), g.wheelRadiusM * 1.15, wz);
          frontBody.add(cov);
        }
      }
    }

    // ==================== ARTICULATED 18M TRAILER & ACCORDION BELLOWS ====================
    let rearBody: THREE.Group | null = null;
    if (g.articulated) {
      const rearLen = g.rearSectionLengthM ?? 6.4;
      const hitchZ = -frontLen / 2 - 0.55;

      // Accordion pleated bellows rings (10 ribs that dynamically curve with articulation angle!)
      const bellowsMat = track(new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.85 }));
      for (let i = 0; i < 7; i++) {
        const ringGeo = track(new THREE.BoxGeometry(width - 0.14, bodyHeight - 0.12, 0.13));
        const ring = new THREE.Mesh(ringGeo, bellowsMat);
        ring.position.set(0, floorY + (bodyHeight - 0.12) / 2, -frontLen / 2 - 0.12 - i * 0.14);
        root.add(ring);
        bellowsRings.push(ring);
      }

      // Rear articulated pivot group positioned at turntable hitch
      rearBody = new THREE.Group();
      rearBody.position.set(0, 0, hitchZ);
      root.add(rearBody);

      // Offset mesh group inside rearBody so front of rear section meets the hitch
      const rearInner = new THREE.Group();
      rearInner.position.set(0, 0, -rearLen / 2 - 0.45);
      rearBody.add(rearInner);

      buildSection(rearInner, 'rear', rearLen, false, true);

      // 3rd Axle wheels on articulated trailer
      buildWheel(g.wheelRadiusM, false, wheelTrackX, -rearLen * 0.15, rearInner);
      buildWheel(g.wheelRadiusM, false, -wheelTrackX, -rearLen * 0.15, rearInner);
    }

    return {
      root,
      frontBody,
      rearBody,
      bellowsRings,
      frontWheelPivots,
      allWheelMeshes,
      steeringWheel,
      wiperLeft,
      wiperRight,
      doorRigs,
      entryLights,
      cabinLights,
      headlightSpots,
      headlightMeshes,
      brakeLightMeshes,
      reverseLightMeshes,
      leftBlinkerMeshes,
      rightBlinkerMeshes,
      validatorScreenMeshes,
      dashboardScreenMesh,
      seatSlots,
      sidePanelMeshes,
      plateMeshes,
      dispose: () => {
        for (const d of disposables) d.dispose();
      },
    };
  }

  /**
   * Animates every individual door leaf with true physical motion geometry depending on DoorMechanism!
   */
  applyDoorAnimations(
    rig: BuiltBusRig,
    states: DoorRuntimeState[],
    mechanism: DoorMechanism,
    entryLightsEnabled: boolean
  ): void {
    const stateMap = new Map(states.map((s) => [s.id, s]));

    for (const dRig of rig.doorRigs) {
      const state = stateMap.get(dRig.doorId);
      const t = state ? state.openAmount : 0;
      const outDir = dRig.side === 'right' ? -1 : 1; // outward normal along X
      const leafSign = dRig.leafIndex === 0 ? 1 : -1; // front leaf vs rear leaf

      // Reset transforms cleanly
      dRig.pivot.position.set(dRig.baseX, dRig.pivot.position.y, dRig.baseZ);
      dRig.pivot.rotation.set(0, 0, 0);
      dRig.leafMesh.scale.set(1, 1, 1);

      if (mechanism === 'inward_gliding') {
        // Real European/Baku inward-gliding door: swings inward into cabin & rotates 84°
        dRig.pivot.rotation.y = outDir * leafSign * t * 1.44;
        dRig.pivot.position.x = dRig.baseX - outDir * t * 0.16;
      } else if (mechanism === 'outward_swing') {
        // Outward swing door: opens outward from body shell
        dRig.pivot.rotation.y = -outDir * leafSign * t * 1.42;
        dRig.pivot.position.x = dRig.baseX + outDir * t * 0.12;
      } else if (mechanism === 'plug_sliding') {
        // Modern BYD B12 / Crealis / Sprinter plug-sliding door: pops outward then slides along exterior!
        const pop = Math.min(1, t * 3.5);
        const slide = Math.max(0, (t - 0.2) / 0.8);
        dRig.pivot.position.x = dRig.baseX + outDir * pop * 0.16;
        dRig.pivot.position.z = dRig.baseZ + leafSign * slide * (dRig.width * 0.96);
      } else if (mechanism === 'bifold') {
        // Classic Daewoo BS090 / Otoyol bi-fold pneumatic folding door: accordion-folds inward!
        dRig.pivot.rotation.y = outDir * leafSign * t * 1.52;
        dRig.leafMesh.scale.z = 1 - t * 0.45;
      }
    }

    // Entry lights illuminate doorways when any door is opening
    const anyOpen = states.some((s) => s.openAmount > 0.05);
    for (const light of rig.entryLights) {
      light.intensity = entryLightsEnabled && anyOpen ? 1.8 : 0;
    }
  }

  /**
   * Updates articulated hitch bending and accordion bellows curvature
   */
  applyArticulation(rig: BuiltBusRig, angleRad: number): void {
    if (!rig.rearBody) return;
    rig.rearBody.rotation.y = angleRad;
    const count = rig.bellowsRings.length;
    for (let i = 0; i < count; i++) {
      const frac = (i + 1) / (count + 1);
      const ring = rig.bellowsRings[i];
      ring.rotation.y = angleRad * frac;
      ring.position.x = Math.sin(angleRad * frac) * (frac * 0.28);
    }
  }
}
