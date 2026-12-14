import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { attachGlbToGroup, loadGlbTemplate } from './modelLoader.js';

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

  // 4. Collegiate Herringbone Granite & Sandstone Avenue Pavers (Zero-clipping decorative campus promenade!)
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 256;
  pCanvas.height = 256;
  const pctx = pCanvas.getContext('2d');
  pctx.fillStyle = '#576578';
  pctx.fillRect(0, 0, 256, 256);
  const stoneShades = ['#64748b', '#526071', '#6e7f94', '#5c6b7d'];
  const bw = 32;
  const bh = 16;
  for (let gy = 0; gy < 256; gy += bh) {
    const row = Math.floor(gy / bh);
    for (let gx = 0; gx < 256; gx += bw) {
      const stag = (row % 2) * 16;
      const px = (gx + stag) % 256;
      pctx.fillStyle = stoneShades[(row + Math.floor(gx / bw)) % stoneShades.length];
      pctx.fillRect(px + 1, gy + 1, bw - 2, bh - 2);
      pctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
      pctx.fillRect(px + 1, gy + 1, bw - 2, 2);
    }
  }
  // Subtle frost-dusted paver borders along left & right avenue edges
  pctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
  pctx.fillRect(4, 0, 8, 256);
  pctx.fillRect(244, 0, 8, 256);
  const avenuePaverTex = new THREE.CanvasTexture(pCanvas);
  avenuePaverTex.wrapS = avenuePaverTex.wrapT = THREE.RepeatWrapping;
  avenuePaverTex.repeat.set(2, 24);
  avenuePaverTex.colorSpace = THREE.SRGBColorSpace;

  // 5. European Art-Gallery Warm Herringbone Oak Parquet & Brass Inlay Floor
  const eCanvas = document.createElement('canvas');
  eCanvas.width = 256;
  eCanvas.height = 256;
  const ectx = eCanvas.getContext('2d');
  ectx.fillStyle = '#c9a67a';
  ectx.fillRect(0, 0, 256, 256);
  const oakTones = ['#d4b287', '#be986b', '#cca87c', '#b58d5f'];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      ectx.fillStyle = oakTones[(r + c) % oakTones.length];
      ectx.fillRect(c * 32 + 1, r * 32 + 1, 30, 30);
      ectx.strokeStyle = 'rgba(92, 61, 40, 0.22)';
      ectx.lineWidth = 1.5;
      ectx.beginPath();
      if ((r + c) % 2 === 0) {
        ectx.moveTo(c * 32, r * 32 + 16);
        ectx.lineTo(c * 32 + 32, r * 32 + 16);
      } else {
        ectx.moveTo(c * 32 + 16, r * 32);
        ectx.lineTo(c * 32 + 16, r * 32 + 32);
      }
      ectx.stroke();
    }
  }
  ectx.strokeStyle = 'rgba(212, 175, 55, 0.32)';
  ectx.lineWidth = 3;
  ectx.strokeRect(4, 4, 248, 248);
  const euroParquetTex = new THREE.CanvasTexture(eCanvas);
  euroParquetTex.wrapS = euroParquetTex.wrapT = THREE.RepeatWrapping;
  euroParquetTex.repeat.set(8, 12);
  euroParquetTex.colorSpace = THREE.SRGBColorSpace;

  return { woodTex, stoneFacadeTex, riverFlowTex, avenuePaverTex, euroParquetTex };
}

