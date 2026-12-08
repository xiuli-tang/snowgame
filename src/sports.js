import * as THREE from 'three';
import { createPersonMesh, createSpeechBubbleSprite, updateSpeechBubbleSprite } from './helpers.js';
import { sound } from './audio.js';

const GRAVITY = 9.81;

/**
 * Interactive Playground Ball Sports System (Basketball, Ping-Pong, Badminton)
 * - Real 3D parabolic trajectories:
 *   1) Basketball: analytical + numerical projectile parabola p(t) = p0 + v0*t + 0.5*g*t^2 with backboard bank-shots & rim physics
 *   2) Ping-Pong: gravity + Magnus topspin/backspin force a_M = k_M * (omega x v) + ITTF table restitution & net tape checks
 *   3) Badminton: quadratic aerodynamic shuttlecock drag a = g - C_d * ||v|| * v ("high-speed launch -> steep parachute drop")
 * - Full WASD court movement freedom + clickable button control dock & keyboard shortcuts!
 */
export function buildPlaygroundSports(scene, world, { player, showToast, onRewardCard, onPlaySoccer } = {}) {
  const courts = world.refs.sportsCourts;
  const bballMesh = world.refs.basketball;

  // ==================== 1. LIVE 3D PARABOLIC ARC PREVIEW & LANDING RING ====================
  const MAX_ARC_PTS = 72;
  const arcPositions = new Float32Array(MAX_ARC_PTS * 3);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPositions, 3));
  arcGeo.setDrawRange(0, 0);
  const arcMat = new THREE.LineDashedMaterial({
    color: 0xfde047,
    dashSize: 0.28,
    gapSize: 0.14,
    transparent: true,
    opacity: 0.9
  });
  const arcLine = new THREE.Line(arcGeo, arcMat);
  arcLine.visible = false;
  arcLine.frustumCulled = false;
  scene.add(arcLine);

  // Dynamic projectile flight trail ribbon
  const TRAIL_LEN = 26;
  const trailPts = Array.from({ length: TRAIL_LEN }, () => new THREE.Vector3());
  const trailArr = new Float32Array(TRAIL_LEN * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailArr, 3));
  trailGeo.setDrawRange(0, 0);
  const trailLine = new THREE.Line(
    trailGeo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
  );
  trailLine.visible = false;
  trailLine.frustumCulled = false;
  scene.add(trailLine);

  // Predicted landing / target ring on court or table
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.24, 28),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.visible = false;
  scene.add(targetRing);

  // ==================== 2. 3D PING-PONG BALL, SHUTTLECOCK, RACKETS & AI SPARRING PARTNERS ====================
  // 40mm Orange ITTF Ping-Pong Ball
  const ppBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.25, roughness: 0.3 })
  );
  ppBall.position.set(courts.pingpong.tableCenter.x, 0.82, courts.pingpong.tableCenter.z);
  ppBall.castShadow = true;
  scene.add(ppBall);

  // 3D Feathered Badminton Shuttlecock (Cork hemisphere + flared white feather cone skirt)
  const shuttleGroup = new THREE.Group();
  const cork = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
  );
  const skirt = new THREE.Mesh(
    new THREE.ConeGeometry(0.056, 0.095, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide })
  );
  skirt.position.y = 0.052;
  skirt.rotation.x = Math.PI;
  const redBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.027, 0.004, 6, 14),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  redBand.rotation.x = Math.PI / 2;
  redBand.position.y = 0.012;
  shuttleGroup.add(cork, skirt, redBand);
  shuttleGroup.position.set(courts.badminton.courtCenter.x, 1.2, courts.badminton.courtCenter.z + 1.5);
  scene.add(shuttleGroup);

  function createPingPongPaddleMesh() {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.014, 18),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
    );
    blade.rotation.x = Math.PI / 2;
    blade.position.y = 0.14;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.019, 0.11, 10),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 })
    );
    handle.position.y = 0.04;
    g.add(blade, handle);
    return g;
  }

  function createBadmintonRacketMesh() {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.008, 0.38, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
    );
    shaft.position.y = 0.19;
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.008, 8, 22),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5, roughness: 0.3 })
    );
    hoop.scale.set(0.82, 1.12, 1);
    hoop.position.y = 0.50;
    const strings = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 18),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.26, side: THREE.DoubleSide })
    );
    strings.scale.set(0.80, 1.10, 1);
    strings.position.y = 0.50;
    g.add(shaft, hoop, strings);
    return g;
  }

  // AI Ping-Pong Sparring Partner (Varsity Athlete!)
  const ppOpponent = createPersonMesh({ model: 'athlete_male.glb', phaseOffset: 0.4 });
  ppOpponent.position.copy(courts.pingpong.opponentPos);
  ppOpponent.rotation.y = 0; // Facing +Z across table toward player!
  const ppOppBubble = createSpeechBubbleSprite('🏓 来切磋两局旋球！', '#93c5fd');
  ppOppBubble.position.set(0, 1.98, 0);
  ppOpponent.add(ppOppBubble);
  const ppOppPaddle = createPingPongPaddleMesh();
  ppOppPaddle.position.set(-0.28, 0.96, 0.32);
  ppOpponent.add(ppOppPaddle);
  scene.add(ppOpponent);

  // AI Badminton Sparring Partner (Sporty Tracksuit Female!)
  const bmOpponent = createPersonMesh({ model: 'sporty_female.glb', phaseOffset: 1.1 });
  bmOpponent.position.copy(courts.badminton.opponentPos);
  bmOpponent.rotation.y = 0; // Facing +Z across net toward player!
  const bmOppBubble = createSpeechBubbleSprite('🏸 来对拉高远球与扣杀！', '#6ee7b7');
  bmOppBubble.position.set(0, 1.92, 0);
  bmOpponent.add(bmOppBubble);
  const bmOppRacket = createBadmintonRacketMesh();
  bmOppRacket.position.set(-0.30, 1.05, 0.32);
  bmOpponent.add(bmOppRacket);
  scene.add(bmOpponent);

  // Player handheld 3D Ping-Pong Paddle & Badminton Racket (visible during active rallies!)
  const playerPaddle = createPingPongPaddleMesh();
  playerPaddle.visible = false;
  scene.add(playerPaddle);

  const playerRacket = createBadmintonRacketMesh();
  playerRacket.visible = false;
  scene.add(playerRacket);

  // ==================== 3. SPORT STATE ====================
  const sportState = {
    mode: null, // null | 'basketball' | 'pingpong' | 'badminton'
    inPlayground: false,
    aimDir: 0, // -1 = Left, 0 = Center, +1 = Right
    swingTimer: 0,

    // Basketball state
    bball: {
      hasBall: true,
      angleDeg: 52,
      powerPct: 100, // 80..120% (100% = exact analytical swish speed!)
      charging: false,
      chargePhase: 0,
      inFlight: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      scoredThisShot: false,
      hitBackboard: false,
      score: 0,
      streak: 0,
      attempts: 0,
      dribblePhase: 0,
      lastV0: 8.5,
      lastApex: 4.1
    },

    // Ping-Pong state
    pp: {
      inPlay: false,
      waitingServe: true,
      lastHitter: 'ai', // 'player' | 'ai'
      bouncesOnSide: 0,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(), // rad/s angular velocity vector for Magnus force!
      playerScore: 0,
      aiScore: 0,
      rally: 0,
      queuedShot: null,
      queueTimer: 0,
      lastShotDesc: '待发球'
    },

    // Badminton state
    bm: {
      inPlay: false,
      waitingServe: true,
      lastHitter: 'ai',
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      playerScore: 0,
      aiScore: 0,
      rally: 0,
      playerJumpY: 0,
      playerJumpVel: 0,
      queuedShot: null,
      queueTimer: 0,
      lastShotDesc: '待发球'
    }
  };

  let trailCount = 0;
  function pushTrail(pt, colorHex) {
    trailLine.material.color.setHex(colorHex);
    if (trailCount < TRAIL_LEN) {
      trailPts[trailCount].copy(pt);
      trailCount++;
    } else {
      for (let i = 0; i < TRAIL_LEN - 1; i++) trailPts[i].copy(trailPts[i + 1]);
      trailPts[TRAIL_LEN - 1].copy(pt);
    }
    for (let i = 0; i < trailCount; i++) {
      trailArr[i * 3] = trailPts[i].x;
      trailArr[i * 3 + 1] = trailPts[i].y;
      trailArr[i * 3 + 2] = trailPts[i].z;
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.setDrawRange(0, trailCount);
    trailLine.visible = trailCount >= 2;
  }

  function clearTrail() {
    trailCount = 0;
    trailGeo.setDrawRange(0, 0);
    trailLine.visible = false;
  }

  // ==================== 4. ANALYTICAL & AERODYNAMIC PARABOLA SOLVERS ====================
  function computeBasketballLaunchVelocity(releasePos, angleDeg, powerPct = 100) {
    const rim = courts.basketball.hoopRim;
    const dx = rim.x - releasePos.x;
    const dz = rim.z - releasePos.z;
    const d = Math.max(0.8, Math.hypot(dx, dz));
    const dy = rim.y - releasePos.y;

    // Ensure launch angle exceeds elevation angle to rim by at least 8 deg
    const minDeg = THREE.MathUtils.radToDeg(Math.atan2(Math.max(0, dy + 0.35), d)) + 8;
    const theta = THREE.MathUtils.degToRad(Math.max(angleDeg, minDeg));
    const cosT = Math.cos(theta);
    const denom = 2 * cosT * cosT * Math.max(0.25, d * Math.tan(theta) - dy);
    const vIdeal = Math.sqrt((GRAVITY * d * d) / denom);
    const vActual = vIdeal * (powerPct / 100);

    const ux = dx / d;
    const uz = dz / d;
    return new THREE.Vector3(
      ux * vActual * cosT,
      vActual * Math.sin(theta),
      uz * vActual * cosT
    );
  }

  function updateParabolicPreviewArc(points, ringPos = null, arcColor = 0xfde047) {
    const n = Math.min(MAX_ARC_PTS, points.length);
    for (let i = 0; i < n; i++) {
      arcPositions[i * 3] = points[i].x;
      arcPositions[i * 3 + 1] = points[i].y;
      arcPositions[i * 3 + 2] = points[i].z;
    }
    arcGeo.attributes.position.needsUpdate = true;
    arcGeo.setDrawRange(0, n);
    arcMat.color.setHex(arcColor);
    arcLine.computeLineDistances();
    arcLine.visible = n >= 2;

    if (ringPos) {
      targetRing.position.copy(ringPos);
      targetRing.visible = true;
    } else {
      targetRing.visible = false;
    }
  }

  // ==================== 5. UI CONTROL DOCK BINDING ====================
  const elDock = document.getElementById('sports-control-dock');
  const elTitle = document.getElementById('sports-dock-title');
  const elScore = document.getElementById('sports-dock-score');
  const elTelemetry = document.getElementById('sports-dock-telemetry');
  const elButtons = document.getElementById('sports-dock-buttons');

  function renderDockButtons() {
    if (!elDock || !elButtons) return;
    if (!sportState.mode && !sportState.inPlayground) {
      elDock.classList.add('hidden');
      arcLine.visible = false;
      targetRing.visible = false;
      playerPaddle.visible = false;
      playerRacket.visible = false;
      clearTrail();
      return;
    }
    elDock.classList.remove('hidden');
    elButtons.innerHTML = '';

    const addBtn = (label, cls, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `sport-ctrl-btn ${cls || ''}`.trim();
      b.textContent = label;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        sound.ensure();
        onClick();
      });
      elButtons.appendChild(b);
      return b;
    };

    if (!sportState.mode && sportState.inPlayground) {
      // Standby Playground Free-Sport Selector Bar!
      addBtn('🏀 打篮球 (抛物线投篮)', 'primary-shot', () => enterSport('basketball'));
      addBtn('🏓 打乒乓球 (旋球对打)', 'accent-shot', () => enterSport('pingpong'));
      addBtn('🏸 打羽毛球 (阻尼扣杀)', 'accent-shot', () => enterSport('badminton'));
      if (typeof onPlaySoccer === 'function') {
        addBtn('⚽ 绿茵抽射足球', '', () => onPlaySoccer());
      }
      updateDockHeader();
      return;
    }

    // Quick sport switcher pills right on top/left!
    addBtn('🏀 篮球', sportState.mode === 'basketball' ? 'active-mode' : 'switch-pill', () => enterSport('basketball'));
    addBtn('🏓 乒乓球', sportState.mode === 'pingpong' ? 'active-mode' : 'switch-pill', () => enterSport('pingpong'));
    addBtn('🏸 羽毛球', sportState.mode === 'badminton' ? 'active-mode' : 'switch-pill', () => enterSport('badminton'));

    if (sportState.mode === 'basketball') {
      addBtn('📐 仰角 - (R)', '', () => adjustBasketballAngle(-3));
      addBtn('📐 仰角 + (T)', '', () => adjustBasketballAngle(+3));
      addBtn('⚡ 力度 -', '', () => adjustBasketballPower(-4));
      addBtn('⚡ 力度 +', '', () => adjustBasketballPower(+4));
      addBtn('🎯 精准投篮 (Space)', 'primary-shot', () => shootBasketball(true));
      addBtn('🎲 换位三分点', '', () => movePlayerToThreePointSpot());
    } else if (sportState.mode === 'pingpong') {
      addBtn('◀ 左线', sportState.aimDir === -1 ? 'aim-selected' : '', () => setAimDir(-1));
      addBtn('● 中路', sportState.aimDir === 0 ? 'aim-selected' : '', () => setAimDir(0));
      addBtn('右线 ▶', sportState.aimDir === 1 ? 'aim-selected' : '', () => setAimDir(1));
      addBtn('🏓 发球 (Space)', 'primary-shot', () => playerHitPingPong('serve'));
      addBtn('⚡ 上旋快抽 (J)', 'accent-shot', () => playerHitPingPong('topspin'));
      addBtn('🌀 下旋削吊 (K)', '', () => playerHitPingPong('chop'));
      addBtn('💥 大力扣杀 (L)', 'smash-shot', () => playerHitPingPong('smash'));
    } else if (sportState.mode === 'badminton') {
      addBtn('◀ 左场', sportState.aimDir === -1 ? 'aim-selected' : '', () => setAimDir(-1));
      addBtn('● 中场', sportState.aimDir === 0 ? 'aim-selected' : '', () => setAimDir(0));
      addBtn('右场 ▶', sportState.aimDir === 1 ? 'aim-selected' : '', () => setAimDir(1));
      addBtn('🏸 发高远球 (Space)', 'primary-shot', () => playerHitBadminton('serve'));
      addBtn('🌈 高远球 (J)', 'accent-shot', () => playerHitBadminton('clear'));
      addBtn('🪶 网前吊球 (K)', '', () => playerHitBadminton('drop'));
      addBtn('💥 跳起扣杀 (L)', 'smash-shot', () => playerHitBadminton('smash'));
    }

    if (typeof onPlaySoccer === 'function') {
      addBtn('⚽ 足球', 'switch-pill', () => {
        exitSport(true);
        onPlaySoccer();
      });
    }
    addBtn('🚪 退出专项 (Q)', 'exit-sport', () => exitSport());
  }

  function updateDockHeader() {
    if (!elDock) return;
    if (!sportState.mode) {
      if (sportState.inPlayground) {
        elTitle.textContent = '🏟️ 综合操场自由运动台 · 点击按钮随时开打';
        elScore.textContent = `篮球 ${sportState.bball.score}分 · 乒乓 ${sportState.pp.playerScore}胜 · 羽球 ${sportState.bm.playerScore}胜`;
        elTelemetry.textContent = '自由走上球场或直接点击下方按钮，切换【篮球抛物线投篮 / 乒乓球马格努斯旋球 / 羽毛球气动阻尼对拉 / 绿茵足球】！';
      }
      return;
    }
    if (sportState.mode === 'basketball') {
      const rim = courts.basketball.hoopRim;
      const dist = Math.hypot(player.pos.x - rim.x, player.pos.z - rim.z);
      const ptsType = dist >= 5.68 ? '三分线外 3分' : '两分区域 2分';
      elTitle.textContent = '🏀 篮球自由投篮 · 真实抛物线弹道构造';
      elScore.textContent = `得分 ${sportState.bball.score} · 连中 ${sportState.bball.streak}🔥`;
      elTelemetry.textContent = `距篮筐 ${dist.toFixed(1)}m [${ptsType}] · 仰角 θ=${sportState.bball.angleDeg}° · 初速 v₀=${sportState.bball.lastV0.toFixed(1)}m/s · 弧顶 H=${sportState.bball.lastApex.toFixed(2)}m · 力度 ${sportState.bball.powerPct}%（WASD 全场自由运球）`;
    } else if (sportState.mode === 'pingpong') {
      const aimTxt = sportState.aimDir < 0 ? '左斜线' : sportState.aimDir > 0 ? '右斜线' : '中路';
      const queueTxt = sportState.pp.queuedShot ? ' · [已预输入挥拍⚡]' : '';
      elTitle.textContent = '🏓 乒乓球马格努斯旋球对打';
      elScore.textContent = `1号 ${sportState.pp.playerScore} : ${sportState.pp.aiScore} 校队学长 · 回合 ${sportState.pp.rally}`;
      elTelemetry.textContent = `线路：${aimTxt} · 状态：${sportState.pp.waitingServe ? '点击【发球】或按 Space 开球' : sportState.pp.lastShotDesc}${queueTxt}（WASD 自由移动接球）`;
    } else if (sportState.mode === 'badminton') {
      const aimTxt = sportState.aimDir < 0 ? '左半场' : sportState.aimDir > 0 ? '右半场' : '中场';
      const queueTxt = sportState.bm.queuedShot ? ' · [已预输入挥拍⚡]' : '';
      elTitle.textContent = '🏸 羽毛球气动阻尼抛物线对拉';
      elScore.textContent = `1号 ${sportState.bm.playerScore} : ${sportState.bm.aiScore} 羽球学姐 · 对拉 ${sportState.bm.rally}拍`;
      elTelemetry.textContent = `落点：${aimTxt} · 状态：${sportState.bm.waitingServe ? '点击【发高远球】或按 Space 开球' : sportState.bm.lastShotDesc}${queueTxt}（WASD 全场自由跑位）`;
    }
  }

  function setAimDir(dir) {
    sportState.aimDir = dir;
    renderDockButtons();
    updateDockHeader();
  }

  // ==================== 6. ENTER / EXIT & SPORT ACTIONS ====================
  function enterSport(mode) {
    sportState.mode = mode;
    sportState.swingTimer = 0;
    sportState.pp.queuedShot = null;
    sportState.bm.queuedShot = null;
    playerPaddle.visible = mode === 'pingpong';
    playerRacket.visible = mode === 'badminton';
    clearTrail();

    if (mode === 'basketball') {
      const c = courts.basketball;
      if (Math.hypot(player.pos.x - c.defaultPlayerPos.x, player.pos.z - c.defaultPlayerPos.z) > 9.5) {
        player.pos.copy(c.defaultPlayerPos);
      }
      player.yaw = Math.atan2(-(c.hoopRim.x - player.pos.x), -(c.hoopRim.z - player.pos.z));
      player.pitch = 0.08;
      sportState.bball.hasBall = true;
      sportState.bball.inFlight = false;
      sportState.bball.powerPct = 100;
      showToast('🏀 已进入篮球自由运动！WASD 全场自由运球跑位，按钮或 R/T/Space 控制抛物线仰角与投篮！', 'success');
    } else if (mode === 'pingpong') {
      const c = courts.pingpong;
      player.pos.copy(c.defaultPlayerPos);
      player.yaw = 0; // Look North (-Z) across ping-pong table!
      player.pitch = -0.20;
      sportState.pp.inPlay = false;
      sportState.pp.waitingServe = true;
      ppBall.position.set(player.pos.x, 1.02, c.tableCenter.z + 1.32);
      showToast('🏓 已进入乒乓球对打！点击按钮或按 Space发球，J上旋快抽 / K下旋削吊 / L扣杀！', 'success');
    } else if (mode === 'badminton') {
      const c = courts.badminton;
      player.pos.copy(c.defaultPlayerPos);
      player.yaw = 0; // Look North (-Z) across badminton net!
      player.pitch = -0.04;
      sportState.bm.inPlay = false;
      sportState.bm.waitingServe = true;
      shuttleGroup.position.set(player.pos.x + 0.25, 1.15, player.pos.z - 0.45);
      showToast('🏸 已进入羽毛球对拉！WASD 全半场自由跑位，Space发球，J高远球 / K网前吊球 / L跳起扣杀！', 'success');
    }

    renderDockButtons();
    updateDockHeader();
  }

  function exitSport(silent = false) {
    if (!sportState.mode) return;
    sportState.mode = null;
    sportState.bball.inFlight = false;
    sportState.pp.inPlay = false;
    sportState.pp.queuedShot = null;
    sportState.bm.inPlay = false;
    sportState.bm.queuedShot = null;
    playerPaddle.visible = false;
    playerRacket.visible = false;
    arcLine.visible = false;
    targetRing.visible = false;
    clearTrail();
    bballMesh.position.set(101.5, 0.16, 19.6);
    renderDockButtons();
    if (!silent) {
      showToast('🏃 已退出球类专项控制，继续自由探索校园！', 'info');
    }
  }

  // -------------------- Basketball Controls --------------------
  function adjustBasketballAngle(delta) {
    sportState.bball.angleDeg = THREE.MathUtils.clamp(sportState.bball.angleDeg + delta, 40, 68);
    updateDockHeader();
  }

  function adjustBasketballPower(delta) {
    sportState.bball.powerPct = THREE.MathUtils.clamp(sportState.bball.powerPct + delta, 80, 120);
    updateDockHeader();
  }

  function movePlayerToThreePointSpot() {
    const spots = [
      new THREE.Vector3(101.5, 0, 20.6), // Top of the key 3-pt (6.25m)
      new THREE.Vector3(96.6, 0, 18.2),  // Left 45-deg wing 3-pt
      new THREE.Vector3(106.4, 0, 18.2), // Right 45-deg wing 3-pt
      new THREE.Vector3(101.5, 0, 18.6)  // Free-throw line
    ];
    const pick = spots[Math.floor(Math.random() * spots.length)];
    player.pos.copy(pick);
    const rim = courts.basketball.hoopRim;
    player.yaw = Math.atan2(-(rim.x - player.pos.x), -(rim.z - player.pos.z));
    sportState.bball.hasBall = true;
    sportState.bball.inFlight = false;
    sportState.bball.powerPct = 100;
    sound.playClick();
    updateDockHeader();
  }

  function getBasketballReleasePos() {
    const rim = courts.basketball.hoopRim;
    const dx = rim.x - player.pos.x;
    const dz = rim.z - player.pos.z;
    const len = Math.max(0.1, Math.hypot(dx, dz));
    return new THREE.Vector3(
      player.pos.x + (dx / len) * 0.42,
      player.pos.y + 1.98,
      player.pos.z + (dz / len) * 0.42
    );
  }

  function shootBasketball(autoResetPowerIfNeeded = false) {
    const b = sportState.bball;
    if (b.inFlight) {
      // Instant rebound grab if ball is already descending low
      if (b.pos.y < 1.8) {
        b.inFlight = false;
        b.hasBall = true;
        clearTrail();
      } else {
        return;
      }
    }
    const release = getBasketballReleasePos();
    const v0 = computeBasketballLaunchVelocity(release, b.angleDeg, b.powerPct);
    b.pos.copy(release);
    b.vel.copy(v0);
    b.hasBall = false;
    b.inFlight = true;
    b.scoredThisShot = false;
    b.hitBackboard = false;
    b.attempts++;
    b.shotDist = Math.hypot(player.pos.x - courts.basketball.hoopRim.x, player.pos.z - courts.basketball.hoopRim.z);
    clearTrail();
    pushTrail(b.pos, 0xf97316);
    sound.playBookPack();
    if (autoResetPowerIfNeeded) updateDockHeader();
  }

  // -------------------- Ping-Pong Controls --------------------
  function playerHitPingPong(shotType, fromQueue = false) {
    const pp = sportState.pp;
    const tc = courts.pingpong.tableCenter;
    const halfL = courts.pingpong.tableLength / 2; // 1.37m
    const halfW = courts.pingpong.tableWidth / 2;  // 0.7625m

    if (shotType === 'serve' || pp.waitingServe || !pp.inPlay) {
      pp.waitingServe = false;
      pp.inPlay = true;
      pp.queuedShot = null;
      pp.lastHitter = 'player';
      pp.bouncesOnSide = 0;
      pp.rally = 1;
      const sx = THREE.MathUtils.clamp(player.pos.x, tc.x - halfW * 0.85, tc.x + halfW * 0.85);
      pp.pos.set(sx, tc.y + 0.24, tc.z + halfL - 0.12);
      const targetX = tc.x + sportState.aimDir * 0.46;
      const vx = (targetX - sx) * 1.45;
      pp.vel.set(vx, -1.75, -5.25);
      pp.spin.set(28, 0, 0);
      pp.lastShotDesc = '下蹲发球 v₀=5.6m/s · 上旋 ω=+28rad/s';
      sportState.swingTimer = 0.28;
      clearTrail();
      pushTrail(pp.pos, 0xfbbf24);
      sound.playClick();
      updateDockHeader();
      return true;
    }

    // Queue shot if ball is still flying toward net or slightly ahead of strike zone!
    const reach = Math.hypot(player.pos.x - pp.pos.x, (player.pos.z - 0.45) - pp.pos.z);
    if ((pp.pos.z < tc.z - 0.12 && pp.vel.z < 0) || pp.lastHitter === 'player' || reach > 2.45) {
      if (!fromQueue) {
        pp.queuedShot = shotType;
        pp.queueTimer = 1.15;
        updateDockHeader();
        if (reach > 2.45 && pp.pos.z >= tc.z) {
          showToast('🏃 已预输入挥拍！快用 A / D 移步靠近来球自动击回！', 'info');
        }
      }
      return false;
    }

    pp.queuedShot = null;
    const targetX = tc.x + sportState.aimDir * 0.52 + (Math.random() - 0.5) * 0.10;
    let targetZ = tc.z - 0.95;
    let flightT = 0.44;
    let spinX = 0;

    if (shotType === 'topspin') {
      targetZ = tc.z - 1.06;
      flightT = 0.36;
      spinX = -58;
      pp.lastShotDesc = '正手上旋快抽 ω=-58rad/s (马格努斯急坠弧圈)';
    } else if (shotType === 'chop') {
      targetZ = tc.z - 0.68;
      flightT = 0.60;
      spinX = +36;
      pp.lastShotDesc = '下旋削吊 ω=+36rad/s (马格努斯升力飘弧)';
    } else if (shotType === 'smash') {
      targetZ = tc.z - 1.12;
      flightT = 0.26;
      spinX = -35;
      pp.lastShotDesc = '暴力扣杀 飞行0.26s · 高速低平抛物线';
    }

    const kMagnus = 0.0022;
    const vz = (targetZ - pp.pos.z) / flightT;
    const vx = (targetX - pp.pos.x) / flightT;
    const effAy = -GRAVITY + kMagnus * (spinX * Math.abs(vz));
    const hitY = Math.max(pp.pos.y, tc.y + 0.14);
    pp.pos.y = hitY;
    const vy = ((tc.y + 0.036) - hitY - 0.5 * effAy * flightT * flightT) / flightT;

    pp.vel.set(vx, vy, vz);
    pp.spin.set(spinX, sportState.aimDir * 12, 0);
    pp.lastHitter = 'player';
    pp.bouncesOnSide = 0;
    pp.rally++;
    sportState.swingTimer = 0.32;
    clearTrail();
    pushTrail(pp.pos, shotType === 'smash' ? 0xef4444 : shotType === 'chop' ? 0x38bdf8 : 0xfbbf24);
    sound.playClick();
    updateDockHeader();
    return true;
  }

  // -------------------- Badminton Controls --------------------
  const BM_DRAG_CD = 0.135; // Real BWF shuttlecock quadratic drag (rho*Cd*A / 2m ≈ 0.135 m^-1, terminal speed ~8.5 m/s)

  function solveBadmintonVelocity(startPos, targetPos, launchDeg) {
    const dx = targetPos.x - startPos.x;
    const dz = targetPos.z - startPos.z;
    const horizDist = Math.max(1.0, Math.hypot(dx, dz));
    const ux = dx / horizDist;
    const uz = dz / horizDist;
    const theta = THREE.MathUtils.degToRad(launchDeg);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Binary-search initial speed v0 in [6, 42] m/s under quadratic aerodynamic drag so shuttle lands right at horizDist!
    let lo = 6.0;
    let hi = 42.0;
    for (let iter = 0; iter < 16; iter++) {
      const mid = 0.5 * (lo + hi);
      let x = 0;
      let y = startPos.y;
      let vx = mid * cosT;
      let vy = mid * sinT;
      const dtStep = 0.025;
      for (let s = 0; s < 140; s++) {
        const sp = Math.hypot(vx, vy);
        vx -= BM_DRAG_CD * sp * vx * dtStep;
        vy += (-GRAVITY - BM_DRAG_CD * sp * vy) * dtStep;
        x += vx * dtStep;
        y += vy * dtStep;
        if (y <= 0.06 && vy < 0) break;
      }
      if (x < horizDist) lo = mid;
      else hi = mid;
    }
    const v0 = 0.5 * (lo + hi);
    return new THREE.Vector3(ux * v0 * cosT, v0 * sinT, uz * v0 * cosT);
  }

  function simulateBadmintonPreview(startPos, vel0) {
    const pts = [startPos.clone()];
    const p = startPos.clone();
    const v = vel0.clone();
    const dtStep = 0.03;
    let land = null;
    for (let i = 0; i < MAX_ARC_PTS - 1; i++) {
      const sp = v.length();
      v.x -= BM_DRAG_CD * sp * v.x * dtStep;
      v.y += (-GRAVITY - BM_DRAG_CD * sp * v.y) * dtStep;
      v.z -= BM_DRAG_CD * sp * v.z * dtStep;
      p.addScaledVector(v, dtStep);
      pts.push(p.clone());
      if (p.y <= 0.05 && v.y < 0) {
        land = new THREE.Vector3(p.x, 0.04, p.z);
        break;
      }
    }
    return { pts, land };
  }

  function playerHitBadminton(shotType, fromQueue = false) {
    const bm = sportState.bm;
    const cc = courts.badminton.courtCenter;

    if (shotType === 'serve' || bm.waitingServe || !bm.inPlay) {
      bm.waitingServe = false;
      bm.inPlay = true;
      bm.queuedShot = null;
      bm.lastHitter = 'player';
      bm.rally = 1;
      bm.pos.set(player.pos.x + 0.2, 1.18, Math.max(cc.z + 1.98, player.pos.z - 0.35));
      const target = new THREE.Vector3(cc.x + sportState.aimDir * 2.05, 0.05, cc.z - 5.1);
      bm.vel.copy(solveBadmintonVelocity(bm.pos, target, 54));
      bm.lastShotDesc = `高远发球 θ=54° · 初速 v₀=${bm.vel.length().toFixed(1)}m/s · 阻尼 Cd=0.135`;
      sportState.swingTimer = 0.34;
      clearTrail();
      pushTrail(bm.pos, 0x34d399);
      sound.playBookPack();
      updateDockHeader();
      return true;
    }

    const horizReach = Math.hypot(player.pos.x - bm.pos.x, player.pos.z - bm.pos.z);
    if ((bm.pos.z < cc.z - 0.15 && bm.vel.z < 0) || bm.lastHitter === 'player' || horizReach > 2.95) {
      if (!fromQueue) {
        bm.queuedShot = shotType;
        bm.queueTimer = 1.45;
        updateDockHeader();
        if (horizReach > 2.95 && bm.lastHitter === 'ai') {
          showToast('🏃 已预输入挥拍！快用 WASD 跑向绿色落点圈自动完成击球！', 'info');
        }
      }
      return false;
    }

    bm.queuedShot = null;
    let targetZ = cc.z - 5.3;
    let launchDeg = 50;
    let trailCol = 0x38bdf8;
    let labelPrefix = '高远球';

    if (shotType === 'clear') {
      targetZ = cc.z - 5.65;
      launchDeg = 53;
      trailCol = 0x38bdf8;
      labelPrefix = '后场高远球';
    } else if (shotType === 'drop') {
      targetZ = cc.z - 2.05;
      launchDeg = 28;
      trailCol = 0xfde047;
      labelPrefix = '网前轻吊球';
    } else if (shotType === 'smash') {
      bm.playerJumpVel = 4.2;
      bm.pos.y = Math.max(bm.pos.y, 2.38);
      targetZ = cc.z - 3.95;
      launchDeg = -7;
      trailCol = 0xef4444;
      labelPrefix = '跳起大力扣杀';
    }

    const target = new THREE.Vector3(
      cc.x + sportState.aimDir * 2.25 + (Math.random() - 0.5) * 0.25,
      0.05,
      targetZ
    );
    bm.pos.y = Math.max(0.85, bm.pos.y);
    bm.vel.copy(solveBadmintonVelocity(bm.pos, target, launchDeg));
    bm.lastShotDesc = `${labelPrefix} θ=${launchDeg}° · 初速 v₀=${bm.vel.length().toFixed(1)}m/s · 阻尼急坠`;
    bm.lastHitter = 'player';
    bm.rally++;
    sportState.swingTimer = 0.36;
    clearTrail();
    pushTrail(bm.pos, trailCol);
    sound.playBookPack();
    updateDockHeader();
    return true;
  }

  // ==================== 7. KEYBOARD SHORTCUT HANDLER ====================
  function handleKeyDown(code) {
    if (!sportState.mode) return false;
    if (code === 'KeyQ') {
      exitSport();
      return true;
    }
    if (sportState.mode === 'basketball') {
      if (code === 'KeyR') { adjustBasketballAngle(-3); return true; }
      if (code === 'KeyT') { adjustBasketballAngle(+3); return true; }
      if (code === 'Space') { shootBasketball(true); return true; }
    } else if (sportState.mode === 'pingpong') {
      if (code === 'Space' || code === 'Digit1') { playerHitPingPong('serve'); return true; }
      if (code === 'KeyJ') { playerHitPingPong('topspin'); return true; }
      if (code === 'KeyK') { playerHitPingPong('chop'); return true; }
      if (code === 'KeyL') { playerHitPingPong('smash'); return true; }
      if (code === 'KeyZ') { setAimDir(-1); return true; }
      if (code === 'KeyX') { setAimDir(0); return true; }
      if (code === 'KeyC') { setAimDir(1); return true; }
    } else if (sportState.mode === 'badminton') {
      if (code === 'Space' || code === 'Digit1') { playerHitBadminton('serve'); return true; }
      if (code === 'KeyJ') { playerHitBadminton('clear'); return true; }
      if (code === 'KeyK') { playerHitBadminton('drop'); return true; }
      if (code === 'KeyL') { playerHitBadminton('smash'); return true; }
      if (code === 'KeyZ') { setAimDir(-1); return true; }
      if (code === 'KeyX') { setAimDir(0); return true; }
      if (code === 'KeyC') { setAimDir(1); return true; }
    }
    return false;
  }

  // ==================== 8. FRAME-BY-FRAME PHYSICS & AI RALLY UPDATE ====================
  function updateBasketball(dt) {
    const b = sportState.bball;
    const c = courts.basketball;
    const rim = c.hoopRim;

    // Auto-exit only if player walks far away from the sports plaza (> 24m)
    if (Math.hypot(player.pos.x - 101.5, player.pos.z - 21.5) > 24) {
      exitSport(true);
      return;
    }

    if (!b.inFlight) {
      // Live dribbling bounce beside player's right hand + live 3D parabolic trajectory preview arc!
      b.dribblePhase += dt * 7.2;
      const rightX = Math.cos(player.yaw) * 0.34 - Math.sin(player.yaw) * 0.42;
      const rightZ = -Math.sin(player.yaw) * 0.34 - Math.cos(player.yaw) * 0.42;
      const bounceY = 0.14 + Math.abs(Math.sin(b.dribblePhase)) * 0.72;
      bballMesh.position.set(player.pos.x + rightX, player.pos.y + bounceY, player.pos.z + rightZ);

      const rel = getBasketballReleasePos();
      const v0 = computeBasketballLaunchVelocity(rel, b.angleDeg, b.powerPct);
      b.lastV0 = v0.length();
      b.lastApex = rel.y + (v0.y * v0.y) / (2 * GRAVITY);
      const pts = [];
      const p = rel.clone();
      const v = v0.clone();
      for (let i = 0; i < 52; i++) {
        pts.push(p.clone());
        p.addScaledVector(v, 0.032);
        v.y -= GRAVITY * 0.032;
        if (p.y < 0.12 && v.y < 0) break;
      }
      updateParabolicPreviewArc(pts, new THREE.Vector3(rim.x, 3.06, rim.z), 0xfde047);
      updateDockHeader();
      return;
    }

    // Integrate true parabolic projectile flight in sub-steps for crisp backboard & rim collision!
    const subSteps = 3;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const prevY = b.pos.y;
      const prevZ = b.pos.z;
      b.vel.y -= GRAVITY * subDt;
      b.pos.addScaledVector(b.vel, subDt);

      // 1) Glass Backboard collision (z = 13.935, x in [100.6, 102.4], y in [2.90, 3.95])
      if (
        prevZ > c.backboardZ + 0.12 &&
        b.pos.z <= c.backboardZ + 0.12 &&
        Math.abs(b.pos.x - rim.x) <= 0.90 &&
        b.pos.y >= 2.88 &&
        b.pos.y <= 3.96
      ) {
        b.pos.z = c.backboardZ + 0.13;
        b.vel.z = Math.abs(b.vel.z) * 0.62;
        b.vel.x *= 0.72;
        b.hitBackboard = true;
      }

      // 2) Rim torus & Swish scoring check as ball crosses rim plane y = 3.05 downward!
      if (!b.scoredThisShot && prevY >= rim.y && b.pos.y < rim.y && b.vel.y < 0) {
        const radialErr = Math.hypot(b.pos.x - rim.x, b.pos.z - rim.z);
        if (radialErr <= 0.24) {
          b.scoredThisShot = true;
          const pts = (b.shotDist || 6.0) >= 5.68 ? 3 : 2;
          b.score += pts;
          b.streak++;
          b.vel.x *= 0.25;
          b.vel.z *= 0.25;
          sound.playCardBeep(true);
          const styleTxt = b.hitBackboard ? '打板入筐' : radialErr < 0.11 ? '完美空心入网' : '擦筐命中';
          showToast(`🏀 唰！！${styleTxt} +${pts}分！（距离 ${(b.shotDist || 6).toFixed(1)}m · 连中 ${b.streak} 球）`, 'success');
          if (b.streak % 3 === 0 && onRewardCard) {
            onRewardCard(2.0, `🔥 连续命中 ${b.streak} 记投篮！围观球友喝彩奖励校园卡 +¥2.0`);
          }
          updateDockHeader();
        } else if (radialErr <= 0.36) {
          // Rim iron rattle bounce!
          const nx = (b.pos.x - rim.x) / radialErr;
          const nz = (b.pos.z - rim.z) / radialErr;
          b.vel.y = Math.abs(b.vel.y) * 0.48;
          b.vel.x += nx * 2.1;
          b.vel.z += nz * 2.1;
          sound.playLock();
        }
      }

      // 3) Court floor bounce
      if (b.pos.y <= 0.14 && b.vel.y < 0) {
        b.pos.y = 0.14;
        b.vel.y = Math.abs(b.vel.y) * 0.62;
        b.vel.x *= 0.78;
        b.vel.z *= 0.78;
        if (!b.scoredThisShot && b.vel.y < 1.8) {
          if (b.streak > 0) b.streak = 0;
          b.inFlight = false;
          b.hasBall = true;
          clearTrail();
          updateDockHeader();
          break;
        }
        if (b.scoredThisShot && b.vel.y < 1.6) {
          b.inFlight = false;
          b.hasBall = true;
          clearTrail();
          break;
        }
      }
    }

    bballMesh.position.copy(b.pos);
    bballMesh.rotation.x -= dt * 8.0;
    if (b.inFlight) pushTrail(b.pos, 0xf97316);
  }

  function updatePingPong(dt) {
    const pp = sportState.pp;
    const c = courts.pingpong;
    const tc = c.tableCenter;
    const halfL = c.tableLength / 2; // 1.37
    const halfW = c.tableWidth / 2;  // 0.7625

    if (Math.hypot(player.pos.x - tc.x, player.pos.z - tc.z) > 16) {
      exitSport(true);
      return;
    }

    if (pp.waitingServe || !pp.inPlay) {
      ppBall.position.set(
        THREE.MathUtils.clamp(player.pos.x + 0.18, tc.x - 0.7, tc.x + 0.7),
        tc.y + 0.24,
        tc.z + halfL - 0.08
      );
      // Show preview serve arc over net onto opponent half!
      const pts = [];
      const p = ppBall.position.clone();
      const v = new THREE.Vector3((tc.x + sportState.aimDir * 0.46 - p.x) * 1.45, -1.75, -5.25);
      for (let i = 0; i < 42; i++) {
        pts.push(p.clone());
        v.y -= GRAVITY * 0.018;
        p.addScaledVector(v, 0.018);
        if (p.y <= tc.y + 0.036 && v.y < 0) {
          v.y = Math.abs(v.y) * 0.89;
        }
        if (p.z < tc.z - halfL) break;
      }
      updateParabolicPreviewArc(pts, new THREE.Vector3(tc.x + sportState.aimDir * 0.46, tc.y + 0.02, tc.z - 0.85), 0xfbbf24);
      ppOpponent.userData.playAnim?.('Idle', 0.25, 1.0);
      return;
    }

    arcLine.visible = false;
    if (pp.queuedShot) {
      pp.queueTimer -= dt;
      if (pp.queueTimer <= 0) {
        pp.queuedShot = null;
        updateDockHeader();
      } else if (pp.lastHitter === 'ai' && pp.pos.z >= tc.z - 0.08) {
        playerHitPingPong(pp.queuedShot, true);
      }
    }
    const kMagnus = 0.0022;
    const subSteps = 4;
    const subDt = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      const prevZ = pp.pos.z;
      // Magnus acceleration: a_M = kMagnus * (spin x vel)
      const magAcc = new THREE.Vector3().crossVectors(pp.spin, pp.vel).multiplyScalar(kMagnus);
      pp.vel.x += magAcc.x * subDt;
      pp.vel.y += (-GRAVITY + magAcc.y) * subDt;
      pp.vel.z += magAcc.z * subDt;
      pp.pos.addScaledVector(pp.vel, subDt);

      // Net collision at z = tc.z, height tc.y .. tc.y + 0.1525
      if ((prevZ - tc.z) * (pp.pos.z - tc.z) <= 0 && Math.abs(pp.pos.x - tc.x) <= halfW + 0.15) {
        if (pp.pos.y <= tc.y + c.netHeight + 0.02) {
          const playerWon = pp.lastHitter === 'ai';
          finishPingPongPoint(playerWon, playerWon ? '对手回球下网！你得 1 分！' : '惜败擦网不过！注意击球时机与高度');
          return;
        }
      }

      // Table surface bounce at y = tc.y + 0.036
      if (
        pp.pos.y <= tc.y + 0.036 &&
        pp.vel.y < 0 &&
        Math.abs(pp.pos.x - tc.x) <= halfW + 0.05 &&
        Math.abs(pp.pos.z - tc.z) <= halfL + 0.05
      ) {
        pp.pos.y = tc.y + 0.037;
        pp.vel.y = Math.abs(pp.vel.y) * 0.89;
        // Topspin accelerates slightly on table bounce; backspin checks forward speed!
        if (pp.vel.z < 0) {
          pp.vel.z += pp.spin.x * 0.012;
        } else {
          pp.vel.z -= pp.spin.x * 0.012;
        }
        pp.spin.multiplyScalar(0.75);
        sound.playStep(false);

        const onAiHalf = pp.pos.z < tc.z;
        if ((pp.lastHitter === 'player' && onAiHalf) || (pp.lastHitter === 'ai' && !onAiHalf)) {
          pp.bouncesOnSide++;
          if (pp.bouncesOnSide >= 2) {
            const playerWon = pp.lastHitter === 'player';
            finishPingPongPoint(playerWon, playerWon ? '🏓 漂亮旋球连跳两下得分！' : '球在己方台面连跳两下失分！');
            return;
          }
        }
      }

      // AI Opponent smart return when ball bounces onto AI half (z < tc.z - 0.55)
      if (pp.lastHitter === 'player' && pp.bouncesOnSide >= 1 && pp.pos.z < tc.z - 0.82 && pp.vel.z < 0) {
        const aiDiff = Math.abs(ppOpponent.position.x - pp.pos.x);
        if (aiDiff < 0.92) {
          // AI returns parabolic topspin/drive onto player's half (z in [tc.z + 0.72, tc.z + 1.12])
          const pTargetX = tc.x + (Math.random() - 0.5) * 1.05;
          const pTargetZ = tc.z + 0.82 + Math.random() * 0.30;
          const flightT = 0.44 + Math.random() * 0.10;
          const vz = (pTargetZ - pp.pos.z) / flightT;
          const vx = (pTargetX - pp.pos.x) / flightT;
          const vy = ((tc.y + 0.04) - pp.pos.y + 0.5 * GRAVITY * flightT * flightT) / flightT;
          pp.vel.set(vx, vy, vz);
          pp.spin.set(22, 0, 0);
          pp.lastHitter = 'ai';
          pp.bouncesOnSide = 0;
          pp.rally++;
          ppOpponent.userData.playAnim?.('Wave', 0.1, 1.8);
          updateSpeechBubbleSprite(ppOppBubble, pp.rally > 5 ? '🔥 好球！拉起来！' : '🏓 接我一记弧圈！', '#fde047');
          targetRing.position.set(pTargetX, tc.y + 0.02, pTargetZ);
          targetRing.visible = true;
          sound.playClick();
          updateDockHeader();
        }
      }

      // Out of bounds / floor drop
      if (pp.pos.y < 0.18 || Math.abs(pp.pos.z - tc.z) > 3.6) {
        let playerWon;
        if (pp.bouncesOnSide >= 1) {
          // Landed validly on target side and opponent missed it!
          playerWon = pp.lastHitter === 'player';
        } else {
          // Missed the target table half completely (out!)
          playerWon = pp.lastHitter === 'ai';
        }
        finishPingPongPoint(playerWon, playerWon ? '🎉 精彩制胜分！对手没接住！' : '球出界/漏接啦，点击【发球】再来一球！');
        return;
      }
    }

    // Smooth AI footwork tracking along X behind North end of table
    const desiredAiX = THREE.MathUtils.clamp(pp.pos.x, tc.x - 1.1, tc.x + 1.1);
    const dxAi = desiredAiX - ppOpponent.position.x;
    if (Math.abs(dxAi) > 0.04) {
      const move = Math.sign(dxAi) * Math.min(Math.abs(dxAi), 3.4 * dt);
      ppOpponent.position.x += move;
      ppOpponent.userData.playAnim?.('Walk', 0.18, 1.1);
    }

    ppBall.position.copy(pp.pos);
    pushTrail(pp.pos, 0xfbbf24);
  }

  function finishPingPongPoint(playerWon, msg) {
    const pp = sportState.pp;
    if (playerWon) {
      pp.playerScore++;
      sound.playCardBeep(true);
      showToast(`🏓 ${msg}（比分 ${pp.playerScore}:${pp.aiScore}）`, 'success');
      if (pp.playerScore % 3 === 0 && onRewardCard) {
        onRewardCard(1.5, '🏓 乒乓球连赢 3 分！球友请喝运动饮料 +¥1.5');
      }
    } else {
      pp.aiScore++;
      sound.playCardBeep(false);
      showToast(`🏓 ${msg}（比分 ${pp.playerScore}:${pp.aiScore}）`, 'info');
    }
    pp.inPlay = false;
    pp.waitingServe = true;
    targetRing.visible = false;
    clearTrail();
    updateDockHeader();
  }

  function updateBadminton(dt) {
    const bm = sportState.bm;
    const c = courts.badminton;
    const cc = c.courtCenter;

    if (Math.hypot(player.pos.x - cc.x, player.pos.z - cc.z) > 19) {
      exitSport(true);
      return;
    }

    // Update jump-smash vertical hop
    if (bm.playerJumpY > 0 || bm.playerJumpVel > 0) {
      bm.playerJumpY += bm.playerJumpVel * dt;
      bm.playerJumpVel -= GRAVITY * 1.35 * dt;
      if (bm.playerJumpY <= 0) {
        bm.playerJumpY = 0;
        bm.playerJumpVel = 0;
      }
    }

    if (bm.waitingServe || !bm.inPlay) {
      shuttleGroup.position.set(player.pos.x + 0.24, player.pos.y + 1.15, Math.max(cc.z + 1.2, player.pos.z - 0.4));
      shuttleGroup.rotation.set(0.4, 0, 0);
      const target = new THREE.Vector3(cc.x + sportState.aimDir * 2.05, 0.05, cc.z - 5.1);
      const v0 = solveBadmintonVelocity(shuttleGroup.position, target, 54);
      const sim = simulateBadmintonPreview(shuttleGroup.position, v0);
      updateParabolicPreviewArc(sim.pts, sim.land, 0x34d399);
      bmOpponent.userData.playAnim?.('Idle', 0.25, 1.0);
      return;
    }

    // Aerodynamic quadratic drag integration: dv/dt = g - C_d * ||v|| * v
    const subSteps = 3;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const prevZ = bm.pos.z;
      const speed = bm.vel.length();
      bm.vel.x -= BM_DRAG_CD * speed * bm.vel.x * subDt;
      bm.vel.y += (-GRAVITY - BM_DRAG_CD * speed * bm.vel.y) * subDt;
      bm.vel.z -= BM_DRAG_CD * speed * bm.vel.z * subDt;
      bm.pos.addScaledVector(bm.vel, subDt);

      // Net check at z = cc.z (top tape height = 1.524m)
      if ((prevZ - cc.z) * (bm.pos.z - cc.z) <= 0 && Math.abs(bm.pos.x - cc.x) <= 3.15) {
        if (bm.pos.y < c.netY) {
          const playerWon = bm.lastHitter === 'ai';
          finishBadmintonPoint(playerWon, playerWon ? '对手回球挂网！你得 1 分！' : '羽毛球挂网啦！试试【高远球 (J)】拉高抛物线过网');
          return;
        }
      }

      // AI Opponent chases & returns shuttlecock on North half-court (z < cc.z - 0.6)
      if (bm.lastHitter === 'player' && bm.pos.z < cc.z - 0.65 && bm.pos.y < 2.25 && bm.vel.y < 1.5) {
        const aiDist = Math.hypot(bmOpponent.position.x - bm.pos.x, bmOpponent.position.z - bm.pos.z);
        if (aiDist < 1.55 && bm.pos.y > 0.35) {
          // AI hits either a high deep clear or a mid-court drop back to player's half!
          const isDrop = Math.random() < 0.32;
          const pTarget = new THREE.Vector3(
            cc.x + (Math.random() - 0.5) * 4.2,
            0.05,
            cc.z + (isDrop ? 2.25 : 4.85 + Math.random() * 1.1)
          );
          const aiDeg = isDrop ? 30 : 52;
          bm.vel.copy(solveBadmintonVelocity(bm.pos, pTarget, aiDeg));
          bm.lastHitter = 'ai';
          bm.rally++;
          bmOpponent.userData.playAnim?.('Wave', 0.12, 1.7);
          updateSpeechBubbleSprite(bmOppBubble, isDrop ? '🪶 小心网前吊球！' : '🌈 看我高远球拉后场！', '#6ee7b7');
          sound.playBookPack();
          updateDockHeader();
        }
      }

      // Ground touch check
      if (bm.pos.y <= 0.05) {
        const inCourtX = Math.abs(bm.pos.x - cc.x) <= c.courtWidth / 2 + 0.12;
        const onAiHalf = bm.pos.z < cc.z && bm.pos.z >= cc.z - c.courtLength / 2 - 0.15;
        const onPlayerHalf = bm.pos.z > cc.z && bm.pos.z <= cc.z + c.courtLength / 2 + 0.15;

        let playerWon;
        let reason;
        if (bm.lastHitter === 'player') {
          playerWon = inCourtX && onAiHalf;
          reason = playerWon ? '🏸 羽毛球精准压线落地得分！' : '羽毛球出界啦！';
        } else {
          playerWon = !(inCourtX && onPlayerHalf);
          reason = playerWon ? '对手回球出界！你得 1 分！' : '羽毛球落在己方界内，快用 WASD 跑向绿色落点圈接球！';
        }
        finishBadmintonPoint(playerWon, reason);
        return;
      }
    }

    // Live predicted shuttlecock landing ring + remaining aerodynamic parabola arc when coming toward player!
    if (bm.queuedShot) {
      bm.queueTimer -= dt;
      if (bm.queueTimer <= 0) {
        bm.queuedShot = null;
        updateDockHeader();
      } else if (bm.lastHitter === 'ai' && bm.pos.z >= cc.z - 0.1) {
        playerHitBadminton(bm.queuedShot, true);
      }
    }
    if (bm.lastHitter === 'ai') {
      const sim = simulateBadmintonPreview(bm.pos, bm.vel);
      updateParabolicPreviewArc(sim.pts, sim.land, 0x4ade80);
    } else {
      arcLine.visible = false;
      targetRing.visible = false;
    }

    // AI Opponent 2D court footwork (moves across X and Z on North half-court!)
    let targetAiX = cc.x;
    let targetAiZ = cc.z - 3.9;
    if (bm.lastHitter === 'player') {
      const simAi = simulateBadmintonPreview(bm.pos, bm.vel);
      if (simAi.land) {
        targetAiX = THREE.MathUtils.clamp(simAi.land.x, cc.x - 2.8, cc.x + 2.8);
        targetAiZ = THREE.MathUtils.clamp(simAi.land.z, cc.z - 6.4, cc.z - 1.1);
      }
    }
    const dxAi = targetAiX - bmOpponent.position.x;
    const dzAi = targetAiZ - bmOpponent.position.z;
    const dAi = Math.hypot(dxAi, dzAi);
    if (dAi > 0.08) {
      const spAi = 4.6;
      const step = Math.min(dAi, spAi * dt);
      bmOpponent.position.x += (dxAi / dAi) * step;
      bmOpponent.position.z += (dzAi / dAi) * step;
      bmOpponent.rotation.y = Math.atan2(dxAi, dzAi);
      bmOpponent.userData.playAnim?.('Run', 0.18, 0.95);
    } else {
      bmOpponent.rotation.y = 0;
      bmOpponent.userData.playAnim?.('Idle', 0.22, 1.0);
    }

    // Orient shuttlecock cork nose along velocity vector!
    shuttleGroup.position.copy(bm.pos);
    if (bm.vel.lengthSq() > 0.05) {
      const dir = bm.vel.clone().normalize();
      shuttleGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    }
    pushTrail(bm.pos, 0x34d399);
  }

  function finishBadmintonPoint(playerWon, msg) {
    const bm = sportState.bm;
    if (playerWon) {
      bm.playerScore++;
      sound.playCardBeep(true);
      showToast(`🏸 ${msg}（比分 ${bm.playerScore}:${bm.aiScore}）`, 'success');
      if (bm.playerScore % 3 === 0 && onRewardCard) {
        onRewardCard(2.0, '🏸 羽毛球精彩制胜 3 分！羽球社奖励校园卡 +¥2.0');
      }
    } else {
      bm.aiScore++;
      sound.playCardBeep(false);
      showToast(`🏸 ${msg}（比分 ${bm.playerScore}:${bm.aiScore}）`, 'info');
    }
    bm.inPlay = false;
    bm.waitingServe = true;
    clearTrail();
    updateDockHeader();
  }

  function updatePlayerHandheldGear(dt) {
    if (sportState.swingTimer > 0) {
      sportState.swingTimer = Math.max(0, sportState.swingTimer - dt);
    }
    const swingPhase = sportState.swingTimer > 0 ? Math.sin((sportState.swingTimer / 0.34) * Math.PI) : 0;
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw);
    const rz = -Math.sin(player.yaw);

    if (sportState.mode === 'pingpong') {
      playerPaddle.visible = true;
      playerRacket.visible = false;
      const forwardDist = 0.48 + swingPhase * 0.22;
      const rightDist = 0.28 - swingPhase * 0.14;
      playerPaddle.position.set(
        player.pos.x + fx * forwardDist + rx * rightDist,
        player.pos.y + 1.18 + swingPhase * 0.10,
        player.pos.z + fz * forwardDist + rz * rightDist
      );
      playerPaddle.rotation.set(-0.35 - swingPhase * 0.75, player.yaw + swingPhase * 0.45, -0.35);
    } else if (sportState.mode === 'badminton') {
      playerPaddle.visible = false;
      playerRacket.visible = true;
      const jumpY = sportState.bm.playerJumpY;
      const forwardDist = 0.54 + swingPhase * 0.28;
      const rightDist = 0.34 - swingPhase * 0.16;
      playerRacket.position.set(
        player.pos.x + fx * forwardDist + rx * rightDist,
        player.pos.y + 1.16 + jumpY + swingPhase * 0.22,
        player.pos.z + fz * forwardDist + rz * rightDist
      );
      playerRacket.rotation.set(-0.28 - swingPhase * 1.05, player.yaw + swingPhase * 0.35, -0.22);
    } else {
      playerPaddle.visible = false;
      playerRacket.visible = false;
    }
  }

  function update(dt) {
    const insidePg =
      player.pos.y < 2.5 &&
      player.pos.x >= 22.0 &&
      player.pos.x <= 123.5 &&
      player.pos.z >= 9.5 &&
      player.pos.z <= 51.5;

    if (insidePg !== sportState.inPlayground) {
      sportState.inPlayground = insidePg;
      if (!sportState.mode) {
        renderDockButtons();
      }
    }

    if (!sportState.mode) {
      if (sportState.inPlayground) updateDockHeader();
      return;
    }

    updatePlayerHandheldGear(dt);
    if (sportState.mode === 'basketball') updateBasketball(dt);
    else if (sportState.mode === 'pingpong') updatePingPong(dt);
    else if (sportState.mode === 'badminton') updateBadminton(dt);
  }

  function getCameraJumpOffset() {
    return sportState.mode === 'badminton' ? sportState.bm.playerJumpY : 0;
  }

  return {
    enterSport,
    exitSport,
    handleKeyDown,
    update,
    getCameraJumpOffset,
    getActiveMode: () => sportState.mode,
    getStats: () => ({
      bballScore: sportState.bball.score,
      ppWins: sportState.pp.playerScore,
      bmWins: sportState.bm.playerScore
    })
  };
}
