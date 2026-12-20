import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
  buildInstancedLightFixtures,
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

  // Cool Lightweight Lambert Materials (zero per-pixel GGX specular / CubeUV IBL heat!)
  const mats = {
    snowGround: new THREE.MeshLambertMaterial({ color: 0xf2f7fd }),
    snowPure: new THREE.MeshLambertMaterial({ color: 0xffffff }),
    road: new THREE.MeshLambertMaterial({ map: textures.avenuePaverTex, color: 0xdbe3ee }),
    crosswalkBrick: new THREE.MeshLambertMaterial({ map: textures.stoneFacadeTex, color: 0xb47b67 }),
    curb: new THREE.MeshLambertMaterial({ color: 0x94a3b8 }),
    dormWallA: new THREE.MeshLambertMaterial({ map: textures.stoneFacadeTex, color: 0xeef2f7 }),
    dormWallB: new THREE.MeshLambertMaterial({ map: textures.stoneFacadeTex, color: 0xffedd5 }),
    dormTrim: new THREE.MeshLambertMaterial({ color: 0x2563eb }),
    woodFloor: new THREE.MeshLambertMaterial({ map: textures.woodTex }),
    canteenTile: new THREE.MeshLambertMaterial({ color: 0xfef9c3 }),
    roomWall: new THREE.MeshLambertMaterial({ color: 0xf8fafc }),
    woodFurniture: new THREE.MeshLambertMaterial({ map: textures.woodTex, color: 0xb07d4f }),
    woodLight: new THREE.MeshLambertMaterial({ map: textures.woodTex, color: 0xe2b788 }),
    woodDark: new THREE.MeshLambertMaterial({ color: 0x5c3a21 }),
    bedFrame: new THREE.MeshLambertMaterial({ color: 0x475569 }),
    glass: new THREE.MeshLambertMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.48
    }),
    warmWindow: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    darkWindow: new THREE.MeshLambertMaterial({ color: 0x334155 }),
    canteenWall: new THREE.MeshLambertMaterial({ map: textures.stoneFacadeTex, color: 0xfef3c7 }),
    canteenRoof: new THREE.MeshLambertMaterial({ color: 0x991b1b }),
    stone: new THREE.MeshLambertMaterial({ color: 0x9ca3af }),
    riverWater: new THREE.MeshLambertMaterial({
      map: textures.riverFlowTex,
      transparent: true,
      opacity: 0.9
    }),
    trackRed: new THREE.MeshLambertMaterial({ color: 0xc2410c }),
    courtBlue: new THREE.MeshLambertMaterial({ color: 0x1d4ed8 }),
    turfGreen: new THREE.MeshLambertMaterial({ color: 0x15803d }),
    scienceWall: new THREE.MeshLambertMaterial({ map: textures.stoneFacadeTex, color: 0xdbeafe }),
    sciencePillar: new THREE.MeshLambertMaterial({ color: 0x1e3a8a }),
    stairFloor: new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }),
    stairStep: new THREE.MeshLambertMaterial({ color: 0x94a3b8 }),
    metal: new THREE.MeshLambertMaterial({ color: 0x64748b }),
    serverBlack: new THREE.MeshLambertMaterial({ color: 0x111827 }),
    ledGreen: new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    ledCyan: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    hazardYellow: new THREE.MeshLambertMaterial({ color: 0xfacc15 }),
    hazardOrange: new THREE.MeshLambertMaterial({ color: 0xf97316 })
  };

  // ==================== 1. SKY, REAL-TIME SHADOWS, ORGANIC SNOW HILLS & 3D WIND RIBBONS ====================
  scene.background = new THREE.Color(0xd6e6f7);
  scene.fog = new THREE.FogExp2(0xd8e8f8, 0.0042);

  const hemiLight = new THREE.HemisphereLight(0xf0f7ff, 0x8fa6c2, 1.08);
  scene.add(hemiLight);
  const dirLight = new THREE.DirectionalLight(0xfff8e7, 1.35);
  dirLight.position.set(45, 95, 45);
  dirLight.castShadow = true;
  // Tight player-following 768x768 shadow frustum (56m x 56m local box -> 44% fewer shadow pixels, throttled to 12Hz!)
  dirLight.shadow.mapSize.set(768, 768);
  dirLight.shadow.camera.near = 8;
  dirLight.shadow.camera.far = 175;
  dirLight.shadow.camera.left = -28;
  dirLight.shadow.camera.right = 28;
  dirLight.shadow.camera.top = 28;
  dirLight.shadow.camera.bottom = -28;
  dirLight.shadow.bias = -0.0007;
  scene.add(dirLight);
  scene.add(dirLight.target);

  // Constant K=4 Active Nearest-PointLight Pool (Lambert vertex-lit -> zero extra fragment ALU heat!)
  const LIGHT_POOL_SIZE = 4;
  const pooledLights = [];
  for (let i = 0; i < LIGHT_POOL_SIZE; i++) {
    const pl = new THREE.PointLight(0xfff5dc, 0, 22, 1.5);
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

  // Zone groups defined upfront so GPU-instanced indoor & outdoor 3D lighting fixtures attach directly per zone!
  const zoneGroups = {
    outdoor: new THREE.Group(),
    dorm1_interior: new THREE.Group(),
    canteen_interior: new THREE.Group(),
    science_1F: new THREE.Group(),
    science_2F: new THREE.Group(),
    science_3F: new THREE.Group(),
    science_4F: new THREE.Group(),
    science_5F: new THREE.Group(),
    library_1F: new THREE.Group(),
    library_2F: new THREE.Group(),
    library_3F: new THREE.Group(),
    library_4F: new THREE.Group()
  };
  Object.values(zoneGroups).forEach((zg) => {
    zg.matrixAutoUpdate = false;
    scene.add(zg);
  });

  const outdoorEmissiveMats = [];
  const outdoorWallLanterns = [];
  const outdoorCeilingGrilles = [];

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(720, 720), mats.snowGround);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(70, -0.02, -20);
  ground.receiveShadow = true;
  scene.add(ground);

  // Sculpted Rolling Winter Snow Hills strictly outside campus perimeter + safe lawn snowdrifts!
  const snowHillSpecs = [
    [-118, 45, 52, 16, 85], // West ridge (well outside enlarged Dorm 1 at -39.0)
    [-108, -65, 48, 17, 75], // North-West ridge
    [75, -268, 145, 22, 42], // Far North ridge (max z = -226, well north of CS College at -203.25!)
    [244, -75, 44, 19, 128], // East ridge (min x = 200, well east of SXU Library at 178!)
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

  // Floating wind-ribbon tubes removed: they looked like stray lines hanging in mid-air.
  const windRibbons = null;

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
    // 4-Story 山西大学图书馆 (1F - 4F + Clock Tower)
    if (x >= 143.5 && x <= 178.5 && z >= -152.5 && z <= -99.5) return 17.8;
    // 计算机与信息技术学院 (North of the ┏ inverted-L horizontal road, facing South +Z toward Library north side)
    if (x >= 138.5 && x <= 182.5 && z >= -193.5 && z <= -170.5) return 21.2;
    // Parking Canopy
    if (x >= 5.8 && x <= 13.2 && z >= 97.4 && z <= 106.6) return 3.2;
    // 知新学术馆 Portico & Roof
    if (x >= 48.2 && x <= 71.8 && z >= -51.2 && z <= -35.8) return 14.6;
    // 暖冬便利店 & 蓝鹿咖啡驿站
    if (x >= 10.1 && x <= 18.9 && z >= 8.3 && z <= 14.1) return 5.0;
    return -1;
  }

  const snowCount = 560;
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

  // ==================== 2. COLLEGIATE HERRINGBONE GRANITE AVENUES, CURBSTONES & BRICK CROSSWALKS (ZERO-CLIPPING!) ====================
  // Dormitory Promenade (x = 0, z: 0 .. 120)
  addBox(10, 0.036, 122, mats.road, 0, 0.0, 59);
  addBox(0.62, 0.10, 120, mats.curb, -5.25, 0.05, 60);
  addBox(0.44, 0.05, 120, mats.snowPure, -5.28, 0.11, 60);
  addBox(0.62, 0.10, 120, mats.curb, 5.25, 0.05, 60);
  addBox(0.44, 0.05, 120, mats.snowPure, 5.28, 0.11, 60);

  // Central River & Playground Boulevard (z = 0, x: -6 .. 138)
  addBox(144, 0.036, 10, mats.road, 66, 0.0, 0);
  addBox(124, 0.10, 0.62, mats.curb, 66, 0.05, -5.25);
  addBox(124, 0.05, 0.44, mats.snowPure, 66, 0.11, -5.28);
  // Leave curb opening at z=+5.2 around x=62 for the open Playground entrance!
  addBox(52, 0.10, 0.62, mats.curb, 31, 0.05, 5.25);
  addBox(52, 0.05, 0.44, mats.snowPure, 31, 0.11, 5.28);
  addBox(60, 0.10, 0.62, mats.curb, 97, 0.05, 5.25);
  addBox(60, 0.05, 0.44, mats.snowPure, 97, 0.11, 5.28);
  addBox(8.5, 0.04, 5.0, mats.road, 62, 0.004, 7.2); // Walkway into playground

  // Walkway into 至单餐厅 at corner (x: -10..-5, z = -2)
  addBox(5.5, 0.04, 5.2, mats.road, -7.5, 0.004, -2.0);

  // ┏ Inverted-L Avenue:
  // 1) Vertical leg in front of 理科楼 & 山西大学图书馆 (x = 130, z: +5 .. -168)
  addBox(10, 0.036, 173, mats.road, 130, 0.0, -81.5);
  addBox(0.62, 0.10, 168.3, mats.curb, 124.75, 0.05, -84.15);
  addBox(0.44, 0.05, 168.3, mats.snowPure, 124.72, 0.11, -84.15);
  addBox(0.62, 0.10, 34, mats.curb, 135.25, 0.05, -20);
  addBox(0.44, 0.05, 34, mats.snowPure, 135.28, 0.11, -20);
  addBox(0.62, 0.10, 18, mats.curb, 135.25, 0.05, -91);
  addBox(0.44, 0.05, 18, mats.snowPure, 135.28, 0.11, -91);
  addBox(0.62, 0.10, 5.75, mats.curb, 135.25, 0.05, -154.875);
  addBox(0.44, 0.05, 5.75, mats.snowPure, 135.28, 0.11, -154.875);
  addBox(8, 0.04, 11, mats.road, 138.5, 0.004, -44);

  // 2) Top horizontal leg turning East (+X) along the North side of 山西大学图书馆 (z = -163, x: 135 .. 191)
  addBox(56, 0.036, 10, mats.road, 163, 0.0, -163.0);
  addBox(55.75, 0.10, 0.62, mats.curb, 163.125, 0.05, -157.75);
  addBox(55.75, 0.05, 0.44, mats.snowPure, 163.125, 0.11, -157.72);
  addBox(12.25, 0.10, 0.62, mats.curb, 130.875, 0.05, -168.25);
  addBox(12.25, 0.05, 0.44, mats.snowPure, 130.875, 0.11, -168.28);
  addBox(7.25, 0.10, 0.62, mats.curb, 187.625, 0.05, -168.25);
  addBox(7.25, 0.05, 0.44, mats.snowPure, 187.625, 0.11, -168.28);
  addBox(0.62, 0.10, 10.5, mats.curb, 191.25, 0.05, -163.0);
  addBox(0.44, 0.05, 10.5, mats.snowPure, 191.28, 0.11, -163.0);

  // Decorative Sandstone/Terracotta Pedestrian Crosswalk Inlays & Median Paver Stripes (y = 0.012, flush & zero-clip!)
  [
    [0, 102.0, 9.2, 3.2],     // Dorm 1 & Vehicle Plaza crossing
    [0, 7.5, 9.2, 3.0],       // Canteen / Convenience Store crossing
    [62, 0.0, 3.2, 9.2],      // Playground Main Gate crossing
    [130, -44.0, 9.2, 3.6],   // Science Building Portico crossing
    [130, -126.0, 9.2, 4.4],  // SXU Main Library Archway crossing
    [137.2, -163.0, 3.4, 9.2], // ┏ Corner crossing into North-of-Library road
    [165.0, -163.0, 4.0, 9.2]  // CS College Main Lobby crossing
  ].forEach(([cx, cz, cw, cd]) => {
    addBox(cw, 0.024, cd, mats.crosswalkBrick, cx, 0.011, cz);
    const horizontal = cw > cd;
    const count = 5;
    for (let s = -2; s <= 2; s++) {
      if (horizontal) {
        addBox(1.1, 0.026, cd * 0.76, mats.snowPure, cx + s * 1.75, 0.012, cz);
      } else {
        addBox(cw * 0.76, 0.026, 1.1, mats.snowPure, cx, 0.012, cz + s * 1.75);
      }
    }
  });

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
          label: '床铺',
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
    label: '查看课表',
    maxDist: 3.8
  });

  const dormLaptop = createLaptopMesh({ screenTitle: 'SXU-CS · pointer.c / app.py' });
  dormLaptop.position.set(-33.80, 0.775, 94.25);
  scene.add(dormLaptop);
  interactables.push({
    id: 'laptop',
    mesh: dormLaptop,
    label: '收起笔记本',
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
    label: '带上教材',
    maxDist: 3.8
  });

  // 2B) Protagonist's Insulated Thermos Water Cup on Room 101 Study Desk (thermos_cup.glb — 主人公宿舍有水杯可带上!)
  const dormThermos = new THREE.Group();
  dormThermos.position.set(-31.78, 0.77, 94.08);
  attachGlbToGroup(dormThermos, 'thermos_cup.glb', {
    scale: 1.15,
    hitBox: [0.22, 0.34, 0.22]
  });
  scene.add(dormThermos);
  interactables.push({
    id: 'thermosCup',
    mesh: dormThermos,
    label: '带上水杯',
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
      label: '打开衣橱',
      maxDist: 4.2
    });
  });

  // 4) Spacious Double Washbasin Vanity in North-East corner (x = -28.2, z = 94.0)
  const washBasin = addBox(1.65, 0.86, 0.68, mats.snowPure, -28.2, 0.43, 93.95, scene, true);
  addBox(1.45, 1.05, 0.06, mats.glass, -28.2, 1.52, 93.5);
  interactables.push({
    id: 'wash',
    mesh: washBasin,
    label: '洗漱',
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
    label: '寝室门',
    maxDist: 3.8
  });

  // ==================== WIDENED 5.0m DORMITORY CORRIDOR (z in [103.5, 108.5], x in [-39.0, -12.0]) ====================
  addBox(0.25, 3.95, 5.2, mats.dormWallA, -39.0, 1.98, 106.0, scene, true);
  addBox(0.32, 1.7, 2.6, mats.glass, -39.0, 2.05, 106.0);
  // North corridor wall East of Room 101 (x: -26.0 .. -12.0, z = 103.5)
  addBox(14.0, 3.95, 0.25, mats.dormWallA, -19.0, 1.98, 103.5, scene, true);
  // South corridor wall shifted out to z = 108.5 (5.0m wide airy corridor!)
  addBox(27.0, 3.95, 0.25, mats.dormWallA, -25.5, 1.98, 108.5, scene, true);

  // Corridor & Room 101 + Access Lobby 3D Ceiling LED Grille Fixtures & Wall Sconces!
  [-34, -26, -18, -9].forEach((lx) => {
    addVirtualLight(0xfffbeb, 1.05, 17, lx, 3.6, 106.0);
  });
  buildInstancedLightFixtures(zoneGroups.dorm1_interior, 'ceiling_grille_light.glb', [
    // Room 101 Bedroom & Study Desk Ceiling Lights (ceiling underside y = 3.82)
    { x: -35.4, y: 3.735, z: 98.8, rotY: 0, scale: 1.05 },
    { x: -29.6, y: 3.735, z: 98.8, rotY: 0, scale: 1.05 },
    { x: -35.3, y: 3.735, z: 94.7, rotY: 0, scale: 0.92 },
    // 5.0m Wide Dormitory Corridor Ceiling Panels (x: -39 .. -12, z = 106.0)
    { x: -35.8, y: 3.735, z: 106.0, rotY: 0, scale: 1.0 },
    { x: -30.2, y: 3.735, z: 106.0, rotY: 0, scale: 1.0 },
    { x: -24.6, y: 3.735, z: 106.0, rotY: 0, scale: 1.0 },
    { x: -19.0, y: 3.735, z: 106.0, rotY: 0, scale: 1.0 },
    { x: -13.6, y: 3.735, z: 106.0, rotY: 0, scale: 1.0 },
    // Smart Access Gate & Face-Vending Lobby Ceiling Panels (x = -8.5)
    { x: -8.5, y: 3.735, z: 102.6, rotY: Math.PI / 2, scale: 1.0 },
    { x: -8.5, y: 3.735, z: 106.0, rotY: Math.PI / 2, scale: 1.0 },
    { x: -8.5, y: 3.735, z: 109.4, rotY: Math.PI / 2, scale: 1.0 }
  ]);
  buildInstancedLightFixtures(
    zoneGroups.dorm1_interior,
    'heritage_wall_lantern.glb',
    [
      // Room 101 Washbasin Vanity Mirror Warm Sconce
      { x: -28.2, y: 2.38, z: 93.45, rotY: 0, scale: 0.72 },
      // Dorm 1 Corridor End & Water-Dispenser Warm Wall Sconces
      { x: -38.85, y: 2.35, z: 106.0, rotY: Math.PI / 2, scale: 0.78 },
      { x: -16.8, y: 2.38, z: 103.65, rotY: 0, scale: 0.74 }
    ],
    { localZOffset: 0.21 }
  );
  // Dorm 1 Exterior East Entrance Twin Brass Porch Lanterns
  outdoorWallLanterns.push(
    { x: -4.86, y: 2.85, z: 103.8, rotY: Math.PI / 2, scale: 0.95 },
    { x: -4.86, y: 2.85, z: 108.2, rotY: Math.PI / 2, scale: 0.95 }
  );
  addVirtualLight(0xffdfa0, 1.2, 16, -3.8, 3.0, 106.0, 'night');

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
    { num: '110', x: -14.5, side: 'S', tag: '考研自习寝', msg: '110寝室学长们去山西大学四层图书馆 2楼/4楼打印历年真题啦！' }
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
      label: `敲门 · ${nd.num}`,
      maxDist: 3.6
    });
  });

  // Smart Hot/Warm Water Dispenser in Dorm 1 Corridor (x = -16.8, z = 104.0, facing +Z South!)
  const dormWaterDispenser = new THREE.Group();
  dormWaterDispenser.position.set(-16.8, 0, 104.02);
  attachGlbToGroup(dormWaterDispenser, 'water_dispenser.glb', {
    rotationY: -Math.PI / 2,
    hitBox: [0.75, 1.55, 0.65]
  });
  scene.add(dormWaterDispenser);
  addCollider(-17.2, -16.4, 103.65, 104.38, 0, 1.55);
  interactables.push({
    id: 'waterDispenser',
    mesh: dormWaterDispenser,
    locationName: '1栋公寓走廊饮水站',
    label: '饮水机',
    maxDist: 3.8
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
      label: '自助售货机',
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

  // Upgraded 3D Smart Champagne-Titanium & OLED Speed-Gate Turnstiles (smart_turnstile_gate.glb)!
  addBox(0.22, 1.18, 3.0, mats.glass, -6.3, 0.59, 102.2, scene, true);
  addBox(0.22, 1.18, 3.0, mats.glass, -6.3, 0.59, 109.8, scene, true);

  const dormSmartGateA = new THREE.Group();
  dormSmartGateA.position.set(-6.3, 0, 105.0);
  attachGlbToGroup(dormSmartGateA, 'smart_turnstile_gate.glb', {
    rotationY: Math.PI, // Faces West (-X) toward incoming Dorm 1 residents!
    hitBox: [1.6, 1.5, 1.3]
  });
  scene.add(dormSmartGateA);

  const dormSmartGateB = new THREE.Group();
  dormSmartGateB.position.set(-6.3, 0, 107.0);
  attachGlbToGroup(dormSmartGateB, 'smart_turnstile_gate.glb', {
    rotationY: Math.PI,
    hitBox: [1.6, 1.5, 1.3]
  });
  scene.add(dormSmartGateB);

  const gateLedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const gateLed = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.22), gateLedMat);
  gateLed.position.set(-6.85, 1.06, 105.52);
  scene.add(gateLed);

  const gateFlapPivot = new THREE.Group();
  gateFlapPivot.position.set(-6.3, 0.62, 104.58);
  const gateFlapMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.72, 2.84),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 })
  );
  gateFlapMesh.position.set(0, 0, 1.42);
  gateFlapPivot.add(gateFlapMesh);
  scene.add(gateFlapPivot);
  const gateCollider = addCollider(-6.55, -6.05, 104.3, 107.7, 0, 2.2);

  [dormSmartGateA, dormSmartGateB, gateFlapMesh, sensorSign, sensorPad].forEach((m) => {
    interactables.push({
      id: 'gateReader',
      mesh: m,
      label: '通过门禁',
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
      label: '推门出楼',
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

    // Warm Heritage Brass Porch Lantern above every Dorm 2..12 Arched Entrance Portico!
    outdoorWallLanterns.push({
      x: faceX,
      y: 3.72,
      z: d.z,
      rotY: d.x < 0 ? Math.PI / 2 : -Math.PI / 2,
      scale: 0.92
    });
  });

  // ==================== 5. VEHICLE PARKING AREA (CURVED BARREL-VAULT CANOPY & SLEEK SCOOTERS) ====================
  addBox(6.5, 0.08, 8.5, mats.curb, 9.5, 0.04, 102);
  // Weatherproof LED Canopy Tube Lights under the Glass Barrel-Vault Vehicle Shed!
  outdoorCeilingGrilles.push(
    { x: 9.5, y: 2.48, z: 99.8, rotY: Math.PI / 2, scale: 0.95 },
    { x: 9.5, y: 2.48, z: 104.2, rotY: Math.PI / 2, scale: 0.95 }
  );
  addVirtualLight(0xfff5d6, 1.1, 15, 9.5, 2.4, 102.0);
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
    addCollider(9.5 + px - 0.12, 9.5 + px + 0.12, 102 + pz - 0.12, 102 + pz + 0.12, 0, 2.62);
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

  // ==================== MULTI-VEHICLE FLEETS: E-SCOOTERS, BICYCLES, KICK SCOOTERS & WINTER SLEDS! ====================
  const VEHICLE_CATALOG = {
    scooter: {
      model: 'campus_scooter.glb',
      scale: 1.12,
      hitBox: [1.55, 1.25, 0.72],
      icon: '🛵',
      name: '共享小电驴',
      desc: '坐姿骑行 · 极速省力',
      rideClip: 'RideScooter',
      speedNormal: 11.8,
      speedBoost: 14.6,
      meshY: 0.05,
      avatarYOffset: 0.06,
      avatarForwardOffset: -0.05,
      bankFactor: 0.18
    },
    bicycle: {
      model: 'campus_bicycle.glb',
      scale: 1.05,
      hitBox: [1.78, 1.08, 0.66],
      icon: '🚲',
      name: '校园通勤自行车',
      desc: '俯身扶把 · 双腿真实踩踏骑行',
      rideClip: 'RideBike',
      speedNormal: 8.8,
      speedBoost: 12.2,
      meshY: 0.02,
      avatarYOffset: 0.04,
      avatarForwardOffset: -0.08,
      bankFactor: 0.24
    },
    kick_scooter: {
      model: 'kick_scooter.glb',
      scale: 1.08,
      hitBox: [1.15, 1.05, 0.56],
      icon: '🛴',
      name: '铝合金滑板车',
      desc: '单脚踏板 · 右腿蹬雪灵巧滑行',
      rideClip: 'RideKick',
      speedNormal: 7.4,
      speedBoost: 10.4,
      meshY: 0.02,
      avatarYOffset: 0.08,
      avatarForwardOffset: -0.06,
      bankFactor: 0.20
    },
    sled: {
      model: 'winter_sled.glb',
      scale: 1.12,
      hitBox: [1.42, 0.62, 0.68],
      icon: '🛷',
      name: '冬日实木弯橇雪橇',
      desc: '低姿坐滑 · 雪地漂移畅滑',
      rideClip: 'RideSled',
      speedNormal: 9.2,
      speedBoost: 13.2,
      meshY: 0.02,
      avatarYOffset: 0.01,
      avatarForwardOffset: -0.08,
      bankFactor: 0.28
    }
  };

  const campusScooters = [];
  const vehiclePlacements = [
    // Dorm 1 Parking Canopy (all 4 vehicle types right outside Dorm 1!)
    { type: 'scooter', x: 9.4, z: 98.8, rotY: 0 },
    { type: 'bicycle', x: 9.4, z: 100.8, rotY: 0 },
    { type: 'kick_scooter', x: 9.4, z: 102.7, rotY: 0 },
    { type: 'sled', x: 9.4, z: 104.6, rotY: 0 },
    // Canteen & Convenience Store Crossroads Hub
    { type: 'bicycle', x: 7.2, z: 8.6, rotY: -Math.PI / 2 },
    { type: 'kick_scooter', x: 7.2, z: 10.4, rotY: -Math.PI / 2 },
    { type: 'sled', x: -6.8, z: 9.8, rotY: 0 },
    // Science Building & 4-Story SXU Library Forecourt Hubs
    { type: 'bicycle', x: 123.6, z: -49.5, rotY: Math.PI / 2 },
    { type: 'sled', x: 123.6, z: -51.6, rotY: Math.PI / 2 },
    { type: 'scooter', x: 123.6, z: -118.5, rotY: Math.PI / 2 },
    { type: 'kick_scooter', x: 123.6, z: -120.4, rotY: Math.PI / 2 }
  ];

  vehiclePlacements.forEach((vp, i) => {
    const spec = VEHICLE_CATALOG[vp.type];
    const vGroup = new THREE.Group();
    vGroup.position.set(vp.x, spec.meshY, vp.z);
    vGroup.rotation.y = vp.rotY;
    attachGlbToGroup(vGroup, spec.model, {
      scale: spec.scale,
      hitBox: spec.hitBox,
      isExterior: true
    });
    scene.add(vGroup);
    // Rotation-aware footprint: a bike parked sideways needs a long Z collider, not a long X one.
    const halfLen = (spec.hitBox[0] * spec.scale) / 2;
    const halfWid = (spec.hitBox[2] * spec.scale) / 2;
    const cosV = Math.abs(Math.cos(vp.rotY));
    const sinV = Math.abs(Math.sin(vp.rotY));
    const ex = halfLen * cosV + halfWid * sinV;
    const ez = halfLen * sinV + halfWid * cosV;
    const scCollider = addCollider(vp.x - ex, vp.x + ex, vp.z - ez, vp.z + ez, 0, spec.hitBox[1] * spec.scale);
    const vehicleRec = {
      index: i + 1,
      vehicleType: vp.type,
      icon: spec.icon,
      name: spec.name,
      rideClip: spec.rideClip,
      speedNormal: spec.speedNormal,
      speedBoost: spec.speedBoost,
      hitBox: spec.hitBox,
      scale: spec.scale,
      meshY: spec.meshY,
      avatarYOffset: spec.avatarYOffset,
      avatarForwardOffset: spec.avatarForwardOffset,
      bankFactor: spec.bankFactor,
      mesh: vGroup,
      collider: scCollider
    };
    campusScooters.push(vehicleRec);
    interactables.push({
      id: 'vehicle',
      mesh: vGroup,
      scooterData: vehicleRec,
      label: `${spec.name} (F)`,
      maxDist: 4.2
    });
  });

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

  // Warm interior canteen lighting: 3D Bistro Dome Pendants over every Dining Table & Food Stall + High-Bay Ceiling Panels!
  [[-16, -6], [-16, 2], [-25, -6], [-25, 2]].forEach(([lx, lz]) => {
    addVirtualLight(0xfff4d2, 1.15, 20, lx, 5.8, lz);
  });
  addVirtualLight(0xffecc4, 1.15, 18, -28.8, 3.3, -3.0);

  // Architectural wood soffit beam above the 6 food service stalls so stall pendant lamps mount cleanly at y = 4.04!
  addBox(1.55, 0.22, 20.6, mats.woodDark, -29.6, 4.15, -3.0);
  buildInstancedLightFixtures(zoneGroups.canteen_interior, 'bistro_pendant_lamp.glb', [
    // 8 Suspended Bistro Dome Pendants over Seated Dining Tables, Standing High-Tops & Central Aisle (ceiling y = 7.40)
    { x: -16.5, y: 7.40 - 1.11, z: -8.5, scale: 1.25 },
    { x: -16.5, y: 7.40 - 1.11, z: -2.5, scale: 1.25 },
    { x: -16.5, y: 7.40 - 1.11, z: 3.0, scale: 1.25 },
    { x: -22.5, y: 7.40 - 1.11, z: -8.5, scale: 1.25 },
    { x: -22.5, y: 7.40 - 1.11, z: -2.5, scale: 1.25 },
    { x: -22.5, y: 7.40 - 1.11, z: 3.5, scale: 1.25 },
    { x: -12.8, y: 7.40 - 1.11, z: -6.2, scale: 1.18 },
    { x: -12.8, y: 7.40 - 1.11, z: 2.4, scale: 1.18 },
    // 6 Warm Food-Window Pendant Lamps suspended from the counter soffit (y = 4.04) directly over each dish tray!
    { x: -29.35, y: 4.04 - 0.89, z: -10.5, scale: 1.0 },
    { x: -29.35, y: 4.04 - 0.89, z: -7.5, scale: 1.0 },
    { x: -29.35, y: 4.04 - 0.89, z: -4.5, scale: 1.0 },
    { x: -29.35, y: 4.04 - 0.89, z: -1.5, scale: 1.0 },
    { x: -29.35, y: 4.04 - 0.89, z: 1.5, scale: 1.0 },
    { x: -29.35, y: 4.04 - 0.89, z: 4.5, scale: 1.0 }
  ]);
  buildInstancedLightFixtures(zoneGroups.canteen_interior, 'ceiling_grille_light.glb', [
    { x: -15.0, y: 7.31, z: -5.8, rotY: 0, scale: 1.22 },
    { x: -15.0, y: 7.31, z: 0.4, rotY: 0, scale: 1.22 },
    { x: -24.5, y: 7.31, z: -5.8, rotY: 0, scale: 1.22 },
    { x: -24.5, y: 7.31, z: 0.4, rotY: 0, scale: 1.22 }
  ]);
  buildInstancedLightFixtures(
    zoneGroups.canteen_interior,
    'heritage_wall_lantern.glb',
    [
      { x: -19.5, y: 2.85, z: -13.82, rotY: 0, scale: 0.88 },
      { x: -19.5, y: 2.85, z: 7.82, rotY: Math.PI, scale: 0.88 }
    ],
    { localZOffset: 0.21 }
  );
  // Canteen Exterior East Entrance Twin Brass Lanterns
  outdoorWallLanterns.push(
    { x: -9.84, y: 3.12, z: -4.6, rotY: Math.PI / 2, scale: 0.96 },
    { x: -9.84, y: 3.12, z: 0.6, rotY: Math.PI / 2, scale: 0.96 }
  );
  addVirtualLight(0xffdfa0, 1.15, 16, -8.5, 3.2, -2.0, 'night');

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
      label: `${win.dish} · ¥${win.price.toFixed(1)}`,
      maxDist: 4.8
    });
    interactables.push({
      id: 'canteenWindow',
      mesh: tray,
      windowData: win,
      label: `${win.dish} · ¥${win.price.toFixed(1)}`,
      maxDist: 4.2
    });
    interactables.push({
      id: 'canteenPOS',
      mesh: posTerminal,
      windowData: win,
      label: '刷卡买单',
      maxDist: 4.0
    });
    interactables.push({
      id: 'canteenPOS',
      mesh: posScreen,
      windowData: win,
      label: '刷卡买单',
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

  // High-Freedom Standing Bistro Tables & Queuing/Chatting Standing Canteen Diners!
  [[-12.8, -6.2], [-12.8, 2.4]].forEach(([bx, bz], bIdx) => {
    const bTop = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.05, 14), mats.woodLight);
    bTop.position.set(bx, 1.04, bz);
    const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.02, 10), mats.metal);
    bPole.position.set(bx, 0.51, bz);
    const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.03, 12), mats.metal);
    bBase.position.set(bx, 0.015, bz);
    scene.add(bTop, bPole, bBase);
    addCollider(bx - 0.55, bx + 0.55, bz - 0.55, bz + 0.55, 0, 1.1);

    const standerA = createPersonMesh({ variant: bIdx * 3 + 7, isSeated: false });
    standerA.position.set(bx - 0.72, 0, bz - 0.15);
    standerA.rotation.y = Math.PI / 2;
    standerA.userData.playAnim?.('Phone', 0, 1.0);
    scene.add(standerA);

    const standerB = createPersonMesh({ variant: bIdx * 3 + 9, isSeated: false });
    standerB.position.set(bx + 0.72, 0, bz + 0.15);
    standerB.rotation.y = -Math.PI / 2;
    standerB.userData.playAnim?.('Talk', 0, 0.95);
    scene.add(standerB);
  });

  // Standing students queuing & browsing food windows along x = -28.0!
  [
    { x: -28.0, z: -7.4, rotY: -Math.PI / 2, model: 'summer_shirt_male.glb', anim: 'Idle' },
    { x: -27.8, z: -1.4, rotY: -Math.PI / 2 + 0.18, model: 'autumn_cardigan_female.glb', anim: 'Phone' },
    { x: -28.1, z: 4.3, rotY: -Math.PI / 2 - 0.15, model: 'winter_parka_male.glb', anim: 'Talk' }
  ].forEach((sq) => {
    const qPerson = createPersonMesh({ model: sq.model, isSeated: false });
    qPerson.position.set(sq.x, 0, sq.z);
    qPerson.rotation.y = sq.rotY;
    qPerson.userData.playAnim?.(sq.anim, 0, 1.0);
    scene.add(qPerson);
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
  // Matching north-bank parapets (same bridge openings) so the player cannot walk onto the river surface.
  addBox(26.5, 0.72, 0.7, mats.stone, 21.25, 0.36, -25.4, scene, true);
  addBox(37.0, 0.72, 0.7, mats.stone, 60.0, 0.36, -25.4, scene, true);
  addBox(28.5, 0.72, 0.7, mats.stone, 99.75, 0.36, -25.4, scene, true);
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
  // Warm lantern glow pools for the red winter bridge lanterns at dusk & night!
  [[38, -12.2], [38, -25.8], [82, -12.2], [82, -25.8]].forEach(([bx, bz]) => {
    addVirtualLight(0xff8c66, 1.05, 14, bx, 2.2, bz, 'night');
  });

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
  outdoorWallLanterns.push(
    { x: 55.2, y: 3.35, z: -36.8, rotY: 0, scale: 0.98 },
    { x: 64.8, y: 3.35, z: -36.8, rotY: 0, scale: 0.98 }
  );

  [libraryGroup, libSign].forEach((m) => {
    interactables.push({
      id: 'libraryStudy',
      mesh: m,
      label: '进入图书馆',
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
  outdoorWallLanterns.push(
    { x: 11.8, y: 2.95, z: 8.65, rotY: Math.PI, scale: 0.90 },
    { x: 17.2, y: 2.95, z: 8.65, rotY: Math.PI, scale: 0.90 }
  );

  [kioskGroup, kioskSign].forEach((m) => {
    interactables.push({
      id: 'campusKiosk',
      mesh: m,
      label: '校园便利店',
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
  outdoorWallLanterns.push({ x: 127.0, y: 2.58, z: 7.68, rotY: Math.PI, scale: 0.85 });
  addVirtualLight(0xffe8b0, 1.05, 14, 127.0, 2.8, 7.0, 'night');

  // 4) 计算机与信息技术学院 (North side of the ┏ inverted-L horizontal road z = -163, facade facing South +Z
  //    toward the horizontal road & Library north side; standing on x = 130 facing Library puts it on your left!)
  //    Blender-modeled cs_college_building.glb with rotationY = 0 around world origin (160.0, 0, -178.0):
  //    Model space -> world: X = 160.0 + bx, Z = -178.0 - by.
  addBox(46.8, 0.045, 13.2, mats.road, 160.4, 0.007, -174.6); // Forecourt & sidewalk plaza North of horizontal road
  const csCollegeGroup = new THREE.Group();
  csCollegeGroup.position.set(165.0, 0, -178.0);
  attachGlbToGroup(csCollegeGroup, 'cs_college_building.glb', {
    rotationY: 0,
    offset: [-5.0, 0, 0],
    hitBox: [54.0, 22.0, 32.0],
    isExterior: true,
    onReady: (root) => {
      // Window & lobby glow follows the day/night lamp cycle (soft by day, bright at night)
      const seen = new Set();
      root.traverse((c) => {
        if (!c.isMesh) return;
        const mats = Array.isArray(c.material) ? c.material : [c.material];
        mats.forEach((m) => {
          if (m && /CSWinLit|CSLobbyLit/.test(m.name || '') && !seen.has(m)) {
            seen.add(m);
            outdoorEmissiveMats.push(m);
          }
        });
      });
    }
  });
  scene.add(csCollegeGroup);

  addCollider(139.0, 154.0, -193.0, -178.0, 0, 19.9); // West main wing (floors 1-5)
  addCollider(154.0, 176.0, -193.0, -181.0, 0, 4.6); // Recessed lobby block behind glass curtain wall
  addCollider(154.0, 176.0, -193.0, -178.0, 4.6, 19.9); // Upper floors overhanging the lobby
  addCollider(176.0, 182.0, -193.0, -176.0, 0, 21.2); // East projecting corner tower
  addCollider(138.75, 151.25, -178.0, -170.75, 0, 8.2); // West projecting 2-story stone annex
  [159.0, 165.0, 171.0].forEach((cx) => addCollider(cx - 0.3, cx + 0.3, -178.8, -178.2, 0, 4.6));

  // Facade lettering on the dark fascia band: emblem + 计算机与信息技术学院 + English subtitle
  {
    const cv = document.createElement('canvas');
    cv.width = 2048;
    cv.height = 80;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    const emX = 470;
    const emY = 40;
    g.strokeStyle = 'rgba(244, 247, 250, 0.92)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(emX, emY, 27, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(emX, emY, 19, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = 'rgba(244, 247, 250, 0.92)';
    g.font = '600 15px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('SXU', emX, emY + 1);
    g.textAlign = 'left';
    g.font = '600 40px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
    g.fillStyle = '#F4F7FA';
    const cnText = '计 算 机 与 信 息 技 术 学 院';
    g.fillText(cnText, emX + 46, 30);
    const cnW = g.measureText(cnText).width;
    g.font = '500 13px "Helvetica Neue", Arial, sans-serif';
    g.fillStyle = 'rgba(244, 247, 250, 0.78)';
    const enText = 'SCHOOL OF COMPUTER AND INFORMATION TECHNOLOGY';
    const enW = g.measureText(enText).width;
    g.fillText(enText, emX + 46 + Math.max(0, (cnW - enW) / 2), 64);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const letterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(21.0, 0.82),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    letterMesh.position.set(165.0, 5.05, -177.77);
    letterMesh.rotation.y = 0;
    scene.add(letterMesh);
  }

  // Stone bollard spheres along the forecourt facing South onto the horizontal branch of the ┏ road
  const bollardGeo = new THREE.SphereGeometry(0.34, 14, 10);
  [155.0, 160.0, 165.0, 170.0, 175.0].forEach((bx) => {
    const bol = new THREE.Mesh(bollardGeo, mats.stone || mats.metal);
    bol.position.set(bx, 0.36, -169.4);
    bol.castShadow = true;
    scene.add(bol);
    addCollider(bx - 0.35, bx + 0.35, -169.75, -169.05, 0, 0.75);
  });

  addVirtualLight(0xfff1d6, 1.3, 20, 165.0, 4.2, -179.2, 'night');
  interactables.push({
    id: 'csCollege',
    mesh: csCollegeGroup,
    label: '计算机与信息技术学院',
    maxDist: 12.5
  });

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
    text: '综合运动场',
    subtext: '田径跑道 · 足球 · 篮球 · 乒乓 · 羽球',
    width: 5.6,
    height: 1.05,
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
    label: '操场打卡',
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
    new THREE.SphereGeometry(0.26, 14, 14),
    new THREE.MeshLambertMaterial({ color: 0xffffff })
  );
  soccerBall.position.set(52, 0.28, 30);
  soccerBall.castShadow = true;
  scene.add(soccerBall);
  interactables.push({
    id: 'soccerBall',
    mesh: soccerBall,
    label: '踢足球',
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
    text: '篮球场',
    subtext: '东区室外标准半场',
    width: 2.2,
    height: 0.62,
    fontSize: 36
  });
  bballCourtSign.position.set(96.3, 1.55, 13.5);
  scene.add(bballCourtSign);

  const basketball = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 14, 14),
    new THREE.MeshLambertMaterial({ color: 0xea580c })
  );
  basketball.position.set(101.5, 0.16, 19.6);
  basketball.castShadow = true;
  scene.add(basketball);

  [basketball, hoopGroup, bballCourtSign].forEach((m) => {
    interactables.push({
      id: 'sportBasketball',
      mesh: m,
      label: '打篮球',
      maxDist: 7.5
    });
  });

  // 2. 🏓 Table Tennis / Ping-Pong Arena (South-Center Plaza x = 101.5, z = 41.0)
  addBox(11.6, 0.045, 14.5, mats.canteenRoof, 101.5, 0.02, 41.2);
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
    text: '乒乓球区',
    subtext: '东区双球台对打区',
    width: 2.2,
    height: 0.62,
    fontSize: 36
  });
  ppSign.position.set(100.4, 1.45, 35.2);
  scene.add(ppSign);

  [pingPongTableMain, pingPongTableSide, ppSign].forEach((m) => {
    interactables.push({
      id: 'sportPingPong',
      mesh: m,
      label: '打乒乓球',
      maxDist: 6.5
    });
  });

  // 3. 🏸 Regulation Badminton Court (East Plaza x = 115.8, z = 30.5, 6.1m x 13.4m)
  const bmGreenMat = new THREE.MeshLambertMaterial({ color: 0x059669 });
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
    text: '羽毛球场',
    subtext: '东区标准单打场地',
    width: 2.2,
    height: 0.62,
    fontSize: 36
  });
  bmSign.position.set(115.8, 1.48, 22.0);
  scene.add(bmSign);

  [badmintonNetGroup, bmSign].forEach((m) => {
    interactables.push({
      id: 'sportBadminton',
      mesh: m,
      label: '打羽毛球',
      maxDist: 7.5
    });
  });

  // 8 High-Mast Quad-LED Stadium Floodlight Towers (stadium_floodlight.glb) illuminating Soccer/Track & East Ball Courts!
  const courtFloodLights = [];
  const floodTowerSpecs = [
    // 400m Track & Soccer Pitch 4-Corner Stadium Masts (outside track lanes x:28.5..87.5, z:14.8..43.8!)
    { x: 24.2, y: 0, z: 11.4, rotY: Math.PI * 0.25 },
    { x: 91.2, y: 0, z: 11.4, rotY: -Math.PI * 0.25 },
    { x: 24.2, y: 0, z: 49.6, rotY: Math.PI * 0.75 },
    { x: 91.2, y: 0, z: 49.6, rotY: -Math.PI * 0.75 },
    // East Basketball, Ping-Pong & Badminton Plaza 4-Corner Masts
    { x: 95.0, y: 0, z: 11.8, rotY: Math.PI * 0.22 },
    { x: 121.8, y: 0, z: 11.8, rotY: -Math.PI * 0.25 },
    { x: 95.0, y: 0, z: 49.4, rotY: Math.PI * 0.78 },
    { x: 121.8, y: 0, z: 49.4, rotY: -Math.PI * 0.75 }
  ];
  buildInstancedLightFixtures(zoneGroups.outdoor, 'stadium_floodlight.glb', floodTowerSpecs, {
    outdoorEmissiveBucket: outdoorEmissiveMats
  });
  floodTowerSpecs.forEach((ft) => {
    addCollider(ft.x - 0.32, ft.x + 0.32, ft.z - 0.32, ft.z + 0.32, 0, 6.5);
    addVirtualLight(0xfff7dc, 2.2, 38, ft.x, 6.1, ft.z, 'flood');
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
  interactables.push({ id: 'construction', mesh: constructSign, label: '前方施工，请左转', maxDist: 6.0 });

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
  // Science Building Roman Portico Exterior Wall Lanterns & Soffit Ceiling Lamp!
  outdoorWallLanterns.push(
    { x: 142.02, y: 3.35, z: -47.2, rotY: -Math.PI / 2, scale: 0.98 },
    { x: 142.02, y: 3.35, z: -41.0, rotY: -Math.PI / 2, scale: 0.98 }
  );
  outdoorCeilingGrilles.push({ x: 140.8, y: 8.08, z: -44.1, rotY: Math.PI / 2, scale: 1.05 });
  addVirtualLight(0xfff4d2, 1.2, 18, 140.5, 4.8, -44.1);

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
  const matElevDoor = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

  for (let f = 0; f < 5; f++) {
    const baseY = f * FLOOR_H;
    const floorNum = f + 1;

    // Stairwell Landing Slab (x: 142.3..153.0, z: -48.6..-39.0)
    addBox(10.8, 0.28, 9.6, mats.stairFloor, 147.65, baseY - 0.14, -43.8);
    // Full Corridor & Rooms Floor Slab on EVERY floor 1F-5F! (x: 142.3..169.7, z: -82.4..-48.5)
    addBox(27.4, 0.28, 34.0, f === 4 ? mats.woodFloor : mats.stairFloor, 156.0, baseY - 0.14, -65.5);

    // Lighting for Stairwell, Elevator Lobby & Corridor on EVERY floor 1F-5F (3D LED Grille Panels + Pooled Virtual Lights!)
    addVirtualLight(0xffffff, 0.95, 20, 148.5, baseY + 3.3, -44.5);
    addVirtualLight(0xf8fafc, 0.92, 20, 146.2, baseY + 3.3, -64.5);

    const sciFloorZone = zoneGroups[`science_${floorNum}F`];
    const sciCeilY = floorNum === 5 ? baseY + 3.98 : baseY + FLOOR_H - 0.28;
    const sciGrilleList = [
      // Elevator Foyer & Stairwell Landing Ceiling Panels
      { x: 145.2, y: sciCeilY - 0.085, z: -43.6, rotY: 0, scale: 0.96 },
      { x: 150.2, y: sciCeilY - 0.085, z: -43.6, rotY: 0, scale: 0.96 },
      // 1F-5F Long Corridor Architectural LED Ceiling Strip Panels (x = 146.2)
      { x: 146.2, y: sciCeilY - 0.085, z: -52.8, rotY: Math.PI / 2, scale: 0.96 },
      { x: 146.2, y: sciCeilY - 0.085, z: -60.8, rotY: Math.PI / 2, scale: 0.96 },
      { x: 146.2, y: sciCeilY - 0.085, z: -68.8, rotY: Math.PI / 2, scale: 0.96 },
      { x: 146.2, y: sciCeilY - 0.085, z: -76.8, rotY: Math.PI / 2, scale: 0.96 }
    ];
    if (floorNum <= 4) {
      // 2x3 Symmetrical Grid of Recessed LED Grille Panels inside 101 Study Hall, 201 Physics Lab, 301 Robotics Lab & 401 AI Server Room!
      [155.2, 163.4].forEach((lx) => {
        [-55.5, -65.5, -75.5].forEach((lz) => {
          sciGrilleList.push({ x: lx, y: sciCeilY - 0.085, z: lz, rotY: 0, scale: 1.08 });
        });
      });
      // Stairwell Switchback Half-Landing Wall Sconce
      buildInstancedLightFixtures(
        sciFloorZone,
        'heritage_wall_lantern.glb',
        [{ x: 164.62, y: baseY + 2.95, z: -43.85, rotY: -Math.PI / 2, scale: 0.78 }],
        { localZOffset: 0.21 }
      );
    }
    buildInstancedLightFixtures(sciFloorZone, 'ceiling_grille_light.glb', sciGrilleList);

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
      label: `电梯 (${floorNum}F)`,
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

      // Invisible safety rail over the 0.7 m open slot between the two flights.
      // Without it the hollow floor resolver has no candidate there and used to drop the player to y=0.
      addCollider(152.8, 159.95, -44.45, -43.25, baseY, baseY + FLOOR_H);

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

      addVirtualLight(0xf8fafc, 1.05, 24, 160, baseY + 3.4, -58);
      addVirtualLight(0xf8fafc, 0.95, 22, 160, baseY + 3.4, -73);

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
          label: '买热咖啡 · ¥3.5',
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
              label: '物理光学实验台',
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
          label: '嵌入式巡线小车',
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
                label: '算力机房',
                maxDist: 4.2
              });
            }
          }
        }
      }
    }
  }

  // ==================== 11. 5F CLASSROOMS: 501 & 502 (FRONT DOOR OPEN -> PODIUM AHEAD -> TURN LEFT FOR SEATS -> BACK DOOR CLOSED -> CENTER PROJECTOR + LEFT/RIGHT CHALKBOARDS!) ====================
  const Y5 = 16.0;
  // Smart Water Dispenser on 5F Classroom Corridor Landing (x = 148.2, z = -49.6) & 1F Study Lobby!
  [0, 16.0].forEach((wy, idx) => {
    const sciWater = new THREE.Group();
    sciWater.position.set(148.4, wy, -49.4);
    attachGlbToGroup(sciWater, 'water_dispenser.glb', {
      rotationY: Math.PI / 2,
      hitBox: [0.75, 1.55, 0.65]
    });
    scene.add(sciWater);
    addCollider(148.0, 148.8, -49.8, -49.0, wy, wy + 1.55);
    interactables.push({
      id: 'waterDispenser',
      mesh: sciWater,
      locationName: `理科楼 ${idx === 0 ? '1F' : '5F'} 直饮水站`,
      label: `饮水机 (${idx === 0 ? '1F' : '5F'})`,
      maxDist: 3.8
    });
  });

  // 5F Corridor Partition Wall at x = 150.0 with TWO Doorways per Classroom:
  //   501 (z in [-65.3, -49.0]): Front Door (OPEN) z in [-52.2, -50.4], Back Door (CLOSED) z in [-64.2, -62.4]
  //   502 (z in [-82.2, -65.7]): Front Door (OPEN) z in [-68.9, -67.1], Back Door (CLOSED) z in [-81.0, -79.2]
  // Solid wall segments along x = 150.0:
  addBox(0.28, 4.0, 1.6, mats.roomWall, 150.0, Y5 + 2.0, -49.6, scene, true);   // [-50.4 .. -48.8]
  addBox(0.28, 4.0, 10.2, mats.roomWall, 150.0, Y5 + 2.0, -57.3, scene, true);  // [-62.4 .. -52.2]
  addBox(0.28, 4.0, 2.9, mats.roomWall, 150.0, Y5 + 2.0, -65.65, scene, true);  // [-67.1 .. -64.2]
  addBox(0.28, 4.0, 10.3, mats.roomWall, 150.0, Y5 + 2.0, -74.05, scene, true); // [-79.2 .. -68.9]
  addBox(0.28, 4.0, 1.6, mats.roomWall, 150.0, Y5 + 2.0, -81.8, scene, true);   // [-82.6 .. -81.0]
  // Door headers above all 4 doorways (y: Y5 + 2.55 .. Y5 + 4.0)
  [-51.3, -63.3, -68.0, -80.1].forEach((dz) => {
    addBox(0.28, 1.45, 1.84, mats.roomWall, 150.0, Y5 + 3.28, dz);
  });

  // Dividing Wall between 501 & 502 (z = -65.5)
  addBox(19.6, 4.0, 0.3, mats.roomWall, 159.8, Y5 + 2.0, -65.5, scene, true);

  const classrooms = [];
  const classroomDoors = [];

  function buildClassroomInterior({ roomId, roomTitle, courseHint, zMin, zMax, frontDoorZ, backDoorZ }) {
    const zCenter = (zMin + zMax) / 2;
    const zTeachWall = zMax - 0.24; // South Front Teaching Wall!

    // Front Door Plaque ("前门 · 常开") & Back Door Plaque ("后门 · 常关")
    const frontSign = createSignMesh({
      text: `${roomTitle} · 前门`,
      subtext: courseHint,
      width: 2.5,
      height: 0.72,
      bgColor: roomId === '501' ? '#1e3a8a' : '#0f766e',
      borderColor: '#fde047',
      fontSize: 38
    });
    frontSign.position.set(149.82, Y5 + 2.85, frontDoorZ);
    frontSign.rotation.y = -Math.PI / 2;
    scene.add(frontSign);

    const backSign = createSignMesh({
      text: `${roomId} 教室 · 后门`,
      subtext: '默认关闭 · 可轻推从后排溜入',
      width: 1.9,
      height: 0.56,
      bgColor: '#334155',
      borderColor: '#94a3b8',
      fontSize: 34
    });
    backSign.position.set(149.82, Y5 + 2.82, backDoorZ);
    backSign.rotation.y = -Math.PI / 2;
    scene.add(backSign);

    // 1) Animated Front Door (Default OPEN = swung 92° neatly against front wall!) & Back Door (Default CLOSED!)
    const frontPivot = new THREE.Group();
    frontPivot.position.set(150.0, Y5, frontDoorZ + 0.88);
    const frontDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.52, 1.76), mats.woodDark);
    frontDoorLeaf.position.set(0, 1.26, -0.88);
    const fWindow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.42), mats.glass);
    fWindow.position.set(0, 1.62, -0.88);
    frontPivot.add(frontDoorLeaf, fWindow);
    frontPivot.rotation.y = -Math.PI * 0.52; // Kept OPEN by default!
    scene.add(frontPivot);
    const frontCollider = addCollider(149.82, 150.18, frontDoorZ - 0.9, frontDoorZ + 0.9, Y5, Y5 + 2.55);
    frontCollider.enabled = false; // Open by default!

    const backPivot = new THREE.Group();
    backPivot.position.set(150.0, Y5, backDoorZ - 0.88);
    const backDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.52, 1.76), mats.woodDark);
    backDoorLeaf.position.set(0, 1.26, 0.88);
    const bWindow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.42), mats.glass);
    bWindow.position.set(0, 1.62, 0.88);
    backPivot.add(backDoorLeaf, bWindow);
    backPivot.rotation.y = 0; // Kept CLOSED by default!
    scene.add(backPivot);
    const backCollider = addCollider(149.82, 150.18, backDoorZ - 0.9, backDoorZ + 0.9, Y5, Y5 + 2.55);
    backCollider.enabled = true; // Closed by default!

    const frontDoorRec = { roomId, kind: 'front', isOpen: true, pivot: frontPivot, openAngle: -Math.PI * 0.52, collider: frontCollider };
    const backDoorRec = { roomId, kind: 'back', isOpen: false, pivot: backPivot, openAngle: Math.PI * 0.52, collider: backCollider };
    classroomDoors.push(frontDoorRec, backDoorRec);

    interactables.push({
      id: 'classroomDoor',
      mesh: frontDoorLeaf,
      doorData: frontDoorRec,
      label: `${roomId} 前门`,
      maxDist: 3.6
    });
    interactables.push({
      id: 'classroomDoor',
      mesh: backDoorLeaf,
      doorData: backDoorRec,
      label: `${roomId} 后门`,
      maxDist: 3.6
    });

    addVirtualLight(0xfffdf5, 1.18, 22, 160, Y5 + 3.6, zCenter - 1.2);
    addVirtualLight(0xfff9e6, 1.05, 18, 160, Y5 + 3.5, zMax - 2.0);
    // 3x2 Grid of Classroom Double-Tube LED Grille Ceiling Lamps + 2 Left/Right Chalkboard Wash Lamps!
    buildInstancedLightFixtures(zoneGroups.science_5F, 'ceiling_grille_light.glb', [
      { x: 154.8, y: Y5 + 3.90, z: zMax - 5.8, rotY: 0, scale: 1.08 },
      { x: 160.0, y: Y5 + 3.90, z: zMax - 5.8, rotY: 0, scale: 1.08 },
      { x: 165.2, y: Y5 + 3.90, z: zMax - 5.8, rotY: 0, scale: 1.08 },
      { x: 154.8, y: Y5 + 3.90, z: zMax - 11.2, rotY: 0, scale: 1.08 },
      { x: 160.0, y: Y5 + 3.90, z: zMax - 11.2, rotY: 0, scale: 1.08 },
      { x: 165.2, y: Y5 + 3.90, z: zMax - 11.2, rotY: 0, scale: 1.08 },
      // Dedicated Chalkboard Ceiling Wash Lamps above Left (155.1) & Right (165.3) Chalkboards (clear of Center Projector 160.2!)
      { x: 155.1, y: Y5 + 3.90, z: zMax - 1.25, rotY: 0, scale: 0.96 },
      { x: 165.3, y: Y5 + 3.90, z: zMax - 1.25, rotY: 0, scale: 0.96 }
    ]);

    // 2) Step in Front Door (facing +X East) -> PODIUM STAGE IS RIGHT AHEAD (进门就是讲台!)
    // Raised podium platform along South Front Wall (x in [153.6, 166.2], z in [zMax - 2.55, zMax - 0.30])
    addBox(12.6, 0.22, 2.25, mats.woodFurniture, 159.9, Y5 + 0.11, zMax - 1.42, scene, true);
    const podiumGroup = new THREE.Group();
    podiumGroup.position.set(155.4, Y5 + 0.22, zMax - 1.75);
    attachGlbToGroup(podiumGroup, 'lecture_podium.glb', {
      scale: 1.18,
      rotationY: Math.PI // Faces North (-Z) toward all student seats!
    });
    scene.add(podiumGroup);
    addCollider(154.6, 156.2, zMax - 2.3, zMax - 1.2, Y5, Y5 + 1.45);

    // 3) Front Teaching Wall (z = zTeachWall): CENTER PROJECTOR SCREEN + CEILING PROJECTOR, FLANKED BY LEFT & RIGHT CHALKBOARDS!
    // Center Motorized Multimedia Video Projector Screen (x = 160.2) + 3D Ceiling Projector Rig!
    addBox(4.15, 2.36, 0.14, mats.metal, 160.2, Y5 + 2.22, zTeachWall);
    const videoCanvas = document.createElement('canvas');
    videoCanvas.width = 640;
    videoCanvas.height = 360;
    const videoTexture = new THREE.CanvasTexture(videoCanvas);
    videoTexture.colorSpace = THREE.SRGBColorSpace;
    const videoSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(3.92, 2.14),
      new THREE.MeshBasicMaterial({ map: videoTexture })
    );
    videoSurface.position.set(160.2, Y5 + 2.22, zTeachWall - 0.09);
    videoSurface.rotation.y = Math.PI; // Faces North (-Z) toward student rows!
    scene.add(videoSurface);

    // Ceiling-mounted 3D Multimedia Projector aimed at Center Screen
    addBox(0.08, 0.52, 0.08, mats.metal, 160.2, Y5 + 3.72, zMax - 3.4);
    addBox(0.46, 0.18, 0.38, mats.snowPure, 160.2, Y5 + 3.40, zMax - 3.4);
    addBox(0.12, 0.12, 0.08, mats.ledCyan, 160.2, Y5 + 3.38, zMax - 3.18);

    // Left & Right Flanking Green Chalkboards (两侧是黑板: Left x = 155.1, Right x = 165.3!)
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 1280;
    boardCanvas.height = 512;
    const boardTexture = new THREE.CanvasTexture(boardCanvas);
    boardTexture.colorSpace = THREE.SRGBColorSpace;

    // Left Chalkboard (Code & Core Lecture Board at x = 155.1) + Right Chalkboard (x = 165.3, UV-split left/right halves of 1280x512!)
    [155.1, 165.3].forEach((bx, sideIdx) => {
      addBox(4.85, 2.40, 0.14, mats.woodDark, bx, Y5 + 2.22, zTeachWall);
      addBox(4.88, 0.08, 0.24, mats.metal, bx, Y5 + 1.02, zTeachWall - 0.08); // Chalk tray
      const bGeo = new THREE.PlaneGeometry(4.62, 2.18);
      // Map Left Chalkboard to left half [0..0.52] and Right Chalkboard to right half [0.48..1.0] of the 1280x512 chalkboard canvas!
      const uvAttr = bGeo.attributes.uv;
      const u0 = sideIdx === 0 ? 0.0 : 0.48;
      const u1 = sideIdx === 0 ? 0.52 : 1.0;
      for (let ui = 0; ui < uvAttr.count; ui++) {
        const u = uvAttr.getX(ui);
        uvAttr.setX(ui, u < 0.5 ? u0 : u1);
      }
      const bSurf = new THREE.Mesh(bGeo, new THREE.MeshBasicMaterial({ map: boardTexture }));
      bSurf.position.set(bx, Y5 + 2.22, zTeachWall - 0.09);
      bSurf.rotation.y = Math.PI; // Faces North (-Z) toward student rows!
      scene.add(bSurf);
    });

    // 4) Turn Left (-Z North) after entering Front Door -> 4 Rows x 4 Cols of Student Seats Facing South (+Z) toward Front Wall!
    const rowZs = [zMax - 4.8, zMax - 7.5, zMax - 10.2, zMax - 12.9];
    const colXs = [154.0, 158.0, 162.0, 166.0];
    const earlyNpcSlots = [];
    const lateNpcSlots = [];
    const playerSeats = [];

    const playerIndices = new Set([1, 5, 6, 9, 10, 14]);
    const lateIndices = new Set([3, 8, 12]);

    let idx = 0;
    rowZs.forEach((rz, rIdx) => {
      colXs.forEach((cx, cIdx) => {
        // Desk sits +0.42m South (+Z) of chair, facing South (+Z) toward Center Projector & Twin Chalkboards!
        const deskBoard = new THREE.Mesh(
          new RoundedBoxGeometry(1.5, 0.06, 0.72, 2, 0.025),
          mats.woodFurniture
        );
        deskBoard.position.set(cx, Y5 + 0.74, rz + 0.42);
        scene.add(deskBoard);
        [-0.62, 0.62].forEach((dxLeg) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.74, 8), mats.metal);
          leg.position.set(cx + dxLeg, Y5 + 0.37, rz + 0.42);
          scene.add(leg);
        });
        addCollider(cx - 0.75, cx + 0.75, rz + 0.06, rz + 0.78, Y5, Y5 + 0.78);

        const cChair = createCurvedChairMesh(0x475569);
        cChair.rotation.y = Math.PI; // Backrest on North (-Z), seat faces South (+Z) toward podium & blackboards!
        cChair.position.set(cx, Y5, rz - 0.22);
        scene.add(cChair);

        if (playerIndices.has(idx)) {
          const cushion = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 })
          );
          cushion.position.set(cx, Y5 + 0.49, rz - 0.22);
          scene.add(cushion);

          const seatInfo = {
            id: 'seat',
            roomId,
            roomTitle,
            row: rIdx + 1,
            col: cIdx + 1,
            mesh: cushion,
            seatPos: new THREE.Vector3(cx, Y5, rz - 0.20),
            deskPos: new THREE.Vector3(cx, Y5 + 0.765, rz + 0.40),
            lookYaw: Math.PI // Facing South (+Z) toward center projector & twin chalkboards!
          };
          playerSeats.push(seatInfo);
          interactables.push({
            id: 'seat',
            mesh: cushion,
            seatData: seatInfo,
            label: `入座听课 (${roomId})`,
            maxDist: 3.5
          });
        } else if (lateIndices.has(idx)) {
          lateNpcSlots.push({ x: cx, y: Y5, z: rz - 0.20, doorZ: frontDoorZ, seatYaw: 0 });
        } else {
          addBox(0.44, 0.04, 0.32, mats.metal, cx, Y5 + 0.78, rz + 0.42);
          earlyNpcSlots.push({ x: cx, y: Y5, z: rz - 0.20, seatYaw: 0 });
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
      doorZ: frontDoorZ,
      frontDoorZ,
      backDoorZ,
      frontDoorRec,
      backDoorRec,
      podiumBounds: { minX: 153.4, maxX: 166.4, minZ: zMax - 2.65, maxZ: zMax - 0.2 },
      boardCanvas,
      boardTexture,
      videoCanvas,
      videoTexture,
      teacherPos: new THREE.Vector3(157.8, Y5 + 0.22, zMax - 1.55),
      teacherFaceYaw: 0, // Facing North (-Z) in Three.js avatar (+Z local = North? Wait: character faces +Z in local space, so rotation.y = Math.PI faces -Z North!)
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
    frontDoorZ: -51.3,
    backDoorZ: -63.3
  });

  buildClassroomInterior({
    roomId: '502',
    roomTitle: '502 教室（Python / 离散数学）',
    courseHint: '早 10:10 Python程序设计 · 午 16:10 离散数学',
    zMin: -82.2,
    zMax: -65.7,
    frontDoorZ: -68.0,
    backDoorZ: -80.1
  });

  // ==================== 11B. 4-STORY SHANXI UNIVERSITY MAIN LIBRARY (沿着理科楼往前走 · 山西大学四层图书馆!) ====================
  const sduLibrary = buildSDUMainLibrary(scene, {
    addBox,
    addCollider,
    addVirtualLight,
    interactables,
    mats,
    textures,
    zoneGroups,
    outdoorEmissiveMats
  });

  // Directional Campus Road Sign outside 理科楼 pointing ahead (-Z) to 山西大学图书馆!
  addBox(0.16, 2.8, 0.16, mats.metal, 136.5, 1.4, -52.0);
  const toLibSign = createSignMesh({
    text: '直行 · 山西大学图书馆 / 计算机学院',
    subtext: '图书馆 1F-4F · 计算机与信息技术学院',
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
    // Dense tree-lined vertical leg of ┏ Avenue (West side x = 121.0, z = -10 .. -164)
    [121.0, -10], [121.0, -20], [121.0, -30], [121.0, -40], [121.0, -50], [121.0, -60], [121.0, -70], [121.0, -80],
    [121.0, -92], [121.0, -104], [121.0, -116], [121.0, -128], [121.0, -140], [121.0, -152], [121.0, -164],
    // Lush grove surrounding 理科楼 (South lawn, East side, and North greenway between 理科楼 & 图书馆!)
    [138.2, -12], [138.2, -22], [138.2, -32], [148.0, -34.2], [160.0, -34.2],
    [174.5, -48], [174.5, -62], [174.5, -76],
    [138.2, -87.5], [138.2, -94.5], [147.0, -88.0], [156.5, -88.0], [166.0, -88.0], [149.0, -95.0], [161.0, -95.0],
    // Two signature trees inside Library Forecourt Planters + greenway along Library North wall + CS College corner/East pines
    [137.4, -136.5], [137.4, -115.5],
    [139.5, -155.0], [153.0, -155.0], [167.0, -155.0], [180.5, -155.0],
    [126.0, -173.5], [133.5, -173.5], [186.5, -173.5], [186.5, -185.0]
  ];
  buildInstancedSnowPines(scene, treeCoords);
  // Solid trunk colliders so the player cannot walk straight through the winter pines.
  treeCoords.forEach(([tx, tz]) => {
    addCollider(tx - 0.24, tx + 0.24, tz - 0.24, tz + 0.24, 0, 5.4);
  });

  // 39 Symmetrical Dual-Side Classical Cast-Iron Swan-Neck Streetlamps (campus_street_lamp.glb) + All Building Porch Lanterns!
  const lampSpecs = [
    // 1) Dormitory North-South Avenue — Both West (x = -5.6) & East (x = +5.6) Sidewalks!
    [-5.6, 99.2, Math.PI / 2],
    [5.6, 109.5, -Math.PI / 2],
    [-5.6, 87.0, Math.PI / 2],
    [5.6, 84.5, -Math.PI / 2],
    [-5.6, 71.0, Math.PI / 2],
    [5.6, 71.0, -Math.PI / 2],
    [-5.6, 55.0, Math.PI / 2],
    [5.6, 55.0, -Math.PI / 2],
    [-5.6, 39.0, Math.PI / 2],
    [5.6, 39.0, -Math.PI / 2],
    [-5.6, 23.0, Math.PI / 2],
    [5.6, 23.0, -Math.PI / 2],
    [-5.6, 6.2, Math.PI / 2],
    [5.6, 6.2, -Math.PI / 2],
    // 2) East-West Main Road — Both North Riverbank (z = -5.6) & South Playground/Kiosk (z = +5.6) Sidewalks!
    [22.0, -5.6, 0],
    [44.0, -5.6, 0],
    [60.0, -5.6, 0],
    [76.0, -5.6, 0],
    [106.0, -5.6, 0],
    [19.5, 5.6, Math.PI],
    [44.0, 5.6, Math.PI],
    [74.0, 5.6, Math.PI],
    [89.0, 5.6, Math.PI],
    [114.2, 5.6, Math.PI],
    // 3) North Riverbank Promenade & Twin Arch Bridge Approaches (z = -33.2)
    [34.0, -33.2, 0],
    [51.5, -33.2, 0],
    [68.5, -33.2, 0],
    [86.0, -33.2, 0],
    // 4) Science Building & 4-Story SXU Library Grand Avenue — Both West (x = 124.5) & East (x = 135.5) Sidewalks!
    [124.5, -15.0, Math.PI / 2],
    [124.5, -35.0, Math.PI / 2],
    [124.5, -61.0, Math.PI / 2],
    [124.5, -86.0, Math.PI / 2],
    [124.5, -108.0, Math.PI / 2],
    [124.5, -134.0, Math.PI / 2],
    [135.5, -16.0, -Math.PI / 2],
    [135.5, -35.0, -Math.PI / 2],
    [135.5, -62.0, -Math.PI / 2],
    [135.5, -90.0, -Math.PI / 2],
    [135.5, -112.0, -Math.PI / 2],
    [124.5, -158.0, Math.PI / 2],
    [145.0, -157.5, Math.PI],
    [165.0, -157.5, Math.PI],
    [184.0, -157.5, Math.PI],
    [134.0, -168.5, 0],
    [152.5, -168.5, 0],
    [178.5, -168.5, 0]
  ];
  // Slim cast-iron post colliders so the player cannot walk through streetlamp poles.
  lampSpecs.forEach(([lx, lz]) => {
    addCollider(lx - 0.16, lx + 0.16, lz - 0.16, lz + 0.16, 0, 6.4);
  });
  const streetLamps = [];
  buildInstancedLightFixtures(
    zoneGroups.outdoor,
    'campus_street_lamp.glb',
    lampSpecs.map(([lx, lz, rotY]) => ({ x: lx, y: 0, z: lz, rotY })),
    { localZOffset: 0.53, outdoorEmissiveBucket: outdoorEmissiveMats }
  );
  buildInstancedLightFixtures(zoneGroups.outdoor, 'heritage_wall_lantern.glb', outdoorWallLanterns, {
    localZOffset: 0.21,
    outdoorEmissiveBucket: outdoorEmissiveMats
  });
  buildInstancedLightFixtures(zoneGroups.outdoor, 'ceiling_grille_light.glb', outdoorCeilingGrilles);

  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 64;
  haloCanvas.height = 64;
  const hctx = haloCanvas.getContext('2d');
  const hgrad = hctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  hgrad.addColorStop(0, 'rgba(229, 169, 92, 0.92)');
  hgrad.addColorStop(0.42, 'rgba(229, 169, 92, 0.32)');
  hgrad.addColorStop(1, 'rgba(229, 169, 92, 0)');
  hctx.fillStyle = hgrad;
  hctx.fillRect(0, 0, 64, 64);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const haloSprites = [];

  lampSpecs.forEach(([lx, lz, rotY]) => {
    const sinR = Math.sin(rotY);
    const cosR = Math.cos(rotY);
    const hx = lx + sinR * 1.05;
    const hz = lz + cosR * 1.05;
    addVirtualLight(0xffdfa0, 1.65, 19, hx, 4.10, hz, 'night');
    const spMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffdfa0,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sp = new THREE.Sprite(spMat);
    sp.position.set(hx, 3.92, hz);
    sp.scale.set(2.8, 2.8, 1);
    zoneGroups.outdoor.add(sp);
    haloSprites.push(sp);
  });

  // Update the K=4 nearest PointLight pool with smooth distance-based LOD fade + culled warm halo sprites!
  let halosEnabled = false; // Enabled only in Smooth tier to avoid additive overdraw on mobile low-power tiers
  function setHaloQuality(enabled) {
    halosEnabled = Boolean(enabled);
    if (!halosEnabled) {
      for (let h = 0; h < haloSprites.length; h++) {
        haloSprites[h].visible = false;
      }
    }
  }

  const topCandidates = new Array(LIGHT_POOL_SIZE).fill(null);
  const topScores = new Array(LIGHT_POOL_SIZE).fill(Infinity);
  function updateActiveLights(playerPos, lampPower) {
    const targetOutdoorGlow = 0.48 + lampPower * 1.42;
    for (let m = 0; m < outdoorEmissiveMats.length; m++) {
      outdoorEmissiveMats[m].emissiveIntensity = targetOutdoorGlow;
    }

    const px = playerPos.x;
    const py = playerPos.y + 1.5;
    const pz = playerPos.z;

    if (halosEnabled) {
      const haloOp = THREE.MathUtils.clamp(0.10 + lampPower * 0.62, 0, 0.76);
      for (let h = 0; h < haloSprites.length; h++) {
        const sp = haloSprites[h];
        const dx = sp.position.x - px;
        const dz = sp.position.z - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 <= 45 * 45 && haloOp > 0.12) {
          sp.visible = true;
          sp.material.opacity = haloOp * (1 - THREE.MathUtils.smoothstep(Math.sqrt(d2), 26, 45));
        } else {
          sp.visible = false;
        }
      }
    }

    for (let k = 0; k < LIGHT_POOL_SIZE; k++) {
      topCandidates[k] = null;
      topScores[k] = Infinity;
    }

    for (let i = 0; i < virtualLights.length; i++) {
      const vl = virtualLights[i];
      let effInt = vl.baseIntensity;
      if (vl.mode === 'night') effInt = vl.baseIntensity * lampPower;
      else if (vl.mode === 'flood') effInt = 0.16 + lampPower * vl.baseIntensity;
      if (effInt < 0.06) continue;

      const dy = vl.y - py;
      if (Math.abs(dy) > 7.2) continue;

      const dx = vl.x - px;
      const dz = vl.z - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      const maxR = vl.distance + 12;
      if (d2 > maxR * maxR) continue;

      // Distance-based LOD smooth fade (14m -> 34m)
      const dist = Math.sqrt(d2);
      const lodFade = 1 - THREE.MathUtils.smoothstep(dist, 14, 34);
      effInt *= lodFade;
      if (effInt < 0.04) continue;

      if (d2 < topScores[LIGHT_POOL_SIZE - 1]) {
        let ins = LIGHT_POOL_SIZE - 1;
        while (ins > 0 && d2 < topScores[ins - 1]) {
          topScores[ins] = topScores[ins - 1];
          topCandidates[ins] = topCandidates[ins - 1];
          ins--;
        }
        topScores[ins] = d2;
        topCandidates[ins] = { vl, effInt };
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
    // 4-Story 山西大学图书馆 (1F - 4F + Grand Atrium Staircase)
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
      // Never teleport a player standing in an uncovered stair slot down to y=0; stay on the current level.
      return currentY;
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
  const deskLaptop = createLaptopMesh({ screenTitle: 'SXU-CS Live Coding' });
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
    if (x >= 137.0 && x <= 185.0 && z >= -195.0 && z <= -167.0) return '计算机与信息技术学院';
    if (x >= 143.8 && x <= 178.2 && z >= -152.2 && z <= -99.8) {
      const lf = Math.min(4, Math.max(1, Math.round(y / LIB_FLOOR_H) + 1));
      if (lf === 1 && z < -139.5 && x < 160) return '山西大学图书馆 1F · 瑞幸咖啡';
      return `山西大学图书馆 · ${lf}F`;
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

  // ==================== 14. ZONE-AWARE STATIC GEOMETRY MERGER & O(1) INDOOR OCCLUSION CULLER ====================
  // Collapses ~2,200 static architectural/furniture draw calls into ~35 merged meshes and freezes world matrices!
  function classifyIndoorZone(wx, wy, wz) {
    if (wx > -38.8 && wx < -5.1 && wz > 93.4 && wz < 111.4 && wy < 3.85) return 'dorm1_interior';
    if (wx > -33.7 && wx < -10.3 && wz > -13.7 && wz < 7.7 && wy > 0.04 && wy < 7.55) return 'canteen_interior';
    if (wx > 142.45 && wx < 169.55 && wz > -82.25 && wz < -39.15 && wy < 19.95) {
      const f = Math.min(5, Math.max(1, Math.floor((wy + 0.25) / FLOOR_H) + 1));
      return `science_${f}F`;
    }
    if (wx > 144.45 && wx < 177.55 && wz > -151.55 && wz < -100.45 && wy < 16.65) {
      const f = Math.min(4, Math.max(1, Math.floor((wy + 0.25) / LIB_FLOOR_H) + 1));
      return `library_${f}F`;
    }
    return 'outdoor';
  }

  {
    scene.updateMatrixWorld(true);
    ground.updateMatrixWorld(true);
    ground.matrixAutoUpdate = false;
    ground.matrixWorldAutoUpdate = false;

    const dynamicSet = new Set([
      ground,
      riverMesh,
      snowParticles,
      spaceStage.stage,
      portalGroup,
      booksGroup,
      dormLaptop,
      classroomDeskKit,
      dormDoorPivot,
      gateFlapPivot,
      mainDoorLeftPivot,
      mainDoorRightPivot,
      soccerBall,
      basketball,
      sduLibrary.libGateFlapL,
      sduLibrary.libGateFlapR,
      ...Object.values(zoneGroups)
    ]);

    interactables.forEach((it) => {
      if (it.mesh) dynamicSet.add(it.mesh);
    });
    campusScooters.forEach((sc) => sc.mesh && dynamicSet.add(sc.mesh));
    animatedLabProps.forEach((p) => p.mesh && dynamicSet.add(p.mesh));
    scienceElevatorDoors.forEach((ed) => {
      dynamicSet.add(ed.doorL);
      dynamicSet.add(ed.doorR);
    });
    (sduLibrary.libraryElevatorDoors || []).forEach((ed) => {
      dynamicSet.add(ed.doorL);
      dynamicSet.add(ed.doorR);
    });
    classroomDoors.forEach((cd) => dynamicSet.add(cd.pivot));
    dynamicSet.add(dormThermos);
    streetLamps.forEach((l) => {
      // Keep only the glowing bulb mesh excluded so its night brightness animates; merge the 45 static iron lamp parts!
      l.traverse((c) => {
        if (c.isMesh && c.material === l.userData.bulbMat) dynamicSet.add(c);
      });
    });
    courtFloodLights.forEach((fl) => {
      if (fl.bulbMesh) dynamicSet.add(fl.bulbMesh);
    });

    function hasExcludedAncestor(obj) {
      let cur = obj;
      while (cur && cur !== scene) {
        if (dynamicSet.has(cur) || cur.userData?.__isGlbContainer) return true;
        cur = cur.parent;
      }
      return false;
    }

    const buckets = new Map();
    const toRemove = [];
    const _wPos = new THREE.Vector3();

    scene.traverse((obj) => {
      if (!obj.isMesh || obj.isSkinnedMesh || obj.isInstancedMesh) return;
      if (hasExcludedAncestor(obj)) return;
      if (Array.isArray(obj.material) || !obj.material || !obj.material.isMeshLambertMaterial) return;
      if (obj.material.transparent) return;
      // Exclude any mesh using dynamic LED/sensor materials
      if (obj.material === gateLedMat || obj.material === sensorPadMat) return;
      if (!obj.geometry || !obj.geometry.attributes.position) return;

      let geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
      geo.applyMatrix4(obj.matrixWorld);

      const vCount = geo.attributes.position.count;
      if (!geo.attributes.normal) {
        geo.computeVertexNormals();
      }
      if (!geo.attributes.uv) {
        geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vCount * 2), 2));
      }
      // Strip any extraneous attributes so mergeGeometries attributes match 100%
      for (const attrName of Object.keys(geo.attributes)) {
        if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
          geo.deleteAttribute(attrName);
        }
      }

      geo.computeBoundingBox();
      geo.boundingBox.getCenter(_wPos);
      const zone = classifyIndoorZone(_wPos.x, _wPos.y, _wPos.z);
      const key = `${zone}|${obj.material.uuid}`;
      let b = buckets.get(key);
      if (!b) {
        b = { zone, material: obj.material, geos: [], castShadow: false };
        buckets.set(key, b);
      }
      if (obj.castShadow && zone === 'outdoor') b.castShadow = true;
      b.geos.push(geo);
      toRemove.push(obj);
    });

    for (const m of toRemove) {
      if (m.parent) m.parent.remove(m);
    }

    for (const b of buckets.values()) {
      if (b.geos.length === 0) continue;
      const merged = mergeGeometries(b.geos, false);
      b.geos.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, b.material);
      mesh.castShadow = b.castShadow;
      mesh.receiveShadow = b.zone === 'outdoor' || b.zone === 'dorm1_interior' || b.zone === 'library_1F';
      mesh.matrixAutoUpdate = false;
      mesh.matrixWorldAutoUpdate = false;
      zoneGroups[b.zone].add(mesh);
    }

    // Also place remaining static direct children of scene (indoor signs, glass partitions, interactive seats, blackboards)
    // into their indoor zoneGroup so hiding an unvisited building/floor culls its signs, glass & seats in O(1)!
    const rootProtected = new Set([
      hemiLight,
      dirLight,
      dirLight.target,
      ...pooledLights,
      ground,
      riverMesh,
      snowParticles,
      spaceStage.stage,
      portalGroup,
      classroomDeskKit,
      dormDoorPivot,
      gateFlapPivot,
      mainDoorLeftPivot,
      mainDoorRightPivot,
      soccerBall,
      basketball,
      sduLibrary.libGateFlapL,
      sduLibrary.libGateFlapR,
      ...Object.values(zoneGroups)
    ]);
    campusScooters.forEach((sc) => sc.mesh && rootProtected.add(sc.mesh));
    animatedLabProps.forEach((p) => p.mesh && rootProtected.add(p.mesh));
    scienceElevatorDoors.forEach((ed) => {
      rootProtected.add(ed.doorL);
      rootProtected.add(ed.doorR);
    });
    (sduLibrary.libraryElevatorDoors || []).forEach((ed) => {
      rootProtected.add(ed.doorL);
      rootProtected.add(ed.doorR);
    });
    classroomDoors.forEach((cd) => rootProtected.add(cd.pivot));
    rootProtected.add(dormThermos);

    const directChildren = [...scene.children];
    for (const child of directChildren) {
      if (rootProtected.has(child) || child.isLight || child.isInstancedMesh) continue;
      if (child.userData?.__isGlbContainer) continue;
      // Prune completely empty static wrapper groups left after merging!
      let hasRenderable = false;
      child.traverse((c) => {
        if (c.isMesh || c.isSprite || c.isPoints || c.isLine) hasRenderable = true;
      });
      if (!hasRenderable) {
        scene.remove(child);
        continue;
      }
      child.getWorldPosition(_wPos);
      // Do not move meshes positioned at origin (0,0,0) whose vertices span world coords (e.g. wind ribbons)
      if (_wPos.lengthSq() < 0.01) continue;
      const zName = classifyIndoorZone(_wPos.x, _wPos.y, _wPos.z);
      if (zName !== 'outdoor') {
        zoneGroups[zName].add(child);
      }
    }
  }

  // ==================== FOCUSED FIRST-BATCH 3 CORE ACTIVITIES (3D LANDMARKS) ====================
  // 1) Lakeside Ice Fishing Wooden Pier (x = 60, z = -13.2) + Splash Ring
  const pierGroup = new THREE.Group();
  pierGroup.position.set(60, 0.18, -13.2);
  addBox(3.4, 0.16, 4.2, mats.woodWarm, 0, 0, 0, pierGroup, false);
  [-1.4, 1.4].forEach((pxOff) => {
    [-1.7, 1.7].forEach((pzOff) => {
      addBox(0.18, 0.9, 0.18, mats.woodDark, pxOff, -0.32, pzOff, pierGroup, false);
    });
  });
  const iceHole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.06, 20),
    new THREE.MeshLambertMaterial({ color: 0x1a384c })
  );
  iceHole.position.set(0, -0.06, -2.55);
  pierGroup.add(iceHole);
  const fishingRipple = new THREE.Mesh(
    new THREE.RingGeometry(0.14, 0.22, 20),
    new THREE.MeshBasicMaterial({ color: 0xe5a95c, side: THREE.DoubleSide, transparent: true, opacity: 0 })
  );
  fishingRipple.rotation.x = -Math.PI / 2;
  fishingRipple.position.set(0, -0.01, -2.55);
  pierGroup.add(fishingRipple);
  const fishingBobber = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 12, 12),
    new THREE.MeshLambertMaterial({ color: 0xe5a95c, emissive: 0xe5a95c, emissiveIntensity: 0.35 })
  );
  fishingBobber.position.set(0, 0.02, -2.55);
  pierGroup.add(fishingBobber);
  const pierPost = addBox(0.12, 2.2, 0.12, mats.woodDark, -1.45, 1.1, 1.6, pierGroup, false);
  const pierLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    new THREE.MeshLambertMaterial({ color: 0xffe4b5, emissive: 0xe5a95c, emissiveIntensity: 0.9 })
  );
  pierLantern.position.set(-1.45, 2.25, 1.6);
  pierGroup.add(pierLantern);
  scene.add(pierGroup);
  addVirtualLight(0xe5a95c, 1.2, 14, 58.6, 2.4, -11.6, 'always');
  interactables.push({ id: 'iceFishing', mesh: pierPost, label: '湖畔冰钓', maxDist: 4.5 });

  // 2) Science 1F Glass Ecological Aquarium (x = 152, y = 0, z = -47) with Live Swimming Fish
  const aqGroup = new THREE.Group();
  aqGroup.position.set(152, 0, -47);
  addBox(2.4, 0.85, 0.9, mats.woodDark, 0, 0.425, 0, aqGroup, true);
  const aqGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.05, 0.78),
    new THREE.MeshLambertMaterial({ color: 0x7ab8c8, transparent: true, opacity: 0.35 })
  );
  aqGlass.position.set(0, 1.38, 0);
  aqGroup.add(aqGlass);
  const aquariumFishGroup = new THREE.Group();
  aquariumFishGroup.position.set(0, 1.38, 0);
  aqGroup.add(aquariumFishGroup);
  zoneGroups.science_1F.add(aqGroup);
  interactables.push({ id: 'aquarium', mesh: aqGlass, label: '生态鱼缸 · 投喂', maxDist: 3.8 });

  function addAquariumFish(colorHex = 0xe5a95c) {
    const fMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshLambertMaterial({ color: colorHex })
    );
    fMesh.scale.set(1.85, 0.88, 0.68);
    const idx = aquariumFishGroup.children.length;
    fMesh.userData.phase = idx * 1.37;
    fMesh.userData.baseY = ((idx % 3) - 1) * 0.22;
    fMesh.position.set(((idx % 5) - 2) * 0.36, fMesh.userData.baseY, 0);
    aquariumFishGroup.add(fMesh);
  }

  function animateAquariumFish(elapsed, feedPulse = 0) {
    if (!zoneGroups.science_1F.visible) return;
    const children = aquariumFishGroup.children;
    for (let i = 0; i < children.length; i++) {
      const fm = children[i];
      const ph = fm.userData.phase || 0;
      const spd = feedPulse > 0 ? 2.6 : 0.95;
      const ampX = feedPulse > 0 ? 0.32 : 0.82;
      const x = Math.sin(elapsed * spd + ph) * ampX;
      const dir = Math.cos(elapsed * spd + ph) >= 0 ? 0 : Math.PI;
      fm.position.x = x;
      fm.position.y = THREE.MathUtils.lerp(fm.userData.baseY || 0, 0.28, feedPulse) + Math.sin(elapsed * 2.1 + ph) * 0.04;
      fm.position.z = Math.cos(elapsed * 0.7 + ph) * 0.18;
      fm.rotation.y = dir;
    }
  }

  // 3) 301 Lab Reward: Mini Companion Line-Follower Rover (Summonable Outdoors)
  const companionRover = new THREE.Group();
  const roverChassis = addBox(0.46, 0.14, 0.34, mats.dormTrim, 0, 0.12, 0, companionRover, false);
  roverChassis.castShadow = false;
  const roverTurret = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.10, 12),
    new THREE.MeshLambertMaterial({ color: 0xe5a95c, emissive: 0xe5a95c, emissiveIntensity: 0.75 })
  );
  roverTurret.position.set(0, 0.23, -0.04);
  companionRover.add(roverTurret);
  [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), mats.serverBlack);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(wx, 0.07, wz);
    companionRover.add(wh);
  });
  companionRover.visible = false;
  scene.add(companionRover);

  function updateCompanionRover(dt, playerPos, playerYaw, active) {
    const canShow = active && getIndoorRoofY(playerPos.x, playerPos.z) <= 0 && playerPos.y < 1.2;
    if (!canShow) {
      companionRover.visible = false;
      return;
    }
    if (!companionRover.visible) {
      companionRover.position.set(playerPos.x + 1.1, playerPos.y, playerPos.z + 1.1);
      companionRover.visible = true;
    }
    const targetX = playerPos.x + Math.sin(playerYaw + 0.55) * 1.28;
    const targetZ = playerPos.z + Math.cos(playerYaw + 0.55) * 1.28;
    const dx = targetX - companionRover.position.x;
    const dz = targetZ - companionRover.position.z;
    const step = Math.min(1, dt * 4.8);
    companionRover.position.x += dx * step;
    companionRover.position.z += dz * step;
    companionRover.position.y = playerPos.y;
    if (dx * dx + dz * dz > 0.004) {
      companionRover.rotation.y = Math.atan2(dx, dz);
    }
  }

  // 4) 101 Dorm Corkboard (x = -24.0, y = 1.65, z = 96.2)
  const corkBoard = addBox(1.4, 0.85, 0.06, mats.woodWarm, -24.0, 1.65, 96.2, zoneGroups.dorm1_interior, false);
  interactables.push({ id: 'dormCorkboard', mesh: corkBoard, label: '光影软木板', maxDist: 3.2 });

  // 5) Campus Square DIY Snowman Spot (x = 22, z = 14) with 3 Switchable Winter Styles
  const snowmanGroup = new THREE.Group();
  snowmanGroup.position.set(22, 0, 14);
  const smPad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.14, 16), mats.snowPure);
  smPad.position.y = 0.07;
  const smBase = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), mats.snowPure);
  smBase.position.y = 0.62;
  const smMid = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), mats.snowPure);
  smMid.position.y = 1.48;
  const smHead = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 12), mats.snowPure);
  smHead.position.y = 2.08;
  const smScarf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.14, 14),
    new THREE.MeshLambertMaterial({ color: 0xb93838, emissive: 0x3a1010, emissiveIntensity: 0.25 })
  );
  smScarf.position.y = 1.82;
  const smMortarCap = addBox(0.56, 0.05, 0.56, mats.serverBlack, 0, 2.38, 0, snowmanGroup, false);
  const smGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.10, 10, 10),
    new THREE.MeshLambertMaterial({ color: 0xe5a95c, emissive: 0xe5a95c, emissiveIntensity: 0.95 })
  );
  smGlow.position.set(0.46, 1.54, 0.24);
  snowmanGroup.add(smPad, smBase, smMid, smHead, smScarf, smGlow);
  scene.add(snowmanGroup);

  function setSnowmanStage(stage = 0, styleIdx = 0) {
    smBase.visible = stage >= 1;
    smMid.visible = stage >= 2;
    smHead.visible = stage >= 2;
    smScarf.visible = stage >= 3 && (styleIdx === 0 || styleIdx === 2);
    smMortarCap.visible = stage >= 3 && styleIdx === 1;
    smGlow.visible = stage >= 3;
  }
  setSnowmanStage(0, 0);
  interactables.push({ id: 'snowmanSpot', mesh: smPad, label: '堆雪人', maxDist: 3.8 });

  // Extension Hooks Reserved for Phase 2 (Woodshop / Tree Pruning / Lost & Found omitted from active world to keep Phase 1 zero-clutter)
  const birdhouseNodes = [];
  const lostItemMeshes = {};

  // ==================== CORE TASK 3: STAGGERED 1-FLOOR-PER-FRAME PREWARM STREAMING ====================
  // Pre-warms upper-floor matrices 1 floor per frame when player enters the 35m approach perimeter (`nearLib` / `nearSci`),
  // eliminating single-frame hitching when stepping across the building turnstile!
  const streamedZones = { library: false, science: false };
  const prewarmQueued = { library: false, science: false };
  const prewarmQueue = [];

  function enqueueZonePrewarm(zoneKey) {
    if (prewarmQueued[zoneKey] || streamedZones[zoneKey]) return;
    prewarmQueued[zoneKey] = true;
    const floors = zoneKey === 'library' ? [2, 3, 4] : [2, 3, 4, 5];
    floors.forEach((f, idx) => {
      prewarmQueue.push({
        grp: zoneGroups[`${zoneKey}_${f}F`],
        zoneKey,
        isLast: idx === floors.length - 1
      });
    });
  }

  function stepPrewarmQueue() {
    if (prewarmQueue.length === 0) return;
    const job = prewarmQueue.shift();
    if (job.grp) job.grp.updateMatrixWorld(true);
    if (job.isLast) streamedZones[job.zoneKey] = true;
  }

  function streamZoneAssets(zoneKey) {
    if (streamedZones[zoneKey]) return;
    const floors = zoneKey === 'library' ? [2, 3, 4] : [2, 3, 4, 5];
    floors.forEach((f) => zoneGroups[`${zoneKey}_${f}F`]?.updateMatrixWorld(true));
    streamedZones[zoneKey] = true;
    prewarmQueued[zoneKey] = true;
  }

  function setZoneVisible(zg, vis) {
    if (!zg) return;
    if (zg.visible !== vis) {
      zg.visible = vis;
      zg.matrixWorldAutoUpdate = vis;
      if (vis) zg.updateMatrixWorld(true);
    }
  }

  function updateZoneVisibility(playerPos) {
    const px = playerPos.x;
    const py = playerPos.y;
    const pz = playerPos.z;

    setZoneVisible(zoneGroups.dorm1_interior, px >= -41.0 && px <= -2.0 && pz >= 91.0 && pz <= 113.5);
    setZoneVisible(zoneGroups.canteen_interior, px <= 4.0 && pz >= -19.0 && pz <= 15.0);

    const nearSci = px >= 112.0 && px <= 178.0 && pz >= -94.0 && pz <= -26.0;
    const insideSci = px >= 137.5 && px <= 172.0 && pz >= -84.0 && pz <= -36.5;
    if (nearSci) enqueueZonePrewarm('science');
    if (insideSci && !streamedZones.science) streamZoneAssets('science');
    for (let f = 1; f <= 5; f++) {
      const fy = (f - 1) * FLOOR_H;
      const showFloor = (f === 1 && nearSci) || (insideSci && streamedZones.science && Math.abs(fy - py) <= 5.2);
      setZoneVisible(zoneGroups[`science_${f}F`], showFloor);
    }

    const nearLib = px >= 108.0 && px <= 186.0 && pz >= -162.0 && pz <= -88.0;
    const insideLib = px >= 138.5 && px <= 180.0 && pz >= -153.5 && pz <= -98.5;
    if (nearLib) enqueueZonePrewarm('library');
    if (insideLib && !streamedZones.library) streamZoneAssets('library');
    for (let f = 1; f <= 4; f++) {
      const fy = (f - 1) * LIB_FLOOR_H;
      const showFloor = (f === 1 && nearLib) || (insideLib && streamedZones.library && Math.abs(fy - py) <= 5.5);
      setZoneVisible(zoneGroups[`library_${f}F`], showFloor);
    }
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
    setHaloQuality,
    updateZoneVisibility,
    stepPrewarmQueue,
    streamZoneAssets,
    addAquariumFish,
    animateAquariumFish,
    updateCompanionRover,
    setSnowmanStage,
    refs: {
      fishingBobber,
      fishingRipple,
      birdhouseNodes,
      lostItemMeshes,
      spaceStage,
      portalGroup,
      booksGroup,
      dormLaptop,
      dormThermos,
      classroomDeskKit,
      deskLaptop,
      deskBook,
      classroomDoors,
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