function stripSignEmojis(str) {
  return String(str || '')
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Architectural Nordic-Shanxi Matte Slate & Warm-Amber Pinstripe Plaque
 * (Replaces loud cartoon pill stickers with museum-grade campus signage)
 */
export function createSignMesh({
  text,
  subtext = '',
  width = 3.2,
  height = 1.0,
  textColor = '#F4F7FA',
  fontSize = 48
}) {
  const isCalligraphy = /圖\s*書\s*館/.test(text);
  const cleanTitle = isCalligraphy ? text : stripSignEmojis(text);
  const cleanSub = stripSignEmojis(subtext);

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = Math.max(156, Math.round(640 * (height / width)));
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const pad = 10;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;
  const rad = Math.min(20, h * 0.22);

  // Matte Nordic-Shanxi brick-slate architectural plaque surface
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, isCalligraphy ? '#2a2422' : '#262d36');
  grad.addColorStop(1, isCalligraphy ? '#1e1918' : '#1b2128');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, rad);
  ctx.fill();

  // Outer crisp frost-slate hairline
  ctx.strokeStyle = isCalligraphy ? 'rgba(229, 169, 92, 0.62)' : 'rgba(244, 247, 250, 0.28)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Subtle inner warm-amber architectural pinstripe
  const inPad = pad + 8;
  ctx.strokeStyle = 'rgba(229, 169, 92, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(inPad, inPad, canvas.width - inPad * 2, canvas.height - inPad * 2, Math.max(8, rad - 5));
  ctx.stroke();

  // Clean restrained typography
  ctx.fillStyle = isCalligraphy ? '#E5A95C' : textColor === '#4a044e' ? '#F4F7FA' : '#F4F7FA';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const effSize = Math.min(fontSize, 46);
  ctx.font = `600 ${effSize}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;

  if (cleanSub) {
    ctx.fillText(cleanTitle, canvas.width / 2, canvas.height * 0.41, w - 36);
    ctx.font = `400 ${Math.max(18, Math.round(effSize * 0.46))}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = 'rgba(229, 169, 92, 0.86)';
    ctx.fillText(cleanSub, canvas.width / 2, canvas.height * 0.72, w - 44);
  } else {
    ctx.fillText(cleanTitle, canvas.width / 2, canvas.height / 2, w - 36);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.08,
    side: THREE.FrontSide
  });
  // True non-mirrored two-sided sign (front + 180°-rotated back plane so text never mirrors from behind!)
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, height);
  const frontMesh = new THREE.Mesh(geo, mat);
  frontMesh.position.z = 0.012;
  const backMesh = new THREE.Mesh(geo, mat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -0.012;
  group.add(frontMesh, backMesh);
  return group;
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
  const roofMat = new THREE.MeshLambertMaterial({
    color: roofColor
  });
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.castShadow = false;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  if (withSnow) {
    const snowGeo = roofGeo.clone();
    const snowMat = new THREE.MeshLambertMaterial({ color: 0xf8fbff });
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

  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xf8fbff });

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
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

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
let _lampCache = null;
export function createCampusStreetLamp() {
  if (!_lampCache) {
    const ironMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const basePts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.26, 0),
      new THREE.Vector2(0.22, 0.25),
      new THREE.Vector2(0.12, 0.65),
      new THREE.Vector2(0.07, 0.9)
    ];
    const baseGeo = new THREE.LatheGeometry(basePts, 8);
    const poleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.85, 0),
      new THREE.Vector3(0, 3.2, 0),
      new THREE.Vector3(0, 4.35, 0.18),
      new THREE.Vector3(0, 4.75, 0.75),
      new THREE.Vector3(0, 4.48, 1.15)
    ]);
    const poleGeo = new THREE.TubeGeometry(poleCurve, 10, 0.055, 6, false);
    const shadeGeo = new THREE.ConeGeometry(0.24, 0.22, 10);
    const bulbGeo = new THREE.SphereGeometry(0.14, 8, 8);
    _lampCache = { ironMat, baseGeo, poleGeo, shadeGeo, bulbGeo };
  }

  const group = new THREE.Group();
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const base = new THREE.Mesh(_lampCache.baseGeo, _lampCache.ironMat);
  const pole = new THREE.Mesh(_lampCache.poleGeo, _lampCache.ironMat);
  const shade = new THREE.Mesh(_lampCache.shadeGeo, _lampCache.ironMat);
  shade.position.set(0, 4.46, 1.15);
  const bulb = new THREE.Mesh(_lampCache.bulbGeo, glowMat);
  bulb.position.set(0, 4.32, 1.15);
  group.add(base, pole, shade, bulb);
  group.userData.bulbMat = glowMat;
  group.userData.lightLocalOffset = new THREE.Vector3(0, 4.15, 1.15);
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

  function update(dt, elapsed, playerPos = null) {
    for (let i = 0; i < ribbons.length; i++) {
      const r = ribbons[i];
      if (playerPos) {
        const dx = r.origin.x - playerPos.x;
        const dz = r.origin.z - playerPos.z;
        if (dx * dx + dz * dz > 68 * 68) {
          if (r.mesh.visible) r.mesh.visible = false;
          continue;
        }
      }
      if (!r.mesh.visible) r.mesh.visible = true;
      const cycle = ((elapsed * r.speed * 0.12 + r.phase) % 1);
      const travel = (cycle - 0.5) * 18.0;
      r.mesh.position.set(
        r.origin.x + r.dir.x * travel,
        r.origin.y + Math.sin(elapsed * 1.5 + r.phase) * 0.35,
        r.origin.z + r.dir.z * travel
      );
      r.mesh.rotation.z = Math.sin(elapsed * 1.2 + r.phase) * 0.06;
      r.mat.opacity = Math.sin(cycle * Math.PI) * 0.48;
    }
  }

  return { update };
}

/**
 * Ergonomic Curved Desk Chair (Tubular curved frame + rounded cushion + curved backrest)
 */
