import * as THREE from 'three';
import {
  createSignMesh,
  createCurvedChairMesh,
  createPersonMesh,
  createDetailedBookMesh,
  buildInstancedLightFixtures
} from './helpers.js';
import { attachGlbToGroup } from './modelLoader.js';

export const LIB_FLOOR_H = 4.2;

/**
 * Builds the photo-accurate 4-Story Shanxi University Main Library (山西大学图书馆)
 * with upgraded European Art-Museum & Collegiate Salon Interior + Exact User-Specified Spatial Flow:
 *   - Exterior: Preserved photo-matched red-brown brick + light-gray stone arched portal ("圖 書 館") + 4-turret Clock Tower.
 *   - 1F Smart Gate (x = 147.2, z = -126.0, entering facing +X East): Twin smart_turnstile_gate.glb.
 *   - Right in front of Gate (进了门禁是一个展览): library_exhibition.glb at (153.6, 0, -126.0).
 *   - Left of Exhibition, climbing Right-to-Left (展览左边是楼梯，从右到左，非垂直进入):
 *       Grand open European atrium staircase at x in [154.6, 161.4], climbing from z = -130.0 (Right) to z = -138.4 (Left)!
 *   - Right-to-Left near Gate -> Elegant Screen -> Boutique Luckin Coffee (从右到左靠近门禁有优雅屏风，穿过屏风往前走才是瑞幸):
 *       library_art_screen.glb at (150.3, 0, -135.2) -> walk through brass arch into European salon luckin_coffee_bar.glb at (150.6, 0, -149.3)!
 *   - Elevator L-Path (进了门禁 → 直走 → 左转 → 再直走才是电梯):
 *       Walk straight East (+X) past Exhibition to x = 165.4, turn Left (-Z North), walk straight down the walnut gallery passage to Elevator at (165.4, y, -149.0)!
 *   - Every Floor 1F..4F: Oxford walnut library_study_desk.glb w/ emerald Banker's lamps, interactive library_bookshelf.glb (靠近可拿书),
 *       smart water_dispenser.glb (饮水机可接水), and seat_kiosk.glb; 2F & 4F have library_printer.glb!
 */
