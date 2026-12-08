import * as THREE from 'three';
import {
  RoundedBoxGeometry,
  createSignMesh,
  createCurvedChairMesh,
  createPersonMesh,
  createLaptopMesh,
  createDetailedBookMesh
} from './helpers.js';
import { attachGlbToGroup } from './modelLoader.js';

export const LIB_FLOOR_H = 4.2;

/**
 * Builds the photo-accurate 4-Story Shandong University Main Library (山东大学图书馆)
 * Location: East side of extended Science-Library Avenue (x in [144.0, 178.0], z in [-152.0, -100.0]), facing West (-X) toward x = 130.
 * When entering from West facing East (+X):
 *   - Exterior: Deep reddish-brown heritage brick + recessed light-gray stone semicircular arched portal ("圖 書 館") + Right-side 4-turret Clock Tower!
 *   - Entrance (1F center z = -126): AI Face-Recognition Optical Turnstiles (进门刷脸进)
 *   - 1F Far Left (North, z in [-150.5, -140.5]): Luckin Coffee Bar (一楼最左边瑞幸咖啡)
 *   - Center-Left Atrium (z in [-138.0, -129.8], x in [153.0, 163.6]): Grand Walkable Open Staircase 1F..4F (中间靠左大楼梯)
 *   - Center Passage (z in [-128.8, -123.2], x in [155.5, 164.2]): Central Corridor leading into 1F..4F Elevator (中间通道进去是电梯)
 *   - Every Floor 1F..4F: Study Desks, Chairs, Bookshelves & Touchscreen Seat Reservation Card Kiosk (每层都有座位和座位刷卡机)
 *   - Floors 2F & 4F: Self-Service Multifunction Laser Printer/Copier (2，4楼有打印机)
 */