let _chairGeoCache = null;
const _chairPadMatCache = new Map();
export function createCurvedChairMesh(seatColor = 0x3b82f6) {
  if (!_chairGeoCache) {
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    const seatGeo = new RoundedBoxGeometry(0.48, 0.07, 0.46, 2, 0.025);
    const backGeo = new RoundedBoxGeometry(0.46, 0.32, 0.06, 2, 0.02);
    const legGeos = [-0.19, 0.19].map((lx) => {
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.02, -0.18),
        new THREE.Vector3(lx, 0.02, 0.2),
        new THREE.Vector3(lx, 0.44, 0.2),
        new THREE.Vector3(lx, 0.74, 0.22)
      ]);
      return new THREE.TubeGeometry(legCurve, 10, 0.022, 6, false);
    });
    _chairGeoCache = { frameMat, seatGeo, backGeo, legGeos };
  }
  if (!_chairPadMatCache.has(seatColor)) {
    _chairPadMatCache.set(seatColor, new THREE.MeshLambertMaterial({ color: seatColor }));
  }
  const padMat = _chairPadMatCache.get(seatColor);

  const group = new THREE.Group();
  const seat = new THREE.Mesh(_chairGeoCache.seatGeo, padMat);
  seat.position.y = 0.44;
  const back = new THREE.Mesh(_chairGeoCache.backGeo, padMat);
  back.position.set(0, 0.74, 0.21);
  back.rotation.x = 0.08;
  const legL = new THREE.Mesh(_chairGeoCache.legGeos[0], _chairGeoCache.frameMat);
  const legR = new THREE.Mesh(_chairGeoCache.legGeos[1], _chairGeoCache.frameMat);
  group.add(seat, back, legL, legR);
  return group;
}

/**
 * High-detail Meshy 3D Winter Snow Pine Tree (.glb)
 */
/**
 * GPU Hardware-Instanced Winter Snow Pine Forest (31 trees -> 1 single InstancedMesh draw call per primitive!)
 */
export function buildInstancedSnowPines(scene, treeCoords) {
  loadGlbTemplate('./models/snow_pine.glb')
    .then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const rootInv = new THREE.Matrix4().copy(gltf.scene.matrixWorld).invert();
      const meshParts = [];
      gltf.scene.traverse((child) => {
        if (child.isMesh && child.geometry) {
          const localMat = new THREE.Matrix4().multiplyMatrices(rootInv, child.matrixWorld);
          meshParts.push({ geometry: child.geometry, material: child.material, localMat });
        }
      });

      const dummy = new THREE.Object3D();
      const instMatrix = new THREE.Matrix4();

      meshParts.forEach((part) => {
        const inst = new THREE.InstancedMesh(part.geometry, part.material, treeCoords.length);
        inst.castShadow = true;
        inst.receiveShadow = false;
        inst.matrixAutoUpdate = false;

        for (let i = 0; i < treeCoords.length; i++) {
          const [tx, tz] = treeCoords[i];
          const s = 0.88 + (i % 3) * 0.16;
          dummy.position.set(tx, 0, tz);
          dummy.rotation.set(0, ((s * 137.5) % 360) * (Math.PI / 180), 0);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          instMatrix.multiplyMatrices(dummy.matrix, part.localMat);
          inst.setMatrixAt(i, instMatrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        inst.computeBoundingSphere();
        scene.add(inst);
      });
    })
    .catch(() => {});
}

/**
 * GPU Hardware-Instanced 3D Lighting Fixtures (.glb) per Zone Group!
 * Renders dozens of chandeliers, LED ceiling grilles, bistro pendant lamps,
 * heritage wall lanterns, streetlamps, or stadium floodlight towers in 1-2 InstancedMesh calls!
 */
export function buildInstancedLightFixtures(
  targetGroup,
  modelFile,
  placements,
  {
    localZOffset = 0,
    castShadow = false,
    outdoorEmissiveBucket = null
  } = {}
) {
  if (!targetGroup || !placements || placements.length === 0) return;
  const url = modelFile.startsWith('./') || modelFile.startsWith('/') ? modelFile : `./models/${modelFile}`;
  loadGlbTemplate(url)
    .then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const rootInv = new THREE.Matrix4().copy(gltf.scene.matrixWorld).invert();
      const meshParts = [];
      gltf.scene.traverse((child) => {
        if (child.isMesh && child.geometry) {
          const localMat = new THREE.Matrix4().multiplyMatrices(rootInv, child.matrixWorld);
          let mat = child.material;
          if (outdoorEmissiveBucket && mat && mat.emissive) {
            const emSum = mat.emissive.r + mat.emissive.g + mat.emissive.b;
            if (emSum > 0.08) {
              mat = mat.clone();
              outdoorEmissiveBucket.push(mat);
            }
          }
          meshParts.push({ geometry: child.geometry, material: mat, localMat });
        }
      });

      const dummy = new THREE.Object3D();
      const instMatrix = new THREE.Matrix4();

      meshParts.forEach((part) => {
        const inst = new THREE.InstancedMesh(part.geometry, part.material, placements.length);
        inst.castShadow = castShadow;
        inst.receiveShadow = false;
        inst.matrixAutoUpdate = false;

        for (let i = 0; i < placements.length; i++) {
          const p = placements[i];
          const ry = p.rotY || 0;
          const s = p.scale ?? 1.0;
          const oz = localZOffset * s;
          dummy.position.set(
            p.x + Math.sin(ry) * oz,
            p.y,
            p.z + Math.cos(ry) * oz
          );
          dummy.rotation.set(p.rotX || 0, ry, p.rotZ || 0, 'YXZ');
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          instMatrix.multiplyMatrices(dummy.matrix, part.localMat);
          inst.setMatrixAt(i, instMatrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        inst.computeBoundingSphere();
        targetGroup.add(inst);
        inst.updateMatrix();
        inst.updateMatrixWorld(true);
      });
    })
    .catch(() => {});
}

