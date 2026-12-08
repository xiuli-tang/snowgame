import * as THREE from 'three';
import {
  RoundedBoxGeometry,
  createProceduralTextures,
  createSignMesh,
  createCurvedPitchedRoof,
  createArchBridgeGroup,
  createCampusStreetLamp,
  createWindRibbonsSystem,
  createCurvedChairMesh,
  buildInstancedSnowPines,
  createPersonMesh,
  createDetailedBookMesh,
  createLaptopMesh,
  createOuterSpaceStage
} from './helpers.js';
import { attachGlbToGroup } from './modelLoader.js';
import { buildSDUMainLibrary, LIB_FLOOR_H } from './sduLibrary.js';

export function buildCampusWorld(scene) {
  const interactables = [];
  const colliders = [];
  const textures = createProceduralTextures();

  function addCollider(minX, maxX, minZ, maxZ, minY = -1, maxY = 30, extra = {}) {
    const c = { minX, maxX, minZ, maxZ, minY, maxY, enabled: true, ...extra };
    colliders.push(c);
    return c;
  }

  function addBox(w, h, d, mat, x, y, z, parent = scene, collide = false, extra = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (collide) {
      addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y - h / 2, y + h / 2, extra);
    }
    return mesh;
  }

  // PBR Materials with Procedural Surface Textures
  const mats = {
    snowGround: new THREE.MeshStandardMaterial({ color: 0xf2f7fd, roughness: 0.88, metalness: 0.02 }),
    snowPure: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.04 }),
    road: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }),
    curb: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75 }),
    dormWallA: new THREE.MeshStandardMaterial({ map: textures.stoneFacadeTex, color: 0xeef2f7, roughness: 0.78 }),
    dormWallB: new THREE.MeshStandardMaterial({ map: textures.stoneFacadeTex, color: 0xffedd5, roughness: 0.78 }),
    dormTrim: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5, metalness: 0.15 }),
    woodFloor: new THREE.MeshStandardMaterial({ map: textures.woodTex, roughness: 0.62 }),
    canteenTile: new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.45 }),
    roomWall: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }),
    woodFurniture: new THREE.MeshStandardMaterial({ map: textures.woodTex, color: 0xb07d4f, roughness: 0.52 }),
    woodLight: new THREE.MeshStandardMaterial({ map: textures.woodTex, color: 0xe2b788, roughness: 0.55 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.58 }),
    bedFrame: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.48,
      roughness: 0.15,
      metalness: 0.25
    }),
    warmWindow: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    darkWindow: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.4 }),
    canteenWall: new THREE.MeshStandardMaterial({ map: textures.stoneFacadeTex, color: 0xfef3c7, roughness: 0.75 }),
    canteenRoof: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.8 }),
    riverWater: new THREE.MeshStandardMaterial({
      map: textures.riverFlowTex,
      transparent: true,
      opacity: 0.9,
      roughness: 0.14,
      metalness: 0.18
    }),
    trackRed: new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.82 }),
    courtBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.75 }),
    turfGreen: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }),
    scienceWall: new THREE.MeshStandardMaterial({ map: textures.stoneFacadeTex, color: 0xdbeafe, roughness: 0.72 }),
    sciencePillar: new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5, metalness: 0.15 }),
    stairFloor: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65 }),
    stairStep: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.32 }),
    serverBlack: new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.5, roughness: 0.35 }),
    ledGreen: new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    ledCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    hazardYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }),
    hazardOrange: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
  };

  // ==================== 1. SKY, REAL-TIME SHADOWS, ORGANIC SNOW HILLS & 3D WIND RIBBONS ====================
  scene.background = new THREE.Color(0xd6e6f7);
  scene.fog = new THREE.FogExp2(0xd8e8f8, 0.0042);

  const hemiLight = new THREE.HemisphereLight(0xf0f7ff, 0x8fa6c2, 1.08);
  scene.add(hemiLight);
  const dirLight = new THREE.DirectionalLight(0xfff8e7, 1.35);
  dirLight.position.set(45, 95, 45);
  dirLight.castShadow = true;
  // Tight player-following 1024x1024 shadow frustum (4x lower fillrate + sharper shadows + culls 85% of distant geometry!)
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 8;
  dirLight.shadow.camera.far = 185;
  dirLight.shadow.camera.left = -34;
  dirLight.shadow.camera.right = 34;
  dirLight.shadow.camera.top = 34;
  dirLight.shadow.camera.bottom = -34;
  dirLight.shadow.bias = -0.0007;
  scene.add(dirLight);
  scene.add(dirLight.target);

  // Constant K=3 Active Nearest-PointLight Pool (replaces 37 PointLights -> 92% less per-pixel PBR shader math & 0 shader recompilations!)
  const LIGHT_POOL_SIZE = 3;
  const pooledLights = [];
  for (let i = 0; i < LIGHT_POOL_SIZE; i++) {
    const pl = new THREE.PointLight(0xfff5dc, 0, 20, 1.6);
    pl.position.set(0, -500, 0);
    scene.add(pl);
    pooledLights.push(pl);
  }
  const virtualLights = [];
  function addVirtualLight(colorHex, baseIntensity, distance, x, y, z, mode = 'always') {
    virtualLights.push({
      color: new THREE.Color(colorHex),
      baseIntensity,
      distance,
      x,
      y,
      z,
      mode // 'always' | 'night' | 'flood'
    });
  }

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(720, 720), mats.snowGround);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(70, -0.02, -20);
  ground.receiveShadow = true;
  scene.add(ground);

  // Sculpted Rolling Winter Snow Hills strictly outside campus perimeter + safe lawn snowdrifts!
  const snowHillSpecs = [
    [-118, 45, 52, 16, 85], // West ridge (well outside enlarged Dorm 1 at -39.0)
    [-108, -65, 48, 17, 75], // North-West ridge
    [75, -235, 135, 22, 42], // Far North ridge (max z = -193, well north of 4-story SDU Library at -152!)
    [244, -75, 44, 19, 128], // East ridge (min x = 200, well east of SDU Library at 178!)
    [65, 178, 95, 16, 40], // South ridge (min z = 138, well south of Dorm 7 at 119)
    [23, -31.5, 7.2, 0.85, 3.8],
    [98, -31.5, 7.2, 0.85, 3.8]
  ];
  const hillGeo = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
  snowHillSpecs.forEach(([hx, hz, sx, sy, sz]) => {
    const hill = new THREE.Mesh(hillGeo, mats.snowPure);
    hill.position.set(hx, -0.08, hz);
    hill.scale.set(sx, sy, sz);
    hill.receiveShadow = true;
    scene.add(hill);
  });

  // 3D Flowing Wind-Snow Ribbons gliding gracefully across the winter campus!
  const windRibbons = createWindRibbonsSystem(scene);

  /**
   * Returns roof height if (x, z) is inside any covered indoor building so snow NEVER enters indoors!
   */
  function getIndoorRoofY(x, z) {
    // Enlarged Dorm 1 (Spacious 13m x 10.2m Room 101 + 5.0m Wide Corridor + Wide Lobby)
    if (x >= -39.5 && x <= -4.6 && z >= 92.8 && z <= 112.2) return 18.4;
    // 至单餐厅
    if (x >= -34.6 && x <= -9.4 && z >= -14.6 && z <= 8.6) return 9.6;
    // 理科楼 (1F - 5F)
    if (x >= 141.6 && x <= 170.4 && z >= -83.2 && z <= -38.3) return 20.8;
    // 4-Story 山东大学图书馆 (1F - 4F + Clock Tower)
    if (x >= 143.5 && x <= 178.5 && z >= -152.5 && z <= -99.5) return 17.8;
    // Parking Canopy
    if (x >= 5.8 && x <= 13.2 && z >= 97.4 && z <= 106.6) return 3.2;
    // 知新学术馆 Portico & Roof
    if (x >= 48.2 && x <= 71.8 && z >= -51.2 && z <= -35.8) return 14.6;
    // 暖冬便利店 & 蓝鹿咖啡驿站
    if (x >= 10.1 && x <= 18.9 && z >= 8.3 && z <= 14.1) return 5.0;
    return -1;
  }

  const snowCount = 900;
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    const sx = -32 + (Math.random() - 0.5) * 92;
    const sz = 98 + (Math.random() - 0.5) * 92;
    let sy = Math.random() * 34;
    const roofY = getIndoorRoofY(sx, sz);
    if (roofY > 0 && sy <= roofY + 0.5) {
      sy = roofY + 1.0 + Math.random() * 16;
    }
    snowPositions[i * 3] = sx;
    snowPositions[i * 3 + 1] = sy;
    snowPositions[i * 3 + 2] = sz;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.25,
    transparent: true,
    opacity: 0.88
  });
  const snowParticles = new THREE.Points(snowGeo, snowMat);
  scene.add(snowParticles);

  // ==================== 2. CAMPUS ROADS ====================
  addBox(10, 0.04, 122, mats.road, 0, 0.0, 59);
  addBox(0.5, 0.14, 120, mats.snowPure, -5.2, 0.07, 60);
  addBox(0.5, 0.14, 120, mats.snowPure, 5.2, 0.07, 60);

  addBox(144, 0.04, 10, mats.road, 66, 0.0, 0);
  addBox(124, 0.14, 0.5, mats.snowPure, 66, 0.07, -5.2);
  // Leave curb opening at z=+5.2 around x=62 for the open Playground entrance!
  addBox(52, 0.14, 0.5, mats.snowPure, 31, 0.07, 5.2);
  addBox(60, 0.14, 0.5, mats.snowPure, 97, 0.07, 5.2);
  addBox(8.5, 0.045, 5.0, mats.road, 62, 0.005, 7.2); // Walkway into playground

  // Walkway into 至单餐厅 at corner (x: -10..-5, z = -2)
  addBox(5.5, 0.045, 5.2, mats.road, -7.5, 0.005, -2.0);

  // Science & Library Avenue extended North past 理科楼 all the way to the 4-Story 山东大学图书馆 (x = 130, z: 5 .. -165)!
  addBox(10, 0.04, 170, mats.road, 130, 0.0, -80);
  addBox(0.5, 0.14, 164, mats.snowPure, 124.8, 0.07, -82);
  addBox(0.5, 0.14, 34, mats.snowPure, 135.2, 0.07, -20);
  addBox(0.5, 0.14, 18, mats.snowPure, 135.2, 0.07, -91);
  addBox(8, 0.045, 11, mats.road, 138.5, 0.005, -44);

  // ==================== 3. SPACIOUS ENLARGED DORM 1: ROOM 101 (13.0m x 10.2m) + 5.0m WIDE CORRIDOR + WARDROBE & GLB BEDS ====================
  // Layout:
  // - Enlarged Room 101: x in [-39.0, -26.0] (13.0m wide!), z in [93.3, 103.5] (10.2m deep!), ceiling y = 3.95m
  // - Widened Dormitory Corridor (101~110 doors): x in [-39.0, -12.0] (27.0m), z in [103.5, 108.5] (5.0m wide! Center z = 106.0)
  // - Widened Access Gate Lobby: x in [-12.0, -5.0] (7.0m), z in [100.5, 111.5] (11.0m wide)

  // Outer Space 3D Stage for "Become CS人" Cosmic Dive
  const spaceStage = createOuterSpaceStage();
  scene.add(spaceStage.stage);

  // Floors & Ceilings
  addBox(13.2, 0.08, 10.4, mats.woodFloor, -32.5, 0.02, 98.4); // Spacious Room 101 warm wood floor
  addBox(27.2, 0.075, 5.2, mats.stairFloor, -25.5, 0.018, 106.0); // 5.0m-wide corridor tile floor
  addBox(7.2, 0.07, 11.2, mats.stairFloor, -8.5, 0.015, 106.0); // Wide lobby floor
  // Solid 1F Ceiling across entire enlarged Dorm 1 wing (x: -39.2..-4.8, z: 93.1..111.7)
  addBox(34.6, 0.28, 18.8, mats.dormWallA, -22.0, 3.96, 102.4);

  // Dorm 1 Upper Floors Exterior Mass (2F - 6F above y = 4.1)
  addBox(34.4, 14.0, 18.2, mats.dormWallA, -22.0, 11.1, 102.4);
  addBox(34.9, 0.45, 18.7, mats.snowPure, -22.0, 18.25, 102.4);
  const dorm1Sign = createSignMesh({
    text: '山大公寓 · 1栋',
    subtext: '计算机科学与技术学院 · 学生宿舍',
    width: 3.8,
    height: 1.1,
    bgColor: '#1d4ed8'
  });
  dorm1Sign.position.set(-4.85, 4.4, 106.0);
  dorm1Sign.rotation.y = Math.PI / 2;
  scene.add(dorm1Sign);

  // Cosmic Landing Portal Ring on spacious Room 101 Floor (-32.5, 0.07, 98.8)
  const portalGroup = new THREE.Group();
  portalGroup.position.set(-32.5, 0.07, 98.8);
  const portalOuter = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.42, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  portalOuter.rotation.x = -Math.PI / 2;
  const portalInner = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.78, 32),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  portalInner.rotation.x = -Math.PI / 2;
  portalInner.position.y = 0.01;
  portalGroup.add(portalOuter, portalInner);
  portalGroup.visible = false;
  scene.add(portalGroup);

  // Enlarged Room 101 Perimeter Walls (x in [-39.0, -26.0], z in [93.3, 103.5], height 3.95m)
  addBox(0.25, 3.95, 10.4, mats.roomWall, -39.0, 1.98, 98.4, scene, true); // West wall
  addBox(13.2, 3.95, 0.25, mats.roomWall, -32.5, 1.98, 93.3, scene, true); // North wall
  addBox(0.25, 3.95, 10.4, mats.roomWall, -26.0, 1.98, 98.4, scene, true); // East wall
  addBox(0.32, 1.75, 3.6, mats.glass, -39.0, 2.05, 98.4); // Wide snowy West window

  // Room 101 South Wall (z = 103.5) facing 5.0m Corridor, split around wide 101 Doorway x in [-29.6, -27.7]
  addBox(9.4, 3.95, 0.25, mats.roomWall, -34.3, 1.98, 103.5, scene, true); // [-39.0 .. -29.6]
  addBox(1.7, 3.95, 0.25, mats.roomWall, -26.85, 1.98, 103.5, scene, true); // [-27.7 .. -26.0]
  addBox(1.9, 1.45, 0.25, mats.roomWall, -28.65, 3.22, 103.5); // Lintel over 101 door

  addVirtualLight(0xfff5dc, 1.35, 19, -32.5, 3.6, 98.4);

  // 1) Two High-Detail Blender-Modeled Double Bunk Beds (dorm_bunk_bed.glb) along South-West zone (z = 102.6, facing North -Z!)
  [-37.3, -34.0].forEach((bx, bIdx) => {
    const bunkGroup = new THREE.Group();
    bunkGroup.position.set(bx, 0, 102.6);
    attachGlbToGroup(bunkGroup, 'dorm_bunk_bed.glb', {
      rotationY: Math.PI, // Ladders face North (-Z) into the spacious room!
      hitBox: bIdx === 1 ? [2.16, 2.24, 1.15] : undefined
    });
    scene.add(bunkGroup);
    addCollider(bx - 1.08, bx + 1.08, 102.02, 103.18, 0, 2.3);

    if (bIdx === 1) {
      const playerBedMarker = createSignMesh({
        text: '🛏️ 1号专属床铺',
        subtext: '小憩休息 / 晚间入睡',
        width: 1.05,
        height: 0.30,
        bgColor: '#1e3a8a',
        borderColor: '#fde047',
        fontSize: 42
      });
      playerBedMarker.position.set(bx, 1.24, 101.98);
      playerBedMarker.rotation.y = Math.PI;
      scene.add(playerBedMarker);
      [bunkGroup, playerBedMarker].forEach((m) => {
        interactables.push({
          id: 'dormBed',
          mesh: m,
          label: '🛏️ 在 1号床铺 小憩 / 晚间入睡',
          maxDist: 4.0
        });
      });
    }
  });

  // 2) Two High-Detail Blender-Modeled Collegiate Loft-Bed Workstations (dorm_loft_desk.glb) along North wall (z = 94.1, facing South +Z!)
  [-37.1, -33.6].forEach((lx, lIdx) => {
    const loftGroup = new THREE.Group();
    loftGroup.position.set(lx, 0, 94.12);
    attachGlbToGroup(loftGroup, 'dorm_loft_desk.glb', {
      rotationY: 0 // Integrated oak desk, hutch & drawers face South (+Z) toward chairs!
    });
    scene.add(loftGroup);
    addCollider(lx - 1.12, lx + 1.12, 93.55, 94.68, 0, 2.3);

    const chair = createCurvedChairMesh(lIdx === 0 ? 0x2563eb : 0x0f766e);
    chair.position.set(lx - 0.25, 0, 95.08);
    scene.add(chair);
    addCollider(lx - 0.50, lx, 94.84, 95.32, 0, 0.85);
  });

  // Study Items placed cleanly on Loft Workstation #2 desktop (x = -33.6, y = 0.775, z = 94.25)!
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(-34.35, 0.79, 94.32);
  phoneGroup.rotation.y = 0.14;
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.032, 0.42),
    new THREE.MeshLambertMaterial({ color: 0x0f172a })
  );
  phoneBody.rotation.x = 0.24;
  phoneGroup.add(phoneBody);
  const phoneScreen = createSignMesh({
    text: '📱 时光/课表',
    subtext: '自由选时段体验',
    width: 0.21,
    height: 0.38,
    bgColor: '#1d4ed8',
    textColor: '#ffffff',
    borderColor: '#38bdf8',
    fontSize: 52
  });
  phoneScreen.rotation.x = -Math.PI / 2 + 0.24;
  phoneScreen.position.set(0, 0.024, 0);
  phoneGroup.add(phoneScreen);
  scene.add(phoneGroup);
  interactables.push({
    id: 'timetable',
    mesh: phoneGroup,
    label: '📱 查看手机（自由切换时间 / 课表参考）',
    maxDist: 3.8
  });

  const dormLaptop = createLaptopMesh({ screenTitle: 'SDU-CS · pointer.c / app.py' });
  dormLaptop.position.set(-33.80, 0.775, 94.25);
  scene.add(dormLaptop);
  interactables.push({
    id: 'laptop',
    mesh: dormLaptop,
    label: '💻 收起笔记本电脑装入书包',
    maxDist: 3.8
  });

  const booksGroup = new THREE.Group();
  booksGroup.position.set(-33.15, 0.775, 94.26);
  const cBook = createDetailedBookMesh({
    title: 'C程序设计语言',
    subtitle: 'The C Programming Language',
    badge: 'CS核心',
    coverColor: '#1e3a8a',
    accentColor: '#38bdf8'
  });
  cBook.position.set(-0.14, 0, 0.02);
  const pyBook = createDetailedBookMesh({
    title: 'Python核心编程',
    subtitle: 'Python Crash Course',
    badge: 'CS核心',
    coverColor: '#065f46',
    accentColor: '#fde047'
  });
  pyBook.position.set(0.16, 0, -0.02);
  booksGroup.add(cBook, pyBook);
  scene.add(booksGroup);
  interactables.push({
    id: 'books',
    mesh: booksGroup,
    label: '📚 将专业教材装入书包',
    maxDist: 3.8
  });

  // 3) Four-Season Wardrobe (dorm_wardrobe.glb) + Full-Length Dressing Mirror on East Wall (x = -26.65, z = 98.2, facing West -X!)
  const wardrobeGroup = new THREE.Group();
  wardrobeGroup.position.set(-26.62, 0, 98.4);
  attachGlbToGroup(wardrobeGroup, 'dorm_wardrobe.glb', {
    rotationY: -Math.PI / 2, // Open doors & hanging Summer/Autumn/Winter clothes face West (-X) into Room 101!
    hitBox: [1.72, 2.2, 1.05]
  });
  scene.add(wardrobeGroup);
  addCollider(-27.15, -26.1, 97.55, 99.25, 0, 2.2);

  // Sleek Full-Length Dressing Mirror beside Wardrobe (x = -26.16, z = 96.35)
  addBox(0.06, 1.88, 0.78, mats.woodDark, -26.16, 1.02, 96.35);
  const dressingMirror = addBox(0.08, 1.76, 0.66, mats.glass, -26.17, 1.02, 96.35);

  const wardrobeSign = createSignMesh({
    text: '👕 四季衣柜 · 自由换装',
    subtext: '夏装短袖 / 秋装开衫夹克 / 冬装羽绒大衣',
    width: 1.55,
    height: 0.40,
    bgColor: '#1e293b',
    borderColor: '#7dd3fc',
    fontSize: 40
  });
  wardrobeSign.position.set(-26.62, 2.38, 98.4);
  wardrobeSign.rotation.y = -Math.PI / 2;
  scene.add(wardrobeSign);

  [wardrobeGroup, wardrobeSign, dressingMirror].forEach((m) => {
    interactables.push({
      id: 'dormWardrobe',
      mesh: m,
      label: '👕 打开【四季衣柜】更换夏装 / 秋装 / 冬装',
      maxDist: 4.2
    });
  });

  // 4) Spacious Double Washbasin Vanity in North-East corner (x = -28.2, z = 94.0)
  const washBasin = addBox(1.65, 0.86, 0.68, mats.snowPure, -28.2, 0.43, 93.95, scene, true);
  addBox(1.45, 1.05, 0.06, mats.glass, -28.2, 1.52, 93.5);
  interactables.push({
    id: 'wash',
    mesh: washBasin,
    label: '🪥 洗漱清爽一下',
    maxDist: 3.8
  });

  // Room 101 Wide Door on South wall (hinge at x = -29.55, z = 103.5)
  const dormDoorPivot = new THREE.Group();
  dormDoorPivot.position.set(-29.55, 0, 103.5);
  const dormDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(1.82, 2.46, 0.12), mats.woodDark);
  dormDoorMesh.position.set(0.91, 1.23, 0);
  dormDoorPivot.add(dormDoorMesh);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.26), mats.hazardYellow);
  handle.position.set(1.62, 1.12, 0);
  dormDoorPivot.add(handle);
  scene.add(dormDoorPivot);

  const dormDoorCollider = addCollider(-29.6, -27.7, 103.35, 103.65, 0, 2.5);
  interactables.push({
    id: 'dormRoomDoor',
    mesh: dormDoorMesh,
    label: '🚪 打开 101 寝室门走入宽敞走廊',
    maxDist: 3.8
  });

  // ==================== WIDENED 5.0m DORMITORY CORRIDOR (z in [103.5, 108.5], x in [-39.0, -12.0]) ====================
  addBox(0.25, 3.95, 5.2, mats.dormWallA, -39.0, 1.98, 106.0, scene, true);
  addBox(0.32, 1.7, 2.6, mats.glass, -39.0, 2.05, 106.0);
  // North corridor wall East of Room 101 (x: -26.0 .. -12.0, z = 103.5)
  addBox(14.0, 3.95, 0.25, mats.dormWallA, -19.0, 1.98, 103.5, scene, true);
  // South corridor wall shifted out to z = 108.5 (5.0m wide airy corridor!)
  addBox(27.0, 3.95, 0.25, mats.dormWallA, -25.5, 1.98, 108.5, scene, true);

  // Corridor ceiling lights (pooled via virtualLights along center z = 106.0)
  [-34, -26, -18, -9].forEach((lx) => {
    addVirtualLight(0xfffbeb, 0.95, 16, lx, 3.6, 106.0);
  });

  // Player's 101 Door Plaque in Corridor
  const plaque101 = createSignMesh({
    text: '101 寝室',
    subtext: 'CS专业 · 本人宿舍',
    width: 0.76,
    height: 0.36,
    bgColor: '#1d4ed8',
    borderColor: '#fde047',
    fontSize: 54
  });
  plaque101.position.set(-27.15, 1.82, 103.65);
  scene.add(plaque101);

  // Build 8 Neighbor Dorm Doors along both sides of the widened 5.0m corridor!
  const neighborDorms = [
    { num: '102', x: -34.8, side: 'S', tag: '全员AC寝', msg: '咚咚~ 102寝室传来舍友迷糊的声音：“今天不想去早八了，我再去图书馆瑞幸买杯冰美式…”' },
    { num: '104', x: -29.6, side: 'S', tag: '早八冲锋队', msg: '104寝室门上贴着纸条：“去新图书馆四楼占静音座啦！”' },
    { num: '103', x: -23.6, side: 'N', tag: 'Linux发烧友', msg: '103寝室门内传来青轴机械键盘声：“GCC 编译零 Warning，舒服了！”' },
    { num: '106', x: -23.6, side: 'S', tag: 'ACM集训寝', msg: '106寝室门上贴着对联：“上联：暴力枚举超时，下联：动态规划秒杀，横批：一次AC”' },
    { num: '105', x: -19.0, side: 'N', tag: '显卡炼丹房', msg: '105寝室门缝透出暖风：“昨晚跑了一宿 PyTorch 模型，热得我都换上夏装短袖了！”' },
    { num: '108', x: -19.0, side: 'S', tag: '电竞开黑组', msg: '108寝室正在欢呼：“这波团战无敌！走走走去操场打球！”' },
    { num: '107', x: -14.5, side: 'N', tag: '网络安全寝', msg: '107寝室温馨提示：“理科楼和图书馆都装了新电梯，终于不用爬五楼啦！”' },
    { num: '110', x: -14.5, side: 'S', tag: '考研自习寝', msg: '110寝室学长们去山东大学四层图书馆 2楼/4楼打印历年真题啦！' }
  ];

  neighborDorms.forEach((nd, idx) => {
    const isNorth = nd.side === 'N';
    const dz = isNorth ? 103.64 : 108.36;
    const doorMesh = addBox(1.48, 2.40, 0.08, mats.woodDark, nd.x, 1.20, dz);
    addBox(
      1.12,
      0.34,
      0.1,
      idx % 2 === 0 ? mats.warmWindow : mats.darkWindow,
      nd.x,
      2.66,
      dz
    );
    addBox(0.08, 0.06, 0.14, mats.hazardYellow, nd.x + 0.52, 1.1, dz);

    const pSign = createSignMesh({
      text: `${nd.num} 寝室`,
      subtext: nd.tag,
      width: 0.72,
      height: 0.34,
      bgColor: '#334155',
      borderColor: '#93c5fd',
      fontSize: 52
    });
    pSign.position.set(nd.x + 1.15, 1.75, isNorth ? 103.65 : 108.35);
    if (!isNorth) pSign.rotation.y = Math.PI;
    scene.add(pSign);

    interactables.push({
      id: 'neighborDorm',
      mesh: doorMesh,
      dormInfo: nd,
      label: `🚪 敲敲【${nd.num} 寝室 · ${nd.tag}】的门`,
      maxDist: 3.6
    });
  });

  // ==================== WIDENED DORM 1 ACCESS LOBBY (x in [-12.0, -5.0], z in [100.5, 111.5]) ====================
  addBox(0.25, 3.95, 3.0, mats.dormWallA, -12.0, 1.98, 102.0, scene, true); // West lobby north wing
  addBox(0.25, 3.95, 3.0, mats.dormWallA, -12.0, 1.98, 110.0, scene, true); // West lobby south wing
  addBox(7.2, 3.95, 0.25, mats.dormWallA, -8.5, 1.98, 100.5, scene, true); // North lobby wall
  addBox(7.2, 3.95, 0.25, mats.dormWallA, -8.5, 1.98, 111.5, scene, true); // South lobby wall
  addBox(0.25, 3.95, 3.6, mats.dormWallA, -5.0, 1.98, 102.3, scene, true);
  addBox(0.25, 3.95, 3.6, mats.dormWallA, -5.0, 1.98, 109.7, scene, true);
  addBox(0.25, 1.35, 3.6, mats.dormWallA, -5.0, 3.28, 106.0);

  // 🤖 Face-Pay Smart Food Vending Machine inside Access Gate (x = -9.5, z = 101.4, facing +Z!)
  const fvGroup = new THREE.Group();
  fvGroup.position.set(-9.5, 0, 101.4);
  scene.add(fvGroup);
  addCollider(-10.3, -8.7, 100.9, 101.9, 0, 2.3);

  attachGlbToGroup(fvGroup, 'face_vending_machine.glb', {
    scale: 1.12,
    hitBox: [1.35, 2.25, 0.96]
  });

  const fvTopBanner = createSignMesh({
    text: '🥪 宿舍门禁内 · AI刷脸售货机',
    subtext: '面包 / 烤肠 / 热牛奶 · 点击即可刷脸购买',
    width: 1.75,
    height: 0.44,
    bgColor: '#065f46',
    borderColor: '#34d399',
    fontSize: 40
  });
  fvTopBanner.position.set(0, 2.42, 0.42);
  fvGroup.add(fvTopBanner);

  [fvGroup, fvTopBanner].forEach((m) => {
    interactables.push({
      id: 'faceVending',
      mesh: m,
      label: '😊 使用【智能自动售货机】刷脸买食物',
      maxDist: 4.0
    });
  });

  // Access Gate Standing Sensor Circle centered at (-7.3, 106.0)
  const sensorGroup = new THREE.Group();
  sensorGroup.position.set(-7.3, 0.06, 106.0);
  const sensorPadMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.42
  });
  const sensorPad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.03, 28), sensorPadMat);
  sensorGroup.add(sensorPad);
  const sensorRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.24, 32),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide })
  );
  sensorRing.rotation.x = -Math.PI / 2;
  sensorRing.position.y = 0.025;
  sensorGroup.add(sensorRing);
  scene.add(sensorGroup);

  const sensorSign = createSignMesh({
    text: '⬇️ 门禁刷卡感应区',
    subtext: '站到绿圈内自动开门禁',
    width: 1.8,
    height: 0.52,
    bgColor: '#064e3b',
    borderColor: '#34d399',
    fontSize: 44
  });
  sensorSign.position.set(-6.35, 2.25, 106.0);
  sensorSign.rotation.y = -Math.PI / 2;
  scene.add(sensorSign);

  addBox(0.35, 1.15, 3.8, mats.metal, -6.3, 0.58, 102.5, scene, true);
  addBox(0.35, 1.15, 3.8, mats.metal, -6.3, 0.58, 109.5, scene, true);
  const readerPillar = addBox(0.45, 1.25, 0.4, mats.sciencePillar, -6.3, 0.63, 104.55, scene, true);
  const gateLedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const gateLed = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.22), gateLedMat);
  gateLed.position.set(-6.05, 1.12, 104.55);
  scene.add(gateLed);

  const gateFlapPivot = new THREE.Group();
  gateFlapPivot.position.set(-6.3, 0.65, 104.75);
  const gateFlapMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.72, 2.55),
    new THREE.MeshLambertMaterial({ color: 0xf87171, transparent: true, opacity: 0.75 })
  );
  gateFlapMesh.position.set(0, 0, 1.28);
  gateFlapPivot.add(gateFlapMesh);
  scene.add(gateFlapPivot);
  const gateCollider = addCollider(-6.55, -6.05, 104.4, 107.6, 0, 2.2);

  [readerPillar, gateFlapMesh, sensorSign, sensorPad].forEach((m) => {
    interactables.push({
      id: 'gateReader',
      mesh: m,
      label: '💳 刷门禁卡出楼',
      maxDist: 4.2
    });
  });

  const mainDoorLeftPivot = new THREE.Group();
  mainDoorLeftPivot.position.set(-5.0, 0, 104.25);
  const mainDoorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 1.74), mats.glass);
  mainDoorLeft.position.set(0, 1.30, 0.87);
  mainDoorLeftPivot.add(mainDoorLeft);
  scene.add(mainDoorLeftPivot);

  const mainDoorRightPivot = new THREE.Group();
  mainDoorRightPivot.position.set(-5.0, 0, 107.75);
  const mainDoorRight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 1.74), mats.glass);
  mainDoorRight.position.set(0, 1.30, -0.87);
  mainDoorRightPivot.add(mainDoorRight);
  scene.add(mainDoorRightPivot);

  const mainDoorCollider = addCollider(-5.25, -4.75, 104.25, 107.75, 0, 2.6);
  [mainDoorLeft, mainDoorRight].forEach((m) => {
    interactables.push({
      id: 'dormMainDoor',
      mesh: m,
      label: '🙌 推门走出宿舍楼',
      maxDist: 3.8
    });
  });

  // ==================== 4. REMAINING 11 DORM BUILDINGS (TOTAL 12 BUILDINGS) ====================
  const dormSpecs = [
    { num: 2, x: -14.5, z: 87 },
    { num: 3, x: -14.5, z: 71 },
    { num: 4, x: -14.5, z: 55 },
    { num: 5, x: -14.5, z: 39 },
    { num: 6, x: -14.5, z: 23 },
    { num: 7, x: 15.5, z: 114 },
    { num: 8, x: 14.5, z: 87 },
    { num: 9, x: 14.5, z: 71 },
    { num: 10, x: 14.5, z: 55 },
    { num: 11, x: 14.5, z: 39 },
    { num: 12, x: 14.5, z: 23 }
  ];

  // Add Swept Curved Pitched Roof onto enlarged Dorm 1!
  const dorm1Roof = createCurvedPitchedRoof({
    width: 18.8,
    length: 34.6,
    height: 2.8,
    roofColor: 0x1e3a8a
  });
  dorm1Roof.rotation.y = Math.PI / 2;
  dorm1Roof.position.set(-22.0, 18.45, 102.4);
  scene.add(dorm1Roof);

  dormSpecs.forEach((d, idx) => {
    const wallMat = idx % 2 === 0 ? mats.dormWallA : mats.dormWallB;
    const body = addBox(12.5, 16.6, 9.5, wallMat, d.x, 8.3, d.z, scene, true);
    body.castShadow = true;

    // Swept Bezier Curved Pitched Snow Roof sitting cleanly at top y = 16.6!
    const pitchedRoof = createCurvedPitchedRoof({
      width: 9.8,
      length: 12.6,
      height: 2.2,
      roofColor: idx % 2 === 0 ? 0x1e3a8a : 0x7c2d12
    });
    pitchedRoof.rotation.y = Math.PI / 2;
    pitchedRoof.position.set(d.x, 16.6, d.z);
    scene.add(pitchedRoof);

    const faceX = d.x < 0 ? d.x + 6.3 : d.x - 6.3;
    const dirSign = d.x < 0 ? 1 : -1;

    // Cylindrical Entrance Portico Pillars & Vaulted Arch Canopy
    [-1.4, 1.4].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.0, 12), mats.stone);
      col.position.set(faceX + dirSign * 0.85, 1.5, d.z + pz);
      col.castShadow = true;
      scene.add(col);
    });
    const archAwning = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.45, 1.2, 16, 1, false, 0, Math.PI),
      mats.dormTrim
    );
    archAwning.rotation.z = Math.PI / 2;
    archAwning.rotation.y = d.x < 0 ? 0 : Math.PI;
    archAwning.position.set(faceX + dirSign * 0.55, 3.0, d.z);
    scene.add(archAwning);

    for (let floor = 0; floor < 5; floor++) {
      for (let col = -1; col <= 1; col++) {
        if ((floor === 0 || floor === 1) && col === 0) continue;
        const winMat = (floor + col + idx) % 3 === 0 ? mats.warmWindow : mats.darkWindow;
        addBox(0.08, 1.3, 1.6, winMat, faceX, 2.3 + floor * 3.1, d.z + col * 2.7);
      }
    }
    const sign = createSignMesh({ text: `宿舍 ${d.num}栋`, width: 2.6, height: 0.78, bgColor: '#1e3a8a' });
    sign.position.set(faceX + dirSign * 0.12, 5.15, d.z);
    sign.rotation.y = d.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(sign);
  });

  // ==================== 5. VEHICLE PARKING AREA (CURVED BARREL-VAULT CANOPY & SLEEK SCOOTERS) ====================
  addBox(6.5, 0.08, 8.5, mats.curb, 9.5, 0.04, 102);
  const barrelVault = new THREE.Mesh(
    new THREE.CylinderGeometry(3.45, 3.45, 8.8, 22, 1, false, 0, Math.PI),
    mats.glass
  );
  barrelVault.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  barrelVault.scale.set(0.38, 1, 1);
  barrelVault.position.set(9.5, 2.65, 102);
  scene.add(barrelVault);

  [[-2.9, -3.9], [2.9, -3.9], [-2.9, 3.9], [2.9, 3.9]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.62, 12), mats.metal);
    post.position.set(9.5 + px, 1.31, 102 + pz);
    scene.add(post);
  });
  const parkingSign = createSignMesh({
    text: '🚲 载具停放区',
    subtext: '单车 / 小电驴 / 雪板',
    width: 3.4,
    height: 0.92,
    bgColor: '#0f766e',
    borderColor: '#5eead4'
  });
  parkingSign.position.set(6.1, 2.45, 102);
  parkingSign.rotation.y = -Math.PI / 2;
  scene.add(parkingSign);

  const campusScooters = [];
  for (let i = 0; i < 4; i++) {
    const vz = 99.3 + i * 1.75;
    const scooterGroup = new THREE.Group();
    scooterGroup.position.set(9.4, 0.08, vz);
    attachGlbToGroup(scooterGroup, 'campus_scooter.glb', {
      scale: 1.15,
      hitBox: [1.55, 1.25, 0.72]
    });
    scene.add(scooterGroup);
    const scCollider = addCollider(8.65, 10.15, vz - 0.34, vz + 0.34, 0, 1.25);
    const scooterRec = { index: i + 1, mesh: scooterGroup, collider: scCollider };
    campusScooters.push(scooterRec);
    interactables.push({
      id: 'vehicle',
      mesh: scooterGroup,
      scooterData: scooterRec,
      label: `🛵 骑上校园共享小电驴 #${i + 1}（极速畅游校园）`,
      maxDist: 4.2
    });
  }

  // ==================== 6. FULLY DEVELOPED CANTEEN: 餐厅1 · 至单餐厅 (6 WINDOWS + POS CARD PAYMENT) ====================
  // Interior bounds: x in [-34.0, -10.0], z in [-14.0, +8.0], ceiling y = 7.6
  addBox(24.2, 0.08, 22.2, mats.canteenTile, -22.0, 0.02, -3.0); // Warm dining floor
  addBox(24.4, 0.4, 22.4, mats.canteenWall, -22.0, 7.6, -3.0); // Solid ceiling
  // Sweeping Curved Double-Eave Crimson Roof sitting cleanly ON TOP of y = 7.8 ceiling slab!
  const canteenPitchedRoof = createCurvedPitchedRoof({
    width: 22.4,
    length: 24.4,
    height: 3.0,
    roofColor: 0x991b1b
  });
  canteenPitchedRoof.rotation.y = Math.PI / 2;
  canteenPitchedRoof.position.set(-22.0, 7.8, -3.0);
  scene.add(canteenPitchedRoof);

  // Colonnade of Crimson Cylindrical Pillars along East Facade of Canteen
  [-12.5, -6.5, -4.5, 0.5, 2.5, 6.8].forEach((cz) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.5, 14), mats.canteenRoof);
    col.position.set(-9.55, 3.75, cz);
    col.castShadow = true;
    scene.add(col);
  });

  // Canteen Outer Walls (East wall at x = -10.0 has WIDE OPEN entrance z in [-4.2, +0.2]!)
  addBox(0.3, 7.6, 22.2, mats.canteenWall, -34.0, 3.8, -3.0, scene, true); // West back wall
  addBox(24.2, 7.6, 0.3, mats.canteenWall, -22.0, 3.8, -14.0, scene, true); // North wall
  addBox(24.2, 7.6, 0.3, mats.canteenWall, -22.0, 3.8, 8.0, scene, true); // South wall
  // East Facade segments flanking open entrance (z: -14..-4.2 and z: +0.2..+8)
  addBox(0.3, 7.6, 9.8, mats.canteenWall, -10.0, 3.8, -9.1, scene, true);
  addBox(0.3, 7.6, 7.8, mats.canteenWall, -10.0, 3.8, 4.1, scene, true);
  addBox(0.3, 4.2, 4.4, mats.canteenWall, -10.0, 5.5, -2.0); // Header above door
  // Windows on East Facade
  addBox(0.36, 2.4, 4.8, mats.glass, -10.0, 2.3, -9.2);
  addBox(0.36, 2.4, 4.2, mats.glass, -10.0, 2.3, 4.2);

  // Entrance Canopy & Signboard
  addBox(2.4, 0.25, 5.4, mats.canteenRoof, -8.8, 3.55, -2.0);
  const canteenSign = createSignMesh({
    text: '餐厅1 · 至单餐厅（已营业）',
    subtext: '六大特色档口 · 选餐后请刷校园卡支付',
    width: 5.8,
    height: 1.45,
    bgColor: '#991b1b',
    borderColor: '#fde047'
  });
  canteenSign.position.set(-9.75, 5.3, -2.0);
  canteenSign.rotation.y = Math.PI / 2;
  scene.add(canteenSign);

  // Warm interior canteen lighting (pooled via virtualLights)
  [[-16, -6], [-16, 2], [-26, -6], [-26, 2]].forEach(([lx, lz]) => {
    addVirtualLight(0xfff4d2, 1.0, 18, lx, 6.2, lz);
  });

  // 6 Food Service Windows along x = -30.5 (z from -10.5 to +4.5)
  addBox(1.3, 1.05, 20.6, mats.woodFurniture, -30.4, 0.52, -3.0, scene, true); // Long counter
  const canteenWindows = [
    { num: 1, z: -10.5, title: '1号 · 早八包子豆浆', dish: '鲜汁肉包+热豆浆', price: 4.5, color: '#b45309' },
    { num: 2, z: -7.5, title: '2号 · 老字号胡辣汤', dish: '牛肉胡辣汤+酥油条', price: 6.0, color: '#991b1b' },
    { num: 3, z: -4.5, title: '3号 · 广式肠粉粥铺', dish: '鲜虾肠粉+皮蛋瘦肉粥', price: 7.5, color: '#0f766e' },
    { num: 4, z: -1.5, title: '4号 · 川渝特色面馆', dish: '招牌红油豌杂牛肉面', price: 11.0, color: '#c2410c' },
    { num: 5, z: 1.5, title: '5号 · 学子自选快餐', dish: '红烧排骨+番茄炒蛋饭', price: 13.5, color: '#1d4ed8' },
    { num: 6, z: 4.5, title: '6号 · 冬日热饮烘焙', dish: '热可可拿铁+芝士烤肠', price: 8.5, color: '#6d28d9' }
  ];

  canteenWindows.forEach((win) => {
    // Overhead illuminated menu signboard
    const wSign = createSignMesh({
      text: win.title,
      subtext: `${win.dish}  ¥${win.price.toFixed(1)}`,
      width: 2.75,
      height: 0.92,
      bgColor: win.color,
      borderColor: '#fde047',
      fontSize: 42
    });
    wSign.position.set(-30.2, 2.75, win.z);
    wSign.rotation.y = Math.PI / 2;
    scene.add(wSign);

    // Food tray on counter
    const tray = addBox(
      0.55,
      0.14,
      0.95,
      new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }),
      -30.1,
      1.12,
      win.z - 0.35
    );
    // Dish food mound
    addBox(0.36, 0.16, 0.65, mats.hazardOrange, -30.1, 1.24, win.z - 0.35);

    // Chef NPC behind counter wearing crisp white chef uniform & hat (.glb)
    const chef = createPersonMesh({
      isChef: true,
      hasBackpack: false
    });
    chef.position.set(-31.7, 0, win.z);
    chef.rotation.y = Math.PI / 2;
    scene.add(chef);
    win.chefMesh = chef;

    // Yellow Campus Card POS Machine on counter right beside tray!
    const posTerminal = addBox(0.28, 0.36, 0.32, mats.hazardYellow, -29.85, 1.22, win.z + 0.58);
    const posScreen = addBox(0.05, 0.16, 0.22, mats.ledGreen, -29.7, 1.28, win.z + 0.58);

    interactables.push({
      id: 'canteenWindow',
      mesh: wSign,
      windowData: win,
      label: `🍲 点餐【${win.title}】${win.dish} (¥${win.price.toFixed(1)})`,
      maxDist: 4.8
    });
    interactables.push({
      id: 'canteenWindow',
      mesh: tray,
      windowData: win,
      label: `🍲 点餐【${win.title}】${win.dish} (¥${win.price.toFixed(1)})`,
      maxDist: 4.2
    });
    interactables.push({
      id: 'canteenPOS',
      mesh: posTerminal,
      windowData: win,
      label: `💳 在 POS刷卡机 刷校园卡买单`,
      maxDist: 4.0
    });
    interactables.push({
      id: 'canteenPOS',
      mesh: posScreen,
      windowData: win,
      label: `💳 在 POS刷卡机 刷校园卡买单`,
      maxDist: 4.0
    });
  });

  // Canteen Dining Tables (hollow underneath with 4 legs so seated diners' legs never clip!)
  const diningCoords = [
    [-16.5, -8.5], [-16.5, 3.0],
    [-22.5, -8.5], [-22.5, -2.5], [-22.5, 3.5]
  ];
  diningCoords.forEach(([tx, tz], idx) => {
    const tTop = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.08, 1.1, 3, 0.03), mats.woodLight);
    tTop.position.set(tx, 0.74, tz);
    scene.add(tTop);
    addCollider(tx - 1.2, tx + 1.2, tz - 0.55, tz + 0.55, 0, 0.8);
    [[-1.05, -0.45], [1.05, -0.45], [-1.05, 0.45], [1.05, 0.45]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), mats.metal);
      leg.position.set(tx + lx, 0.36, tz + lz);
      scene.add(leg);
    });
    const b1 = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.08, 0.38, 2, 0.03), mats.dormTrim);
    b1.position.set(tx, 0.43, tz - 0.88);
    const b2 = b1.clone();
    b2.position.set(tx, 0.43, tz + 0.88);
    scene.add(b1, b2);
    [[-0.85, -0.88], [0.85, -0.88], [-0.85, 0.88], [0.85, 0.88]].forEach(([lx, lz]) => {
      const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), mats.metal);
      bLeg.position.set(tx + lx, 0.21, tz + lz);
      scene.add(bLeg);
    });
    addCollider(tx - 1.1, tx + 1.1, tz - 1.08, tz + 1.08, 0, 0.8);

    const diner = createPersonMesh({
      variant: idx + 1,
      isSeated: true
    });
    diner.position.set(tx - 0.4, 0, tz - 0.88);
    diner.rotation.y = 0;
    scene.add(diner);

    if (idx % 2 === 0) {
      const friendDiner = createPersonMesh({
        variant: idx + 4,
        isSeated: true
      });
      friendDiner.position.set(tx + 0.42, 0, tz + 0.88);
      friendDiner.rotation.y = Math.PI;
      scene.add(friendDiner);
    }
  });

  // Corner Road Sign
  addBox(0.18, 3.0, 0.18, mats.metal, 4, 1.5, -6.2);
  const cornerDirSign = createSignMesh({
    text: '⬅️ 至单餐厅(营业中) | 理科楼 / 操场 ➡️',
    width: 4.6,
    height: 0.85,
    bgColor: '#1e293b',
    borderColor: '#38bdf8',
    fontSize: 38
  });
  cornerDirSign.position.set(4, 2.85, -6.2);
  scene.add(cornerDirSign);

  // ==================== 7. FLOWING WINTER RIVER & TWO CARVED STONE ARCH BRIDGES ====================
  const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(108, 12.6), mats.riverWater);
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.position.set(61, 0.08, -19);
  scene.add(riverMesh);

  // Rounded drift-ice floes on river
  for (let ix = 14; ix < 108; ix += 11) {
    if (Math.abs(ix - 38) < 5 || Math.abs(ix - 82) < 5) continue;
    const floe = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.07, 10), mats.snowPure);
    floe.scale.set(1.3, 1, 0.8);
    floe.position.set(ix, 0.11, -17.5 - (ix % 4));
    scene.add(floe);
  }
  // Sculpted river parapet embankments (leaving openings at the 2 arch bridges x = 38 and x = 82)
  addBox(26.5, 0.72, 0.7, mats.stone, 21.25, 0.36, -12.6, scene, true);
  addBox(37.0, 0.72, 0.7, mats.stone, 60.0, 0.36, -12.6, scene, true);
  addBox(28.5, 0.72, 0.7, mats.stone, 99.75, 0.36, -12.6, scene, true);
  addBox(0.7, 0.72, 13.0, mats.stone, 8.0, 0.36, -19.0, scene, true);
  addBox(0.7, 0.72, 13.0, mats.stone, 114.0, 0.36, -19.0, scene, true);

  function buildBridge(bx, name) {
    addBox(5.2, 0.05, 7.6, mats.road, bx, 0.01, -8.8);
    const archBridge = createArchBridgeGroup({ name });
    archBridge.position.set(bx, 0, -19.0);
    scene.add(archBridge);
    // Invisible safety rail colliders along left & right bridge parapets
    addCollider(bx - 2.75, bx - 2.25, -26.3, -11.7, 0, 2.5);
    addCollider(bx + 2.25, bx + 2.75, -26.3, -11.7, 0, 2.5);
  }
  buildBridge(38, '一号桥 · 听雪拱桥');
  buildBridge(82, '二号桥 · 凌波拱桥');

  // ==================== 7B. NEW CAMPUS LANDMARKS: 知新图书馆 & 暖冬便利店咖啡站 & 校园保安亭 ====================
  // 1) 山大知新中心图书馆 (North Riverbank Academic Plaza x = 60, z = -43.5, facing +Z toward river & bridges!)
  addBox(50.0, 0.045, 5.2, mats.road, 60.0, 0.006, -30.2); // North Riverbank Promenade linking Bridge 1 (38) & Bridge 2 (82)
  addBox(14.0, 0.05, 6.2, mats.road, 60.0, 0.008, -34.2);  // Library entrance forecourt

  const libraryGroup = new THREE.Group();
  libraryGroup.position.set(60.0, 0, -43.5);
  attachGlbToGroup(libraryGroup, 'campus_library.glb', {
    hitBox: [23.6, 14.2, 15.2]
  });
  scene.add(libraryGroup);
  // Solid building collider (leaving front grand steps approachable up to z = -37.2)
  addCollider(48.3, 71.7, -50.8, -37.2, 0, 14.5);

  const libSign = createSignMesh({
    text: '🏛️ 山大知新学术报告厅',
    subtext: '河畔人文艺术讲堂 · 四层主图书馆请沿理科楼大道前行',
    width: 5.4,
    height: 1.2,
    bgColor: '#1e3a8a',
    borderColor: '#fde047',
    fontSize: 42
  });
  libSign.position.set(60.0, 3.6, -35.4);
  scene.add(libSign);
  addVirtualLight(0xffe7a8, 1.3, 24, 60.0, 5.0, -34.5);

  [libraryGroup, libSign].forEach((m) => {
    interactables.push({
      id: 'libraryStudy',
      mesh: m,
      label: '📖 进入【山大知新图书馆】沉浸自习 / 借阅专业典籍',
      maxDist: 7.5
    });
  });

  // 2) 山大暖冬便利店 & 蓝鹿热饮咖啡驿站 (Corner Plaza at x = 14.5, z = 11.2, facing -Z toward Main Road!)
  addBox(10.8, 0.045, 9.6, mats.road, 14.5, 0.006, 9.8);
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(14.5, 0, 11.2);
  attachGlbToGroup(kioskGroup, 'campus_kiosk.glb', {
    rotationY: Math.PI, // Striped blue/cream awning & coffee counter face North (-Z) toward Main Road!
    hitBox: [8.8, 4.8, 5.8]
  });
  scene.add(kioskGroup);
  addCollider(10.3, 18.7, 8.7, 13.9, 0, 4.9);

  const kioskSign = createSignMesh({
    text: '🏪 暖冬便利店 · 蓝鹿热饮站',
    subtext: '生椰拿铁 / 关东煮 / 萌宠猫粮狗粮',
    width: 4.2,
    height: 0.95,
    bgColor: '#1d4ed8',
    borderColor: '#93c5fd',
    fontSize: 42
  });
  kioskSign.position.set(14.5, 3.85, 8.2);
  kioskSign.rotation.y = Math.PI;
  scene.add(kioskSign);
  addVirtualLight(0xffedd5, 1.15, 16, 14.5, 3.3, 7.6);

  [kioskGroup, kioskSign].forEach((m) => {
    interactables.push({
      id: 'campusKiosk',
      mesh: m,
      label: '☕ 光顾【暖冬便利店 · 蓝鹿热饮站】（买热拿铁 / 关东煮 / 猫狗零食）',
      maxDist: 5.5
    });
  });

  // 3) 校园门卫保安亭 (East Main Avenue Junction at x = 127.0, z = 9.0, facing North -Z)
  const boothGroup = new THREE.Group();
  boothGroup.position.set(127.0, 0, 9.2);
  attachGlbToGroup(boothGroup, 'security_booth.glb', {
    rotationY: Math.PI,
    hitBox: [3.5, 3.3, 3.0]
  });
  scene.add(boothGroup);
  addCollider(125.3, 128.7, 7.7, 10.7, 0, 3.4);

  // ==================== 8. ZERO-CLIPPING EXPANDED PLAYGROUND & MULTI-SPORT ARENA (田径 + 足球 + 篮球 + 乒乓球 + 羽毛球) ====================
  // Stadium perimeter expanded to x in [21.8, 123.5], z in [9.5, 51.5] so 400m track & ball courts NEVER overlap!
  // Open Entrance Gate at (x = 62, z = 9.5) + East Sports Gate at (x = 104, z = 9.5)!
  addBox(36, 1.8, 0.25, mats.metal, 40, 0.9, 9.5, scene, true);
  addBox(34, 1.8, 0.25, mats.metal, 83, 0.9, 9.5, scene, true);
  addBox(15.5, 1.8, 0.25, mats.metal, 115.75, 0.9, 9.5, scene, true);
  addBox(6.5, 0.045, 5.0, mats.road, 104.0, 0.005, 7.2); // East walkway directly into Ball Courts Plaza!

  // Side & back stadium perimeter fences
  addBox(0.3, 1.8, 42, mats.metal, 21.8, 0.9, 30.5, scene, true);
  addBox(0.3, 1.8, 42, mats.metal, 123.5, 0.9, 30.5, scene, true);
  addBox(101.9, 1.8, 0.3, mats.metal, 72.65, 0.9, 51.5, scene, true);

  addBox(0.55, 4.0, 0.55, mats.sciencePillar, 58, 2.0, 9.5, scene, true);
  addBox(0.55, 4.0, 0.55, mats.sciencePillar, 66, 2.0, 9.5, scene, true);
  const pgSign = createSignMesh({
    text: '🏟️ 综合田径与球类运动场（全面开放）',
    subtext: '400m跑道 · 足球 · 篮球抛物线投篮 · 乒乓球对打 · 羽毛球高远扣杀',
    width: 6.4,
    height: 1.2,
    bgColor: '#15803d',
    borderColor: '#bbf7d0',
    fontSize: 40
  });
  pgSign.position.set(62, 4.1, 9.5);
  pgSign.rotation.y = Math.PI;
  scene.add(pgSign);

  // A) West Zone (x: 24..92): 400m Red Running Track + Inner Green Soccer Pitch (x: 34..82) — completely clear of East ball courts!
  addBox(68, 0.04, 38, mats.trackRed, 58, 0.01, 30);
  addBox(48, 0.05, 22, mats.turfGreen, 58, 0.02, 30);
  addBox(0.18, 0.055, 22, mats.snowPure, 58, 0.025, 30);

  // Bleachers on South edge of track (x = 58, z = 47.5)
  for (let step = 0; step < 3; step++) {
    addBox(34, 0.45 * (step + 1), 1.2, mats.stone, 58, 0.22 * (step + 1), 46.2 + step * 1.25, scene, true);
  }

  // Morning Run Check-in Kiosk at (x = 56, z = 12.2, outside track lanes z = 14.5..44.0!)
  const runKiosk = createSignMesh({
    text: '⏱️ 校园步道打卡桩',
    subtext: '点击进行冬日运动打卡',
    width: 1.8,
    height: 1.1,
    bgColor: '#0284c7',
    borderColor: '#bae6fd'
  });
  runKiosk.position.set(56, 1.2, 11.8);
  runKiosk.rotation.y = Math.PI;
  addBox(0.25, 1.2, 0.25, mats.metal, 56, 0.6, 11.8, scene, true);
  scene.add(runKiosk);
  interactables.push({
    id: 'trackCheckin',
    mesh: runKiosk,
    label: '🏃 点击进行操场运动打卡',
    maxDist: 4.0
  });

  // 3D Soccer Goalposts inside pitch at x = 35.5 & x = 80.5 (leaving track lanes x = 28.5 & 87.5 100% obstacle-free!)
  [35.5, 80.5].forEach((gx) => {
    const dir = gx < 58 ? -1 : 1;
    addBox(0.18, 2.5, 0.18, mats.snowPure, gx, 1.25, 27.3, scene, true);
    addBox(0.18, 2.5, 0.18, mats.snowPure, gx, 1.25, 32.7, scene, true);
    addBox(0.18, 0.18, 5.6, mats.snowPure, gx, 2.5, 30.0);
    addBox(1.3, 2.4, 5.4, mats.glass, gx + dir * 0.65, 1.2, 30.0);
  });

  const soccerBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 })
  );
  soccerBall.position.set(52, 0.28, 30);
  soccerBall.castShadow = true;
  scene.add(soccerBall);
  interactables.push({
    id: 'soccerBall',
    mesh: soccerBall,
    label: '⚽ 点击大力抽射足球攻门！',
    maxDist: 4.2
  });

  // B) East Multi-Sport Courts Plaza (x: 93.5..122.5, z: 11.5..49.5)
  addBox(29.0, 0.035, 38.5, mats.stairFloor, 108.0, 0.008, 30.5);

  // 1. 🏀 Regulation Half-Court Basketball Arena (center x = 101.5, z: 13.0..30.5)
  addBox(12.2, 0.05, 17.5, mats.courtBlue, 101.5, 0.022, 21.75);
  // White court lines: baseline, sidelines, free-throw key & 3-point arc
  addBox(11.8, 0.056, 0.12, mats.snowPure, 101.5, 0.028, 13.4);
  addBox(11.8, 0.056, 0.12, mats.snowPure, 101.5, 0.028, 30.1);
  addBox(0.12, 0.056, 16.8, mats.snowPure, 95.6, 0.028, 21.75);
  addBox(0.12, 0.056, 16.8, mats.snowPure, 107.4, 0.028, 21.75);
  addBox(3.6, 0.056, 0.12, mats.snowPure, 101.5, 0.028, 19.6); // Free-throw line
  addBox(0.12, 0.056, 6.2, mats.snowPure, 99.7, 0.028, 16.5);
  addBox(0.12, 0.056, 6.2, mats.snowPure, 103.3, 0.028, 16.5);
  const threePtArc = new THREE.Mesh(
    new THREE.RingGeometry(5.65, 5.78, 36, 1, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  threePtArc.rotation.x = -Math.PI / 2;
  threePtArc.position.set(101.5, 0.034, 14.35);
  scene.add(threePtArc);

  // Real Blender-modeled sport_hoop.glb (rim at exact local (0, 3.05, 0), backboard at local z = -0.415!)
  const hoopGroup = new THREE.Group();
  hoopGroup.position.set(101.5, 0.02, 14.35);
  attachGlbToGroup(hoopGroup, 'sport_hoop.glb', {
    hitBox: [1.9, 3.95, 2.4]
  });
  scene.add(hoopGroup);
  addCollider(100.9, 102.1, 12.3, 13.3, 0, 3.8);

  const bballCourtSign = createSignMesh({
    text: '🏀 篮球场 · 抛物线投篮控制',
    subtext: '点击进入可控角度/力度抛物线投篮模式',
    width: 2.9,
    height: 0.72,
    bgColor: '#c2410c',
    borderColor: '#fed7aa',
    fontSize: 38
  });
  bballCourtSign.position.set(96.3, 1.55, 13.5);
  scene.add(bballCourtSign);

  const basketball = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 18, 18),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 })
  );
  basketball.position.set(101.5, 0.16, 19.6);
  basketball.castShadow = true;
  scene.add(basketball);

  [basketball, hoopGroup, bballCourtSign].forEach((m) => {
    interactables.push({
      id: 'sportBasketball',
      mesh: m,
      label: '🏀 进入【篮球自由投篮模式】（按钮调节抛物线仰角/蓄力/三分挑战）',
      maxDist: 7.5
    });
  });

  // 2. 🏓 Table Tennis / Ping-Pong Arena (South-Center Plaza x = 101.5, z = 41.0)
  addBox(11.6, 0.045, 14.5, new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 }), 101.5, 0.02, 41.2);
  const pingPongTableMain = new THREE.Group();
  pingPongTableMain.position.set(102.6, 0.02, 41.2);
  attachGlbToGroup(pingPongTableMain, 'sport_pingpong.glb', {
    hitBox: [1.85, 0.96, 2.8]
  });
  scene.add(pingPongTableMain);
  addCollider(101.8, 103.4, 39.8, 42.6, 0, 0.9);

  const pingPongTableSide = new THREE.Group();
  pingPongTableSide.position.set(98.2, 0.02, 41.2);
  attachGlbToGroup(pingPongTableSide, 'sport_pingpong.glb', {
    hitBox: [1.85, 0.96, 2.8]
  });
  scene.add(pingPongTableSide);
  addCollider(97.4, 99.0, 39.8, 42.6, 0, 0.9);

  const ppSign = createSignMesh({
    text: '🏓 乒乓球台 · 旋球对打',
    subtext: '发球 / 正手上旋抽球 / 削球高吊 / 扣杀',
    width: 2.8,
    height: 0.72,
    bgColor: '#1d4ed8',
    borderColor: '#93c5fd',
    fontSize: 38
  });
  ppSign.position.set(100.4, 1.45, 35.2);
  scene.add(ppSign);

  [pingPongTableMain, pingPongTableSide, ppSign].forEach((m) => {
    interactables.push({
      id: 'sportPingPong',
      mesh: m,
      label: '🏓 进入【乒乓球对打模式】（按钮控制发球/上旋抽球/下旋削球/扣杀）',
      maxDist: 6.5
    });
  });

  // 3. 🏸 Regulation Badminton Court (East Plaza x = 115.8, z = 30.5, 6.1m x 13.4m)
  const bmGreenMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.72 });
  addBox(8.6, 0.05, 16.4, bmGreenMat, 115.8, 0.022, 30.5);
  // White BWF court boundary & service lines (6.1m x 13.4m -> x: 112.75..118.85, z: 23.8..37.2)
  addBox(6.1, 0.056, 0.08, mats.snowPure, 115.8, 0.028, 23.8);
  addBox(6.1, 0.056, 0.08, mats.snowPure, 115.8, 0.028, 37.2);
  addBox(6.1, 0.056, 0.06, mats.snowPure, 115.8, 0.028, 28.52); // North short service line (-1.98m)
  addBox(6.1, 0.056, 0.06, mats.snowPure, 115.8, 0.028, 32.48); // South short service line (+1.98m)
  addBox(0.08, 0.056, 13.4, mats.snowPure, 112.75, 0.028, 30.5);
  addBox(0.08, 0.056, 13.4, mats.snowPure, 118.85, 0.028, 30.5);
  addBox(0.06, 0.056, 4.72, mats.snowPure, 115.8, 0.028, 26.16);
  addBox(0.06, 0.056, 4.72, mats.snowPure, 115.8, 0.028, 34.84);

  const badmintonNetGroup = new THREE.Group();
  badmintonNetGroup.position.set(115.8, 0.02, 30.5);
  attachGlbToGroup(badmintonNetGroup, 'sport_badminton.glb', {
    hitBox: [6.5, 1.62, 0.45]
  });
  // Crisp woven badminton net mesh underneath the 1.524m top white tape!
  const netCanvas = document.createElement('canvas');
  netCanvas.width = 256;
  netCanvas.height = 64;
  const nctx = netCanvas.getContext('2d');
  nctx.clearRect(0, 0, 256, 64);
  nctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
  nctx.lineWidth = 1.5;
  for (let x = 0; x <= 256; x += 8) {
    nctx.beginPath(); nctx.moveTo(x, 0); nctx.lineTo(x, 64); nctx.stroke();
  }
  for (let y = 0; y <= 64; y += 8) {
    nctx.beginPath(); nctx.moveTo(0, y); nctx.lineTo(256, y); nctx.stroke();
  }
  const netTex = new THREE.CanvasTexture(netCanvas);
  netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
  netTex.repeat.set(6, 1);
  const netPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(6.06, 0.76),
    new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false })
  );
  netPlane.position.set(0, 1.14, 0);
  badmintonNetGroup.add(netPlane);
  scene.add(badmintonNetGroup);
  addCollider(112.5, 112.9, 30.3, 30.7, 0, 1.6);
  addCollider(118.7, 119.1, 30.3, 30.7, 0, 1.6);

  const bmSign = createSignMesh({
    text: '🏸 羽毛球场 · 气动阻尼抛物线',
    subtext: '高远球 / 网前吊球 / 跳起扣杀 · 自由跑位对拉',
    width: 3.1,
    height: 0.72,
    bgColor: '#047857',
    borderColor: '#6ee7b7',
    fontSize: 38
  });
  bmSign.position.set(115.8, 1.48, 22.0);
  scene.add(bmSign);

  [badmintonNetGroup, bmSign].forEach((m) => {
    interactables.push({
      id: 'sportBadminton',
      mesh: m,
      label: '🏸 进入【羽毛球对拉模式】（按钮控制发球/高远球/吊球/跳杀 + 场地自由移动）',
      maxDist: 7.5
    });
  });

  // Evening Stadium Floodlights illuminating the ball courts at night (pooled via virtualLights)!
  const courtFloodLights = [];
  [[96, 13], [116, 13], [116, 48]].forEach(([fx, fz]) => {
    addBox(0.22, 6.2, 0.22, mats.metal, fx, 3.1, fz);
    addBox(0.9, 0.35, 0.35, mats.warmWindow, fx, 6.25, fz);
    addVirtualLight(0xfff6d6, 2.2, 36, fx, 6.0, fz, 'flood');
  });

  // ==================== 9. STRAIGHT END: 还在施工，请左转 ====================
  addBox(0.8, 1.3, 12.0, mats.hazardYellow, 136.8, 0.65, 0, scene, true);
  for (let cz = -4; cz <= 4; cz += 2) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.85, 10), mats.hazardOrange);
    cone.position.set(135.8, 0.42, cz);
    scene.add(cone);
  }
  const constructSign = createSignMesh({
    text: '🚧 还在施工，请左转',
    subtext: '⬅️ 左转直走前往【理科楼 1F-5F】',
    width: 5.2,
    height: 1.5,
    bgColor: '#ca8a04',
    textColor: '#0f172a',
    borderColor: '#fef08a',
    fontSize: 52
  });
  constructSign.position.set(136.6, 2.35, 0);
  constructSign.rotation.y = -Math.PI / 2;
  scene.add(constructSign);
  interactables.push({ id: 'construction', mesh: constructSign, label: '🚧 还在施工，请左转', maxDist: 6.0 });

  // ==================== 10. 理科楼 (ALL FLOORS 1F-5F OPEN & DEVELOPED + NO CLIPPING!) ====================
  const FLOOR_H = 4.0;

  // Roof + Classical Observatory Spherical Dome & Curved Gable Pediment crowning 理科楼!
  addBox(28.4, 0.4, 45.4, mats.sciencePillar, 156.0, 20.2, -60.5);
  addBox(28.8, 0.35, 45.8, mats.snowPure, 156.0, 20.55, -60.5);
  const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 2.2, 24), mats.scienceWall);
  domeDrum.position.set(155.5, 21.6, -60.5);
  const domeCupola = new THREE.Mesh(
    new THREE.SphereGeometry(4.65, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mats.sciencePillar
  );
  domeCupola.position.set(155.5, 22.65, -60.5);
  const domeSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 2.4, 10), mats.metal);
  domeSpire.position.set(155.5, 28.1, -60.5);
  scene.add(domeDrum, domeCupola, domeSpire);

  // Outer Perimeter Walls (tight, leak-free colliders)
  addBox(28.0, 20.2, 0.35, mats.scienceWall, 156.0, 10.1, -38.8, scene, true); // North wall
  addBox(28.0, 20.2, 0.35, mats.scienceWall, 156.0, 10.1, -82.5, scene, true); // South wall
  addBox(0.35, 20.2, 44.0, mats.scienceWall, 169.8, 10.1, -60.5, scene, true); // East wall

  // West Facade (x = 142.2): open 1F entrance portal z in [-46.5, -41.5], solid everywhere else!
  addBox(0.35, 3.8, 2.7, mats.scienceWall, 142.2, 1.9, -40.15, scene, true);
  addBox(0.35, 3.8, 36.0, mats.scienceWall, 142.2, 1.9, -64.5, scene, true);
  addBox(0.35, 16.4, 44.0, mats.scienceWall, 142.2, 12.0, -60.5, scene, true);

  for (let f = 0; f < 5; f++) {
    const wy = f * FLOOR_H + 2.1;
    for (let wz = -43; wz >= -79; wz -= 6) {
      if (f === 0 && wz > -48) continue;
      addBox(0.42, 1.7, 3.6, mats.glass, 142.2, wy, wz);
    }
    addBox(0.45, 0.25, 44.1, mats.sciencePillar, 142.2, (f + 1) * FLOOR_H, -60.5);
  }

  // Grand Classical Roman Cylindrical Colonnade Portico & Curved Pediment at Science Building Entrance!
  [-47.2, -41.0].forEach((cz) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 8.2, 16), mats.roomWall);
    col.position.set(139.5, 4.1, cz);
    col.castShadow = true;
    scene.add(col);
    addCollider(139.05, 139.95, cz - 0.42, cz + 0.42, 0, 8.2);
  });
  const porticoRoof = createCurvedPitchedRoof({
    width: 7.8,
    length: 2.9,
    height: 1.75,
    roofColor: 0x1e3a8a
  });
  porticoRoof.rotation.y = Math.PI / 2;
  porticoRoof.position.set(140.55, 8.2, -44.1);
  scene.add(porticoRoof);

  const sciMainSign = createSignMesh({
    text: '理 科 楼 (1F-5F全面开放)',
    subtext: '1F自习室 · 2F物理 · 3F机器人 · 4F算力机房 · 5F C语言/Python',
    width: 6.8,
    height: 1.6,
    bgColor: '#1e3a8a',
    borderColor: '#93c5fd',
    fontSize: 46
  });
  sciMainSign.position.set(139.2, 6.2, -44.1);
  sciMainSign.rotation.y = -Math.PI / 2;
  scene.add(sciMainSign);

  // Stairwell Enclosure Walls (separating Stairwell z>-48.7 from Rooms x:150..169.8 z<-48.7)
  addBox(19.8, 20.2, 0.3, mats.roomWall, 159.9, 10.1, -48.7, scene, true);
  addBox(0.3, 20.2, 10.0, mats.roomWall, 164.8, 10.1, -43.8, scene, true);
  addBox(7.0, 18.5, 0.9, mats.sciencePillar, 156.5, 9.25, -43.85, scene, true);

  const floorDirectoryTitles = [
    { f: 1, title: '1F · 公共自习大厅 & 能量补给', desc: '101 开放自习室 | 自动售货机' },
    { f: 2, title: '2F · 大学物理与光学实验室', desc: '201 光学与力学实验台（已开放）' },
    { f: 3, title: '3F · 嵌入式与机器人实验室', desc: '301 智能巡线机器人开发室（已开放）' },
    { f: 4, title: '4F · AI算力中心与服务器机房', desc: '401 深度学习GPU集群机房（已开放）' },
    { f: 5, title: '5F · CM程序设计教学区', desc: '501 C语言(8:00) | 502 Python(10:10)' }
  ];

  const animatedLabProps = [];
  const scienceElevatorDoors = [];
  const matElevDoor = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.24 });

  for (let f = 0; f < 5; f++) {
    const baseY = f * FLOOR_H;
    const floorNum = f + 1;

    // Stairwell Landing Slab (x: 142.3..153.0, z: -48.6..-39.0)
    addBox(10.8, 0.28, 9.6, mats.stairFloor, 147.65, baseY - 0.14, -43.8);
    // Full Corridor & Rooms Floor Slab on EVERY floor 1F-5F! (x: 142.3..169.7, z: -82.4..-48.5)
    addBox(27.4, 0.28, 34.0, f === 4 ? mats.woodFloor : mats.stairFloor, 156.0, baseY - 0.14, -65.5);

    // Lighting for Stairwell & Corridor on every floor (pooled via virtualLights)
    addVirtualLight(0xffffff, 0.85, 20, 149, baseY + 3.2, -45);

    // 1F-5F Interactive Stainless-Steel Elevator (building_elevator.glb) on North Landing Wall (x = 144.9, z = -39.24, facing +Z South!)
    const sciElevGroup = new THREE.Group();
    sciElevGroup.position.set(144.9, baseY, -39.24);
    attachGlbToGroup(sciElevGroup, 'building_elevator.glb', {
      rotationY: 0, // Faces South (+Z) directly into landing & entrance!
      hitBox: [2.55, 2.8, 0.7]
    });
    scene.add(sciElevGroup);

    const sDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.16, 0.06), matElevDoor);
    sDoorL.position.set(144.51, baseY + 1.08, -39.22);
    const sDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.16, 0.06), matElevDoor);
    sDoorR.position.set(145.29, baseY + 1.08, -39.22);
    scene.add(sDoorL, sDoorR);
    scienceElevatorDoors.push({
      floor: floorNum,
      doorL: sDoorL,
      doorR: sDoorR,
      closedXLeft: 144.51,
      closedXRight: 145.29,
      axis: 'x',
      openAmount: 0
    });

    interactables.push({
      id: 'buildingElevator',
      mesh: sciElevGroup,
      elevatorBuilding: 'science',
      currentFloor: floorNum,
      label: `🛗 乘坐【理科楼电梯】（当前 ${floorNum}F · 直达 1F-5F）`,
      maxDist: 4.4
    });

    // Floor Plaque shifted slightly East on North Stairwell Wall (x = 149.4, z = -39.02) clear of elevator!
    const dirInfo = floorDirectoryTitles[f];
    const floorSign = createSignMesh({
      text: dirInfo.title,
      subtext: dirInfo.desc,
      width: 3.4,
      height: 0.90,
      bgColor: floorNum === 5 ? '#15803d' : '#1e3a8a',
      borderColor: floorNum === 5 ? '#86efac' : '#93c5fd',
      fontSize: 40
    });
    floorSign.position.set(149.4, baseY + 2.35, -39.02);
    floorSign.rotation.y = 0;
    scene.add(floorSign);

    // Open Corridor Archway Header at z = -48.7 (x: 142.4..150.0 is WIDE OPEN on all 5 floors!)
    const archBanner = createSignMesh({
      text: `⬇️ ${dirInfo.title}`,
      width: 4.8,
      height: 0.72,
      bgColor: floorNum === 5 ? '#1d4ed8' : '#334155',
      borderColor: '#93c5fd',
      fontSize: 40
    });
    archBanner.position.set(146.2, baseY + 3.3, -48.7);
    scene.add(archBanner);

    // Build Switchback Stairs between floor f and f+1
    if (f < 4) {
      const stepsCount = 14;
      const stepRun = 7.0 / stepsCount;
      const stepRise = 2.0 / stepsCount;

      for (let s = 0; s < stepsCount; s++) {
        addBox(
          stepRun + 0.04,
          0.24,
          4.1,
          mats.stairStep,
          153.0 + (s + 0.5) * stepRun,
          baseY + (s + 1) * stepRise - 0.12,
          -41.2
        );
      }
      addBox(4.65, 0.26, 9.5, mats.stairFloor, 162.3, baseY + 2.0 - 0.13, -43.85);
      for (let s = 0; s < stepsCount; s++) {
        addBox(
          stepRun + 0.04,
          0.24,
          4.1,
          mats.stairStep,
          160.0 - (s + 0.5) * stepRun,
          baseY + 2.0 + (s + 1) * stepRise - 0.12,
          -46.5
        );
      }

      // Flowing Continuous Tubular Staircase Handrail (TubeGeometry sweeping Flight A -> Half Landing -> Flight B!)
      const handrailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(153.0, baseY + 0.95, -43.25),
        new THREE.Vector3(160.1, baseY + 2.95, -43.25),
        new THREE.Vector3(160.6, baseY + 2.95, -43.85),
        new THREE.Vector3(160.1, baseY + 2.95, -44.45),
        new THREE.Vector3(153.0, baseY + 4.95, -44.45)
      ]);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(handrailCurve, 28, 0.042, 8, false), mats.metal));
    }

    // Build Floors 1F - 4F Themed Rooms & Labs (x: 150.0..169.6, z: -49.0..-82.2)
    if (floorNum <= 4) {
      // Corridor Partition Wall at x = 150.0 with wide open lab doorway at z in [-57.0, -53.5]
      addBox(0.28, 3.75, 4.8, mats.roomWall, 150.0, baseY + 1.88, -51.1, scene, true);
      addBox(0.28, 3.75, 25.4, mats.roomWall, 150.0, baseY + 1.88, -69.7, scene, true);

      addVirtualLight(0xf8fafc, 1.0, 26, 160, baseY + 3.4, -64);

      const roomCode = `${floorNum}01`;
      const labPlaque = createSignMesh({
        text: `${roomCode} · ${dirInfo.title.split('· ')[1]}`,
        subtext: '已开发开放 · 欢迎进入参观互动',
        width: 3.0,
        height: 0.85,
        bgColor: '#0f766e',
        borderColor: '#5eead4',
        fontSize: 38
      });
      labPlaque.position.set(149.82, baseY + 2.2, -59.2);
      labPlaque.rotation.y = -Math.PI / 2;
      scene.add(labPlaque);

      if (floorNum === 1) {
        // 1F: 101 Open Study Hall + Hot Drink Vending Machine in Corridor
        const vending = addBox(1.1, 2.15, 1.4, mats.dormTrim, 143.2, baseY + 1.08, -54.0, scene, true);
        const vSign = createSignMesh({
          text: '☕ 自助热饮售货机',
          subtext: '热美式 / 热牛奶 (¥3.5 刷卡)',
          width: 1.3,
          height: 0.65,
          bgColor: '#1e3a8a',
          fontSize: 40
        });
        vSign.position.set(143.78, baseY + 1.55, -54.0);
        vSign.rotation.y = Math.PI / 2;
        scene.add(vSign);
        interactables.push({
          id: 'vending',
          mesh: vending,
          label: '☕ 刷校园卡买杯热咖啡提神 (¥3.5)',
          maxDist: 3.8
        });

        // Study tables (4-legged open underneath so studying NPCs' legs never clip!)
        [[-56, 156], [-56, 163], [-66, 156], [-66, 163], [-75, 159]].forEach(([sz, sx], idx) => {
          const sTop = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.08, 1.25, 3, 0.03), mats.woodLight);
          sTop.position.set(sx, baseY + 0.74, sz);
          scene.add(sTop);
          addCollider(sx - 1.4, sx + 1.4, sz - 0.65, sz + 0.65, baseY, baseY + 0.8);
          [[-1.25, -0.5], [1.25, -0.5], [-1.25, 0.5], [1.25, 0.5]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), mats.metal);
            leg.position.set(sx + lx, baseY + 0.36, sz + lz);
            scene.add(leg);
          });
          const sChair = createCurvedChairMesh(0x475569);
          sChair.rotation.y = Math.PI;
          sChair.position.set(sx, baseY, sz - 0.9);
          scene.add(sChair);

          const stu = createPersonMesh({
            variant: idx + 2,
            isSeated: true
          });
          stu.position.set(sx, baseY, sz - 0.9);
          stu.rotation.y = 0;
          scene.add(stu);
        });
      } else if (floorNum === 2) {
        // 2F: 201 Physics & Optics Lab
        [[-56, 158], [-66, 158], [-75, 158]].forEach(([lz, lx], idx) => {
          const bench = addBox(6.5, 0.88, 1.4, mats.metal, lx, baseY + 0.44, lz, scene, true);
          // Optical prism / pendulum apparatus
          const prism = new THREE.Mesh(
            new THREE.ConeGeometry(0.35, 0.65, 3),
            new THREE.MeshLambertMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 })
          );
          prism.position.set(lx - 1.2, baseY + 1.22, lz);
          scene.add(prism);
          animatedLabProps.push({ mesh: prism, type: 'spin' });

          if (idx === 0) {
            interactables.push({
              id: 'labPhysics',
              mesh: bench,
              label: '🔬 查看【201 物理光学实验台】折射与简谐振动演示',
              maxDist: 4.2
            });
          }
        });
      } else if (floorNum === 3) {
        // 3F: 301 Embedded Systems & Robotics Lab
        const arena = addBox(5.2, 0.78, 5.2, mats.woodDark, 159, baseY + 0.39, -62, scene, true);
        addBox(4.8, 0.04, 4.8, mats.snowPure, 159, baseY + 0.8, -62);
        // Wheeled mini robot circling on the test table!
        const robot = new THREE.Group();
        robot.position.set(159, baseY + 0.95, -62);
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.42), mats.dormTrim);
        const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 12), mats.hazardOrange);
        lidar.position.y = 0.15;
        robot.add(chassis, lidar);
        scene.add(robot);
        animatedLabProps.push({ mesh: robot, type: 'orbit', cx: 159, cz: -62, y: baseY + 0.95 });

        interactables.push({
          id: 'labRobot',
          mesh: arena,
          label: '🤖 查看【301 嵌入式巡线小车】STM32 与 PID 控制原理',
          maxDist: 4.5
        });
      } else if (floorNum === 4) {
        // 4F: 401 AI Supercomputing Server Room
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 4; col++) {
            const rx = 155 + col * 3.2;
            const rz = -56 - row * 8.0;
            const rack = addBox(1.15, 2.5, 1.2, mats.serverBlack, rx, baseY + 1.25, rz, scene, true);
            // Blinking LED strips on server racks
            for (let l = 0; l < 4; l++) {
              addBox(
                0.04,
                0.08,
                0.65,
                (l + col) % 2 === 0 ? mats.ledGreen : mats.ledCyan,
                rx - 0.58,
                baseY + 0.7 + l * 0.45,
                rz
              );
            }
            if (row === 0 && col === 0) {
              interactables.push({
                id: 'labAI',
                mesh: rack,
                label: '🖥️ 查看【401 AI算力集群】GPU矩阵并行加速指标',
                maxDist: 4.2
              });
            }
          }
        }
      }
    }
  }

  // ==================== 11. 5F CLASSROOMS: 501 (C语言 8:00-9:50) & 502 (Python 10:10-12:00) ====================
  const Y5 = 16.0;
  // 5F Corridor Partition Wall (x = 150.0) with Doorway 501 [-54.4..-52.0] and Doorway 502 [-70.4..-68.0]
  addBox(0.28, 4.0, 3.4, mats.roomWall, 150.0, Y5 + 2.0, -50.3, scene, true);
  addBox(0.28, 4.0, 13.6, mats.roomWall, 150.0, Y5 + 2.0, -61.2, scene, true);
  addBox(0.28, 4.0, 12.0, mats.roomWall, 150.0, Y5 + 2.0, -76.4, scene, true);
  // Dividing Wall between 501 & 502
  addBox(19.6, 4.0, 0.3, mats.roomWall, 159.8, Y5 + 2.0, -65.5, scene, true);

  const classrooms = [];

  function buildClassroomInterior({ roomId, roomTitle, courseHint, zMin, zMax, doorZ }) {
    const zCenter = (zMin + zMax) / 2;

    const doorSign = createSignMesh({
      text: roomTitle,
      subtext: courseHint,
      width: 2.8,
      height: 0.85,
      bgColor: roomId === '501' ? '#1e3a8a' : '#0f766e',
      borderColor: '#fde047',
      fontSize: 42
    });
    doorSign.position.set(149.82, Y5 + 2.2, doorZ - 3.0);
    doorSign.rotation.y = -Math.PI / 2;
    scene.add(doorSign);

    addVirtualLight(0xfffdf5, 1.15, 22, 160, Y5 + 3.6, zCenter);

    // Podium Stage & Meshy 3D Multimedia Lecture Podium (.glb)
    addBox(3.0, 0.24, 11.5, mats.woodFurniture, 167.6, Y5 + 0.12, zCenter, scene, true);
    const podiumGroup = new THREE.Group();
    podiumGroup.position.set(166.7, Y5 + 0.24, zCenter + 2.4);
    attachGlbToGroup(podiumGroup, 'lecture_podium.glb', {
      scale: 1.22,
      rotationY: -Math.PI / 2
    });
    scene.add(podiumGroup);
    addCollider(166.15, 167.25, zCenter + 1.55, zCenter + 3.25, Y5, Y5 + 1.45);

    // Large High-Res 3D Green Chalkboard (1280x512 CanvasTexture for crisp C / Python code!)
    addBox(0.14, 2.55, 6.8, mats.woodDark, 169.5, Y5 + 2.2, zCenter - 2.3);
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 1280;
    boardCanvas.height = 512;
    const boardTexture = new THREE.CanvasTexture(boardCanvas);
    boardTexture.colorSpace = THREE.SRGBColorSpace;
    const boardSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 2.32),
      new THREE.MeshBasicMaterial({ map: boardTexture })
    );
    boardSurface.position.set(169.41, Y5 + 2.2, zCenter - 2.3);
    boardSurface.rotation.y = -Math.PI / 2;
    scene.add(boardSurface);

    // 3D Multimedia Video Projector Screen
    addBox(0.16, 2.4, 4.3, mats.metal, 169.5, Y5 + 2.2, zCenter + 3.5);
    const videoCanvas = document.createElement('canvas');
    videoCanvas.width = 640;
    videoCanvas.height = 360;
    const videoTexture = new THREE.CanvasTexture(videoCanvas);
    videoTexture.colorSpace = THREE.SRGBColorSpace;
    const videoSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(4.05, 2.18),
      new THREE.MeshBasicMaterial({ map: videoTexture })
    );
    videoSurface.position.set(169.4, Y5 + 2.2, zCenter + 3.5);
    videoSurface.rotation.y = -Math.PI / 2;
    scene.add(videoSurface);

    // 4 rows x 4 cols = 16 Student Desks
    // Separate slots into:
    // - earlyNpcSlots (already seated before player arrives!)
    // - lateNpcSlots (empty at first; NPC classmates walk in AFTER player enters and sit here!)
    // - playerSeats (selectable seats for player #1!)
    const rowXs = [163.2, 160.2, 157.2, 154.2];
    const colOffsets = [-4.5, -1.5, 1.5, 4.5];
    const earlyNpcSlots = [];
    const lateNpcSlots = [];
    const playerSeats = [];

    const playerIndices = new Set([1, 5, 6, 9, 10, 14]);
    const lateIndices = new Set([3, 8, 12]); // 3 classmates who walk into the classroom AFTER player!

    let idx = 0;
    rowXs.forEach((rx, rIdx) => {
      colOffsets.forEach((cz, cIdx) => {
        const sz = zCenter + cz;
        // Rounded Beveled Classroom Desk + Tubular Metal Legs + Ergonomic Curved Chair!
        const deskBoard = new THREE.Mesh(
          new RoundedBoxGeometry(0.75, 0.06, 1.5, 3, 0.025),
          mats.woodFurniture
        );
        deskBoard.position.set(rx + 0.42, Y5 + 0.74, sz);
        scene.add(deskBoard);
        [-0.62, 0.62].forEach((dzLeg) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.74, 8), mats.metal);
          leg.position.set(rx + 0.42, Y5 + 0.37, sz + dzLeg);
          scene.add(leg);
        });
        addCollider(rx + 0.04, rx + 0.8, sz - 0.75, sz + 0.75, Y5, Y5 + 0.78);

        const cChair = createCurvedChairMesh(0x475569);
        cChair.rotation.y = -Math.PI / 2; // Backrest at -X, facing +X podium
        cChair.position.set(rx - 0.25, Y5, sz);
        scene.add(cChair);

        if (playerIndices.has(idx)) {
          const cushion = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 })
          );
          cushion.position.set(rx - 0.25, Y5 + 0.49, sz);
          scene.add(cushion);

          const seatInfo = {
            id: 'seat',
            roomId,
            roomTitle,
            row: rIdx + 1,
            col: cIdx + 1,
            mesh: cushion,
            seatPos: new THREE.Vector3(rx - 0.22, Y5, sz)
          };
          playerSeats.push(seatInfo);
          interactables.push({
            id: 'seat',
            mesh: cushion,
            seatData: seatInfo,
            label: `🪑 坐下听课（${roomId}教室 第${rIdx + 1}排${cIdx + 1}座 · 学号1号）`,
            maxDist: 3.5
          });
        } else if (lateIndices.has(idx)) {
          lateNpcSlots.push({ x: rx - 0.24, y: Y5, z: sz, doorZ });
        } else {
          addBox(0.32, 0.04, 0.44, mats.metal, rx + 0.4, Y5 + 0.78, sz);
          earlyNpcSlots.push({ x: rx - 0.24, y: Y5, z: sz });
        }
        idx++;
      });
    });

    classrooms.push({
      roomId,
      roomTitle,
      zMin,
      zMax,
      zCenter,
      doorZ,
      boardCanvas,
      boardTexture,
      videoCanvas,
      videoTexture,
      teacherPos: new THREE.Vector3(167.8, Y5 + 0.24, zCenter - 0.4),
      earlyNpcSlots,
      lateNpcSlots,
      playerSeats
    });
  }

  buildClassroomInterior({
    roomId: '501',
    roomTitle: '501 教室（C / 数据结构 / Linux）',
    courseHint: '早 08:00 C语言 · 午 14:00 数据结构 · 晚 19:00 Linux/Git',
    zMin: -65.3,
    zMax: -49.0,
    doorZ: -53.2
  });

  buildClassroomInterior({
    roomId: '502',
    roomTitle: '502 教室（Python / 离散数学）',
    courseHint: '早 10:10 Python程序设计 · 午 16:10 离散数学',
    zMin: -82.2,
    zMax: -65.7,
    doorZ: -69.2
  });

  // ==================== 11B. 4-STORY SHANDONG UNIVERSITY MAIN LIBRARY (沿着理科楼往前走 · 山东大学四层图书馆!) ====================
  const sduLibrary = buildSDUMainLibrary(scene, {
    addBox,
    addCollider,
    addVirtualLight,
    interactables,
    mats
  });

  // Directional Campus Road Sign outside 理科楼 pointing ahead (-Z) to 山东大学图书馆!
  addBox(0.16, 2.8, 0.16, mats.metal, 136.5, 1.4, -52.0);
  const toLibSign = createSignMesh({
    text: '⬆️ 直行前往【山东大学图书馆 (1F-4F)】',
    subtext: '刷脸入馆 · 1F瑞幸咖啡 · 中央电梯/大楼梯 · 2F/4F自助打印',
    width: 4.4,
    height: 0.92,
    bgColor: '#1e3a8a',
    borderColor: '#fde047',
    fontSize: 38
  });
  toLibSign.position.set(136.5, 2.75, -52.0);
  toLibSign.rotation.y = -Math.PI / 2;
  scene.add(toLibSign);

  // ==================== 12. WINTER PINE TREES (LUSH GROVE AROUND 理科楼 & LIBRARY AVENUE · SINGLE GPU INSTANCED DRAW CALL!) ====================
  const treeCoords = [
    [-7.5, 95.8], [-7.5, 79], [-7.5, 63], [-7.5, 47], [-7.5, 31], [-7.5, 14],
    [7.5, 94.7], [7.5, 79], [7.5, 63], [7.5, 47], [7.5, 31],
    [-6.5, -16.8], [16, -9], [28, -9], [52, -9], [68, -9], [96, -9], [116, -9],
    [24, 7.5], [30, 7.5], [96, 7.5], [110.5, 7.4],
    [46, -34], [74, -34],
    // Dense tree-lined Science & Library Avenue (West side x = 121.0, z = -10 .. -154)
    [121.0, -10], [121.0, -20], [121.0, -30], [121.0, -40], [121.0, -50], [121.0, -60], [121.0, -70], [121.0, -80],
    [121.0, -92], [121.0, -104], [121.0, -116], [121.0, -128], [121.0, -140], [121.0, -152],
    // Lush grove surrounding 理科楼 (South lawn, East side, and North greenway between 理科楼 & 图书馆!)
    [138.2, -12], [138.2, -22], [138.2, -32], [148.0, -34.2], [160.0, -34.2],
    [174.5, -48], [174.5, -62], [174.5, -76],
    [138.2, -87.5], [138.2, -94.5], [147.0, -88.0], [156.5, -88.0], [166.0, -88.0], [149.0, -95.0], [161.0, -95.0],
    // Two signature trees right inside the Library Forecourt Stone Planters (matching uploaded photo!) + North lawn
    [137.4, -136.5], [137.4, -115.5], [138.2, -157.5], [152.0, -157.5], [166.0, -157.5]
  ];
  buildInstancedSnowPines(scene, treeCoords);

  // Swan-Neck Curved Campus Streetlamps lining Dorm Avenue, Riverbank, Science Building & SDU Library Avenue!
  const lampSpecs = [
    [-5.6, 95.5, Math.PI / 2],
    [5.6, 82, -Math.PI / 2],
    [-5.6, 62, Math.PI / 2],
    [5.6, 42, -Math.PI / 2],
    [-5.6, 20, Math.PI / 2],
    [22, -5.6, 0],
    [54, -5.6, 0],
    [96, -5.6, 0],
    [50.0, -33.2, 0],
    [70.0, -33.2, 0],
    [124.5, -18, Math.PI / 2],
    [124.5, -44, Math.PI / 2],
    [124.5, -72, Math.PI / 2],
    [124.5, -102, Math.PI / 2],
    [124.5, -130, Math.PI / 2]
  ];
  const streetLamps = [];
  lampSpecs.forEach(([lx, lz, rotY]) => {
    const lamp = createCampusStreetLamp();
    lamp.position.set(lx, 0, lz);
    lamp.rotation.y = rotY;
    scene.add(lamp);
    streetLamps.push(lamp);
    const sinR = Math.sin(rotY);
    const cosR = Math.cos(rotY);
    addVirtualLight(0xffdfa0, 1.65, 18, lx + sinR * 1.15, 4.15, lz + cosR * 1.15, 'night');
  });

  // Update the K=3 nearest PointLight pool based on player location & day/night lampPower
  const topCandidates = [null, null, null];
  const topScores = [Infinity, Infinity, Infinity];
  function updateActiveLights(playerPos, lampPower) {
    topCandidates[0] = topCandidates[1] = topCandidates[2] = null;
    topScores[0] = topScores[1] = topScores[2] = Infinity;

    const px = playerPos.x;
    const py = playerPos.y + 1.5;
    const pz = playerPos.z;

    for (let i = 0; i < virtualLights.length; i++) {
      const vl = virtualLights[i];
      let effInt = vl.baseIntensity;
      if (vl.mode === 'night') effInt = vl.baseIntensity * lampPower;
      else if (vl.mode === 'flood') effInt = 0.12 + lampPower * vl.baseIntensity;
      if (effInt < 0.06) continue;

      const dy = vl.y - py;
      if (Math.abs(dy) > 6.8) continue;

      const dx = vl.x - px;
      const dz = vl.z - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      const maxR = vl.distance + 12;
      if (d2 > maxR * maxR) continue;

      if (d2 < topScores[2]) {
        if (d2 < topScores[0]) {
          topScores[2] = topScores[1]; topCandidates[2] = topCandidates[1];
          topScores[1] = topScores[0]; topCandidates[1] = topCandidates[0];
          topScores[0] = d2; topCandidates[0] = { vl, effInt };
        } else if (d2 < topScores[1]) {
          topScores[2] = topScores[1]; topCandidates[2] = topCandidates[1];
          topScores[1] = d2; topCandidates[1] = { vl, effInt };
        } else {
          topScores[2] = d2; topCandidates[2] = { vl, effInt };
        }
      }
    }

    for (let k = 0; k < LIGHT_POOL_SIZE; k++) {
      const pl = pooledLights[k];
      const pick = topCandidates[k];
      if (pick) {
        pl.position.set(pick.vl.x, pick.vl.y, pick.vl.z);
        pl.color.copy(pick.vl.color);
        pl.intensity = pick.effInt;
        pl.distance = pick.vl.distance;
      } else {
        pl.intensity = 0;
        pl.position.set(0, -500, 0);
      }
    }
  }

  // ==================== 13. FLOOR ELEVATION & LOCATION RESOLVER ====================
  function resolveFloorY(x, z, currentY) {
    // 4-Story 山东大学图书馆 (1F - 4F + Grand Atrium Staircase)
    const libY = sduLibrary.resolveLibraryFloorY(x, z, currentY);
    if (libY !== null) return libY;

    if (x >= 141.8 && x <= 170.0 && z >= -82.8 && z <= -38.7) {
      let bestY = currentY;
      let minDiff = 999;

      function consider(targetY) {
        const diff = Math.abs(targetY - currentY);
        if (diff < 1.65 && diff < minDiff) {
          minDiff = diff;
          bestY = targetY;
        }
      }

      // Main Floor Landings AND All 1F-5F Open Corridors & Labs/Classrooms!
      for (let f = 0; f < 5; f++) {
        const fy = f * FLOOR_H;
        // Landing (z in [-48.8, -38.8], x in [141.8, 153.2])
        if (x >= 141.8 && x <= 153.2 && z >= -48.8 && z <= -38.8) {
          consider(fy);
        }
        // Corridor & Rooms on every floor 1F-5F (z in [-82.6, -48.4], x in [142.0, 169.8])
        if (x >= 142.0 && x <= 169.8 && z >= -82.6 && z <= -48.4) {
          consider(fy);
        }
      }

      // Switchback Stair Flights & Half-Landings
      for (let f = 0; f < 4; f++) {
        const baseY = f * FLOOR_H;
        if (x >= 152.8 && x <= 160.2 && z >= -43.5 && z <= -38.8) {
          const t = THREE.MathUtils.clamp((x - 153.0) / 7.0, 0, 1);
          consider(baseY + t * 2.0);
        }
        if (x >= 159.8 && x <= 164.9 && z >= -48.8 && z <= -38.8) {
          consider(baseY + 2.0);
        }
        if (x >= 152.8 && x <= 160.2 && z >= -48.8 && z <= -44.2) {
          const t = THREE.MathUtils.clamp((160.0 - x) / 7.0, 0, 1);
          consider(baseY + 2.0 + t * 2.0);
        }
      }

      if (minDiff < 999) return bestY;
    }

    // Cambered Stone Arch River Bridges smooth parabolic elevation!
    if (z <= -11.7 && z >= -26.3) {
      if (Math.abs(x - 38) < 2.5 || Math.abs(x - 82) < 2.5) {
        const u = THREE.MathUtils.clamp((z - -19.0) / 7.3, -1, 1);
        return 0.08 + (1 - u * u) * 1.38;
      }
    }

    return 0.0;
  }

  // Portable Laptop + Named Textbook Kit placed on Player's Classroom Desk when seated!
  const classroomDeskKit = new THREE.Group();
  const deskLaptop = createLaptopMesh({ screenTitle: 'SDU-CS Live Coding' });
  deskLaptop.rotation.y = -Math.PI / 2;
  deskLaptop.position.set(0, 0, -0.22);
  const deskBook = createDetailedBookMesh({
    title: 'CS专业笔记',
    subtitle: 'C & Python Core',
    badge: '课堂同步',
    coverColor: '#1e3a8a',
    accentColor: '#38bdf8',
    width: 0.28,
    depth: 0.38,
    thickness: 0.05
  });
  deskBook.rotation.y = -Math.PI / 2 + 0.12;
  deskBook.position.set(0.02, 0, 0.32);
  classroomDeskKit.add(deskLaptop, deskBook);
  classroomDeskKit.visible = false;
  scene.add(classroomDeskKit);

  function getLocationLabel(x, y, z) {
    if (x >= -39.2 && x <= -25.8 && z >= 93.0 && z < 103.5) return '1栋 · 101寝室';
    if (x >= -39.2 && x < -12.0 && z >= 103.4 && z <= 108.7) return '1栋 · 寝室宽廊';
    if (x >= -12.0 && x < -4.8 && z > 100.3 && z < 111.7) return '1栋 · 门禁大厅';
    if (x >= -34.2 && x <= -9.8 && z >= -14.2 && z <= 8.2) return '至单餐厅';
    if (x >= 9.5 && x <= 19.5 && z >= 6.5 && z <= 14.8) return '暖冬便利店';
    if (x >= 46.5 && x <= 73.5 && z >= -52.5 && z <= -32.0) return '知新学术厅';
    if (x >= 143.8 && x <= 178.2 && z >= -152.2 && z <= -99.8) {
      const lf = Math.min(4, Math.max(1, Math.round(y / LIB_FLOOR_H) + 1));
      if (lf === 1 && z < -139.5 && x < 160) return '山东大学图书馆 1F · 瑞幸咖啡';
      return `山东大学图书馆 · ${lf}F`;
    }
    if (x >= 94.0 && x <= 123.5 && z >= 9.5 && z <= 52) return '操场球类区';
    if (x >= 21.5 && x < 94.0 && z >= 9.5 && z <= 52) return '田径与足球场';
    if (x >= 142 && x <= 170 && z >= -83 && z <= -38.5) {
      const floorNum = Math.min(5, Math.max(1, Math.round(y / 4) + 1));
      if (z < -49) {
        if (floorNum === 5) {
          if (x > 150.2 && z > -65.5) return '理科楼 5F · 501教室';
          if (x > 150.2 && z <= -65.5) return '理科楼 5F · 502教室';
          return '理科楼 5F · 走廊';
        }
        return `理科楼 · ${floorNum}F`;
      }
      return `理科楼 · ${floorNum}F 电梯/楼梯厅`;
    }
    if (Math.abs(x) < 18 && z > 10) return '宿舍林荫道';
    if (x >= 120 && z <= -83) return '图书馆大道';
    if (x >= 120 && z <= -20) return '理科楼大道';
    return '山大校园';
  }

  return {
    interactables,
    colliders,
    snowParticles,
    windRibbons,
    textures,
    getIndoorRoofY,
    animatedLabProps,
    classrooms,
    resolveFloorY,
    getLocationLabel,
    updateActiveLights,
    refs: {
      spaceStage,
      portalGroup,
      booksGroup,
      dormLaptop,
      classroomDeskKit,
      deskLaptop,
      deskBook,
      dormDoorPivot,
      dormDoorCollider,
      dormDoorMesh,
      gateFlapPivot,
      gateCollider,
      gateLedMat,
      sensorPadMat,
      sensorPos: new THREE.Vector2(-7.3, 106.0),
      mainDoorLeftPivot,
      mainDoorRightPivot,
      mainDoorCollider,
      soccerBall,
      basketball,
      campusScooters,
      hemiLight,
      dirLight,
      streetLamps,
      courtFloodLights,
      scienceElevatorDoors,
      sduLibrary,
      sportsCourts: {
        basketball: {
          hoopRim: new THREE.Vector3(101.5, 3.05, 14.35),
          backboardZ: 13.92,
          bounds: { minX: 95.8, maxX: 107.2, minZ: 14.8, maxZ: 30.0 },
          defaultPlayerPos: new THREE.Vector3(101.5, 0, 20.6)
        },
        pingpong: {
          tableCenter: new THREE.Vector3(102.6, 0.76, 41.2),
          tableLength: 2.74,
          tableWidth: 1.525,
          netHeight: 0.1525,
          bounds: { minX: 100.6, maxX: 104.6, minZ: 42.75, maxZ: 45.2 },
          defaultPlayerPos: new THREE.Vector3(102.6, 0, 43.1),
          opponentPos: new THREE.Vector3(102.6, 0, 39.25)
        },
        badminton: {
          courtCenter: new THREE.Vector3(115.8, 0, 30.5),
          netY: 1.524,
          courtWidth: 6.1,
          courtLength: 13.4,
          bounds: { minX: 112.6, maxX: 119.0, minZ: 31.1, maxZ: 37.4 },
          defaultPlayerPos: new THREE.Vector3(115.8, 0, 34.4),
          opponentPos: new THREE.Vector3(115.8, 0, 26.6)
        }
      }
    }
  };
}