export function buildSDUMainLibrary(scene, { addBox, addCollider, addVirtualLight, interactables, mats }) {
  const matHeritageBrick = new THREE.MeshStandardMaterial({
    map: mats.scienceWall.map,
    color: 0x5c3a34,
    roughness: 0.78
  });
  const matAshlarStone = new THREE.MeshStandardMaterial({
    color: 0xd1cfc9,
    roughness: 0.62
  });
  const matWarmTerrazzo = new THREE.MeshStandardMaterial({
    color: 0xe7e5df,
    roughness: 0.55
  });
  const matWalnut = new THREE.MeshStandardMaterial({
    color: 0x5c3d28,
    roughness: 0.58
  });
  const matSteelDoor = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.78,
    roughness: 0.25
  });

  // ==================== 1. FORECOURT GRANITE PLAZA, PLANTERS & STREET BANNERS ====================
  addBox(11.0, 0.05, 52.0, mats.road, 139.0, 0.006, -126.0);

  // Two raised stone tree planters in front plaza (matching uploaded photo!)
  [-136.5, -115.5].forEach((pz) => {
    addBox(2.8, 0.52, 2.8, matAshlarStone, 137.4, 0.26, pz, scene, true);
    addBox(2.4, 0.08, 2.4, mats.snowPure, 137.4, 0.53, pz);
  });

  // Campus cultural vertical lamp-post banners on plaza (matching photo's vertical pink/cream banners!)
  [-132.5, -119.5].forEach((bz, idx) => {
    addBox(0.10, 4.2, 0.10, mats.serverBlack, 138.2, 2.1, bz, scene, true);
    const banner = createSignMesh({
      text: idx === 0 ? '学无止境 · 气有浩然' : '知新致远 · 书香山大',
      subtext: 'SDU LIBRARY',
      width: 0.78,
      height: 2.35,
      bgColor: '#f5d0fe',
      textColor: '#4a044e',
      borderColor: '#f9a8d4',
      fontSize: 38
    });
    banner.position.set(138.2, 2.45, bz - 0.45);
    banner.rotation.y = -Math.PI / 2;
    scene.add(banner);
  });

  // ==================== 2. PHOTO-ACCURATE EXTERIOR SHELL, ARCHED PORTAL & RIGHT CLOCK TOWER ====================
  const totalH = LIB_FLOOR_H * 4; // 16.8m

  // Outer North, South, and East brick perimeter walls + flat snow-topped roof with ashlar stone cornice
  addBox(34.0, totalH, 0.35, matHeritageBrick, 161.0, totalH / 2, -152.0, scene, true); // North wall (left wing)
  addBox(34.0, totalH, 0.35, matHeritageBrick, 161.0, totalH / 2, -100.0, scene, true); // South wall (right wing)
  addBox(0.35, totalH, 52.0, matHeritageBrick, 178.0, totalH / 2, -126.0, scene, true); // East back wall

  // Roof slab + light-gray ashlar cornice trim (matching photo's crisp horizontal gray roof molding!)
  addBox(34.4, 0.36, 52.4, matAshlarStone, 161.0, totalH + 0.18, -126.0);
  addBox(34.9, 0.42, 52.9, matAshlarStone, 161.0, totalH + 0.55, -126.0);
  addBox(34.6, 0.22, 52.6, mats.snowPure, 161.0, totalH + 0.85, -126.0);

  // West Front Facade (x = 144.0):
  // - Left Heritage Brick Wing: z in [-152.0, -135.4] (width 16.6m)
  addBox(0.38, totalH, 16.6, matHeritageBrick, 144.0, totalH / 2, -143.7, scene, true);
  // Recessed stone window bays on Left Brick Wing (matching photo's left gray-framed window grid!)
  [-147.5, -140.2].forEach((wz) => {
    addBox(0.45, 11.6, 4.2, matAshlarStone, 143.95, 7.2, wz);
    for (let f = 0; f < 3; f++) {
      addBox(0.52, 2.3, 3.4, mats.glass, 143.92, 3.2 + f * 3.8, wz);
    }
  });

  // - Upper Brick Frieze Band above the 13.34m stone portal (z in [-135.4, -116.6], y in [13.3, 16.8])
  addBox(0.38, 3.55, 18.8, matHeritageBrick, 144.0, 15.02, -126.0, scene, true);

  // - Center Monumental Light-Gray Stone Semicircular Arched Portal (.glb, z in [-135.4, -116.6])!
  const portalGroup = new THREE.Group();
  portalGroup.position.set(143.85, 0, -126.0);
  attachGlbToGroup(portalGroup, 'sdu_library_portal.glb', {
    rotationY: -Math.PI / 2 // Faces West (-X) onto the forecourt plaza!
  });
  scene.add(portalGroup);

  // Glass curtain walls inside left & right portal bays (z in [-135.2, -129.2] and [-122.8, -116.8]), leaving central 6.2m arch WIDE OPEN!
  addBox(0.22, 9.8, 6.0, mats.glass, 144.2, 4.9, -132.2, scene, true);
  addBox(0.22, 9.8, 6.0, mats.glass, 144.2, 4.9, -119.8, scene, true);
  // Colliders for the 2 central stone arch piers at z = -129.8 and z = -122.2
  addCollider(143.0, 144.8, -130.4, -129.1, 0, 10.0);
  addCollider(143.0, 144.8, -122.9, -121.6, 0, 10.0);

  // Traditional Gold Calligraphy Plaque "圖 書 館" centered on the stone frieze above the semicircular arch!
  const libCalligraphySign = createSignMesh({
    text: '圖  書  館',
    subtext: 'SHANDONG UNIVERSITY LIBRARY · 四层全开放',
    width: 5.8,
    height: 1.45,
    bgColor: '#d4d2cc',
    textColor: '#9a6b16',
    borderColor: '#b8b5ad',
    fontSize: 64
  });
  libCalligraphySign.position.set(142.81, 11.15, -126.0);
  libCalligraphySign.rotation.y = -Math.PI / 2;
  scene.add(libCalligraphySign);

  // - Right-Side Iconic 4-Turret Light-Gray Stone Clock Tower (.glb, z in [-116.6, -100.0])!
  addBox(0.38, totalH, 16.6, matHeritageBrick, 144.0, totalH / 2, -108.3, scene, true);
  const clockTowerGroup = new THREE.Group();
  clockTowerGroup.position.set(144.6, 0, -109.5);
  attachGlbToGroup(clockTowerGroup, 'sdu_clock_tower.glb', {
    rotationY: -Math.PI / 2
  });
  scene.add(clockTowerGroup);
  addCollider(140.4, 148.8, -113.7, -105.3, 0, 25.6);

  // Windows along North & South reading walls for natural daylight
  for (let f = 0; f < 4; f++) {
    const wy = f * LIB_FLOOR_H + 2.2;
    for (let wx = 150; wx <= 174; wx += 8) {
      addBox(4.4, 2.1, 0.42, mats.glass, wx, wy, -152.0);
      addBox(4.4, 2.1, 0.42, mats.glass, wx, wy, -100.0);
    }
  }

  // ==================== 3. 1F ENTRANCE AI FACE-RECOGNITION TURNSTILES (进门刷脸进) ====================
  const faceGateGroupA = new THREE.Group();
  faceGateGroupA.position.set(147.2, 0, -127.0);
  attachGlbToGroup(faceGateGroupA, 'library_face_gate.glb', {
    rotationY: -Math.PI / 2,
    hitBox: [1.5, 1.5, 1.3]
  });
  scene.add(faceGateGroupA);

  const faceGateGroupB = new THREE.Group();
  faceGateGroupB.position.set(147.2, 0, -125.0);
  attachGlbToGroup(faceGateGroupB, 'library_face_gate.glb', {
    rotationY: -Math.PI / 2,
    hitBox: [1.5, 1.5, 1.3]
  });
  scene.add(faceGateGroupB);

  // Glass partition flanking the 2 face-scan turnstile lanes (blocking bypass around z in [-129.2, -122.8])
  addBox(0.18, 1.2, 1.6, mats.glass, 147.2, 0.6, -128.4, scene, true);
  addBox(0.18, 1.2, 1.6, mats.glass, 147.2, 0.6, -123.6, scene, true);

  // Animated swinging acrylic barrier flaps + gate collider unlocked via face scan!
  const libGateFlapL = new THREE.Group();
  libGateFlapL.position.set(147.2, 0.55, -127.45);
  const flapMeshL = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.68, 0.92),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
  );
  flapMeshL.position.set(0, 0, 0.46);
  libGateFlapL.add(flapMeshL);

  const libGateFlapR = new THREE.Group();
  libGateFlapR.position.set(147.2, 0.55, -124.55);
  const flapMeshR = flapMeshL.clone();
  flapMeshR.position.set(0, 0, -0.46);
  libGateFlapR.add(flapMeshR);
  scene.add(libGateFlapL, libGateFlapR);

  const libFaceGateCollider = addCollider(146.9, 147.5, -128.0, -124.0, 0, 2.0);

  const faceGateSign = createSignMesh({
    text: '😊 图书馆 AI 刷脸门禁通道',
    subtext: '走近或点击即可刷脸入馆 · 1F左转瑞幸咖啡 / 直行电梯 / 中左大楼梯',
    width: 3.4,
    height: 0.72,
    bgColor: '#0f172a',
    borderColor: '#38bdf8',
    fontSize: 36
  });
  faceGateSign.position.set(147.2, 2.65, -126.0);
  faceGateSign.rotation.y = -Math.PI / 2;
  scene.add(faceGateSign);

  [faceGateGroupA, faceGateGroupB, faceGateSign].forEach((m) => {
    interactables.push({
      id: 'libraryFaceGate',
      mesh: m,
      label: '😊 刷脸进入【山东大学图书馆】',
      maxDist: 4.5
    });
  });

  // ==================== 4. 1F FAR-LEFT: LUCKIN COFFEE BAR (一楼最左边瑞幸咖啡!) ====================
  // When facing +X into library, Far Left = North wing (z in [-151.5, -140.5], x in [148.0, 160.0])
  const luckinGroup = new THREE.Group();
  luckinGroup.position.set(152.8, 0, -149.2);
  attachGlbToGroup(luckinGroup, 'luckin_coffee_bar.glb', {
    rotationY: Math.PI, // Counter faces South (+Z) toward incoming 1F visitors!
    hitBox: [5.5, 2.85, 2.4]
  });
  scene.add(luckinGroup);
  addCollider(150.1, 155.5, -150.4, -148.1, 0, 2.8);

  const luckinSign = createSignMesh({
    text: '🦌 luckin coffee 瑞幸咖啡',
    subtext: '生椰拿铁 · 丝绒拿铁 · 冰吸生椰 · 橙C美式',
    width: 3.8,
    height: 0.78,
    bgColor: '#0022ab',
    borderColor: '#93c5fd',
    fontSize: 42
  });
  luckinSign.position.set(152.8, 3.15, -148.0);
  scene.add(luckinSign);

  const barista = createPersonMesh({ model: 'summer_polo_male.glb', isSeated: false });
  barista.position.set(152.8, 0, -149.35);
  barista.rotation.y = 0; // Facing +Z across coffee counter
  scene.add(barista);

  [luckinGroup, luckinSign].forEach((m) => {
    interactables.push({
      id: 'luckinCoffee',
      mesh: m,
      label: '☕ 在【瑞幸咖啡 · 图书馆1F店】点单饮品',
      maxDist: 5.2
    });
  });

  // Two cozy round café tables in front of Luckin Coffee (z = -144.5)
  [149.2, 156.2].forEach((cx) => {
    const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 18), mats.woodLight);
    cTop.position.set(cx, 0.74, -144.5);
    const cPed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.72, 10), mats.metal);
    cPed.position.set(cx, 0.36, -144.5);
    scene.add(cTop, cPed);
    addCollider(cx - 0.55, cx + 0.55, -145.05, -143.95, 0, 0.8);
  });

  // ==================== 5. FOUR FLOORS (1F-4F): SLABS, GRAND STAIRCASE, CENTRAL ELEVATOR PASSAGE, SEATS, KIOSKS & 2F/4F PRINTERS ====================
  // Stairwell opening in 2F-4F slabs: x in [153.0, 163.8], z in [-138.2, -129.6]
  const floorThemes = [
    { f: 1, name: '1F · 总服务大厅 & 瑞幸咖啡 & 新书阅览区' },
    { f: 2, name: '2F · 自然科学文献区 & 自助文印中心(打印机)' },
    { f: 3, name: '3F · 计算机与人工智能专业阅览室' },
    { f: 4, name: '4F · 静音研讨自习大厅 & 自助文印中心(打印机)' }
  ];

  const libraryElevatorDoors = [];
  const libraryStudySeats = [];

  for (let f = 0; f < 4; f++) {
    const baseY = f * LIB_FLOOR_H;
    const floorNum = f + 1;

    // 1) Floor Slab (1F is full slab; 2F-4F leave clean stairwell void x in [153.0, 163.8], z in [-138.2, -129.6]!)
    if (f === 0) {
      addBox(33.8, 0.10, 51.8, matWarmTerrazzo, 161.0, 0.01, -126.0);
    } else {
      // West strip (x: 144.2 .. 153.0, full z: -151.8 .. -100.2 -> 8.8m x 51.6m)
      addBox(8.8, 0.26, 51.6, matWarmTerrazzo, 148.6, baseY - 0.13, -126.0);
      // East strip (x: 163.8 .. 177.8, full z: -151.8 .. -100.2 -> 14.0m x 51.6m)
      addBox(14.0, 0.26, 51.6, matWarmTerrazzo, 170.8, baseY - 0.13, -126.0);
      // North bridge strip north of stairwell (x: 153.0 .. 163.8, z: -151.8 .. -138.2 -> 10.8m x 13.6m)
      addBox(10.8, 0.26, 13.6, matWarmTerrazzo, 158.4, baseY - 0.13, -145.0);
      // South large reading slab south of stairwell (x: 153.0 .. 163.8, z: -129.6 .. -100.2 -> 10.8m x 29.4m)
      addBox(10.8, 0.26, 29.4, matWarmTerrazzo, 158.4, baseY - 0.13, -114.9);

      // Tempered-glass atrium balustrades around stairwell void (leaving West stair entry x = 153.0 open!)
      addBox(10.8, 1.05, 0.10, mats.glass, 158.4, baseY + 0.52, -138.25, scene, true);
      addBox(10.8, 1.05, 0.10, mats.glass, 158.4, baseY + 0.52, -129.55, scene, true);
      addBox(0.10, 1.05, 8.7, mats.glass, 163.85, baseY + 0.52, -133.9, scene, true);
    }

    // Pooled virtual lighting per floor (Atrium + Reading Room)
    addVirtualLight(0xfff9eb, 1.15, 26, 154.0, baseY + 3.6, -126.0);
    addVirtualLight(0xfffdf5, 1.1, 26, 164.0, baseY + 3.6, -113.0);

    // 2) Center-Left Grand Switchback Atrium Staircase (中间靠左边是大楼梯: x in [153.0, 163.6], z in [-138.0, -129.8])
    if (f < 3) {
      const stepsCount = 14;
      const stepRun = 7.0 / stepsCount; // 0.5m
      const stepRise = (LIB_FLOOR_H * 0.5) / stepsCount; // 0.15m

      // Flight A (North side z = -136.0, width 3.6m): climbs East (+X) from x=153.0 to x=160.0
      for (let s = 0; s < stepsCount; s++) {
        addBox(
          stepRun + 0.04,
          0.22,
          3.6,
          mats.woodLight,
          153.0 + (s + 0.5) * stepRun,
          baseY + (s + 1) * stepRise - 0.11,
          -136.0
        );
      }
      // Half-landing at x in [160.0, 163.6], z in [-138.0, -129.8], y = baseY + 2.1
      addBox(3.7, 0.24, 8.2, matWarmTerrazzo, 161.85, baseY + 2.1 - 0.12, -133.9);
      addBox(0.12, 1.05, 8.2, mats.glass, 163.68, baseY + 2.62, -133.9, scene, true);

      // Flight B (South side z = -131.8, width 3.6m): climbs West (-X) from x=160.0 to x=153.0
      for (let s = 0; s < stepsCount; s++) {
        addBox(
          stepRun + 0.04,
          0.22,
          3.6,
          mats.woodLight,
          160.0 - (s + 0.5) * stepRun,
          baseY + 2.1 + (s + 1) * stepRise - 0.11,
          -131.8
        );
      }

      // Center stair divider handrail
      const railCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(153.0, baseY + 0.95, -134.0),
        new THREE.Vector3(160.1, baseY + 3.05, -134.0),
        new THREE.Vector3(160.5, baseY + 3.05, -133.9),
        new THREE.Vector3(160.1, baseY + 3.05, -133.75),
        new THREE.Vector3(153.0, baseY + 5.15, -133.75)
      ]);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 24, 0.04, 8, false), mats.metal));
    }

    if (f === 0) {
      const stairSign = createSignMesh({
        text: '⬆️ 中央主楼梯 (1F - 4F)',
        subtext: '步行直通二至四层阅览区与自助打印点',
        width: 2.8,
        height: 0.65,
        bgColor: '#1e3a8a',
        borderColor: '#93c5fd',
        fontSize: 38
      });
      stairSign.position.set(152.8, 3.05, -136.0);
      stairSign.rotation.y = -Math.PI / 2;
      scene.add(stairSign);
    }

    // 3) Central Corridor Passage Leading Into the 4-Floor Elevator (中间有个通道进去是电梯!)
    // Corridor walls at z = -128.8 and z = -123.2 (x in [156.0, 164.6]), elevator portal at back x = 164.1, z = -126.0!
    addBox(8.6, 3.9, 0.24, matWalnut, 160.3, baseY + 1.95, -128.8, scene, true);
    addBox(8.6, 3.9, 0.24, matWalnut, 160.3, baseY + 1.95, -123.2, scene, true);
    addBox(0.28, 3.9, 5.8, matAshlarStone, 164.65, baseY + 1.95, -126.0, scene, true); // Elevator shaft back wall

    const passageHeader = createSignMesh({
      text: `🛗 ${floorThemes[f].name.split(' · ')[0]} 电梯通道 (1F - 4F)`,
      width: 3.8,
      height: 0.62,
      bgColor: '#1e293b',
      borderColor: '#fbbf24',
      fontSize: 38
    });
    passageHeader.position.set(156.0, baseY + 3.25, -126.0);
    passageHeader.rotation.y = -Math.PI / 2;
    scene.add(passageHeader);

    const elevGroup = new THREE.Group();
    elevGroup.position.set(164.1, baseY, -126.0);
    attachGlbToGroup(elevGroup, 'building_elevator.glb', {
      rotationY: -Math.PI / 2, // Faces West (-X) straight down the central passage!
      hitBox: [2.6, 2.8, 0.7]
    });
    scene.add(elevGroup);

    // Animated center-parting stainless-steel elevator doors
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.16, 0.76), matSteelDoor);
    doorL.position.set(164.08, baseY + 1.08, -126.39);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.16, 0.76), matSteelDoor);
    doorR.position.set(164.08, baseY + 1.08, -125.61);
    scene.add(doorL, doorR);
    libraryElevatorDoors.push({
      floor: floorNum,
      doorL,
      doorR,
      closedZLeft: -126.39,
      closedZRight: -125.61,
      axis: 'z',
      openAmount: 0
    });

    interactables.push({
      id: 'buildingElevator',
      mesh: elevGroup,
      elevatorBuilding: 'library',
      currentFloor: floorNum,
      label: `🛗 乘坐【图书馆电梯】（当前 ${floorNum}F · 可达 1F-4F）`,
      maxDist: 4.5
    });

    // 4) Seat Reservation Campus-Card Kiosk on EVERY Floor 1F..4F (每层楼都有座位和座位刷卡机!)
    const seatKioskGroup = new THREE.Group();
    seatKioskGroup.position.set(151.6, baseY, -121.4);
    attachGlbToGroup(seatKioskGroup, 'seat_kiosk.glb', {
      rotationY: -Math.PI / 2,
      hitBox: [0.85, 1.55, 0.85]
    });
    scene.add(seatKioskGroup);
    addCollider(151.2, 152.0, -121.8, -121.0, baseY, baseY + 1.5);

    const kioskPlaque = createSignMesh({
      text: `💳 ${floorNum}F 选座刷卡机`,
      subtext: floorThemes[f].name.split(' · ')[1],
      width: 1.9,
      height: 0.52,
      bgColor: '#0369a1',
      borderColor: '#7dd3fc',
      fontSize: 38
    });
    kioskPlaque.position.set(151.6, baseY + 1.95, -121.4);
    kioskPlaque.rotation.y = -Math.PI / 2;
    scene.add(kioskPlaque);

    [seatKioskGroup, kioskPlaque].forEach((m) => {
      interactables.push({
        id: 'librarySeatKiosk',
        mesh: m,
        floorNum,
        label: `💳 在【${floorNum}F 座位刷卡机】刷校园卡预约自习座位`,
        maxDist: 4.0
      });
    });

    // 5) Tall Walnut Library Bookshelves along East Reading Zone (x = 173.5, z = -118 .. -104)
    for (let bz = -118.5; bz <= -104.5; bz += 4.6) {
      addBox(0.75, 2.55, 3.4, matWalnut, 174.2, baseY + 1.28, bz, scene, true);
      // Colorful book spines rows
      [0.65, 1.25, 1.85].forEach((sy, sIdx) => {
        addBox(
          0.80,
          0.34,
          3.1,
          [mats.canteenRoof, mats.courtBlue, mats.turfGreen][(f + sIdx) % 3],
          174.2,
          baseY + sy,
          bz
        );
      });
    }

    // 6) Reading Study Desks & Selectable Study Seats on EVERY Floor 1F..4F!
    const tableCoords = [
      [155.5, -116.5], [164.5, -116.5],
      [155.5, -109.5], [164.5, -109.5],
      [168.5, -135.0], [168.5, -144.0]
    ];
    tableCoords.forEach(([tx, tz], tIdx) => {
      // Skip 1F North-West table if near Luckin, though x=168.5 is well East of Luckin (x=152.8)!
      const dTop = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.07, 1.25, 3, 0.025), mats.woodLight);
      dTop.position.set(tx, baseY + 0.74, tz);
      scene.add(dTop);
      addCollider(tx - 1.4, tx + 1.4, tz - 0.62, tz + 0.62, baseY, baseY + 0.8);
      // Center privacy reading divider + warm reading lamp strip
      addBox(2.5, 0.28, 0.04, matWalnut, tx, baseY + 0.91, tz);

      [[-1.25, -0.5], [1.25, -0.5], [-1.25, 0.5], [1.25, 0.5]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.72, 8), mats.metal);
        leg.position.set(tx + lx, baseY + 0.36, tz + lz);
        scene.add(leg);
      });

      // North Chair (occupied by diverse studying student NPC on half the tables)
      const chN = createCurvedChairMesh(0x334155);
      chN.rotation.y = Math.PI;
      chN.position.set(tx - 0.55, baseY, tz - 0.92);
      scene.add(chN);

      if ((tIdx + f) % 2 === 0) {
        const reader = createPersonMesh({
          variant: f * 3 + tIdx + 1,
          isSeated: true
        });
        reader.position.set(tx - 0.55, baseY, tz - 0.92);
        reader.rotation.y = 0; // Facing +Z toward desk
        scene.add(reader);
        const bookProp = createDetailedBookMesh({
          title: '山大馆藏',
          coverColor: '#1e3a8a',
          width: 0.24,
          depth: 0.32,
          thickness: 0.04
        });
        bookProp.position.set(tx - 0.55, baseY + 0.775, tz - 0.32);
        scene.add(bookProp);
      }

      // South Chair (Interactive Player Study Seat on EVERY floor!)
      const chS = createCurvedChairMesh(0x2563eb);
      chS.position.set(tx + 0.55, baseY, tz + 0.92);
      scene.add(chS);

      if (tIdx < 3) {
        const seatNo = `${floorNum}0${tIdx + 1}`;
        const cushion = new THREE.Mesh(
          new THREE.CylinderGeometry(0.23, 0.23, 0.05, 16),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
        );
        cushion.position.set(tx + 0.55, baseY + 0.48, tz + 0.92);
        scene.add(cushion);

        const libSeatInfo = {
          id: 'librarySeat',
          floorNum,
          seatNo,
          mesh: cushion,
          seatPos: new THREE.Vector3(tx + 0.55, baseY, tz + 0.88),
          deskPos: new THREE.Vector3(tx + 0.55, baseY + 0.775, tz + 0.32),
          lookYaw: 0 // Facing North (-Z) across study table!
        };
        libraryStudySeats.push(libSeatInfo);

        interactables.push({
          id: 'librarySeat',
          mesh: cushion,
          libSeatData: libSeatInfo,
          label: `🪑 入座自习（图书馆 ${floorNum}F · ${seatNo}号阅览座）`,
          maxDist: 3.6
        });
      }
    });

    // 7) Self-Service Multifunction Laser Printers ONLY on 2F & 4F (2，4楼有打印机!)
    if (floorNum === 2 || floorNum === 4) {
      const printerGroup = new THREE.Group();
      printerGroup.position.set(149.2, baseY, -129.2);
      attachGlbToGroup(printerGroup, 'library_printer.glb', {
        rotationY: 0, // Faces South (+Z) toward atrium walkway
        hitBox: [1.2, 1.25, 0.95]
      });
      scene.add(printerGroup);
      addCollider(148.65, 149.75, -129.65, -128.75, baseY, baseY + 1.2);

      const printerSign = createSignMesh({
        text: `🖨️ ${floorNum}F 自助刷卡打印机`,
        subtext: 'A4论文 / 历年期末真题 / 复习讲义复印',
        width: 2.1,
        height: 0.55,
        bgColor: '#065f46',
        borderColor: '#6ee7b7',
        fontSize: 38
      });
      printerSign.position.set(149.2, baseY + 1.78, -129.2);
      scene.add(printerSign);

      [printerGroup, printerSign].forEach((m) => {
        interactables.push({
          id: 'libraryPrinter',
          mesh: m,
          floorNum,
          label: `🖨️ 使用【${floorNum}F 自助打印机】打印资料/真题`,
          maxDist: 4.0
        });
      });
    }
  }

  // Smooth elevation resolver inside SDU Main Library (1F..4F slabs & center-left switchback staircase!)
  function resolveLibraryFloorY(x, z, currentY) {
    if (x < 143.8 || x > 178.2 || z < -152.2 || z > -99.8) return null;

    let bestY = currentY;
    let minDiff = 999;
    const consider = (ty) => {
      const diff = Math.abs(ty - currentY);
      if (diff < 1.75 && diff < minDiff) {
        minDiff = diff;
        bestY = ty;
      }
    };

    const inStairVoid = x >= 153.0 && x <= 163.8 && z >= -138.2 && z <= -129.6;

    for (let f = 0; f < 4; f++) {
      if (f === 0 || !inStairVoid) {
        consider(f * LIB_FLOOR_H);
      }
    }

    // Center-Left Grand Switchback Staircase Flights & Half-Landings
    for (let f = 0; f < 3; f++) {
      const baseY = f * LIB_FLOOR_H;
      // Flight A (z in [-138.1, -134.0], x in [152.8, 160.2])
      if (x >= 152.8 && x <= 160.2 && z >= -138.1 && z <= -134.0) {
        const t = THREE.MathUtils.clamp((x - 153.0) / 7.0, 0, 1);
        consider(baseY + t * 2.1);
      }
      // Half-landing (x in [159.8, 163.8], z in [-138.1, -129.7])
      if (x >= 159.8 && x <= 163.8 && z >= -138.1 && z <= -129.7) {
        consider(baseY + 2.1);
      }
      // Flight B (z in [-133.8, -129.7], x in [152.8, 160.2])
      if (x >= 152.8 && x <= 160.2 && z >= -133.8 && z <= -129.7) {
        const t = THREE.MathUtils.clamp((160.0 - x) / 7.0, 0, 1);
        consider(baseY + 2.1 + t * 2.1);
      }
    }

    return minDiff < 999 ? bestY : 0;
  }

  return {
    libGateFlapL,
    libGateFlapR,
    libFaceGateCollider,
    faceGatePos: new THREE.Vector2(147.2, -126.0),
    libraryElevatorDoors,
    libraryStudySeats,
    resolveLibraryFloorY
  };
}