export function createSnowPineTree(scale = 1) {
  const group = new THREE.Group();
  attachGlbToGroup(group, 'snow_pine.glb', {
    scale,
    rotationY: ((scale * 137.5) % 360) * (Math.PI / 180)
  });
  return group;
}

export const MALE_STUDENT_MODELS = [
  'cs_male.glb',
  'athlete_male.glb',
  'hoodie_male.glb',
  'coat_male.glb',
  'winter_parka_male.glb',
  'autumn_cardigan_male.glb',
  'autumn_jacket_male.glb',
  'autumn_trench_male.glb',
  'summer_tee_male.glb',
  'summer_polo_male.glb',
  'summer_shirt_male.glb'
];

export const FEMALE_STUDENT_MODELS = [
  'female_student.glb',
  'puffer_female.glb',
  'winter_duffle_female.glb',
  'sporty_female.glb',
  'autumn_trench_female.glb',
  'autumn_cardigan_female.glb',
  'summer_female.glb',
  'summer_dress_female.glb',
  'summer_tee_female.glb'
];

export const ALL_STUDENT_MODELS = [
  'cs_male.glb',
  'female_student.glb',
  'athlete_male.glb',
  'autumn_trench_female.glb',
  'hoodie_male.glb',
  'summer_dress_female.glb',
  'autumn_cardigan_male.glb',
  'puffer_female.glb',
  'autumn_trench_male.glb',
  'autumn_cardigan_female.glb',
  'coat_male.glb',
  'winter_duffle_female.glb',
  'autumn_jacket_male.glb',
  'sporty_female.glb',
  'winter_parka_male.glb',
  'summer_tee_female.glb',
  'summer_tee_male.glb',
  'summer_female.glb',
  'summer_shirt_male.glb',
  'summer_polo_male.glb'
];

// 男大学生专属衣橱 (11套：夏 / 秋 / 冬)
export const MALE_WARDROBE_OUTFITS = [
  // Summer (夏装)
  { id: 'm_summer_tee', gender: 'male', season: 'summer', seasonLabel: '☀️ 男生夏装', icon: '👕', name: '山大蓝白插肩短袖T恤 + 运动短裤', desc: '清爽透气短袖露臂与藏青运动短裤', model: 'summer_tee_male.glb' },
  { id: 'm_summer_shirt', gender: 'male', season: 'summer', seasonLabel: '☀️ 男生夏装', icon: '🌊', name: '海盐雾霾蓝日系叠穿短袖衬衫', desc: '内搭白T配炭灰休闲五分裤与帆布鞋', model: 'summer_shirt_male.glb' },
  { id: 'm_summer_polo', gender: 'male', season: 'summer', seasonLabel: '☀️ 男生夏装', icon: '🕶️', name: '薄荷绿翻领短袖Polo + 额头墨镜', desc: '夏日树荫漫步休闲卡其长裤穿搭', model: 'summer_polo_male.glb' },
  // Autumn (秋装)
  { id: 'm_autumn_cardigan', gender: 'male', season: 'autumn', seasonLabel: '🍂 男生秋装', icon: '🧶', name: '焦糖色针织开衫 + 金丝眼镜白衬衫', desc: '温润学院风V领开衫配原色丹宁牛仔裤', model: 'autumn_cardigan_male.glb' },
  { id: 'm_autumn_trench', gender: 'male', season: 'autumn', seasonLabel: '🍂 男生秋装', icon: '🎩', name: '欧式深炭灰修身长款风衣 + 高领衫', desc: '质感挺括西装领风衣配切尔西皮靴', model: 'autumn_trench_male.glb' },
  { id: 'm_autumn_jacket', gender: 'male', season: 'autumn', seasonLabel: '🍂 男生秋装', icon: '🧥', name: '森系橄榄绿哈灵顿夹克 + 灰西裤', desc: '轻便防风秋季通勤翻领夹克外套', model: 'autumn_jacket_male.glb' },
  { id: 'm_autumn_hoodie', gender: 'male', season: 'autumn', seasonLabel: '🍂 男生秋装', icon: '💻', name: '极客浅灰连帽卫衣 + 工装裤双肩包', desc: 'CS人经典春秋单穿卫衣配黑框眼镜', model: 'hoodie_male.glb' },
  // Winter (冬装)
  { id: 'winter_puffer', gender: 'male', season: 'winter', seasonLabel: '❄️ 男生冬装', icon: '🧣', name: '深蓝防寒厚羽绒服 + 中国红围巾', desc: '山大冬日雪天保暖标配羽绒穿搭', model: 'cs_male.glb' },
  { id: 'm_winter_parka', gender: 'male', season: 'winter', seasonLabel: '❄️ 男生冬装', icon: '🏔️', name: '冰川白拼深灰极地派克羽绒服', desc: '高领撞色暖橙护颈与户外登山雪地靴', model: 'winter_parka_male.glb' },
  { id: 'm_winter_overcoat', gender: 'male', season: 'winter', seasonLabel: '❄️ 男生冬装', icon: '🧥', name: '驼色羊毛双排扣长呢大衣 + 格纹围巾', desc: '英伦绅士冬日修身长款羊毛大衣', model: 'coat_male.glb' },
  { id: 'm_winter_varsity', gender: 'male', season: 'winter', seasonLabel: '❄️ 男生冬装', icon: '🏀', name: '绯红校队加厚棒球棉服 + 高帮球鞋', desc: '热血校队冬日撞色加厚棒球夹克', model: 'athlete_male.glb' }
];