export function buildSDUMainLibrary(
  scene,
  { addBox, addCollider, addVirtualLight, interactables, mats, textures, zoneGroups, outdoorEmissiveMats }
) {
  const matHeritageBrick = new THREE.MeshLambertMaterial({
    map: mats.scienceWall.map,
    color: 0x5c3a34
  });
  const matAshlarStone = new THREE.MeshLambertMaterial({
    color: 0xd1cfc9
  });
  const matEuroParquet = new THREE.MeshLambertMaterial({
    map: textures?.euroParquetTex || mats.woodFloor.map,
    color: 0xeadbc8
  });
  const matCreamGallery = new THREE.MeshLambertMaterial({
    color: 0xf5f0e6
  });
  const matWalnut = new THREE.MeshLambertMaterial({
    color: 0x4a2e1d
  });
  const matAntiqueBrass = new THREE.MeshLambertMaterial({
    color: 0xc9a24b
  });
  const matSteelDoor = new THREE.MeshLambertMaterial({
    color: 0xcbd5e1
  });

  // ==================== 1. FORECOURT GRANITE PLAZA, PLANTERS & STREET BANNERS ====================
  addBox(11.0, 0.05, 52.0, mats.road, 139.0, 0.006, -126.0);

  [-136.5, -115.5].forEach((pz) => {
    addBox(2.8, 0.52, 2.8, matAshlarStone, 137.4, 0.26, pz, scene, true);
    addBox(2.4, 0.08, 2.4, mats.snowPure, 137.4, 0.53, pz);
  });

  [-132.5, -119.5].forEach((bz, idx) => {
    addBox(0.10, 4.2, 0.10, mats.serverBlack, 138.2, 2.1, bz, scene, true);
    const banner = createSignMesh({
      text: idx === 0 ? '中西会通 · 求真至善' : '知新致远 · 书香山大',
      subtext: 'SXU LIBRARY',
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

  addBox(34.0, totalH, 0.35, matHeritageBrick, 161.0, totalH / 2, -152.0, scene, true);
  addBox(34.0, totalH, 0.35, matHeritageBrick, 161.0, totalH / 2, -100.0, scene, true);
  addBox(0.35, totalH, 52.0, matHeritageBrick, 178.0, totalH / 2, -126.0, scene, true);

  addBox(34.4, 0.36, 52.4, matAshlarStone, 161.0, totalH + 0.18, -126.0);
  addBox(34.9, 0.42, 52.9, matAshlarStone, 161.0, totalH + 0.55, -126.0);
  addBox(34.6, 0.22, 52.6, mats.snowPure, 161.0, totalH + 0.85, -126.0);
  // Warm cream European gallery ceiling liner beneath the 4F roof slab
  addBox(33.8, 0.14, 51.8, matCreamGallery, 161.0, totalH - 0.08, -126.0);

  addBox(0.38, totalH, 16.6, matHeritageBrick, 144.0, totalH / 2, -143.7, scene, true);
  [-147.5, -140.2].forEach((wz) => {
    addBox(0.45, 11.6, 4.2, matAshlarStone, 143.95, 7.2, wz);
    for (let f = 0; f < 3; f++) {
      addBox(0.52, 2.3, 3.4, mats.glass, 143.92, 3.2 + f * 3.8, wz);
    }
  });

  addBox(0.38, 3.55, 18.8, matHeritageBrick, 144.0, 15.02, -126.0, scene, true);

  const portalGroup = new THREE.Group();
  portalGroup.position.set(143.85, 0, -126.0);
  attachGlbToGroup(portalGroup, 'sdu_library_portal.glb', {
    rotationY: -Math.PI / 2,
    isExterior: true
  });
  scene.add(portalGroup);

  addBox(0.22, 9.8, 6.0, mats.glass, 144.2, 4.9, -132.2, scene, true);
  addBox(0.22, 9.8, 6.0, mats.glass, 144.2, 4.9, -119.8, scene, true);
  addCollider(143.0, 144.8, -130.4, -129.1, 0, 10.0);
  addCollider(143.0, 144.8, -122.9, -121.6, 0, 10.0);

  const libCalligraphySign = createSignMesh({
    text: '圖  書  館',
    subtext: 'SHANXI UNIVERSITY LIBRARY · 山西大学',
    width: 4.8,
    height: 1.35,
    bgColor: '#2c2523',
    textColor: '#f59e0b',
    borderColor: '#d97706',
    fontSize: 64
  });
  libCalligraphySign.position.set(142.8, 11.15, -126.0);
  libCalligraphySign.rotation.y = -Math.PI / 2;
  scene.add(libCalligraphySign);

  addBox(0.38, totalH, 16.6, matHeritageBrick, 144.0, totalH / 2, -108.3, scene, true);

  const clockTowerGroup = new THREE.Group();
  clockTowerGroup.position.set(144.6, 0, -109.5);
  attachGlbToGroup(clockTowerGroup, 'sdu_clock_tower.glb', {
    rotationY: 0,
    isExterior: true
  });
  scene.add(clockTowerGroup);
  addCollider(140.4, 148.8, -113.7, -105.3, 0, 25.6);

  // Exterior Photo-Matched Hexagonal Brass Wall Lanterns on Stone Portal Pilasters & Clock Tower!
  if (zoneGroups?.outdoor) {
    buildInstancedLightFixtures(
      zoneGroups.outdoor,
      'heritage_wall_lantern.glb',
      [
        { x: 143.02, y: 2.95, z: -129.75, rotY: -Math.PI / 2, scale: 1.05 },
        { x: 143.02, y: 2.95, z: -122.25, rotY: -Math.PI / 2, scale: 1.05 },
        { x: 140.42, y: 3.05, z: -111.85, rotY: -Math.PI / 2, scale: 1.0 },
        { x: 140.42, y: 3.05, z: -107.15, rotY: -Math.PI / 2, scale: 1.0 }
      ],
      { localZOffset: 0.21, outdoorEmissiveBucket: outdoorEmissiveMats }
    );
  }
  addVirtualLight(0xffdfa0, 1.35, 20, 142.2, 3.3, -126.0, 'night');
  addVirtualLight(0xffdfa0, 1.2, 18, 139.6, 3.4, -109.5, 'night');

  for (let f = 0; f < 4; f++) {
    const wy = f * LIB_FLOOR_H + 2.2;
    for (let wx = 150; wx <= 174; wx += 8) {
      addBox(4.4, 2.2, 0.42, mats.glass, wx, wy, -152.0);
      addBox(4.4, 2.2, 0.42, mats.glass, wx, wy, -100.0);
    }
  }

  // ==================== 3. 1F SMART AI FACE-RECOGNITION SPEED-GATES (智能门禁刷脸入馆) ====================
  const faceGateGroupA = new THREE.Group();
  faceGateGroupA.position.set(147.2, 0, -127.0);
  attachGlbToGroup(faceGateGroupA, 'smart_turnstile_gate.glb', {
    rotationY: 0,
    hitBox: [1.6, 1.5, 1.3]
  });
  scene.add(faceGateGroupA);

  const faceGateGroupB = new THREE.Group();
  faceGateGroupB.position.set(147.2, 0, -125.0);
  attachGlbToGroup(faceGateGroupB, 'smart_turnstile_gate.glb', {
    rotationY: 0,
    hitBox: [1.6, 1.5, 1.3]
  });
  scene.add(faceGateGroupB);

  addBox(0.18, 1.25, 1.6, mats.glass, 147.2, 0.62, -128.4, scene, true);
  addBox(0.18, 1.25, 1.6, mats.glass, 147.2, 0.62, -123.6, scene, true);

  const libGateFlapL = new THREE.Group();
  libGateFlapL.position.set(147.2, 0.55, -127.45);
  const flapMeshL = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.68, 0.92),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 })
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
    text: '😊 图书馆智能刷脸门禁',
    subtext: '进门正前：艺术善本特展 | 展览左侧：大楼梯 | 左前穿屏风：瑞幸沙龙 | 直走左转再直走：电梯',
    width: 4.1,
    height: 0.74,
    bgColor: '#1c1917',
    borderColor: '#d4af37',
    fontSize: 34
  });
  faceGateSign.position.set(147.2, 2.75, -126.0);
  faceGateSign.rotation.y = -Math.PI / 2;
  scene.add(faceGateSign);

  [faceGateGroupA, faceGateGroupB, faceGateSign].forEach((m) => {
    interactables.push({
      id: 'libraryFaceGate',
      mesh: m,
      label: '😊 智能门禁刷脸进入【山西大学图书馆】',
      maxDist: 4.5
    });
  });

  // ==================== 4. 1F ENTRANCE EXHIBITION, ELEGANT SCREEN & EUROPEAN SALON LUCKIN COFFEE ====================
  // A) 进了门禁正前方：欧美艺术与善本古籍特展 (library_exhibition.glb at x = 153.6, z = -126.0, facing West -X!)
  const exhibitionGroup = new THREE.Group();
  exhibitionGroup.position.set(153.6, 0, -126.0);
  attachGlbToGroup(exhibitionGroup, 'library_exhibition.glb', {
    rotationY: 0,
    hitBox: [2.3, 2.8, 5.2]
  });
  scene.add(exhibitionGroup);
  addCollider(152.6, 154.6, -128.5, -123.5, 0, 2.8);

  const exPlaque = createSignMesh({
    text: '🏛️ 馆藏西方古典建筑与善本特展',
    subtext: '《天球浑仪与文艺复兴手稿》 · 点击驻足赏析',
    width: 3.1,
    height: 0.58,
    bgColor: '#292524',
    borderColor: '#eab308',
    fontSize: 34
  });
  exPlaque.position.set(152.4, 2.95, -126.0);
  exPlaque.rotation.y = -Math.PI / 2;
  scene.add(exPlaque);

  [exhibitionGroup, exPlaque].forEach((m) => {
    interactables.push({
      id: 'libraryExhibition',
      mesh: m,
      label: '🏛️ 赏析【馆藏欧美古典艺术与善本古籍特展】(+学力与美学熏陶)',
      maxDist: 4.8
    });
  });

  // B) 从右到左靠近门禁的优雅艺术屏风 (library_art_screen.glb at x = 150.3, z = -135.2, central 1.72m brass arch open!)
  const artScreenGroup = new THREE.Group();
  artScreenGroup.position.set(150.3, 0, -135.2);
  attachGlbToGroup(artScreenGroup, 'library_art_screen.glb', {
    rotationY: 0,
    hitBox: [4.6, 2.75, 0.35]
  });
  scene.add(artScreenGroup);
  // Colliders ONLY on left & right walnut louver wings, leaving center brass arch x in [149.45, 151.15] wide open to walk through!
  addCollider(148.0, 149.42, -135.42, -134.98, 0, 2.7);
  addCollider(151.18, 152.6, -135.42, -134.98, 0, 2.7);

  const screenHintSign = createSignMesh({
    text: '🦌 穿过艺廊屏风 · 瑞幸咖啡艺术沙龙',
    subtext: 'LUCKIN COFFEE SALON · 手冲瑰夏 / 生椰拿铁',
    width: 2.5,
    height: 0.50,
    bgColor: '#1e1b18',
    borderColor: '#d4af37',
    fontSize: 32
  });
  screenHintSign.position.set(150.3, 2.92, -135.0);
  scene.add(screenHintSign);

  // C) 穿过屏风往前走：欧美艺术沙龙风瑞幸咖啡精品店 (luckin_coffee_bar.glb v2 at x = 150.6, z = -149.3, facing +Z South!)
  const luckinGroup = new THREE.Group();
  luckinGroup.position.set(150.6, 0, -149.3);
  attachGlbToGroup(luckinGroup, 'luckin_coffee_bar.glb', {
    rotationY: 0,
    hitBox: [5.4, 2.92, 2.3]
  });
  scene.add(luckinGroup);
  addCollider(147.9, 153.3, -150.5, -148.2, 0, 2.9);

  const luckinSign = createSignMesh({
    text: '🦌 luckin coffee · 欧式书香沙龙店',
    subtext: '生椰拿铁 · 丝绒拿铁 · 冰吸生椰 · 瑰夏美式',
    width: 3.6,
    height: 0.68,
    bgColor: '#0022ab',
    borderColor: '#eab308',
    fontSize: 38
  });
  luckinSign.position.set(150.6, 3.22, -148.0);
  scene.add(luckinSign);

  const barista = createPersonMesh({ model: 'summer_polo_male.glb', isSeated: false });
  barista.position.set(150.6, 0, -149.45);
  barista.rotation.y = 0;
  scene.add(barista);

  // Standing café patron chatting & holding coffee inside the European salon!
  const salonPatron = createPersonMesh({ model: 'autumn_trench_female.glb', isSeated: false });
  salonPatron.position.set(147.2, 0, -143.2);
  salonPatron.rotation.y = 0.65;
  salonPatron.userData.playAnim?.('Phone', 0, 1.0);
  scene.add(salonPatron);

  [luckinGroup, luckinSign].forEach((m) => {
    interactables.push({
      id: 'luckinCoffee',
      mesh: m,
      label: '☕ 在【瑞幸咖啡 · 欧式艺术沙龙店】点单现磨饮品',
      maxDist: 5.2
    });
  });

  // European Carrara-Marble & Brass Bistro Café Tables + Velvet Salon Chairs in the Salon (z = -143.6 & -139.6)
  [[148.4, -143.6], [152.6, -143.6], [148.4, -139.6]].forEach(([cx, cz], idx) => {
    const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.045, 16), matCreamGallery);
    cTop.position.set(cx, 0.75, cz);
    const cRim = new THREE.Mesh(new THREE.CylinderGeometry(0.575, 0.575, 0.025, 16), matAntiqueBrass);
    cRim.position.set(cx, 0.74, cz);
    const cPed = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 0.73, 10), matAntiqueBrass);
    cPed.position.set(cx, 0.365, cz);
    const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.03, 12), matAntiqueBrass);
    cBase.position.set(cx, 0.015, cz);
    scene.add(cTop, cRim, cPed, cBase);
    addCollider(cx - 0.56, cx + 0.56, cz - 0.56, cz + 0.56, 0, 0.8);

    const ch1 = createCurvedChairMesh(0x065f46);
    ch1.position.set(cx - 0.72, 0, cz);
    ch1.rotation.y = -Math.PI / 2;
    const ch2 = createCurvedChairMesh(0x065f46);
    ch2.position.set(cx + 0.72, 0, cz);
    ch2.rotation.y = Math.PI / 2;
    scene.add(ch1, ch2);

    if (idx === 1) {
      const cafeReader = createPersonMesh({ model: 'autumn_cardigan_male.glb', isSeated: true });
      cafeReader.position.set(cx - 0.72, 0, cz);
      cafeReader.rotation.y = Math.PI / 2;
      scene.add(cafeReader);
    }
  });

  // ==================== 5. FOUR FLOORS (1F-4F): EUROPEAN COFFERED ARCHITECTURE, RIGHT-TO-LEFT GRAND STAIRCASE, L-CORRIDOR ELEVATOR, OXFORD DESKS, INTERACTIVE BOOKSHELVES & WATER DISPENSERS ====================
  // Stairwell void on 2F-4F slabs (left of exhibition!): x in [154.4, 161.6], z in [-142.6, -129.8]
  const floorThemes = [
    { f: 1, name: '1F · 艺术特展大厅 & 瑞幸沙龙 & 人文新书馆', cat: '文学与欧洲建筑艺术' },
    { f: 2, name: '2F · 自然科学阅览馆 & 自助文印中心', cat: '数学物理与自然科学' },
    { f: 3, name: '3F · 计算机与人工智能典藏馆', cat: '计算机系统与人工智能' },
    { f: 4, name: '4F · 欧式穹顶静音研讨厅 & 自助文印中心', cat: '哲学历史与前沿期刊' }
  ];

  const libraryElevatorDoors = [];
  const libraryStudySeats = [];

  for (let f = 0; f < 4; f++) {
    const baseY = f * LIB_FLOOR_H;
    const floorNum = f + 1;

    // 1) Warm European Herringbone Parquet Floor Slabs + Classical Coffered Ceiling & Walnut Wainscoting!
    if (f === 0) {
      addBox(33.8, 0.10, 51.8, matEuroParquet, 161.0, 0.01, -126.0);
    } else {
      // West slab (x: 144.2 .. 154.4, full z: -151.8 .. -100.2 -> 10.2m x 51.6m)
      addBox(10.2, 0.26, 51.6, matEuroParquet, 149.3, baseY - 0.13, -126.0);
      // East slab (x: 161.6 .. 177.8, full z: -151.8 .. -100.2 -> 16.2m x 51.6m)
      addBox(16.2, 0.26, 51.6, matEuroParquet, 169.7, baseY - 0.13, -126.0);
      // Far-North gallery bridge north of stairwell (x: 154.4 .. 161.6, z: -151.8 .. -142.6 -> 7.2m x 9.2m)
      addBox(7.2, 0.26, 9.2, matEuroParquet, 158.0, baseY - 0.13, -147.2);
      // South reading hall slab south of stairwell (x: 154.4 .. 161.6, z: -129.8 .. -100.2 -> 7.2m x 29.6m)
      addBox(7.2, 0.26, 29.6, matEuroParquet, 158.0, baseY - 0.13, -115.0);

      // Brass-capped glass atrium balustrades around stairwell opening (leaving South stair landing z = -129.8 open!)
      addBox(7.2, 1.02, 0.08, mats.glass, 158.0, baseY + 0.51, -142.65, scene, true);
      addBox(7.2, 0.07, 0.14, matAntiqueBrass, 158.0, baseY + 1.05, -142.65);
      addBox(0.08, 1.02, 12.8, mats.glass, 154.35, baseY + 0.51, -136.2, scene, true);
      addBox(0.14, 0.07, 12.8, matAntiqueBrass, 154.35, baseY + 1.05, -136.2);
      addBox(0.08, 1.02, 12.8, mats.glass, 161.65, baseY + 0.51, -136.2, scene, true);
      addBox(0.14, 0.07, 12.8, matAntiqueBrass, 161.65, baseY + 1.05, -136.2);
    }

    // European Classical Walnut Wainscoting & Pilasters + Full-Span Coffered Ceiling Beams + Multi-Zone 3D Lighting!
    addBox(33.4, 1.05, 0.12, matWalnut, 161.0, baseY + 0.55, -100.25);
    addBox(0.12, 1.05, 51.4, matWalnut, 177.75, baseY + 0.55, -126.0);
    for (let px = 149; px <= 174; px += 8.2) {
      addBox(0.45, LIB_FLOOR_H - 0.3, 0.24, matWalnut, px, baseY + LIB_FLOOR_H * 0.5, -100.28);
      // Full-length coffered ceiling walnut beams spanning entire 51.4m hall (including Entrance, Luckin Salon & Elevator Gallery!)
      addBox(0.32, 0.22, 51.4, matWalnut, px, baseY + LIB_FLOOR_H - 0.26, -126.0);
    }
    for (let cz = -146.0; cz <= -104.0; cz += 10.5) {
      addBox(33.2, 0.18, 0.28, matWalnut, 161.0, baseY + LIB_FLOOR_H - 0.25, cz);
    }

    // Real 3D Blender-Modeled European Brass Chandeliers, Salon Bistro Pendants, Gallery Ceiling Lamps & Wall Sconces on EVERY Floor!
    const libZoneGroup = zoneGroups?.[`library_${floorNum}F`] || scene;
    const ceilMountY = baseY + LIB_FLOOR_H - 0.26;

    const floorChandeliers = [
      // Grand Right-to-Left Atrium Staircase Chandelier
      { x: 158.0, y: ceilMountY - 0.88, z: -135.8, scale: 1.02 },
      // Elevator L-Turn Gallery Junction ("进了门禁直走 -> 左转" junction)
      { x: 165.4, y: ceilMountY - 0.88, z: -126.0, scale: 0.96 },
      // All 5 Oxford Walnut Reading Table Clusters
      { x: 155.5, y: ceilMountY - 0.88, z: -114.5, scale: 1.0 },
      { x: 164.5, y: ceilMountY - 0.88, z: -114.5, scale: 1.0 },
      { x: 155.5, y: ceilMountY - 0.88, z: -106.8, scale: 1.0 },
      { x: 164.5, y: ceilMountY - 0.88, z: -106.8, scale: 1.0 },
      { x: 171.6, y: ceilMountY - 0.88, z: -136.5, scale: 0.96 }
    ];
    if (f === 0) {
      // 1F Grand Entrance & Exhibition Lobby Chandelier right inside the Smart Turnstiles!
      floorChandeliers.push({ x: 150.0, y: ceilMountY - 0.88, z: -126.0, scale: 1.02 });
    } else {
      // 2F-4F North-West Reading Gallery Chandeliers
      floorChandeliers.push(
        { x: 149.3, y: ceilMountY - 0.88, z: -126.0, scale: 0.94 },
        { x: 149.3, y: ceilMountY - 0.88, z: -141.5, scale: 0.94 }
      );
    }
    buildInstancedLightFixtures(libZoneGroup, 'euro_chandelier.glb', floorChandeliers);

    const floorCeilingGrilles = [
      // L-Turn Walnut Elevator Gallery Corridor (直走左转再直走 -> 3 bright ceiling fixtures leading straight to Elevator!)
      { x: 165.4, y: ceilMountY - 0.085, z: -134.2, rotY: Math.PI / 2, scale: 0.95 },
      { x: 165.4, y: ceilMountY - 0.085, z: -140.6, rotY: Math.PI / 2, scale: 0.95 },
      { x: 165.4, y: ceilMountY - 0.085, z: -146.8, rotY: Math.PI / 2, scale: 0.95 },
      // Water Dispenser & Seat Kiosk Service Zone
      { x: 148.2, y: ceilMountY - 0.085, z: -118.8, rotY: 0, scale: 0.90 },
      // East & North Neoclassical Bookcase Gallery Wash Lights
      { x: 173.9, y: ceilMountY - 0.085, z: -106.5, rotY: Math.PI / 2, scale: 0.86 },
      { x: 173.9, y: ceilMountY - 0.085, z: -112.5, rotY: Math.PI / 2, scale: 0.86 },
      { x: 173.9, y: ceilMountY - 0.085, z: -118.5, rotY: Math.PI / 2, scale: 0.86 },
      { x: 173.9, y: ceilMountY - 0.085, z: -126.5, rotY: Math.PI / 2, scale: 0.86 },
      { x: 173.2, y: ceilMountY - 0.085, z: -148.2, rotY: 0, scale: 0.86 }
    ];
    if (f === 0) {
      // Museum ceiling wash lights flanking the 1F Art & Rare-Manuscript Exhibition
      floorCeilingGrilles.push(
        { x: 152.2, y: ceilMountY - 0.085, z: -126.0, rotY: Math.PI / 2, scale: 0.92 },
        { x: 155.1, y: ceilMountY - 0.085, z: -126.0, rotY: Math.PI / 2, scale: 0.92 }
      );
      // Warm Bistro Salon Dome Pendant Lamps over Art Screen Arch, Marble Café Tables & Fluted Walnut Luckin Bar!
      buildInstancedLightFixtures(libZoneGroup, 'bistro_pendant_lamp.glb', [
        { x: 150.3, y: ceilMountY - 0.92, z: -132.8, scale: 1.05 },
        { x: 148.4, y: ceilMountY - 0.98, z: -143.6, scale: 1.10 },
        { x: 152.6, y: ceilMountY - 0.98, z: -143.6, scale: 1.10 },
        { x: 148.4, y: ceilMountY - 0.98, z: -139.6, scale: 1.10 },
        { x: 150.6, y: ceilMountY - 0.92, z: -147.6, scale: 1.08 }
      ]);
    }
    buildInstancedLightFixtures(libZoneGroup, 'ceiling_grille_light.glb', floorCeilingGrilles);

    // Classical Brass & Amber Wall Sconces along Reading Walls, Elevator Foyer & Staircase Half-Landing
    const floorWallSconces = [
      { x: 152.0, y: baseY + 2.45, z: -100.32, rotY: Math.PI, scale: 0.82 },
      { x: 160.2, y: baseY + 2.45, z: -100.32, rotY: Math.PI, scale: 0.82 },
      { x: 168.8, y: baseY + 2.45, z: -100.32, rotY: Math.PI, scale: 0.82 },
      { x: 144.22, y: baseY + 2.45, z: -115.8, rotY: Math.PI / 2, scale: 0.82 },
      { x: 144.22, y: baseY + 2.45, z: -108.0, rotY: Math.PI / 2, scale: 0.82 },
      { x: 163.85, y: baseY + 2.28, z: -149.28, rotY: 0, scale: 0.78 },
      { x: 166.95, y: baseY + 2.28, z: -149.28, rotY: 0, scale: 0.78 }
    ];
    if (f === 0) {
      floorWallSconces.push(
        { x: 144.22, y: 2.38, z: -143.6, rotY: Math.PI / 2, scale: 0.82 },
        { x: 144.22, y: 2.38, z: -139.6, rotY: Math.PI / 2, scale: 0.82 }
      );
    }
    if (f < 3) {
      // Stairwell North Half-Landing Wall Sconce
      floorWallSconces.push({ x: 158.0, y: baseY + 2.95, z: -151.78, rotY: 0, scale: 0.82 });
    }
    buildInstancedLightFixtures(libZoneGroup, 'heritage_wall_lantern.glb', floorWallSconces, {
      localZOffset: 0.21
    });

    // Warm Pooled Virtual Lights covering Entrance, Luckin Salon, Elevator Corridor & Reading Halls
    addVirtualLight(0xfff6dc, 1.25, 24, 151.5, baseY + 3.5, -126.0);
    addVirtualLight(0xfff8e6, 1.2, 24, 161.0, baseY + 3.5, -112.0);
    addVirtualLight(0xfff4d2, 1.1, 20, 165.4, baseY + 3.5, -142.0);
    if (f === 0) {
      addVirtualLight(0xffecc2, 1.25, 20, 150.2, 3.3, -143.5);
    }

    // 2) Grand Sculptural Staircase LEFT of Exhibition — Climbing FROM RIGHT TO LEFT (z = -130.0 -> -138.4)!
    if (f < 3) {
      const stepsCount = 14;
      const stepRun = 8.4 / stepsCount; // 0.60m comfortable grand museum tread!
      const stepRise = (LIB_FLOOR_H * 0.5) / stepsCount; // 0.15m gentle rise

      // Flight A (West side x = 156.15, width 3.2m): climbs Right-to-Left (-Z) from z = -130.0 to z = -138.4!
      for (let s = 0; s < stepsCount; s++) {
        const sz = -130.0 - (s + 0.5) * stepRun;
        const sy = baseY + (s + 1) * stepRise - 0.11;
        addBox(3.2, 0.22, stepRun + 0.04, matWalnut, 156.15, sy, sz);
        addBox(3.24, 0.04, 0.08, matAntiqueBrass, 156.15, sy + 0.10, sz + stepRun * 0.45);
      }
      // Sculptural Half-Landing at North end (z in [-142.4, -138.4], x in [154.5, 161.5], y = baseY + 2.1)
      addBox(7.0, 0.24, 4.0, matCreamGallery, 158.0, baseY + 2.1 - 0.12, -140.4);
      addBox(7.0, 1.02, 0.10, mats.glass, 158.0, baseY + 2.62, -142.45, scene, true);
      addBox(7.0, 0.07, 0.15, matAntiqueBrass, 158.0, baseY + 3.15, -142.45);

      // Flight B (East side x = 159.85, width 3.2m): returns from z = -138.4 to z = -130.0 up to next floor!
      for (let s = 0; s < stepsCount; s++) {
        const sz = -138.4 + (s + 0.5) * stepRun;
        const sy = baseY + 2.1 + (s + 1) * stepRise - 0.11;
        addBox(3.2, 0.22, stepRun + 0.04, matWalnut, 159.85, sy, sz);
        addBox(3.24, 0.04, 0.08, matAntiqueBrass, 159.85, sy + 0.10, sz - stepRun * 0.45);
      }

      // Invisible centre-rail collider over the open strip between both flights.
      // Without it the floor resolver has no candidate at x ≈ 158 and can drop the player to 1F.
      addCollider(157.9, 158.1, -138.5, -129.8, baseY, baseY + LIB_FLOOR_H);

      // Sweeping Antique-Brass Center Stair Balustrade Rail
      const railCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(157.85, baseY + 0.95, -130.0),
        new THREE.Vector3(157.85, baseY + 3.05, -138.5),
        new THREE.Vector3(158.0, baseY + 3.05, -139.0),
        new THREE.Vector3(158.15, baseY + 3.05, -138.5),
        new THREE.Vector3(158.15, baseY + 5.15, -130.0)
      ]);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 20, 0.042, 6, false), matAntiqueBrass));
    }

    if (f === 0) {
      const stairSign = createSignMesh({
        text: '↖️ 艺术中庭大楼梯 (从右向左拾级 · 1F-4F)',
        subtext: '欧式胡桃木黄铜折返梯 · 通往二至四层典藏阅览厅',
        width: 3.1,
        height: 0.62,
        bgColor: '#292524',
        borderColor: '#d4af37',
        fontSize: 34
      });
      stairSign.position.set(156.1, 3.05, -129.8);
      scene.add(stairSign);
    }

    // 3) L-Shaped Elevator Passage (进了门禁 → 直走(+X 到 x=165.4) → 左转(-Z) → 再直走(-Z 到 z=-149.0) 才是电梯!)
    // Flanking neoclassical walnut gallery corridor walls along x = 163.0 and x = 167.8 for z in [-149.4, -131.5]
    addBox(0.24, 3.9, 17.8, matWalnut, 163.0, baseY + 1.95, -140.4, scene, true);
    addBox(0.24, 3.9, 17.8, matWalnut, 167.8, baseY + 1.95, -140.4, scene, true);
    addBox(5.0, 3.9, 0.28, matAshlarStone, 165.4, baseY + 1.95, -149.45, scene, true);

    // Direction Sign at the "直走 -> 左转" junction (x = 165.4, z = -126.0) + Corridor Arch Header at z = -131.5!
    if (f === 0) {
      const turnSign = createSignMesh({
        text: '⬅️ 左转直行 · 电梯厅通道 (1F - 4F)',
        subtext: '进门直走至此 → 左转沿艺廊直行即达中央电梯',
        width: 3.2,
        height: 0.62,
        bgColor: '#1c1917',
        borderColor: '#eab308',
        fontSize: 34
      });
      turnSign.position.set(166.8, baseY + 2.85, -126.0);
      turnSign.rotation.y = -Math.PI / 2;
      scene.add(turnSign);
    }

    const passageHeader = createSignMesh({
      text: `🛗 ${floorNum}F 电梯艺廊通道 (直行到底 · 1F-4F)`,
      width: 3.6,
      height: 0.58,
      bgColor: '#1c1917',
      borderColor: '#eab308',
      fontSize: 36
    });
    passageHeader.position.set(165.4, baseY + 3.25, -131.5);
    scene.add(passageHeader);

    const elevGroup = new THREE.Group();
    elevGroup.position.set(165.4, baseY, -149.0);
    attachGlbToGroup(elevGroup, 'building_elevator.glb', {
      rotationY: 0, // Faces South (+Z) straight down the L-turn North-South corridor!
      hitBox: [2.6, 2.8, 0.7]
    });
    scene.add(elevGroup);

    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.16, 0.06), matSteelDoor);
    doorL.position.set(165.01, baseY + 1.08, -148.98);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.16, 0.06), matSteelDoor);
    doorR.position.set(165.79, baseY + 1.08, -148.98);
    scene.add(doorL, doorR);
    libraryElevatorDoors.push({
      floor: floorNum,
      doorL,
      doorR,
      closedXLeft: 165.01,
      closedXRight: 165.79,
      wx: 165.4,
      wz: -149.0,
      axis: 'x',
      openAmount: 0
    });

    interactables.push({
      id: 'buildingElevator',
      mesh: elevGroup,
      elevatorBuilding: 'library',
      currentFloor: floorNum,
      label: `🛗 乘坐【图书馆电梯】（当前 ${floorNum}F · 可达 1F-4F）`,
      maxDist: 4.6
    });

    // 4) Smart Campus Water Dispenser (water_dispenser.glb) & Seat Kiosk on EVERY Floor 1F..4F!
    const waterGroup = new THREE.Group();
    waterGroup.position.set(146.2, baseY, -118.4);
    attachGlbToGroup(waterGroup, 'water_dispenser.glb', {
      rotationY: Math.PI, // Front spouts (-X in model) rotated PI to face East (+X) into reading hall!
      hitBox: [0.65, 1.55, 0.75]
    });
    scene.add(waterGroup);
    addCollider(145.8, 146.6, -118.8, -118.0, baseY, baseY + 1.55);

    const waterSign = createSignMesh({
      text: `💧 ${floorNum}F 智能直饮水机`,
      subtext: '98°C 开水泡茶 / 45°C 温水（支持宿舍保温杯接水）',
      width: 1.85,
      height: 0.48,
      bgColor: '#0f172a',
      borderColor: '#38bdf8',
      fontSize: 32
    });
    waterSign.position.set(146.2, baseY + 1.88, -118.4);
    waterSign.rotation.y = Math.PI / 2;
    scene.add(waterSign);

    [waterGroup, waterSign].forEach((m) => {
      interactables.push({
        id: 'waterDispenser',
        mesh: m,
        locationName: `图书馆 ${floorNum}F 直饮水站`,
        label: `💧 在【${floorNum}F 智能饮水机】接温水/热水（带上宿舍水杯可随身饮用）`,
        maxDist: 3.8
      });
    });

    const seatKioskGroup = new THREE.Group();
    seatKioskGroup.position.set(150.2, baseY, -119.2);
    attachGlbToGroup(seatKioskGroup, 'seat_kiosk.glb', {
      rotationY: -Math.PI / 2,
      hitBox: [0.85, 1.55, 0.85]
    });
    scene.add(seatKioskGroup);
    addCollider(149.8, 150.6, -119.6, -118.8, baseY, baseY + 1.5);

    const kioskPlaque = createSignMesh({
      text: `💳 ${floorNum}F 选座刷卡机`,
      subtext: floorThemes[f].name.split(' · ')[1],
      width: 1.9,
      height: 0.50,
      bgColor: '#1e293b',
      borderColor: '#eab308',
      fontSize: 36
    });
    kioskPlaque.position.set(150.2, baseY + 1.92, -119.2);
    kioskPlaque.rotation.y = -Math.PI / 2;
    scene.add(kioskPlaque);

    [seatKioskGroup, kioskPlaque].forEach((m) => {
      interactables.push({
        id: 'librarySeatKiosk',
        mesh: m,
        floorNum,
        label: `💳 在【${floorNum}F 座位刷卡机】刷校园卡预约欧式阅览座位`,
        maxDist: 4.0
      });
    });

    // 5) Neoclassical Walnut & Brass Interactive Bookshelves (library_bookshelf.glb — 靠近书架可按 E 选择拿书!)
    const shelfSpecs = [
      { x: 175.4, z: -106.5, rotY: Math.PI / 2, zone: `${floorThemes[f].cat} · A架` },
      { x: 175.4, z: -112.5, rotY: Math.PI / 2, zone: `${floorThemes[f].cat} · B架` },
      { x: 175.4, z: -118.5, rotY: Math.PI / 2, zone: `${floorThemes[f].cat} · C架` },
      { x: 175.4, z: -126.5, rotY: Math.PI / 2, zone: `${floorThemes[f].cat} · D架` },
      { x: 173.2, z: -149.8, rotY: 0, zone: `${floorThemes[f].cat} · 珍本专架` }
    ];
    shelfSpecs.forEach((shSpec, sIdx) => {
      const bsGroup = new THREE.Group();
      bsGroup.position.set(shSpec.x, baseY, shSpec.z);
      attachGlbToGroup(bsGroup, 'library_bookshelf.glb', {
        rotationY: shSpec.rotY,
        hitBox: [3.3, 2.7, 0.85]
      });
      scene.add(bsGroup);
      if (Math.abs(shSpec.rotY) > 0.5) {
        addCollider(shSpec.x - 0.42, shSpec.x + 0.42, shSpec.z - 1.64, shSpec.z + 1.64, baseY, baseY + 2.65);
      } else {
        addCollider(shSpec.x - 1.64, shSpec.x + 1.64, shSpec.z - 0.42, shSpec.z + 0.42, baseY, baseY + 2.65);
      }

      interactables.push({
        id: 'libraryBookshelf',
        mesh: bsGroup,
        floorNum,
        shelfIndex: sIdx + 1,
        shelfTitle: `${floorNum}F · ${shSpec.zone}`,
        label: `📚 浏览【${floorNum}F · ${shSpec.zone}】并挑选书籍拿在手中阅读`,
        maxDist: 4.2
      });
    });

    // 6) Oxford/European Collegiate Walnut Study Desks w/ Emerald Banker's Lamps (library_study_desk.glb)!
    const tableCoords = [
      [155.5, -114.5], [164.5, -114.5],
      [155.5, -106.8], [164.5, -106.8],
      [171.6, -136.5]
    ];
    tableCoords.forEach(([tx, tz], tIdx) => {
      const deskGroup = new THREE.Group();
      deskGroup.position.set(tx, baseY, tz);
      attachGlbToGroup(deskGroup, 'library_study_desk.glb', {
        rotationY: 0,
        hitBox: [2.82, 1.18, 1.3]
      });
      scene.add(deskGroup);
      addCollider(tx - 1.4, tx + 1.4, tz - 0.64, tz + 0.64, baseY, baseY + 0.82);

      // North Chair (occupied by natural relaxed-sitting student NPC on half the tables)
      const chN = createCurvedChairMesh(0x3f2e21);
      chN.rotation.y = Math.PI;
      chN.position.set(tx - 0.68, baseY, tz - 0.90);
      scene.add(chN);

      if ((tIdx + f) % 2 === 0) {
        const reader = createPersonMesh({
          variant: f * 3 + tIdx + 1,
          isSeated: true
        });
        reader.position.set(tx - 0.68, baseY, tz - 0.88);
        reader.rotation.y = 0;
        scene.add(reader);
        const bookProp = createDetailedBookMesh({
          title: '山大典藏',
          coverColor: '#1e3a8a',
          width: 0.24,
          depth: 0.32,
          thickness: 0.04
        });
        bookProp.position.set(tx - 0.68, baseY + 0.775, tz - 0.34);
        scene.add(bookProp);
      }

      // South Chair (Interactive Player European Study Seat on EVERY floor!)
      const chS = createCurvedChairMesh(0x065f46);
      chS.position.set(tx + 0.68, baseY, tz + 0.90);
      scene.add(chS);

      const seatNo = `${floorNum}0${tIdx + 1}`;
      const cushion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.045, 14),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72 })
      );
      cushion.position.set(tx + 0.68, baseY + 0.48, tz + 0.90);
      scene.add(cushion);

      const libSeatInfo = {
        id: 'librarySeat',
        floorNum,
        seatNo,
        mesh: cushion,
        seatPos: new THREE.Vector3(tx + 0.68, baseY, tz + 0.86),
        deskPos: new THREE.Vector3(tx + 0.68, baseY + 0.775, tz + 0.34),
        lookYaw: 0
      };
      libraryStudySeats.push(libSeatInfo);

      interactables.push({
        id: 'librarySeat',
        mesh: cushion,
        libSeatData: libSeatInfo,
        label: `🪑 入座欧式绿罩台灯阅览席（图书馆 ${floorNum}F · ${seatNo}号座）`,
        maxDist: 3.6
      });
    });

    // 7) Self-Service Multifunction Laser Printers on 2F & 4F (2，4楼有打印机!)
    if (floorNum === 2 || floorNum === 4) {
      const printerGroup = new THREE.Group();
      printerGroup.position.set(146.4, baseY, -113.2);
      attachGlbToGroup(printerGroup, 'library_printer.glb', {
        rotationY: Math.PI / 2,
        hitBox: [1.1, 1.25, 1.1]
      });
      scene.add(printerGroup);
      addCollider(145.9, 146.9, -113.75, -112.65, baseY, baseY + 1.2);

      const printerSign = createSignMesh({
        text: `🖨️ ${floorNum}F 自助刷卡打印机`,
        subtext: 'A4论文 / 历年期末真题 / 复习讲义激光打印',
        width: 2.0,
        height: 0.52,
        bgColor: '#065f46',
        borderColor: '#6ee7b7',
        fontSize: 36
      });
      printerSign.position.set(146.4, baseY + 1.78, -113.2);
      printerSign.rotation.y = Math.PI / 2;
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

  // Smooth elevation resolver for 1F..4F slabs & Right-to-Left Grand Atrium Staircase!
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

    const inStairVoid = x >= 154.4 && x <= 161.6 && z >= -142.6 && z <= -129.8;

    for (let f = 0; f < 4; f++) {
      if (f === 0 || !inStairVoid) {
        consider(f * LIB_FLOOR_H);
      }
    }

    // Right-to-Left Grand Atrium Staircase Flights & Half-Landings
    for (let f = 0; f < 3; f++) {
      const baseY = f * LIB_FLOOR_H;
      // Flight A (West side x in [154.4, 157.9], climbs Right-to-Left z: -130.0 -> -138.4)
      if (x >= 154.4 && x <= 157.9 && z >= -138.5 && z <= -129.8) {
        const t = THREE.MathUtils.clamp((-130.0 - z) / 8.4, 0, 1);
        consider(baseY + t * 2.1);
      }
      // North Half-landing (x in [154.4, 161.6], z in [-142.5, -138.3])
      if (x >= 154.4 && x <= 161.6 && z >= -142.5 && z <= -138.3) {
        consider(baseY + 2.1);
      }
      // Flight B (East side x in [158.1, 161.6], climbs Left-to-Right z: -138.4 -> -130.0)
      if (x >= 158.1 && x <= 161.6 && z >= -138.5 && z <= -129.8) {
        const t = THREE.MathUtils.clamp((z - -138.4) / 8.4, 0, 1);
        consider(baseY + 2.1 + t * 2.1);
      }
    }

    // If the player is in an uncovered slot, keep the current height instead of
    // teleporting them through the floor to y=0.
    return minDiff < 999 ? bestY : currentY;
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
