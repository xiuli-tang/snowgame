import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export { RoundedBoxGeometry };

/**
 * Generate procedural repeating textures (wood grain, collegiate stone/brick, flowing river ripples)
 */
export function createProceduralTextures() {
  // 1. Warm Natural Wood Grain
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 256;
  wCanvas.height = 256;
  const wctx = wCanvas.getContext('2d');
  wctx.fillStyle = '#c89d70';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    wctx.strokeStyle = i % 2 === 0 ? 'rgba(120, 72, 32, 0.16)' : 'rgba(255, 235, 205, 0.14)';
    wctx.lineWidth = 1 + (i % 3);
    wctx.beginPath();
    const y = (i / 48) * 256;
    wctx.moveTo(0, y);
    wctx.bezierCurveTo(85, y + Math.sin(i) * 8, 170, y - Math.cos(i) * 8, 256, y);
    wctx.stroke();
  }
  const woodTex = new THREE.CanvasTexture(wCanvas);
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.repeat.set(4, 4);
  woodTex.colorSpace = THREE.SRGBColorSpace;

  // 2. Collegiate Ashlar Stone / Brick Facade
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 256;
  const bctx = bCanvas.getContext('2d');
  bctx.fillStyle = '#e5ecf4';
  bctx.fillRect(0, 0, 256, 256);
  bctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
  bctx.lineWidth = 2;
  const rowH = 32;
  for (let r = 0; r < 8; r++) {
    const y = r * rowH;
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(256, y);
    bctx.stroke();
    const offset = (r % 2) * 32;
    for (let c = 0; c < 4; c++) {
      const x = (c * 64 + offset) % 256;
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x, y + rowH);
      bctx.stroke();
    }
  }
  const stoneFacadeTex = new THREE.CanvasTexture(bCanvas);
  stoneFacadeTex.wrapS = stoneFacadeTex.wrapT = THREE.RepeatWrapping;
  stoneFacadeTex.repeat.set(6, 5);
  stoneFacadeTex.colorSpace = THREE.SRGBColorSpace;

  // 3. Flowing Winter River Water & Ice Streamlines
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 512;
  rCanvas.height = 256;
  const rctx = rCanvas.getContext('2d');
  const rGrad = rctx.createLinearGradient(0, 0, 0, 256);
  rGrad.addColorStop(0, '#0284c7');
  rGrad.addColorStop(0.5, '#38bdf8');
  rGrad.addColorStop(1, '#0369a1');
  rctx.fillStyle = rGrad;
  rctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 26; i++) {
    rctx.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(186,230,253,0.28)';
    rctx.lineWidth = 1.5 + (i % 3);
    const y = 12 + i * 9.5;
    rctx.beginPath();
    rctx.moveTo(0, y);
    rctx.bezierCurveTo(140, y + 12, 340, y - 12, 512, y);
    rctx.stroke();
  }
  const riverFlowTex = new THREE.CanvasTexture(rCanvas);
  riverFlowTex.wrapS = riverFlowTex.wrapT = THREE.RepeatWrapping;
  riverFlowTex.repeat.set(6, 1);
  riverFlowTex.colorSpace = THREE.SRGBColorSpace;

  return { woodTex, stoneFacadeTex, riverFlowTex };
}

/**
 * Sleek Pill / Capsule Curved Architectural Plaque Sign (No sharp rectangle box!)
 */