// 女大学生专属衣橱 (9套：夏 / 秋 / 冬)
export const FEMALE_WARDROBE_OUTFITS = [
  // Summer (夏装)
  { id: 'f_summer_dress', gender: 'female', season: 'summer', seasonLabel: '☀️ 女生夏装', icon: '👗', name: '法式奶油杏方领收腰连衣裙', desc: '温柔焦糖腰带配玛丽珍小白鞋清凉穿搭', model: 'summer_dress_female.glb' },
  { id: 'f_summer_tee', gender: 'female', season: 'summer', seasonLabel: '☀️ 女生夏装', icon: '🌿', name: '薄荷冰蓝短袖针织衫 + 高腰牛仔短裤', desc: '元气清爽夏日露臂针织配浅蓝牛仔短裤', model: 'summer_tee_female.glb' },
  { id: 'f_summer_sailor', gender: 'female', season: 'summer', seasonLabel: '☀️ 女生夏装', icon: '🎀', name: '天蓝学院水手领短袖衬衫 + 百褶裙', desc: '清新校园风短袖白衬衫与藏青百褶裙', model: 'summer_female.glb' },
  // Autumn (秋装)
  { id: 'f_autumn_trench', gender: 'female', season: 'autumn', seasonLabel: '🍂 女生秋装', icon: '🧥', name: '英伦蜜糖卡其长款风衣 + 乐福皮鞋', desc: '经典气质风衣内搭奶白高领衫与半裙', model: 'autumn_trench_female.glb' },
  { id: 'f_autumn_cardigan', gender: 'female', season: 'autumn', seasonLabel: '🍂 女生秋装', icon: '🌸', name: '樱花粉软糯针织开衫 + 垂感阔腿裤', desc: '秋日图书馆温柔风粉白叠穿针织开衫', model: 'autumn_cardigan_female.glb' },
  { id: 'f_autumn_sporty', gender: 'female', season: 'autumn', seasonLabel: '🍂 女生秋装', icon: '🏃‍♀️', name: '青紫撞色轻盈运动套装 + 高马尾', desc: '干练利落秋季球场晨跑运动风穿搭', model: 'sporty_female.glb' },
  // Winter (冬装)
  { id: 'f_winter_berry', gender: 'female', season: 'winter', seasonLabel: '❄️ 女生冬装', icon: '🧣', name: '莓果红学院毛呢大衣 + 暖白围巾', desc: '冬日初雪氛围感红色呢大衣保暖穿搭', model: 'female_student.glb' },
  { id: 'f_winter_duffle', gender: 'female', season: 'winter', seasonLabel: '❄️ 女生冬装', icon: '🧸', name: '复古焦糖棕牛角扣呢大衣 + 长筒靴', desc: '英伦学院牛角扣大衣配红贝雷与奶油围巾', model: 'winter_duffle_female.glb' },
  { id: 'f_winter_puffer', gender: 'female', season: 'winter', seasonLabel: '❄️ 女生冬装', icon: '❄️', name: '珍珠白蓬松羽绒服 + 绒球毛线帽', desc: '软糯冬日白色面包羽绒服配雪地靴', model: 'puffer_female.glb' }
];

export const WARDROBE_BY_GENDER = {
  male: MALE_WARDROBE_OUTFITS,
  female: FEMALE_WARDROBE_OUTFITS
};

