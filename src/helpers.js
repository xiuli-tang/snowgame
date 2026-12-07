import * as THREE from 'three';

/**
 * Create a crisp CanvasTexture signboard mesh
 */
export function createSignMesh({
  text,
  subtext = '',
  width = 3.2,
  height = 1.0,
  bgColor = '#1e3a8a',
  textColor = '#ffffff',
  borderColor = '#93c5fd',
  fontSize = 54
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.max(128, Math.round(512 * (height / width)));
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;

  if (subtext) {
    ctx.fillText(text, canvas.width / 2, canvas.height * 0.39);
    ctx.font = `600 ${Math.round(fontSize * 0.5)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = '#dbeafe';
    ctx.fillText(subtext, canvas.width / 2, canvas.height * 0.75);
  } else {
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const geo = new THREE.BoxGeometry(width, height, 0.1);
  return new THREE.Mesh(geo, mat);
}

/**
 * Build a low-poly winter pine tree with layered snow cones
 */
export function createSnowPineTree(scale = 1) {
  const group = new THREE.Group();

  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
  const pineMat = new THREE.MeshLambertMaterial({ color: 0x1f5f43 });
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xf4f8ff });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.8, 8), trunkMat);
  trunk.position.y = 0.9;
  group.add(trunk);

  const layers = [
    { y: 2.1, r: 1.55, h: 1.9 },
    { y: 3.3, r: 1.22, h: 1.7 },
    { y: 4.35, r: 0.85, h: 1.45 }
  ];

  layers.forEach((l) => {
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(l.r, l.h, 9), pineMat);
    foliage.position.y = l.y;
    group.add(foliage);

    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(l.r * 0.92, l.h * 0.45, 9), snowMat);
    snowCap.position.y = l.y + l.h * 0.29;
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
  hairStyle = 0, // 0: short layered, 1: ponytail/long, 2: winter beanie
  hasBackpack = true,
  hasGlasses = false,
  isTeacher = false,
  isChef = false,
  isSeated = false
} = {}) {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshLambertMaterial({ color: 0xffe2c6 });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });
  const coatMat = new THREE.MeshLambertMaterial({ color: isChef ? 0xf8fafc : coatColor });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const scarfMat = new THREE.MeshLambertMaterial({ color: scarfColor });
  const pantsMat = new THREE.MeshLambertMaterial({ color: pantsColor });
  const shoeMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const soleMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const hairMat = new THREE.MeshLambertMaterial({ color: hairColor });
  const bagMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const bagPocketMat = new THREE.MeshLambertMaterial({ color: 0x475569 });

  // Hip-pivoted Legs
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

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.24), shoeMat);
      shoe.position.set(0, -0.39, 0.34);
      pivot.add(shoe);
    } else {
      pivot.position.set(xOffset, 0.68, 0);
      const legCyl = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 6, 10), pantsMat);
      legCyl.position.set(0, -0.28, 0);
      pivot.add(legCyl);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.26), shoeMat);
      shoe.position.set(0, -0.59, 0.04);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.27), soleMat);
      sole.position.set(0, -0.65, 0.04);
      pivot.add(shoe, sole);
    }
    return pivot;
  }

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  group.add(leftLeg, rightLeg);

  // Sculpted Winter Coat Torso
  const torsoY = isSeated ? 0.84 : 0.99;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.62, 14), coatMat);
  torso.scale.set(1.08, 1, 0.78);
  torso.position.y = torsoY;
  group.add(torso);

  // Coat zipper / placket detail on front (+Z)
  const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.58, 0.03), trimMat);
  zipper.position.set(0, torsoY, 0.185);
  group.add(zipper);

  // Coat bottom hem ring
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.06, 14), trimMat);
  hem.scale.set(1.08, 1, 0.79);
  hem.position.y = torsoY - 0.29;
  group.add(hem);

  // Scarf or Teacher Tie
  if (!isTeacher && !isChef) {
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.065, 8, 16), scarfMat);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.set(0, torsoY + 0.31, 0.01);
    group.add(scarfRing);

    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.045), scarfMat);
    scarfTail.position.set(0.07, torsoY + 0.16, 0.2);
    scarfTail.rotation.z = 0.12;
    group.add(scarfTail);
  } else if (isTeacher) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 12), trimMat);
    collar.position.y = torsoY + 0.31;
    group.add(collar);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.035), scarfMat);
    tie.position.set(0, torsoY + 0.08, 0.19);
    group.add(tie);
  }

  // Neck-pivoted Head Group
  const head = new THREE.Group();
  head.position.set(0, torsoY + 0.36, 0);
  group.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 14), skinMat);
  skull.scale.set(1.0, 1.04, 0.96);
  skull.position.y = 0.19;
  head.add(skull);

  // Ears
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
  const earR = earL.clone();
  earL.position.set(-0.2, 0.18, 0);
  earR.position.set(0.2, 0.18, 0);
  head.add(earL, earR);

  // Expressive Eyes with white sparkle + rosy winter cheeks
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

  // Eyeglasses (Teachers & select students)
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

  // Hair / Hat Variants
  if (isChef) {
    // Tall white chef toque hat
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.205, 0.12, 14), trimMat);
    band.position.y = 0.34;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), soleMat);
    puff.position.y = 0.47;
    head.add(band, puff);
  } else if (hairStyle === 2 && !isTeacher) {
    // Cute winter knit beanie with pom-pom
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
    // Layered 3D hair dome + sculpted front bangs
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCap.position.set(0, 0.21, -0.015);
    head.add(hairCap);

    // Side locks & bangs
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 0.1), hairMat);
    bangs.position.set(0, 0.31, 0.155);
    bangs.rotation.x = 0.22;
    head.add(bangs);

    if (hairStyle === 1 && !isTeacher) {
      // Bouncy ponytail at back
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 6, 10), hairMat);
      tail.position.set(0, 0.2, -0.24);
      tail.rotation.x = 0.45;
      head.add(tail);
    }
  }

  // Shoulder-pivoted Arms (rotates naturally when waving or raising hand for roll call!)
  function makeArm(xOffset) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, torsoY + 0.24, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.36, 6, 10), coatMat);
    sleeve.position.set(0, -0.21, 0);
    pivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), skinMat);
    hand.position.set(0, -0.43, 0);
    pivot.add(hand);

    return pivot;
  }

  const leftArm = makeArm(-0.29);
  const rightArm = makeArm(0.29);
  group.add(leftArm, rightArm);

  // Detailed 3D Backpack with front pocket & shoulder straps
  if (hasBackpack && !isTeacher && !isChef) {
    const bagGroup = new THREE.Group();
    bagGroup.position.set(0, torsoY + 0.02, -0.22);

    const mainPack = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.43, 0.17), bagMat);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.2, 0.06), bagPocketMat);
    pocket.position.set(0, -0.08, -0.1);
    bagGroup.add(mainPack, pocket);

    // Shoulder straps
    [-0.11, 0.11].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.22), bagPocketMat);
      strap.position.set(sx, 0.02, 0.14);
      bagGroup.add(strap);
    });

    group.add(bagGroup);
  }

  group.userData.parts = { leftLeg, rightLeg, leftArm, rightArm, head };
  return group;
}

/**
 * Create or update a floating speech bubble sprite for NPCs
 */
export function createSpeechBubbleSprite(message, accentColor = '#7dd3fc') {
  const canvas = document.createElement('canvas');
  canvas.width = 448;
  canvas.height = 104;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.5, 0.58, 1);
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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 428, 70, 22);
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Speech pointer triangle
  ctx.beginPath();
  ctx.moveTo(212, 80);
  ctx.lineTo(224, 96);
  ctx.lineTo(236, 80);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 23px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(message, 224, 45);

  sprite.material.map.needsUpdate = true;
}

/**
 * Build a finely detailed 3D Hardcover Textbook with printed title cover, spine & paper pages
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

  // Cover CanvasTexture
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = coverColor;
  ctx.fillRect(0, 0, 384, 512);

  // Decorative top band & spine crease
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 384, 66);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, 0, 26, 512);

  // Badge text
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 200, 42);

  // Main book title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(title, 202, 185);

  // Subtitle
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 21px monospace';
  ctx.fillText(subtitle, 202, 238);

  // Graphic code motif box on cover
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(58, 286, 284, 130);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(58, 286, 284, 130);
  ctx.fillStyle = accentColor;
  ctx.font = 'bold 26px monospace';
  ctx.fillText('{ code & logic }', 200, 360);

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '19px "PingFang SC", sans-serif';
  ctx.fillText('山东大学 · 计算机科学教材', 202, 468);

  const coverTex = new THREE.CanvasTexture(canvas);
  coverTex.colorSpace = THREE.SRGBColorSpace;

  const coverMat = new THREE.MeshLambertMaterial({ color: coverColor });
  const topCoverMat = new THREE.MeshBasicMaterial({ map: coverTex });
  const pageMat = new THREE.MeshLambertMaterial({ color: 0xfefce8 });

  // Bottom hardcover board
  const bottomBoard = new THREE.Mesh(new THREE.BoxGeometry(width, 0.008, depth), coverMat);
  bottomBoard.position.y = 0.004;
  group.add(bottomBoard);

  // Recessed cream paper block
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.018, thickness - 0.016, depth - 0.018),
    pageMat
  );
  pages.position.set(0.005, thickness / 2, 0);
  group.add(pages);

  // Spine binding on left (-X)
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.014, thickness, depth), coverMat);
  spine.position.set(-width / 2 + 0.007, thickness / 2, 0);
  group.add(spine);

  // Top hardcover with printed title texture
  const topMaterials = [
    coverMat,
    coverMat,
    topCoverMat, // +Y face
    coverMat,
    coverMat,
    coverMat
  ];
  const topBoard = new THREE.Mesh(new THREE.BoxGeometry(width, 0.01, depth), topMaterials);
  topBoard.position.y = thickness - 0.005;
  group.add(topBoard);

  return group;
}

/**
 * Build a sleek 3D Laptop (aluminum chassis, chiclet keyboard, trackpad & glowing IDE screen)
 */
export function createLaptopMesh({ screenTitle = 'SDU-CS IDE · main.c / app.py' } = {}) {
  const group = new THREE.Group();

  const silverMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

  // Base Deck (0.52m wide x 0.36m deep)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.018, 0.36), silverMat);
  base.position.y = 0.009;
  group.add(base);

  // Keyboard CanvasTexture
  const kbCanvas = document.createElement('canvas');
  kbCanvas.width = 256;
  kbCanvas.height = 160;
  const kctx = kbCanvas.getContext('2d');
  kctx.fillStyle = '#cbd5e1';
  kctx.fillRect(0, 0, 256, 160);
  // Chiclet keys
  kctx.fillStyle = '#1e293b';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 12; c++) {
      kctx.fillRect(16 + c * 19, 14 + r * 18, 16, 14);
    }
  }
  // Trackpad
  kctx.fillStyle = '#94a3b8';
  kctx.strokeStyle = '#64748b';
  kctx.fillRect(88, 110, 80, 42);
  kctx.strokeRect(88, 110, 80, 42);
  const kbTex = new THREE.CanvasTexture(kbCanvas);
  const kbPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.32),
    new THREE.MeshBasicMaterial({ map: kbTex })
  );
  kbPlane.rotation.x = -Math.PI / 2;
  kbPlane.position.y = 0.019;
  group.add(kbPlane);

  // Hinged Screen Lid angled slightly backward
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.018, -0.17);
  lidPivot.rotation.x = -0.22; // Opened ~103 degrees
  group.add(lidPivot);

  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.014), silverMat);
  lidBack.position.set(0, 0.17, 0);
  lidPivot.add(lidBack);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.006), darkMetalMat);
  bezel.position.set(0, 0.17, 0.006);
  lidPivot.add(bezel);

  // Glowing Code Editor Screen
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
 * Build Outer Space 3D Earth + Starfield + Hyperspace Warp Stage at y = 1400 for the "Become CS人" intro dive!
 */
export function createOuterSpaceStage() {
  const stage = new THREE.Group();
  stage.position.set(0, 1400, 0);

  // 1. Deep Starfield surrounding the orbital stage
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
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, transparent: true, opacity: 0.95 })
  );
  stage.add(stars);

  // 2. Procedural 3D Earth Globe
  const eCanvas = document.createElement('canvas');
  eCanvas.width = 1024;
  eCanvas.height = 512;
  const ectx = eCanvas.getContext('2d');
  const oceanGrad = ectx.createLinearGradient(0, 0, 0, 512);
  oceanGrad.addColorStop(0, '#e0f2fe'); // North polar ice
  oceanGrad.addColorStop(0.18, '#0369a1');
  oceanGrad.addColorStop(0.5, '#0284c7');
  oceanGrad.addColorStop(0.85, '#1e3a8a');
  oceanGrad.addColorStop(1, '#f0f9ff'); // South polar ice
  ectx.fillStyle = oceanGrad;
  ectx.fillRect(0, 0, 1024, 512);

  // Stylized Eurasia, Africa, Americas & winter snow cover
  ectx.fillStyle = '#15803d';
  [
    [540, 110, 260, 140], // Eurasia
    [470, 220, 115, 160], // Africa
    [180, 120, 130, 130], // North America
    [250, 260, 95, 155], // South America
    [760, 310, 95, 75] // Australia
  ].forEach(([x, y, w, h]) => {
    ectx.beginPath();
    ectx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0.2, 0, Math.PI * 2);
    ectx.fill();
  });
  // Winter snow blanket across northern Eurasia
  ectx.fillStyle = 'rgba(241, 245, 249, 0.78)';
  ectx.beginPath();
  ectx.ellipse(670, 145, 135, 48, 0.1, 0, Math.PI * 2);
  ectx.fill();

  // Swirly atmospheric clouds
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

  // Blue atmospheric glow halo
  const haloMesh = new THREE.Mesh(
    new THREE.SphereGeometry(26.2, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      side: THREE.BackSide
    })
  );
  stage.add(haloMesh);

  // Glowing Golden Target Beacon on East Asia (facing +Z / +X camera approach)
  const beacon = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.45, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
  );
  beacon.position.set(6.5, 10.5, 21.0);
  beacon.lookAt(14, 22, 48);
  stage.add(beacon);

  // 3. Hyperspace Warp Tunnel Rings along camera dive path
  const warpRings = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.2 + (i % 3) * 0.9, 2.45 + (i % 3) * 0.9, 28),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x38bdf8 : 0xfde047,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
      })
    );
    ring.position.set(10 - i * 0.5, 16 - i * 3.5, 38 - i * 2.2);
    ring.lookAt(18, 28, 66);
    warpRings.add(ring);
  }
  stage.add(warpRings);

  stage.visible = false;
  return { stage, earthMesh, beacon, warpRings };
}