export function createSignMesh({
  text,
  subtext = '',
  width = 3.2,
  height = 1.0,
  bgColor = '#1e3a8a',
  textColor = '#ffffff',
  borderColor = '#93c5fd',
  fontSize = 52
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = Math.max(160, Math.round(640 * (height / width)));
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const pad = 10;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;
  const rad = Math.min(h * 0.46, 72);

  // Soft capsule background with subtle gradient
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, bgColor);
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, rad);
  ctx.fill();

  // Flowing double curved accent border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 7;
  ctx.stroke();

  // Decorative flowing wave curve inside bottom of plaque
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pad + rad * 0.6, canvas.height - 24);
  ctx.bezierCurveTo(
    canvas.width * 0.35,
    canvas.height - 38,
    canvas.width * 0.65,
    canvas.height - 10,
    canvas.width - pad - rad * 0.6,
    canvas.height - 24
  );
  ctx.stroke();

  // Typography
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;

  if (subtext) {
    ctx.fillText(text, canvas.width / 2, canvas.height * 0.4);
    ctx.font = `600 ${Math.round(fontSize * 0.48)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(subtext, canvas.width / 2, canvas.height * 0.73);
  } else {
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.08,
    side: THREE.DoubleSide
  });
  // Thin curved-feel double-sided plane backed by a sleek rounded mount
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  return mesh;
}

/**
 * Build a swept Bezier Curved-Eave Pitched Roof (飞檐坡屋顶 + 圆润覆雪层)
 */
export function createCurvedPitchedRoof({
  width = 13.0,
  length = 10.0,
  height = 2.4,
  roofColor = 0x1e3a8a,
  withSnow = true
} = {}) {
  const group = new THREE.Group();
  const halfW = width / 2;

  // Concave sweeping Chinese/Collegiate gable profile using quadratic curves!
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-halfW - 0.45, 0);
  roofShape.quadraticCurveTo(-halfW * 0.45, height * 0.36, 0, height);
  roofShape.quadraticCurveTo(halfW * 0.45, height * 0.36, halfW + 0.45, 0);
  roofShape.lineTo(halfW + 0.25, -0.22);
  roofShape.quadraticCurveTo(0, height * 0.72, -halfW - 0.25, -0.22);
  roofShape.closePath();

  const extrudeSettings = {
    depth: length,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.12,
    bevelThickness: 0.12
  };

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, extrudeSettings);
  // Center X and Z only, keeping roof base at y = 0 so it never sinks through indoor ceilings!
  roofGeo.computeBoundingBox();
  const rBox = roofGeo.boundingBox;
  roofGeo.translate(
    -(rBox.min.x + rBox.max.x) / 2,
    0,
    -(rBox.min.z + rBox.max.z) / 2
  );
  const roofMat = new THREE.MeshStandardMaterial({
    color: roofColor,
    roughness: 0.65,
    metalness: 0.1
  });
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  if (withSnow) {
    const snowGeo = roofGeo.clone();
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.85 });
    const snowCap = new THREE.Mesh(snowGeo, snowMat);
    snowCap.scale.set(1.01, 0.92, 1.01);
    snowCap.position.y = 0.16;
    group.add(snowCap);
  }

  return group;
}

/**
 * Genuine Non-Intersecting Stone Arch Bridge with Carved Lathe Balusters & Red Winter Lanterns!
 */
export function createArchBridgeGroup({ name = '听雪桥' } = {}) {
  const group = new THREE.Group();

  // Span along local X: [-7.3 .. +7.3], extruded along local Z (width 5.0m), rotated Y by PI/2 so span aligns with world Z!
  // Exact deck top parabola: y_top(x) = 0.06 + (1 - (x / 7.3)^2) * 1.38  (0.06 at ends, 1.44 at crown!)
  // Arch opening underneath: x in [-3.4 .. +3.4], peak at y = 0.78 (leaving 0.66m solid stone keystone!)
  const spanHalf = 7.3;
  const bridgeShape = new THREE.Shape();
  bridgeShape.moveTo(-spanHalf, 0.06);
  bridgeShape.quadraticCurveTo(0, 2.82, spanHalf, 0.06);
  bridgeShape.lineTo(spanHalf, -0.28);
  bridgeShape.lineTo(3.4, -0.28);
  bridgeShape.quadraticCurveTo(0, 1.84, -3.4, -0.28);
  bridgeShape.lineTo(-spanHalf, -0.28);
  bridgeShape.closePath();

  const bridgeGeo = new THREE.ExtrudeGeometry(bridgeShape, {
    depth: 5.0,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.06
  });
  // Center X and Z only, keeping y = 0 aligned with ground level!
  bridgeGeo.computeBoundingBox();
  const bBox = bridgeGeo.boundingBox;
  bridgeGeo.translate(
    -(bBox.min.x + bBox.max.x) / 2,
    0,
    -(bBox.min.z + bBox.max.z) / 2
  );

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.9 });

  const archMesh = new THREE.Mesh(bridgeGeo, stoneMat);
  archMesh.rotation.y = Math.PI / 2;
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  group.add(archMesh);

  // Sample exact deck parabola y(z) = 0.08 + (1 - (z / 7.3)^2) * 1.38
  const deckPts = [];
  for (let i = 0; i <= 16; i++) {
    const u = -1 + (i / 16) * 2;
    const pz = u * spanHalf;
    const py = 0.08 + (1 - u * u) * 1.38;
    deckPts.push(new THREE.Vector3(0, py, pz));
  }
  const deckCurve = new THREE.CatmullRomCurve3(deckPts);

  // Flowing Curved Stone Handrails (TubeGeometry) & Carved Lathe Balusters on Left & Right!
  const balusterPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.02),
    new THREE.Vector2(0.07, 0.18),
    new THREE.Vector2(0.13, 0.42),
    new THREE.Vector2(0.06, 0.68),
    new THREE.Vector2(0.11, 0.82),
    new THREE.Vector2(0.0, 0.84)
  ];
  const balusterGeo = new THREE.LatheGeometry(balusterPoints, 12);

  // Red Winter Lantern Lathe Geometry
  const lanternGeo = new THREE.SphereGeometry(0.22, 14, 12);
  lanternGeo.scale(1, 1.25, 1);
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.3 });

  [-2.45, 2.45].forEach((sideX) => {
    const railPts = deckCurve.getPoints(20).map((p) => new THREE.Vector3(sideX, p.y + 0.86, p.z));
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 24, 0.09, 10, false), snowMat);
    railMesh.castShadow = true;
    group.add(railMesh);

    // 9 Carved Balusters along each curved parapet
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const pt = deckCurve.getPoint(t);
      const bal = new THREE.Mesh(balusterGeo, stoneMat);
      bal.position.set(sideX, pt.y, pt.z);
      bal.castShadow = true;
      group.add(bal);

      // Hang festive winter lanterns at both bridge portals!
      if (i === 0 || i === 8) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.55, 10), stoneMat);
        post.position.set(sideX, pt.y + 0.78, pt.z);
        const lantern = new THREE.Mesh(lanternGeo, lanternMat);
        lantern.position.set(sideX, pt.y + 1.52, pt.z);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 10), goldMat);
        cap.position.set(sideX, pt.y + 1.78, pt.z);
        group.add(post, lantern, cap);
      }
    }
  });

  const sign = createSignMesh({
    text: name,
    width: 2.3,
    height: 0.68,
    bgColor: '#1e293b',
    borderColor: '#7dd3fc'
  });
  sign.position.set(-2.5, 1.95, 6.9);
  group.add(sign);

  return group;
}

/**
 * Swan-Neck Curved Campus Streetlamp (CatmullRomCurve3 Tube + Lathe Bell Lantern)
 */
export function createCampusStreetLamp() {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Moulded base via LatheGeometry
  const basePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.26, 0),
    new THREE.Vector2(0.22, 0.25),
    new THREE.Vector2(0.12, 0.65),
    new THREE.Vector2(0.07, 0.9)
  ];
  const base = new THREE.Mesh(new THREE.LatheGeometry(basePts, 12), ironMat);
  base.castShadow = true;
  group.add(base);

  // Flowing curved swan-neck pole
  const poleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.85, 0),
    new THREE.Vector3(0, 3.2, 0),
    new THREE.Vector3(0, 4.35, 0.18),
    new THREE.Vector3(0, 4.75, 0.75),
    new THREE.Vector3(0, 4.48, 1.15)
  ]);
  const pole = new THREE.Mesh(new THREE.TubeGeometry(poleCurve, 22, 0.055, 10, false), ironMat);
  pole.castShadow = true;
  group.add(pole);

  // Bell shade + glowing warm bulb
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 14), ironMat);
  shade.position.set(0, 4.46, 1.15);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), glowMat);
  bulb.position.set(0, 4.32, 1.15);
  group.add(shade, bulb);

  return group;
}

/**
 * 3D Flowing Wind-Snow Ribbons System (Alto / Sky: Children of the Light organic wind trails!)
 */
export function createWindRibbonsSystem(scene) {
  const ribbons = [];
  const zones = [
    { x: 0, y: 4.8, z: 75, dir: new THREE.Vector3(0.15, 0, -1) },
    { x: -3, y: 5.5, z: 42, dir: new THREE.Vector3(-0.1, 0, -1) },
    { x: 18, y: 4.5, z: -4, dir: new THREE.Vector3(1, 0, 0.08) },
    { x: 46, y: 3.8, z: -18, dir: new THREE.Vector3(1, 0, -0.1) },
    { x: 76, y: 4.6, z: -16, dir: new THREE.Vector3(1, 0, 0.12) },
    { x: 62, y: 5.2, z: 22, dir: new THREE.Vector3(1, 0, -0.05) },
    { x: 105, y: 5.0, z: 2, dir: new THREE.Vector3(1, 0, 0.1) },
    { x: 129, y: 5.4, z: -24, dir: new THREE.Vector3(0.08, 0, -1) },
    { x: 132, y: 6.2, z: -56, dir: new THREE.Vector3(-0.1, 0, -1) },
    { x: -16, y: 5.0, z: 4, dir: new THREE.Vector3(0.8, 0, 0.4) }
  ];

  zones.forEach((zInfo, idx) => {
    // Build a graceful sinuous S-wave 3D ribbon tube
    const pts = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const len = 14.0;
      pts.push(
        new THREE.Vector3(
          (t - 0.5) * len * zInfo.dir.x + Math.sin(t * Math.PI * 2.5) * 1.3 * -zInfo.dir.z,
          Math.sin(t * Math.PI * 2) * 0.55,
          (t - 0.5) * len * zInfo.dir.z + Math.sin(t * Math.PI * 2.5) * 1.3 * zInfo.dir.x
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 36, 0.045, 7, false);
    const mat = new THREE.MeshBasicMaterial({
      color: idx % 2 === 0 ? 0xffffff : 0xbae6fd,
      transparent: true,
      opacity: 0.45
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(zInfo.x, zInfo.y, zInfo.z);
    scene.add(mesh);

    ribbons.push({
      mesh,
      mat,
      origin: new THREE.Vector3(zInfo.x, zInfo.y, zInfo.z),
      dir: zInfo.dir.clone().normalize(),
      phase: idx * 0.85,
      speed: 3.6 + (idx % 3) * 0.9
    });
  });

  function update(dt, elapsed) {
    ribbons.forEach((r) => {
      const cycle = ((elapsed * r.speed * 0.12 + r.phase) % 1);
      // Drift forward along wind vector & softly fade in/out at both ends!
      const travel = (cycle - 0.5) * 18.0;
      r.mesh.position.set(
        r.origin.x + r.dir.x * travel,
        r.origin.y + Math.sin(elapsed * 1.5 + r.phase) * 0.35,
        r.origin.z + r.dir.z * travel
      );
      r.mesh.rotation.z = Math.sin(elapsed * 1.2 + r.phase) * 0.06;
      r.mat.opacity = Math.sin(cycle * Math.PI) * 0.52;
    });
  }

  return { update };
}

/**
 * Ergonomic Curved Desk Chair (Tubular curved frame + rounded cushion + curved backrest)
 */
export function createCurvedChairMesh(seatColor = 0x3b82f6) {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 });
  const padMat = new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.65 });

  // Rounded cushioned seat
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.07, 0.46, 3, 0.03), padMat);
  seat.position.y = 0.44;
  group.add(seat);

  // Curved ergonomic backrest using Cylinder segment / curved rounded box
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.32, 0.06, 3, 0.025), padMat);
  back.position.set(0, 0.74, 0.21);
  back.rotation.x = 0.08;
  group.add(back);

  // Sleek tubular cantilever legs
  [-0.19, 0.19].forEach((lx) => {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.02, -0.18),
      new THREE.Vector3(lx, 0.02, 0.2),
      new THREE.Vector3(lx, 0.44, 0.2),
      new THREE.Vector3(lx, 0.74, 0.22)
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 16, 0.022, 8, false), frameMat);
    group.add(tube);
  });

  return group;
}

/**
 * Build an organic sculpted Snow Pine Tree with soft shadows
 */
export function createSnowPineTree(scale = 1) {
  const group = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1d5b40, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.85 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 1.9, 10), trunkMat);
  trunk.position.y = 0.95;
  trunk.castShadow = true;
  group.add(trunk);

  const layers = [
    { y: 2.1, r: 1.6, h: 1.95 },
    { y: 3.25, r: 1.28, h: 1.75 },
    { y: 4.3, r: 0.92, h: 1.5 },
    { y: 5.15, r: 0.55, h: 1.1 }
  ];

  layers.forEach((l, idx) => {
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(l.r, l.h, 12), pineMat);
    foliage.position.y = l.y;
    foliage.rotation.y = idx * 0.4;
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    group.add(foliage);

    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(l.r * 0.93, l.h * 0.46, 12), snowMat);
    snowCap.position.y = l.y + l.h * 0.28;
    snowCap.rotation.y = idx * 0.4;
    group.add(snowCap);
  });

  group.scale.setScalar(scale);
  return group;
}

/**
 * Refined stylized 3D character mesh (smooth capsule limbs, winter coat, scarf, hair styles, shoes & joint pivots)
 */
export function createPersonMesh({
  coatColor = 0x2563eb,
  scarfColor = 0xef4444,
  pantsColor = 0x1e293b,
  hairColor = 0x1f2937,
  hairStyle = 0,
  hasBackpack = true,
  hasGlasses = false,
  isTeacher = false,
  isChef = false,
  isSeated = false
} = {}) {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe2c6, roughness: 0.7 });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });
  const coatMat = new THREE.MeshStandardMaterial({ color: isChef ? 0xf8fafc : coatColor, roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.75 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const bagPocketMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 });

  function makeLeg(xOffset) {
    const pivot = new THREE.Group();
    if (isSeated) {
      pivot.position.set(xOffset, 0.48, 0.02);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 6, 10), pantsMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, 0.0, 0.16);
      pivot.add(thigh);

      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.26, 6, 10), pantsMat);
      calf.position.set(0, -0.2, 0.3);
      pivot.add(calf);

      const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.1, 0.24, 2, 0.03), shoeMat);
      shoe.position.set(0, -0.39, 0.34);
      pivot.add(shoe);
    } else {
      pivot.position.set(xOffset, 0.68, 0);
      const legCyl = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 6, 10), pantsMat);
      legCyl.position.set(0, -0.28, 0);
      legCyl.castShadow = true;
      pivot.add(legCyl);

      const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.11, 0.26, 2, 0.035), shoeMat);
      shoe.position.set(0, -0.59, 0.04);
      const sole = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.035, 0.27, 2, 0.01), soleMat);
      sole.position.set(0, -0.65, 0.04);
      pivot.add(shoe, sole);
    }
    return pivot;
  }

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  group.add(leftLeg, rightLeg);

  const torsoY = isSeated ? 0.84 : 0.99;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.32, 8, 16), coatMat);
  torso.scale.set(1.06, 1, 0.82);
  torso.position.y = torsoY;
  torso.castShadow = true;
  group.add(torso);

  const zipper = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.5, 4, 8), trimMat);
  zipper.position.set(0, torsoY, 0.182);
  group.add(zipper);

  if (!isTeacher && !isChef) {
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.065, 10, 18), scarfMat);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.set(0, torsoY + 0.31, 0.01);
    group.add(scarfRing);

    // Flowing curved scarf tail
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, torsoY + 0.28, 0.18),
      new THREE.Vector3(0.09, torsoY + 0.15, 0.22),
      new THREE.Vector3(0.07, torsoY + 0.02, 0.2)
    ]);
    const scarfTail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.042, 8, false), scarfMat);
    group.add(scarfTail);
  } else if (isTeacher) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 12), trimMat);
    collar.position.y = torsoY + 0.31;
    group.add(collar);
    const tie = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.36, 0.035, 2, 0.01), scarfMat);
    tie.position.set(0, torsoY + 0.08, 0.19);
    group.add(tie);
  }

  const head = new THREE.Group();
  head.position.set(0, torsoY + 0.36, 0);
  group.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205, 18, 16), skinMat);
  skull.scale.set(1.0, 1.04, 0.96);
  skull.position.y = 0.19;
  skull.castShadow = true;
  head.add(skull);

  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
  const earR = earL.clone();
  earL.position.set(-0.2, 0.18, 0);
  earR.position.set(0.2, 0.18, 0);
  head.add(earL, earR);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.075, 0.075].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eye.scale.set(1, 1.25, 0.6);
    eye.position.set(ex, 0.195, 0.186);
    head.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), shineMat);
    shine.position.set(ex + 0.01, 0.208, 0.198);
    head.add(shine);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), blushMat);
    cheek.scale.set(1.2, 0.7, 0.4);
    cheek.position.set(ex * 1.45, 0.15, 0.182);
    head.add(cheek);
  });

  if (isTeacher || hasGlasses) {
    const frameMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 6, 14), frameMat);
    const rimR = rimL.clone();
    rimL.position.set(-0.075, 0.198, 0.195);
    rimR.position.set(0.075, 0.198, 0.195);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.01), frameMat);
    bridge.position.set(0, 0.2, 0.196);
    head.add(rimL, rimR, bridge);
  }

  if (isChef) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.205, 0.12, 14), trimMat);
    band.position.y = 0.34;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), soleMat);
    puff.position.y = 0.47;
    head.add(band, puff);
  } else if (hairStyle === 2 && !isTeacher) {
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.218, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      scarfMat
    );
    beanie.position.y = 0.21;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.032, 8, 18), trimMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.27;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), trimMat);
    pom.position.y = 0.44;
    head.add(beanie, cuff, pom);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCap.position.set(0, 0.21, -0.015);
    head.add(hairCap);

    // Sculpted rounded bangs
    const bangs = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 6, 10), hairMat);
    bangs.rotation.z = Math.PI / 2;
    bangs.position.set(0, 0.31, 0.155);
    head.add(bangs);

    if (hairStyle === 1 && !isTeacher) {
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 6, 10), hairMat);
      tail.position.set(0, 0.2, -0.24);
      tail.rotation.x = 0.45;
      head.add(tail);
    }
  }

  function makeArm(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, torsoY + 0.24, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.36, 6, 10), coatMat);
    sleeve.position.set(0, -0.21, 0);
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), skinMat);
    hand.position.set(0, -0.43, 0);
    pivot.add(hand);

    return pivot;
  }

  const leftArm = makeArm(-0.29);
  const rightArm = makeArm(0.29);
  group.add(leftArm, rightArm);

  if (hasBackpack && !isTeacher && !isChef) {
    const bagGroup = new THREE.Group();
    bagGroup.position.set(0, torsoY + 0.02, -0.22);

    const mainPack = new THREE.Mesh(new RoundedBoxGeometry(0.35, 0.43, 0.17, 3, 0.05), bagMat);
    const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.27, 0.2, 0.06, 2, 0.025), bagPocketMat);
    pocket.position.set(0, -0.08, -0.1);
    bagGroup.add(mainPack, pocket);

    [-0.11, 0.11].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.022, 6, 16, Math.PI), bagPocketMat);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 0.03, 0.08);
      bagGroup.add(strap);
    });

    group.add(bagGroup);
  }

  group.userData.parts = { leftLeg, rightLeg, leftArm, rightArm, head };
  return group;
}

/**
 * Pill-Wave Speech Bubble Sprite (Soft rounded capsule with glowing gradient stroke)
 */
export function createSpeechBubbleSprite(message, accentColor = '#7dd3fc') {
  const canvas = document.createElement('canvas');
  canvas.width = 460;
  canvas.height = 108;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.55, 0.6, 1);
  sprite.renderOrder = 10;
  sprite.userData.canvas = canvas;
  updateSpeechBubbleSprite(sprite, message, accentColor);
  return sprite;
}

export function updateSpeechBubbleSprite(sprite, message, accentColor = '#7dd3fc') {
  const canvas = sprite.userData.canvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(14, 12, 432, 68, 34); // Full pill curve!
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(218, 80);
  ctx.quadraticCurveTo(230, 98, 242, 80);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(message, 230, 46);

  sprite.material.map.needsUpdate = true;
}

/**
 * Finely Detailed Hardcover Textbook with Rounded Spine & Printed Cover
 */
export function createDetailedBookMesh({
  title = 'C程序设计语言',
  subtitle = 'The C Programming Language',
  badge = 'CS必修教材',
  coverColor = '#1e3a8a',
  accentColor = '#38bdf8',
  width = 0.34,
  depth = 0.46,
  thickness = 0.068
} = {}) {
  const group = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = coverColor;
  ctx.fillRect(0, 0, 384, 512);

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 384, 66);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, 0, 26, 512);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 200, 42);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(title, 202, 185);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 21px monospace';
  ctx.fillText(subtitle, 202, 238);

  // Flowing sine wave code graphic on book cover
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(56, 350);
  ctx.bezierCurveTo(130, 290, 250, 410, 340, 340);
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 26px monospace';
  ctx.fillText('{ code & logic }', 200, 395);

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '19px "PingFang SC", sans-serif';
  ctx.fillText('山东大学 · 计算机科学教材', 202, 468);

  const coverTex = new THREE.CanvasTexture(canvas);
  coverTex.colorSpace = THREE.SRGBColorSpace;

  const coverMat = new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.5 });
  const topCoverMat = new THREE.MeshBasicMaterial({ map: coverTex });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.85 });

  const bottomBoard = new THREE.Mesh(new THREE.BoxGeometry(width, 0.008, depth), coverMat);
  bottomBoard.position.y = 0.004;
  group.add(bottomBoard);

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.018, thickness - 0.016, depth - 0.018),
    pageMat
  );
  pages.position.set(0.005, thickness / 2, 0);
  group.add(pages);

  // Cylindrical curved hardcover book spine!
  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(thickness / 2, thickness / 2, depth, 12),
    coverMat
  );
  spine.rotation.x = Math.PI / 2;
  spine.position.set(-width / 2 + 0.01, thickness / 2, 0);
  group.add(spine);

  const topMaterials = [coverMat, coverMat, topCoverMat, coverMat, coverMat, coverMat];
  const topBoard = new THREE.Mesh(new THREE.BoxGeometry(width, 0.01, depth), topMaterials);
  topBoard.position.y = thickness - 0.005;
  group.add(topBoard);

  return group;
}

/**
 * Sleek Rounded Aluminum 3D Laptop
 */
export function createLaptopMesh({ screenTitle = 'SDU-CS IDE · main.c / app.py' } = {}) {
  const group = new THREE.Group();

  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd1d9e6,
    metalness: 0.65,
    roughness: 0.28
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });

  const base = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.02, 0.36, 3, 0.01), silverMat);
  base.position.y = 0.01;
  group.add(base);

  const kbCanvas = document.createElement('canvas');
  kbCanvas.width = 256;
  kbCanvas.height = 160;
  const kctx = kbCanvas.getContext('2d');
  kctx.fillStyle = '#cbd5e1';
  kctx.fillRect(0, 0, 256, 160);
  kctx.fillStyle = '#1e293b';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 12; c++) {
      kctx.beginPath();
      kctx.roundRect(16 + c * 19, 14 + r * 18, 16, 14, 3);
      kctx.fill();
    }
  }
  kctx.fillStyle = '#94a3b8';
  kctx.beginPath();
  kctx.roundRect(88, 110, 80, 42, 6);
  kctx.fill();
  const kbTex = new THREE.CanvasTexture(kbCanvas);
  const kbPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.32),
    new THREE.MeshBasicMaterial({ map: kbTex })
  );
  kbPlane.rotation.x = -Math.PI / 2;
  kbPlane.position.y = 0.021;
  group.add(kbPlane);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.019, -0.17);
  lidPivot.rotation.x = -0.22;
  group.add(lidPivot);

  const lidBack = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.34, 0.014, 3, 0.008), silverMat);
  lidBack.position.set(0, 0.17, 0);
  lidPivot.add(lidBack);

  const bezel = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.32, 0.006, 2, 0.005), darkMetalMat);
  bezel.position.set(0, 0.17, 0.006);
  lidPivot.add(bezel);

  const scCanvas = document.createElement('canvas');
  scCanvas.width = 512;
  scCanvas.height = 320;
  const sctx = scCanvas.getContext('2d');
  sctx.fillStyle = '#0f172a';
  sctx.fillRect(0, 0, 512, 320);
  sctx.fillStyle = '#1e293b';
  sctx.fillRect(0, 0, 512, 34);
  sctx.fillStyle = '#38bdf8';
  sctx.font = 'bold 16px monospace';
  sctx.fillText(`● ● ●   ${screenTitle}`, 14, 22);

  const lines = [
    { col: '#93c5fd', txt: '#include <stdio.h>' },
    { col: '#fde047', txt: 'int main(void) {' },
    { col: '#86efac', txt: '    // SDU CS Morning Coding' },
    { col: '#f8fafc', txt: '    int x = 10, *p = &x;' },
    { col: '#f9a8d4', txt: '    printf("Hello CS! %d\\n", *p);' },
    { col: '#fde047', txt: '    return 0;' },
    { col: '#fde047', txt: '}' }
  ];
  sctx.font = 'bold 19px monospace';
  lines.forEach((l, i) => {
    sctx.fillStyle = l.col;
    sctx.fillText(l.txt, 22, 74 + i * 32);
  });

  const scTex = new THREE.CanvasTexture(scCanvas);
  scTex.colorSpace = THREE.SRGBColorSpace;
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.47, 0.29),
    new THREE.MeshBasicMaterial({ map: scTex })
  );
  screenMesh.position.set(0, 0.17, 0.011);
  lidPivot.add(screenMesh);

  return group;
}

/**
 * Outer Space 3D Earth + Starfield + Flowing Spiral Hyperspace Ribbons
 */
export function createOuterSpaceStage() {
  const stage = new THREE.Group();
  stage.position.set(0, 1400, 0);

  const starCount = 1800;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 140 + Math.random() * 220;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPos[i * 3 + 2] = r * Math.cos(phi);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  stage.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, transparent: true, opacity: 0.95 })
    )
  );

  const eCanvas = document.createElement('canvas');
  eCanvas.width = 1024;
  eCanvas.height = 512;
  const ectx = eCanvas.getContext('2d');
  const oceanGrad = ectx.createLinearGradient(0, 0, 0, 512);
  oceanGrad.addColorStop(0, '#e0f2fe');
  oceanGrad.addColorStop(0.18, '#0369a1');
  oceanGrad.addColorStop(0.5, '#0284c7');
  oceanGrad.addColorStop(0.85, '#1e3a8a');
  oceanGrad.addColorStop(1, '#f0f9ff');
  ectx.fillStyle = oceanGrad;
  ectx.fillRect(0, 0, 1024, 512);

  ectx.fillStyle = '#15803d';
  [
    [540, 110, 260, 140],
    [470, 220, 115, 160],
    [180, 120, 130, 130],
    [250, 260, 95, 155],
    [760, 310, 95, 75]
  ].forEach(([x, y, w, h]) => {
    ectx.beginPath();
    ectx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0.2, 0, Math.PI * 2);
    ectx.fill();
  });
  ectx.fillStyle = 'rgba(241, 245, 249, 0.78)';
  ectx.beginPath();
  ectx.ellipse(670, 145, 135, 48, 0.1, 0, Math.PI * 2);
  ectx.fill();

  ectx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  for (let i = 0; i < 28; i++) {
    ectx.beginPath();
    ectx.ellipse((i * 97) % 1000, 60 + ((i * 53) % 390), 55 + (i % 4) * 20, 14, 0.15, 0, Math.PI * 2);
    ectx.fill();
  }

  const earthTex = new THREE.CanvasTexture(eCanvas);
  earthTex.colorSpace = THREE.SRGBColorSpace;
  const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(24, 40, 32),
    new THREE.MeshBasicMaterial({ map: earthTex })
  );
  stage.add(earthMesh);

  stage.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(26.2, 32, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        side: THREE.BackSide
      })
    )
  );

  const beacon = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.45, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
  );
  beacon.position.set(6.5, 10.5, 21.0);
  beacon.lookAt(14, 22, 48);
  stage.add(beacon);

  // Spiral Helical Hyperspace Streamer Tubes!
  const warpRings = new THREE.Group();
  for (let s = 0; s < 4; s++) {
    const spiralPts = [];
    for (let k = 0; k <= 24; k++) {
      const t = k / 24;
      const ang = t * Math.PI * 4 + (s * Math.PI) / 2;
      const rad = 2.6 + (1 - t) * 2.2;
      spiralPts.push(
        new THREE.Vector3(
          THREE.MathUtils.lerp(18, 6.8, t) + Math.cos(ang) * rad,
          THREE.MathUtils.lerp(28, 11.5, t) + Math.sin(ang) * rad,
          THREE.MathUtils.lerp(64, 23, t)
        )
      );
    }
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 48, 0.08, 8, false),
      new THREE.MeshBasicMaterial({
        color: s % 2 === 0 ? 0x38bdf8 : 0xfde047,
        transparent: true,
        opacity: 0.65
      })
    );
    warpRings.add(tube);
  }
  stage.add(warpRings);

  stage.visible = false;
  return { stage, earthMesh, beacon, warpRings };
}