export const SEASONAL_WARDROBE_OUTFITS = [...MALE_WARDROBE_OUTFITS, ...FEMALE_WARDROBE_OUTFITS];

export const PET_SPECIES_MODELS = {
  orange_cat: 'sdu_cat.glb',
  tuxedo_cat: 'tuxedo_cat.glb',
  calico_cat: 'calico_cat.glb',
  shiba_dog: 'shiba_dog.glb',
  corgi_dog: 'corgi_dog.glb'
};

let autoVariantCounter = 0;

/**
 * High-detail Rigged 3D Character (.glb) with Natural Upright Standing & Zero-Clipping Seated Poses
 * Supports all 11 distinct rigged human models!
 */
export function createPersonMesh({
  model = null,
  variant = null,
  hairStyle = 0,
  gender = null,
  isTeacher = false,
  isChef = false,
  isGuard = false,
  isSeated = false,
  phaseOffset = undefined
} = {}) {
  const group = new THREE.Group();

  let modelFile = model;
  if (!modelFile) {
    if (isChef) {
      modelFile = 'cafeteria_chef.glb';
    } else if (isGuard) {
      modelFile = 'security_guard.glb';
    } else if (isTeacher) {
      modelFile = gender === 'female' ? 'teacher_female.glb' : 'cs_professor.glb';
    } else if (typeof variant === 'string' && variant.endsWith('.glb')) {
      modelFile = variant;
    } else {
      const idx = typeof variant === 'number' ? Math.abs(variant) : autoVariantCounter++;
      if (gender === 'female') {
        modelFile = FEMALE_STUDENT_MODELS[idx % FEMALE_STUDENT_MODELS.length];
      } else if (gender === 'male') {
        modelFile = MALE_STUDENT_MODELS[idx % MALE_STUDENT_MODELS.length];
      } else if (hairStyle === 1) {
        modelFile = FEMALE_STUDENT_MODELS[idx % FEMALE_STUDENT_MODELS.length];
      } else {
        modelFile = ALL_STUDENT_MODELS[idx % ALL_STUDENT_MODELS.length];
      }
    }
  }

  const pendingHandProps = [];
  function bindToRightHandBone(root, propObj) {
    let handBone = null;
    root.traverse((o) => {
      if (!handBone && o.isBone && /RightHand$/i.test(o.name)) {
        handBone = o;
      }
    });
    if (handBone) {
      const ws = new THREE.Vector3();
      root.updateWorldMatrix(true, true);
      handBone.getWorldScale(ws);
      const invS = ws.x > 1e-4 ? 1 / ws.x : 1;
      propObj.scale.setScalar(invS);
      propObj.position.set(0, 0.045, 0.032);
      propObj.rotation.set(Math.PI * 0.5, 0, 0);
      handBone.add(propObj);
    } else {
      propObj.position.set(-0.22, 0.84, 0.04);
      group.add(propObj);
    }
  }

  group.userData.attachRightHandProp = (propObj) => {
    if (group.userData.glbRoot) {
      bindToRightHandBone(group.userData.glbRoot, propObj);
    } else {
      propObj.position.set(-0.22, 0.84, 0.04);
      group.add(propObj);
      pendingHandProps.push(propObj);
    }
  };

  attachGlbToGroup(group, modelFile, {
    initialClip: isSeated ? 'Sit' : 'Idle',
    hitBox: isSeated ? [0.64, 1.38, 0.68] : [0.64, 1.78, 0.56],
    phaseOffset: phaseOffset ?? Math.random() * 3.2,
    onReady: (root) => {
      while (pendingHandProps.length > 0) {
        bindToRightHandBone(root, pendingHandProps.shift());
      }
    }
  });

  group.userData.modelFile = modelFile;
  group.userData.naturalWalkSpeed = modelFile.includes('female') ? 1.34 : 1.44;
  group.userData.naturalRunSpeed = modelFile.includes('female') ? 4.75 : 5.15;

  // Compatibility dummy pivots in case any external caller reads userData.parts
  const dummy = () => ({ rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0 } });
  group.userData.parts = {
    leftLeg: dummy(),
    rightLeg: dummy(),
    leftArm: dummy(),
    rightArm: dummy(),
    head: dummy()
  };

  return group;
}

/**
 * High-detail Rigged Quadruped SXU Campus Pet (.glb) — Cats & Dogs!
 * Species: 'orange_cat' | 'tuxedo_cat' | 'calico_cat' | 'shiba_dog' | 'corgi_dog'
 * Clips: Idle, Cute, Walk (+ Run for dogs)
 */
export function createCampusPetMesh({
  species = 'orange_cat',
  initialClip = 'Idle',
  scale = undefined,
  phaseOffset = undefined
} = {}) {
  const group = new THREE.Group();
  const modelFile = PET_SPECIES_MODELS[species] || 'sdu_cat.glb';
  const isDog = species.includes('dog');
  const finalScale = scale ?? (isDog ? 1.06 : 1.15);

  attachGlbToGroup(group, modelFile, {
    scale: finalScale,
    initialClip,
    hitBox: isDog ? [0.66, 0.72, 0.92] : [0.58, 0.58, 0.78],
    phaseOffset: phaseOffset ?? Math.random() * 2.5
  });
  group.userData.species = species;
  group.userData.isDog = isDog;
  return group;
}

export function createCampusCatMesh(opts = {}) {
  return createCampusPetMesh({ species: opts.species || 'orange_cat', ...opts });
}

/**
 * Depth-Tested Non-Clipping Speech Bubble Sprite
 * - depthTest: true + depthWrite: false guarantees walls, doors, ceilings & foreground characters properly occlude bubbles!
 * - bottom-center anchor (0.5, 0.0) floats cleanly ABOVE head/hair/hats so text NEVER clips into character heads!
 */
export function createSpeechBubbleSprite(message, accentColor = '#7dd3fc') {
  const canvas = document.createElement('canvas');
  canvas.width = 460;
  canvas.height = 104;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    alphaTest: 0.05
  });
  const sprite = new THREE.Sprite(mat);
  sprite.center.set(0.5, 0.0);
  sprite.scale.set(1.88, 0.43, 1);
  sprite.userData.canvas = canvas;
  updateSpeechBubbleSprite(sprite, message, accentColor);
  return sprite;
}

export function updateSpeechBubbleSprite(sprite, message) {
  const canvas = sprite.userData.canvas;
  if (!canvas) return;
  const cleanMsg = stripSignEmojis(message);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(24, 30, 38, 0.88)';
  ctx.beginPath();
  ctx.roundRect(22, 16, 416, 62, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 247, 250, 0.26)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(222, 78);
  ctx.lineTo(230, 91);
  ctx.lineTo(238, 78);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F4F7FA';
  ctx.font = '500 20px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cleanMsg, 230, 47, 388);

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
  ctx.fillText('山西大学 · 计算机科学教材', 202, 468);

  const coverTex = new THREE.CanvasTexture(canvas);
  coverTex.colorSpace = THREE.SRGBColorSpace;

  const coverMat = new THREE.MeshLambertMaterial({ color: coverColor });
  const topCoverMat = new THREE.MeshBasicMaterial({ map: coverTex });
  const pageMat = new THREE.MeshLambertMaterial({ color: 0xfefce8 });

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
export function createLaptopMesh({ screenTitle = 'SXU-CS IDE · main.c / app.py' } = {}) {
  const group = new THREE.Group();

  const silverMat = new THREE.MeshLambertMaterial({
    color: 0xd1d9e6
  });
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });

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
    { col: '#86efac', txt: '    // SXU CS Morning Coding' },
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
 * Outer Space 3D Earth + atmosphere + holographic orbit rings + hyperspace streaks + cloud veils
 */
export function createOuterSpaceStage() {
  const stage = new THREE.Group();
  stage.position.set(0, 1400, 0);

  // Starfield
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
      new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.8, transparent: true, opacity: 0.9 })
    )
  );

  // Earth texture: sapphire ocean, slate-emerald land, snowy north, cloud bands, warm city lights
  const eCanvas = document.createElement('canvas');
  eCanvas.width = 1024;
  eCanvas.height = 512;
  const ectx = eCanvas.getContext('2d');
  const oceanGrad = ectx.createLinearGradient(0, 0, 0, 512);
  oceanGrad.addColorStop(0, '#dbe8f4');
  oceanGrad.addColorStop(0.16, '#1b4a78');
  oceanGrad.addColorStop(0.5, '#0b2f5c');
  oceanGrad.addColorStop(0.84, '#0a2548');
  oceanGrad.addColorStop(1, '#cfdceb');
  ectx.fillStyle = oceanGrad;
  ectx.fillRect(0, 0, 1024, 512);

  const lands = [
    [540, 110, 260, 140],
    [470, 220, 115, 160],
    [180, 120, 130, 130],
    [250, 260, 95, 155],
    [760, 310, 95, 75]
  ];
  ectx.fillStyle = '#35564f';
  lands.forEach(([x, y, w, h]) => {
    ectx.beginPath();
    ectx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0.2, 0, Math.PI * 2);
    ectx.fill();
  });
  ectx.fillStyle = 'rgba(226, 236, 246, 0.55)';
  lands.forEach(([x, y, w, h]) => {
    ectx.beginPath();
    ectx.ellipse(x + w / 2, y + h * 0.3, w * 0.42, h * 0.26, 0.2, 0, Math.PI * 2);
    ectx.fill();
  });

  ectx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  for (let i = 0; i < 34; i++) {
    ectx.save();
    ectx.translate((i * 97) % 1000, 50 + ((i * 53) % 400));
    ectx.rotate(((i % 5) - 2) * 0.09);
    ectx.beginPath();
    ectx.ellipse(0, 0, 60 + (i % 4) * 22, 11 + (i % 3) * 4, 0, 0, Math.PI * 2);
    ectx.fill();
    ectx.restore();
  }

  ectx.fillStyle = 'rgba(255, 214, 140, 0.9)';
  for (let i = 0; i < 70; i++) {
    const cx = 600 + ((i * 37) % 140);
    const cy = 150 + ((i * 29) % 90);
    ectx.fillRect(cx, cy, 1.8, 1.8);
  }

  const earthTex = new THREE.CanvasTexture(eCanvas);
  earthTex.colorSpace = THREE.SRGBColorSpace;
  const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(24, 48, 36),
    new THREE.MeshBasicMaterial({ map: earthTex })
  );
  stage.add(earthMesh);

  // Dual atmosphere halos
  stage.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(25.3, 40, 28),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.34, side: THREE.BackSide })
    )
  );
  stage.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(27.4, 36, 24),
      new THREE.MeshBasicMaterial({ color: 0x4f46e5, transparent: true, opacity: 0.14, side: THREE.BackSide })
    )
  );

  // Holographic orbit rings
  const orbitRingA = new THREE.Mesh(
    new THREE.TorusGeometry(29.5, 0.06, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.38 })
  );
  orbitRingA.rotation.set(Math.PI / 2.6, 0.2, 0);
  stage.add(orbitRingA);
  const orbitRingB = new THREE.Mesh(
    new THREE.TorusGeometry(31.2, 0.04, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.22 })
  );
  orbitRingB.rotation.set(Math.PI / 2.1, -0.5, 0.3);
  stage.add(orbitRingB);

  // Target beacon on Earth surface (double concentric rings)
  const beaconDir = new THREE.Vector3(6.5, 10.5, 21.0).normalize();
  const beacon = new THREE.Group();
  const beaconInner = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 0.85, 40),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
  );
  const beaconOuter = new THREE.Mesh(
    new THREE.RingGeometry(1.35, 1.45, 40),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  beacon.add(beaconInner, beaconOuter);
  beacon.position.copy(beaconDir).multiplyScalar(24.12);
  beacon.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), beaconDir);
  stage.add(beacon);

  // Axis group: local +Z points along the dive vector (Earth center -> beacon)
  const axis = new THREE.Group();
  axis.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), beaconDir);
  stage.add(axis);

  // Hyperspace star-streaks: 240 radial lines in a tunnel along the dive axis
  const streakCount = 240;
  const streakPos = new Float32Array(streakCount * 6);
  for (let i = 0; i < streakCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 2.2 + Math.random() * 13;
    const z0 = 27 + Math.random() * 46;
    const len = 2.5 + Math.random() * 7;
    const x = Math.cos(ang) * rad;
    const y = Math.sin(ang) * rad;
    streakPos[i * 6] = x;
    streakPos[i * 6 + 1] = y;
    streakPos[i * 6 + 2] = z0;
    streakPos[i * 6 + 3] = x;
    streakPos[i * 6 + 4] = y;
    streakPos[i * 6 + 5] = z0 + len;
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  const warpStreakMat = new THREE.LineBasicMaterial({
    color: 0xcfeaff,
    transparent: true,
    opacity: 0.12,
    depthWrite: false
  });
  const warpStreaks = new THREE.LineSegments(streakGeo, warpStreakMat);
  axis.add(warpStreaks);

  // Cloud veils: 3 soft translucent discs the camera punches through on re-entry
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 256;
  cCanvas.height = 256;
  const cctx = cCanvas.getContext('2d');
  const cg = cctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  cg.addColorStop(0, 'rgba(235, 244, 252, 0.95)');
  cg.addColorStop(0.5, 'rgba(210, 228, 244, 0.5)');
  cg.addColorStop(1, 'rgba(200, 220, 240, 0)');
  cctx.fillStyle = cg;
  cctx.fillRect(0, 0, 256, 256);
  const cloudTex = new THREE.CanvasTexture(cCanvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;
  const cloudVeilMat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const cloudVeil = new THREE.Group();
  [27.6, 29.6, 32.0].forEach((z, i) => {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(15 + i * 4, 32), cloudVeilMat);
    disc.position.z = z;
    disc.rotation.z = i * 1.1;
    cloudVeil.add(disc);
  });
  axis.add(cloudVeil);

  stage.visible = false;
  return {
    stage,
    earthMesh,
    orbitRingA,
    orbitRingB,
    beacon,
    beaconDir,
    warpStreaks,
    warpStreakMat,
    cloudVeil,
    cloudVeilMat
  };
}
