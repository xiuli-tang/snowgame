import * as THREE from 'three';
import { createPersonMesh, createSpeechBubbleSprite, updateSpeechBubbleSprite } from './helpers.js';
import { sound } from './audio.js';

const GRAVITY = 9.81;

/**
 * High-Freedom Playground Ball Sports System (Basketball, Ping-Pong, Badminton)
 * Upgrades:
 *  1) Unobstructed Side HUD: compact left-side panel only shown during active sport (0 center-screen view blocking!).
 *  2) True 3D Dotted Bead Trajectory (1-draw-call InstancedMesh spheres) instead of abstract 1px wire:
 *     turns Emerald Green when your aimed 3D parabola will swish/bank into the hoop!
 *  3) High Player Control: Mouse camera yaw/pitch directly steers shot direction & arc in real time + hold-Space power charge
 *     or quick-tap shot + [E] driving layup; Mouse yaw continuously aims cross-court left/right in Ping-Pong & Badminton!
 *  4) Human-Like Balanced Kinematic AI (3 selectable levels: 休闲陪练 / 旗鼓相当 [default] / 校队主力):
 *     realistic reaction delay, footwork speed, short-ball & deep-ball coverage, and forced errors when pulled wide!
 */
export function buildPlaygroundSports(scene, world, { player, showToast, onRewardCard, onPlaySoccer } = {}) {
  const courts = world.refs.sportsCourts;
  const bballMesh = world.refs.basketball;

  // ==================== 1. 3D GLOWING TRAJECTORY BEADS (1-DRAW-CALL INSTANCED SPHERES!) ====================
  const NUM_BEADS = 24;
  const beadGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xe5a95c, transparent: true, opacity: 0.76 });
  const arcBeads = new THREE.InstancedMesh(beadGeo, beadMat, NUM_BEADS);
  arcBeads.visible = false;
  arcBeads.frustumCulled = false;
  scene.add(arcBeads);
  const _beadDummy = new THREE.Object3D();

  // Dynamic projectile flight ribbon
  const TRAIL_LEN = 20;
  const trailPts = Array.from({ length: TRAIL_LEN }, () => new THREE.Vector3());
  const trailArr = new Float32Array(TRAIL_LEN * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailArr, 3));
  trailGeo.setDrawRange(0, 0);
  const trailLine = new THREE.Line(
    trailGeo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 })
  );
  trailLine.visible = false;
  trailLine.frustumCulled = false;
  scene.add(trailLine);

  // Predicted landing / rim target ring
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.24, 24),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.visible = false;
  scene.add(targetRing);

  function hidePreviewBeads() {
    arcBeads.visible = false;
    targetRing.visible = false;
  }

  function updateParabolicBeads(points, ringPos = null, colorHex = 0xe5a95c, beadScale = 1.0) {
    if (!points || points.length < 4) {
      hidePreviewBeads();
      return;
    }
    beadMat.color.setHex(colorHex);
    const total = points.length;
    for (let i = 0; i < NUM_BEADS; i++) {
      // Skip the first 14% near the player's eye so bead #0 never clips into the 1st-person camera lens
      const frac = 0.14 + (i / (NUM_BEADS - 1)) * 0.86;
      const idx = Math.min(total - 1, Math.floor(frac * (total - 1)));
      const p = points[idx];
      const taper = (0.95 - (i / NUM_BEADS) * 0.42) * beadScale;
      _beadDummy.position.copy(p);
      _beadDummy.scale.setScalar(Math.max(0.24, taper));
      _beadDummy.updateMatrix();
      arcBeads.setMatrixAt(i, _beadDummy.matrix);
    }
    arcBeads.instanceMatrix.needsUpdate = true;
    arcBeads.visible = true;

    if (ringPos) {
      targetRing.material.color.setHex(colorHex);
      targetRing.position.copy(ringPos);
      targetRing.visible = true;
    } else {
      targetRing.visible = false;
    }
  }

  // ==================== 2. 3D BALLS, RACKETS & HUMAN-LIKE AI PARTNERS ====================
  const ppBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 12, 12),
    new THREE.MeshLambertMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.25 })
  );
  ppBall.position.set(courts.pingpong.tableCenter.x, 0.82, courts.pingpong.tableCenter.z);
  ppBall.castShadow = true;
  scene.add(ppBall);

  const shuttleGroup = new THREE.Group();
  const cork = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0xfef3c7 })
  );
  const skirt = new THREE.Mesh(
    new THREE.ConeGeometry(0.056, 0.095, 12, 1, true),
    new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })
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
      new THREE.CylinderGeometry(0.09, 0.09, 0.014, 14),
      new THREE.MeshLambertMaterial({ color: 0xdc2626 })
    );
    blade.rotation.x = Math.PI / 2;
    blade.position.y = 0.14;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.019, 0.11, 8),
      new THREE.MeshLambertMaterial({ color: 0x92400e })
    );
    handle.position.y = 0.04;
    g.add(blade, handle);
    return g;
  }

  function createBadmintonRacketMesh() {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.008, 0.38, 8),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    shaft.position.y = 0.19;
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.008, 8, 18),
      new THREE.MeshLambertMaterial({ color: 0x38bdf8 })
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

  // Friendly 1v1 Basketball Partner (can contest lightly in 1v1 mode!)
  const bbDefender = createPersonMesh({ model: 'summer_tee_male.glb', phaseOffset: 0.7 });
  bbDefender.position.set(101.5, 0, 16.8);
  bbDefender.visible = false;
  const bbDefBubble = createSpeechBubbleSprite('🏀 来单挑！防你投篮！', '#fde047');
  bbDefBubble.position.set(0, 1.94, 0);
  bbDefBubble.visible = false;
  bbDefender.add(bbDefBubble);
  scene.add(bbDefender);

  // AI Ping-Pong Partner
  const ppOpponent = createPersonMesh({ model: 'athlete_male.glb', phaseOffset: 0.4 });
  ppOpponent.position.copy(courts.pingpong.opponentPos);
  ppOpponent.rotation.y = 0;
  const ppOppBubble = createSpeechBubbleSprite('🏓 来切磋旋球！', '#93c5fd');
  ppOppBubble.position.set(0, 1.94, 0);
  ppOppBubble.visible = false;
  ppOpponent.add(ppOppBubble);
  const ppOppPaddle = createPingPongPaddleMesh();
  ppOppPaddle.position.set(-0.26, 0.94, 0.28);
  ppOpponent.add(ppOppPaddle);
  scene.add(ppOpponent);

  // AI Badminton Partner
  const bmOpponent = createPersonMesh({ model: 'sporty_female.glb', phaseOffset: 1.1 });
  bmOpponent.position.copy(courts.badminton.opponentPos);
  bmOpponent.rotation.y = 0;
  const bmOppBubble = createSpeechBubbleSprite('🏸 来拉高远与吊球！', '#6ee7b7');
  bmOppBubble.position.set(0, 1.92, 0);
  bmOppBubble.visible = false;
  bmOpponent.add(bmOppBubble);
  const bmOppRacket = createBadmintonRacketMesh();
  bmOppRacket.position.set(-0.28, 1.02, 0.28);
  bmOpponent.add(bmOppRacket);
  scene.add(bmOpponent);

  const playerPaddle = createPingPongPaddleMesh();
  playerPaddle.visible = false;
  scene.add(playerPaddle);

  const playerRacket = createBadmintonRacketMesh();
  playerRacket.visible = false;
  scene.add(playerRacket);

  // ==================== 3. BALANCED HUMAN-LIKE AI PROFILES & SPORT STATE ====================
  const AI_LEVELS = [
    { id: 'casual', label: '陪练', reaction: 0.24, ppSpeed: 2.45, ppReach: 0.62, bmSpeed: 3.45, bmReach: 1.24, errBase: 0.14 },
    { id: 'balanced', label: '适中', reaction: 0.15, ppSpeed: 3.15, ppReach: 0.72, bmSpeed: 4.25, bmReach: 1.38, errBase: 0.07 },
    { id: 'pro', label: '高手', reaction: 0.08, ppSpeed: 3.95, ppReach: 0.82, bmSpeed: 5.05, bmReach: 1.52, errBase: 0.03 }
  ];

  const sportState = {
    mode: null,
    aiLevelIdx: 1, // Default: ⚖️ 适中 (fair, human-like, outplay with angles & drop/smash combos!)
    aimBias: 0, // Optional manual bias (-1..+1) combined with live mouse yaw!
    swingTimer: 0,

    bball: {
      hasBall: true,
      vsDefender: false,
      angleOffsetDeg: 0, // Fine-tune offset on top of live mouse pitch!
      powerPct: 100,
      charging: false,
      chargeDir: 1,
      inFlight: false,
      willSwishPreview: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      scoredThisShot: false,
      hitBackboard: false,
      score: 0,
      streak: 0,
      attempts: 0,
      dribblePhase: 0,
      lastStatus: '鼠标瞄准篮筐 · 按 Space 投篮'
    },

    pp: {
      inPlay: false,
      waitingServe: true,
      lastHitter: 'ai',
      bouncesOnSide: 0,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      playerScore: 0,
      aiScore: 0,
      rally: 0,
      aiReactionTimer: 0,
      aiPredX: courts.pingpong.tableCenter.x,
      queuedShot: null,
      queueTimer: 0,
      lastShotDesc: '按 Space 发球（鼠标左右转向控落点）'
    },

    bm: {
      inPlay: false,
      waitingServe: true,
      lastHitter: 'ai',
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      playerScore: 0,
      aiScore: 0,
      rally: 0,
      aiReactionTimer: 0,
      aiTargetX: courts.badminton.courtCenter.x,
      aiTargetZ: courts.badminton.courtCenter.z - 3.8,
      playerJumpY: 0,
      playerJumpVel: 0,
      queuedShot: null,
      queueTimer: 0,
      lastShotDesc: '按 Space 发球（鼠标转向指哪打哪）'
    }
  };

  // Continuous player horizontal aim in [-1, +1] driven naturally by Mouse Camera Yaw + optional Z/X/C bias!
  function getLiveAimRatio() {
    // Facing North (-Z) is yaw ≈ 0; looking Left (West -X) makes -sin(yaw) < 0; looking Right (+X) makes -sin(yaw) > 0!
    const mouseRatio = THREE.MathUtils.clamp(-Math.sin(player.yaw) * 2.35, -0.95, 0.95);
    if (sportState.aimBias !== 0) {
      return THREE.MathUtils.clamp(sportState.aimBias * 0.72 + mouseRatio * 0.35, -1, 1);
    }
    return mouseRatio;
  }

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

  // ==================== 4. PLAYER-AIMED 3D BASKETBALL PARABOLA SOLVER ====================
  function getBasketballAimAndVelocity(releasePos) {
    const rim = courts.basketball.hoopRim;
    const toRimX = rim.x - releasePos.x;
    const toRimZ = rim.z - releasePos.z;
    const distToRim = Math.max(0.85, Math.hypot(toRimX, toRimZ));
    const rimYaw = Math.atan2(-toRimX, -toRimZ);

    // Blend player's actual camera yaw with subtle 30% rim assist when aimed within 15° of hoop!
    let yawDiff = ((player.yaw - rimYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    const assist = Math.abs(yawDiff) < 0.28 ? 0.34 : 0.0;
    const shotYaw = player.yaw - yawDiff * assist;

    const dirX = -Math.sin(shotYaw);
    const dirZ = -Math.cos(shotYaw);

    // Launch elevation angle driven directly by camera pitch (looking up raises arc!) + R/T fine offset
    const baseArc = THREE.MathUtils.clamp(51 + player.pitch * 32 + sportState.bball.angleOffsetDeg, 38, 67);
    const dy = rim.y - releasePos.y;
    const minDeg = THREE.MathUtils.radToDeg(Math.atan2(Math.max(0, dy + 0.3), distToRim)) + 7;
    const theta = THREE.MathUtils.degToRad(Math.max(baseArc, minDeg));
    const cosT = Math.cos(theta);
    const denom = 2 * cosT * cosT * Math.max(0.25, distToRim * Math.tan(theta) - dy);
    const vIdeal = Math.sqrt((GRAVITY * distToRim * distToRim) / denom);
    const vActual = vIdeal * (sportState.bball.powerPct / 100);

    return {
      vel: new THREE.Vector3(dirX * vActual * cosT, vActual * Math.sin(theta), dirZ * vActual * cosT),
      angleDeg: Math.round(THREE.MathUtils.radToDeg(theta)),
      distToRim
    };
  }

  // Simulate exact 3D flight including backboard bank-shot to tell player if current aim is a SWISH/MAKE (Green Beads!)
  function simulateBasketballPreview(releasePos, v0) {
    const rim = courts.basketball.hoopRim;
    const bbZ = courts.basketball.backboardZ;
    const pts = [releasePos.clone()];
    const p = releasePos.clone();
    const v = v0.clone();
    const dtStep = 0.032;
    let willScore = false;
    let ringPos = null;

    for (let i = 0; i < 54; i++) {
      const prevY = p.y;
      const prevZ = p.z;
      v.y -= GRAVITY * dtStep;
      p.addScaledVector(v, dtStep);

      if (
        prevZ > bbZ + 0.12 &&
        p.z <= bbZ + 0.12 &&
        Math.abs(p.x - rim.x) <= 0.90 &&
        p.y >= 2.88 &&
        p.y <= 3.96
      ) {
        p.z = bbZ + 0.13;
        v.z = Math.abs(v.z) * 0.62;
        v.x *= 0.72;
      }

      if (prevY >= rim.y && p.y < rim.y && v.y < 0) {
        const err = Math.hypot(p.x - rim.x, p.z - rim.z);
        ringPos = new THREE.Vector3(p.x, rim.y + 0.01, p.z);
        if (err <= 0.235) {
          willScore = true;
        }
      }

      pts.push(p.clone());
      if (p.y <= 0.14 && v.y < 0) {
        if (!ringPos) ringPos = new THREE.Vector3(p.x, 0.04, p.z);
        break;
      }
    }
    return { pts, willScore, ringPos };
  }

  // ==================== 5. MINIMALIST NORDIC-SHANXI BALL-SPORTS CONSOLE ====================
  const elDock = document.getElementById('sports-control-dock');
  const elModeTabs = document.getElementById('sports-mode-tabs');
  const elScore = document.getElementById('sports-dock-score');
  const elTelemetry = document.getElementById('sports-dock-telemetry');
  const elPowerWrap = document.getElementById('sports-power-wrap');
  const elPowerLabel = document.getElementById('sports-power-label');
  const elPowerFill = document.getElementById('sports-power-fill');
  const elButtons = document.getElementById('sports-dock-buttons');
  const elExitBtn = document.getElementById('btn-sports-exit');

  elExitBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.ensure();
    exitSport();
  });

  function cycleAiDifficulty() {
    sportState.aiLevelIdx = (sportState.aiLevelIdx + 1) % AI_LEVELS.length;
    renderDockButtons();
    updateDockHeader();
  }

  function renderDockButtons() {
    if (!elDock || !elButtons) return;
    if (!sportState.mode) {
      elDock.classList.add('hidden');
      hidePreviewBeads();
      playerPaddle.visible = false;
      playerRacket.visible = false;
      bbDefender.visible = false;
      ppOppBubble.visible = false;
      bmOppBubble.visible = false;
      clearTrail();
      return;
    }

    elDock.classList.remove('hidden');
    elButtons.innerHTML = '';

    if (elModeTabs) {
      elModeTabs.innerHTML = '';
      const modes = [
        { id: 'basketball', label: '篮球', action: () => enterSport('basketball') },
        { id: 'pingpong', label: '乒乓', action: () => enterSport('pingpong') },
        { id: 'badminton', label: '羽球', action: () => enterSport('badminton') }
      ];
      if (typeof onPlaySoccer === 'function') {
        modes.push({
          id: 'soccer',
          label: '足球',
          action: () => {
            exitSport(true);
            onPlaySoccer();
          }
        });
      }
      modes.forEach((m) => {
        const tb = document.createElement('button');
        tb.type = 'button';
        tb.className = `sport-tab-btn ${sportState.mode === m.id ? 'active' : ''}`.trim();
        tb.textContent = m.label;
        tb.addEventListener('click', (e) => {
          e.stopPropagation();
          sound.ensure();
          m.action();
        });
        elModeTabs.appendChild(tb);
      });
    }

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

    if (sportState.mode === 'basketball') {
      addBtn('投篮', 'primary-shot', () => shootBasketball());
      addBtn('上篮', 'accent-shot', () => performDrivingLayup());
      addBtn('力度 −', '', () => adjustBasketballPower(-3));
      addBtn('力度 +', '', () => adjustBasketballPower(+3));
      addBtn('三分位', '', () => movePlayerToThreePointSpot());
      addBtn(sportState.bball.vsDefender ? '对抗 · 开' : '单人练投', sportState.bball.vsDefender ? 'aim-selected' : '', () => {
        sportState.bball.vsDefender = !sportState.bball.vsDefender;
        bbDefender.visible = sportState.bball.vsDefender;
        bbDefBubble.visible = sportState.bball.vsDefender;
        renderDockButtons();
      });
    } else if (sportState.mode === 'pingpong') {
      const aiLv = AI_LEVELS[sportState.aiLevelIdx];
      addBtn('发球', 'primary-shot', () => playerHitPingPong('serve'));
      addBtn('快抽', 'accent-shot', () => playerHitPingPong('topspin'));
      addBtn('削短', '', () => playerHitPingPong('chop'));
      addBtn('扣杀', 'smash-shot', () => playerHitPingPong('smash'));
      addBtn(`对手 · ${aiLv.label}`, '', cycleAiDifficulty);
    } else if (sportState.mode === 'badminton') {
      const aiLv = AI_LEVELS[sportState.aiLevelIdx];
      addBtn('发球', 'primary-shot', () => playerHitBadminton('serve'));
      addBtn('高远', 'accent-shot', () => playerHitBadminton('clear'));
      addBtn('吊球', '', () => playerHitBadminton('drop'));
      addBtn('跳杀', 'smash-shot', () => playerHitBadminton('smash'));
      addBtn(`对手 · ${aiLv.label}`, '', cycleAiDifficulty);
    }
  }

  function updateDockHeader() {
    if (!elDock || !sportState.mode) return;
    if (sportState.mode === 'basketball') {
      const b = sportState.bball;
      const pct = Math.round(b.powerPct);
      elScore.textContent = b.streak >= 2 ? `${b.score} 分 · ${b.streak} 连中` : `${b.score} 分`;
      if (elPowerWrap) elPowerWrap.classList.remove('hidden');
      if (elPowerLabel) elPowerLabel.textContent = `力度 ${pct}%`;
      if (elPowerFill) elPowerFill.style.width = `${Math.max(10, Math.min(100, ((pct - 70) / 55) * 100))}%`;
      const locked = Boolean(b.willSwishPreview);
      elTelemetry.innerHTML = `<span class="aim-dot ${locked ? 'locked' : ''}"></span><span>${
        locked ? '弧线已对准篮筐' : '移动准星瞄准 · 空格或左键蓄力'
      }</span>`;
    } else if (sportState.mode === 'pingpong') {
      const pp = sportState.pp;
      if (elPowerWrap) elPowerWrap.classList.add('hidden');
      elScore.textContent = `${pp.playerScore} : ${pp.aiScore}`;
      elTelemetry.innerHTML = `<span class="aim-dot ${!pp.waitingServe ? 'locked' : ''}"></span><span>${
        pp.waitingServe ? '空格发球 · 左右视角控落点' : `${pp.lastShotDesc || '对拉中'} · ${pp.rally} 拍`
      }</span>`;
    } else if (sportState.mode === 'badminton') {
      const bm = sportState.bm;
      if (elPowerWrap) elPowerWrap.classList.add('hidden');
      elScore.textContent = `${bm.playerScore} : ${bm.aiScore}`;
      elTelemetry.innerHTML = `<span class="aim-dot ${!bm.waitingServe ? 'locked' : ''}"></span><span>${
        bm.waitingServe ? '空格发球 · WASD 跑位接球' : `${bm.lastShotDesc || '对拉中'} · ${bm.rally} 拍`
      }</span>`;
    }
  }

  // Allow Left-Click on canvas while in active sport to shoot / swing naturally!
  window.addEventListener('mousedown', (e) => {
    if (!sportState.mode || e.button !== 0) return;
    if (e.target && e.target.tagName !== 'CANVAS') return;
    if (sportState.mode === 'basketball') {
      sportState.bball.charging = true;
    } else if (sportState.mode === 'pingpong') {
      playerHitPingPong(sportState.pp.waitingServe ? 'serve' : 'topspin');
    } else if (sportState.mode === 'badminton') {
      playerHitBadminton(sportState.bm.waitingServe ? 'serve' : 'clear');
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (sportState.mode === 'basketball' && e.button === 0 && sportState.bball.charging) {
      sportState.bball.charging = false;
      shootBasketball();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (sportState.mode === 'basketball' && e.code === 'Space' && sportState.bball.charging) {
      sportState.bball.charging = false;
      shootBasketball();
    }
  });

  // ==================== 6. ENTER / EXIT & ACTIONS ====================
  function enterSport(mode) {
    sportState.mode = mode;
    sportState.aimBias = 0;
    sportState.swingTimer = 0;
    sportState.pp.queuedShot = null;
    sportState.bm.queuedShot = null;
    playerPaddle.visible = mode === 'pingpong';
    playerRacket.visible = mode === 'badminton';
    bbDefender.visible = mode === 'basketball' && sportState.bball.vsDefender;
    ppOppBubble.visible = mode === 'pingpong';
    bmOppBubble.visible = mode === 'badminton';
    clearTrail();

    if (mode === 'basketball') {
      const c = courts.basketball;
      if (Math.hypot(player.pos.x - c.defaultPlayerPos.x, player.pos.z - c.defaultPlayerPos.z) > 9.5) {
        player.pos.copy(c.defaultPlayerPos);
      }
      player.yaw = Math.atan2(-(c.hoopRim.x - player.pos.x), -(c.hoopRim.z - player.pos.z));
      player.pitch = 0.04;
      sportState.bball.hasBall = true;
      sportState.bball.inFlight = false;
      sportState.bball.charging = false;
      sportState.bball.powerPct = 100;
    } else if (mode === 'pingpong') {
      const c = courts.pingpong;
      player.pos.copy(c.defaultPlayerPos);
      player.yaw = 0;
      player.pitch = -0.18;
      sportState.pp.inPlay = false;
      sportState.pp.waitingServe = true;
      ppBall.position.set(player.pos.x, 1.02, c.tableCenter.z + 1.32);
    } else if (mode === 'badminton') {
      const c = courts.badminton;
      player.pos.copy(c.defaultPlayerPos);
      player.yaw = 0;
      player.pitch = -0.04;
      sportState.bm.inPlay = false;
      sportState.bm.waitingServe = true;
      shuttleGroup.position.set(player.pos.x + 0.25, 1.15, player.pos.z - 0.45);
    }

    renderDockButtons();
    updateDockHeader();
  }

  function exitSport(silent = false) {
    if (!sportState.mode) return;
    sportState.mode = null;
    sportState.bball.inFlight = false;
    sportState.bball.charging = false;
    sportState.pp.inPlay = false;
    sportState.bm.inPlay = false;
    playerPaddle.visible = false;
    playerRacket.visible = false;
    bbDefender.visible = false;
    ppOppBubble.visible = false;
    bmOppBubble.visible = false;
    hidePreviewBeads();
    clearTrail();
    bballMesh.position.set(101.5, 0.16, 19.6);
    renderDockButtons();
    if (!silent) {
      showToast('已离开球场模式', 'info');
    }
  }

  function adjustBasketballAngle(delta) {
    sportState.bball.angleOffsetDeg = THREE.MathUtils.clamp(sportState.bball.angleOffsetDeg + delta, -14, 16);
    updateDockHeader();
  }

  function adjustBasketballPower(delta) {
    sportState.bball.powerPct = THREE.MathUtils.clamp(sportState.bball.powerPct + delta, 78, 122);
    updateDockHeader();
  }

  function movePlayerToThreePointSpot() {
    const spots = [
      new THREE.Vector3(101.5, 0, 20.6),
      new THREE.Vector3(96.6, 0, 18.2),
      new THREE.Vector3(106.4, 0, 18.2),
      new THREE.Vector3(101.5, 0, 18.4)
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
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    return new THREE.Vector3(player.pos.x + fx * 0.40, player.pos.y + 1.98, player.pos.z + fz * 0.40);
  }

  function performDrivingLayup() {
    const rim = courts.basketball.hoopRim;
    const dist = Math.hypot(player.pos.x - rim.x, player.pos.z - rim.z);
    if (dist > 4.2) {
      // Dash two steps closer toward the basket!
      const ux = (rim.x - player.pos.x) / dist;
      const uz = (rim.z - player.pos.z) / dist;
      player.pos.x += ux * 1.9;
      player.pos.z += uz * 1.9;
    }
    player.yaw = Math.atan2(-(rim.x - player.pos.x), -(rim.z - player.pos.z));
    sportState.bball.powerPct = 100;
    shootBasketball(true);
  }

  function shootBasketball(forceSwishLayup = false) {
    const b = sportState.bball;
    if (b.inFlight) {
      if (b.pos.y < 1.9) {
        b.inFlight = false;
        b.hasBall = true;
        clearTrail();
      }
      return;
    }
    const release = getBasketballReleasePos();
    let launchVel;
    if (forceSwishLayup) {
      const rim = courts.basketball.hoopRim;
      const dx = rim.x - release.x;
      const dz = rim.z - release.z;
      const t = 0.56;
      launchVel = new THREE.Vector3(dx / t, (rim.y + 0.18 - release.y + 0.5 * GRAVITY * t * t) / t, dz / t);
    } else {
      launchVel = getBasketballAimAndVelocity(release).vel;
      // Check 1v1 defender light contest if defender is directly in player's face (< 1.15m)!
      if (b.vsDefender) {
        const dDef = Math.hypot(bbDefender.position.x - release.x, bbDefender.position.z - release.z);
        if (dDef < 1.12) {
          launchVel.x += (Math.random() - 0.5) * 0.65;
          updateSpeechBubbleSprite(bbDefBubble, '看防到位', '#e5a95c');
        }
      }
    }

    b.pos.copy(release);
    b.vel.copy(launchVel);
    b.hasBall = false;
    b.inFlight = true;
    b.scoredThisShot = false;
    b.hitBackboard = false;
    b.attempts++;
    b.shotDist = Math.hypot(player.pos.x - courts.basketball.hoopRim.x, player.pos.z - courts.basketball.hoopRim.z);
    hidePreviewBeads();
    clearTrail();
    pushTrail(b.pos, 0xf97316);
    sound.playBookPack();
    updateDockHeader();
  }

  // -------------------- Ping-Pong Controls --------------------
  function predictPingPongBounceX(pos, vel, tc) {
    const p = pos.clone();
    const v = vel.clone();
    for (let i = 0; i < 45; i++) {
      v.y -= GRAVITY * 0.016;
      p.addScaledVector(v, 0.016);
      if (p.z < tc.z - 0.15 && p.y <= tc.y + 0.12) return p.x;
    }
    return tc.x;
  }

  function playerHitPingPong(shotType, fromQueue = false) {
    const pp = sportState.pp;
    const tc = courts.pingpong.tableCenter;
    const halfL = courts.pingpong.tableLength / 2;
    const halfW = courts.pingpong.tableWidth / 2;
    const aim = getLiveAimRatio();
    const aiLv = AI_LEVELS[sportState.aiLevelIdx];

    if (shotType === 'serve' || pp.waitingServe || !pp.inPlay) {
      pp.waitingServe = false;
      pp.inPlay = true;
      pp.queuedShot = null;
      pp.lastHitter = 'player';
      pp.bouncesOnSide = 0;
      pp.rally = 1;
      const sx = THREE.MathUtils.clamp(player.pos.x, tc.x - halfW * 0.85, tc.x + halfW * 0.85);
      pp.pos.set(sx, tc.y + 0.24, tc.z + halfL - 0.12);
      const targetX = tc.x + aim * 0.54;
      pp.vel.set((targetX - sx) * 1.48, -1.72, -5.25);
      pp.spin.set(26, 0, 0);
      pp.aiReactionTimer = aiLv.reaction;
      pp.aiPredX = targetX;
      pp.lastShotDesc = '发球过网';
      sportState.swingTimer = 0.28;
      clearTrail();
      pushTrail(pp.pos, 0xfbbf24);
      sound.playClick();
      updateDockHeader();
      return true;
    }

    const reach = Math.hypot(player.pos.x - pp.pos.x, (player.pos.z - 0.45) - pp.pos.z);
    if ((pp.pos.z < tc.z - 0.12 && pp.vel.z < 0) || pp.lastHitter === 'player' || reach > 2.55) {
      if (!fromQueue) {
        pp.queuedShot = shotType;
        pp.queueTimer = 1.2;
        updateDockHeader();
      }
      return false;
    }

    pp.queuedShot = null;
    const targetX = tc.x + aim * 0.62 + (Math.random() - 0.5) * 0.06;
    let targetZ = tc.z - 0.96;
    let flightT = 0.42;
    let spinX = 0;

    if (shotType === 'topspin') {
      targetZ = tc.z - 1.06;
      flightT = 0.36;
      spinX = -52;
      pp.lastShotDesc = '上旋快抽';
    } else if (shotType === 'chop') {
      targetZ = tc.z - 0.56; // Short drop over the net — tests opponent forward/side reaction!
      flightT = 0.56;
      spinX = +32;
      pp.lastShotDesc = '下旋搓短';
    } else if (shotType === 'smash') {
      targetZ = tc.z - 1.14;
      flightT = 0.27;
      spinX = -32;
      pp.lastShotDesc = '大力扣杀';
    }

    const kMagnus = 0.0022;
    const vz = (targetZ - pp.pos.z) / flightT;
    const vx = (targetX - pp.pos.x) / flightT;
    const effAy = -GRAVITY + kMagnus * (spinX * Math.abs(vz));
    const hitY = Math.max(pp.pos.y, tc.y + 0.15);
    pp.pos.y = hitY;
    const vy = ((tc.y + 0.036) - hitY - 0.5 * effAy * flightT * flightT) / flightT;

    pp.vel.set(vx, vy, vz);
    pp.spin.set(spinX, aim * 12, 0);
    pp.lastHitter = 'player';
    pp.bouncesOnSide = 0;
    pp.rally++;
    pp.aiReactionTimer = aiLv.reaction * (shotType === 'smash' ? 1.25 : 1.0);
    pp.aiPredX = predictPingPongBounceX(pp.pos, pp.vel, tc);
    pp.lastPlayerShot = shotType;
    sportState.swingTimer = 0.32;
    clearTrail();
    pushTrail(pp.pos, shotType === 'smash' ? 0xef4444 : shotType === 'chop' ? 0x38bdf8 : 0xfbbf24);
    sound.playClick();
    updateDockHeader();
    return true;
  }

  // -------------------- Badminton Controls --------------------
  const BM_DRAG_CD = 0.135;

  function solveBadmintonVelocity(startPos, targetPos, launchDeg) {
    const dx = targetPos.x - startPos.x;
    const dz = targetPos.z - startPos.z;
    const horizDist = Math.max(1.0, Math.hypot(dx, dz));
    const ux = dx / horizDist;
    const uz = dz / horizDist;
    const theta = THREE.MathUtils.degToRad(launchDeg);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    let lo = 6.0;
    let hi = 42.0;
    for (let iter = 0; iter < 14; iter++) {
      const mid = 0.5 * (lo + hi);
      let x = 0;
      let y = startPos.y;
      let vx = mid * cosT;
      let vy = mid * sinT;
      const dtStep = 0.028;
      for (let s = 0; s < 125; s++) {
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
    const dtStep = 0.035;
    let land = null;
    for (let i = 0; i < 56; i++) {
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
    const aim = getLiveAimRatio();
    const aiLv = AI_LEVELS[sportState.aiLevelIdx];

    if (shotType === 'serve' || bm.waitingServe || !bm.inPlay) {
      bm.waitingServe = false;
      bm.inPlay = true;
      bm.queuedShot = null;
      bm.lastHitter = 'player';
      bm.rally = 1;
      bm.pos.set(player.pos.x + 0.2, 1.18, Math.max(cc.z + 1.98, player.pos.z - 0.35));
      const target = new THREE.Vector3(cc.x + aim * 2.25, 0.05, cc.z - 4.9);
      bm.vel.copy(solveBadmintonVelocity(bm.pos, target, 52));
      bm.aiReactionTimer = aiLv.reaction;
      bm.aiTargetX = target.x;
      bm.aiTargetZ = target.z;
      bm.lastShotDesc = '高远发球';
      sportState.swingTimer = 0.34;
      clearTrail();
      pushTrail(bm.pos, 0x34d399);
      sound.playBookPack();
      updateDockHeader();
      return true;
    }

    const horizReach = Math.hypot(player.pos.x - bm.pos.x, player.pos.z - bm.pos.z);
    if ((bm.pos.z < cc.z - 0.15 && bm.vel.z < 0) || bm.lastHitter === 'player' || horizReach > 3.1) {
      if (!fromQueue) {
        bm.queuedShot = shotType;
        bm.queueTimer = 1.45;
        updateDockHeader();
      }
      return false;
    }

    bm.queuedShot = null;
    let targetZ = cc.z - 5.35;
    let launchDeg = 50;
    let trailCol = 0x38bdf8;
    let labelPrefix = '后场高远';

    if (shotType === 'drop') {
      targetZ = cc.z - 1.85;
      launchDeg = 27;
      trailCol = 0xfde047;
      labelPrefix = '网前轻吊';
    } else if (shotType === 'smash') {
      bm.playerJumpVel = 4.2;
      bm.pos.y = Math.max(bm.pos.y, 2.38);
      targetZ = cc.z - 3.75;
      launchDeg = -7;
      trailCol = 0xef4444;
      labelPrefix = '跳起扣杀';
    }

    const target = new THREE.Vector3(
      cc.x + aim * 2.48 + (Math.random() - 0.5) * 0.16,
      0.05,
      targetZ
    );
    bm.pos.y = Math.max(0.85, bm.pos.y);
    bm.vel.copy(solveBadmintonVelocity(bm.pos, target, launchDeg));
    bm.lastShotDesc = labelPrefix;
    bm.lastHitter = 'player';
    bm.rally++;
    bm.aiReactionTimer = aiLv.reaction * (shotType === 'smash' ? 1.25 : 1.0);
    bm.aiTargetX = THREE.MathUtils.clamp(target.x, cc.x - 2.85, cc.x + 2.85);
    bm.aiTargetZ = THREE.MathUtils.clamp(target.z, cc.z - 6.3, cc.z - 1.15);
    sportState.swingTimer = 0.36;
    clearTrail();
    pushTrail(bm.pos, trailCol);
    sound.playBookPack();
    updateDockHeader();
    return true;
  }

  // ==================== 7. KEYBOARD SHORTCUTS ====================
  function handleKeyDown(code) {
    if (!sportState.mode) return false;
    if (code === 'KeyQ') {
      exitSport();
      return true;
    }
    if (sportState.mode === 'basketball') {
      if (code === 'KeyR') { adjustBasketballAngle(-3); return true; }
      if (code === 'KeyT') { adjustBasketballAngle(+3); return true; }
      if (code === 'KeyE') { performDrivingLayup(); return true; }
      if (code === 'Space') {
        if (!sportState.bball.inFlight) {
          sportState.bball.charging = true;
        } else {
          shootBasketball();
        }
        return true;
      }
    } else if (sportState.mode === 'pingpong') {
      if (code === 'Space' || code === 'Digit1') { playerHitPingPong(sportState.pp.waitingServe ? 'serve' : 'topspin'); return true; }
      if (code === 'KeyJ') { playerHitPingPong('topspin'); return true; }
      if (code === 'KeyK') { playerHitPingPong('chop'); return true; }
      if (code === 'KeyL') { playerHitPingPong('smash'); return true; }
      if (code === 'KeyZ') { sportState.aimBias = -1; return true; }
      if (code === 'KeyX') { sportState.aimBias = 0; return true; }
      if (code === 'KeyC') { sportState.aimBias = 1; return true; }
    } else if (sportState.mode === 'badminton') {
      if (code === 'Space' || code === 'Digit1') { playerHitBadminton(sportState.bm.waitingServe ? 'serve' : 'clear'); return true; }
      if (code === 'KeyJ') { playerHitBadminton('clear'); return true; }
      if (code === 'KeyK') { playerHitBadminton('drop'); return true; }
      if (code === 'KeyL') { playerHitBadminton('smash'); return true; }
      if (code === 'KeyZ') { sportState.aimBias = -1; return true; }
      if (code === 'KeyX') { sportState.aimBias = 0; return true; }
      if (code === 'KeyC') { sportState.aimBias = 1; return true; }
    }
    return false;
  }

  // ==================== 8. FRAME PHYSICS & HUMAN-LIKE KINEMATIC AI ====================
  function updateBasketball(dt) {
    const b = sportState.bball;
    const c = courts.basketball;
    const rim = c.hoopRim;

    if (Math.hypot(player.pos.x - 101.5, player.pos.z - 21.5) > 24) {
      exitSport(true);
      return;
    }

    // 1v1 Friendly Defender realistic lateral shading between player & rim
    if (b.vsDefender) {
      const tx = THREE.MathUtils.lerp(player.pos.x, rim.x, 0.36);
      const tz = THREE.MathUtils.lerp(player.pos.z, rim.z, 0.36);
      const dx = tx - bbDefender.position.x;
      const dz = tz - bbDefender.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.08) {
        const step = Math.min(d, 2.75 * dt);
        bbDefender.position.x += (dx / d) * step;
        bbDefender.position.z += (dz / d) * step;
        bbDefender.userData.playAnim?.('Walk', 0.2, 1.0);
      } else {
        bbDefender.userData.playAnim?.('Idle', 0.2, 1.0);
      }
      bbDefender.rotation.y = Math.atan2(player.pos.x - bbDefender.position.x, player.pos.z - bbDefender.position.z);
    }

    if (!b.inFlight) {
      if (b.charging) {
        b.powerPct += b.chargeDir * dt * 42;
        if (b.powerPct >= 118) { b.powerPct = 118; b.chargeDir = -1; }
        if (b.powerPct <= 82) { b.powerPct = 82; b.chargeDir = 1; }
      }

      b.dribblePhase += dt * 7.2;
      const rightX = Math.cos(player.yaw) * 0.34 - Math.sin(player.yaw) * 0.42;
      const rightZ = -Math.sin(player.yaw) * 0.34 - Math.cos(player.yaw) * 0.42;
      const bounceY = b.charging ? 1.55 : 0.14 + Math.abs(Math.sin(b.dribblePhase)) * 0.72;
      bballMesh.position.set(player.pos.x + rightX, player.pos.y + bounceY, player.pos.z + rightZ);

      const rel = getBasketballReleasePos();
      const { vel } = getBasketballAimAndVelocity(rel);
      const sim = simulateBasketballPreview(rel, vel);
      b.willSwishPreview = sim.willScore;
      updateParabolicBeads(sim.pts, sim.ringPos, sim.willScore ? 0xe5a95c : 0xdbe4ee, 0.92);
      updateDockHeader();
      return;
    }

    const subSteps = 3;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const prevY = b.pos.y;
      const prevZ = b.pos.z;
      b.vel.y -= GRAVITY * subDt;
      b.pos.addScaledVector(b.vel, subDt);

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
          if (b.vsDefender) updateSpeechBubbleSprite(bbDefBubble, '好球，弧线漂亮', '#e5a95c');
          if (b.streak % 3 === 0 && onRewardCard) {
            onRewardCard(2.0, `篮球连进 ${b.streak} 球 · +¥2.0`);
          }
          updateDockHeader();
        } else if (radialErr <= 0.36) {
          const nx = (b.pos.x - rim.x) / radialErr;
          const nz = (b.pos.z - rim.z) / radialErr;
          b.vel.y = Math.abs(b.vel.y) * 0.48;
          b.vel.x += nx * 2.1;
          b.vel.z += nz * 2.1;
          sound.playLock();
        }
      }

      if (b.pos.y <= 0.14 && b.vel.y < 0) {
        b.pos.y = 0.14;
        b.vel.y = Math.abs(b.vel.y) * 0.62;
        b.vel.x *= 0.78;
        b.vel.z *= 0.78;
        if (b.vel.y < 1.75) {
          if (!b.scoredThisShot) b.streak = 0;
          b.inFlight = false;
          b.hasBall = true;
          clearTrail();
          updateDockHeader();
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
    const halfL = c.tableLength / 2;
    const halfW = c.tableWidth / 2;
    const aiLv = AI_LEVELS[sportState.aiLevelIdx];

    if (Math.hypot(player.pos.x - tc.x, player.pos.z - tc.z) > 16) {
      exitSport(true);
      return;
    }

    if (pp.waitingServe || !pp.inPlay) {
      const aim = getLiveAimRatio();
      ppBall.position.set(
        THREE.MathUtils.clamp(player.pos.x + 0.18, tc.x - 0.7, tc.x + 0.7),
        tc.y + 0.24,
        tc.z + halfL - 0.08
      );
      const pts = [];
      const p = ppBall.position.clone();
      const targetX = tc.x + aim * 0.54;
      const v = new THREE.Vector3((targetX - p.x) * 1.48, -1.72, -5.25);
      for (let i = 0; i < 40; i++) {
        pts.push(p.clone());
        v.y -= GRAVITY * 0.018;
        p.addScaledVector(v, 0.018);
        if (p.y <= tc.y + 0.036 && v.y < 0) v.y = Math.abs(v.y) * 0.89;
        if (p.z < tc.z - halfL) break;
      }
      updateParabolicBeads(pts, new THREE.Vector3(targetX, tc.y + 0.02, tc.z - 0.85), 0xfbbf24, 0.65);
      ppOpponent.userData.playAnim?.('Idle', 0.25, 1.0);
      return;
    }

    hidePreviewBeads();
    if (pp.queuedShot) {
      pp.queueTimer -= dt;
      if (pp.queueTimer <= 0) pp.queuedShot = null;
      else if (pp.lastHitter === 'ai' && pp.pos.z >= tc.z - 0.08) playerHitPingPong(pp.queuedShot, true);
    }

    const kMagnus = 0.0022;
    const subSteps = 4;
    const subDt = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      const prevZ = pp.pos.z;
      const magAcc = new THREE.Vector3().crossVectors(pp.spin, pp.vel).multiplyScalar(kMagnus);
      pp.vel.x += magAcc.x * subDt;
      pp.vel.y += (-GRAVITY + magAcc.y) * subDt;
      pp.vel.z += magAcc.z * subDt;
      pp.pos.addScaledVector(pp.vel, subDt);

      if ((prevZ - tc.z) * (pp.pos.z - tc.z) <= 0 && Math.abs(pp.pos.x - tc.x) <= halfW + 0.15) {
        if (pp.pos.y <= tc.y + c.netHeight + 0.02) {
          finishPingPongPoint(pp.lastHitter === 'ai', pp.lastHitter === 'ai' ? '对手下网得分' : '回球擦网不过');
          return;
        }
      }

      if (
        pp.pos.y <= tc.y + 0.036 &&
        pp.vel.y < 0 &&
        Math.abs(pp.pos.x - tc.x) <= halfW + 0.05 &&
        Math.abs(pp.pos.z - tc.z) <= halfL + 0.05
      ) {
        pp.pos.y = tc.y + 0.037;
        pp.vel.y = Math.abs(pp.vel.y) * 0.89;
        if (pp.vel.z < 0) pp.vel.z += pp.spin.x * 0.012;
        else pp.vel.z -= pp.spin.x * 0.012;
        pp.spin.multiplyScalar(0.75);
        sound.playStep(false);

        const onAiHalf = pp.pos.z < tc.z;
        if ((pp.lastHitter === 'player' && onAiHalf) || (pp.lastHitter === 'ai' && !onAiHalf)) {
          pp.bouncesOnSide++;
          if (pp.bouncesOnSide >= 2) {
            finishPingPongPoint(pp.lastHitter === 'player', pp.lastHitter === 'player' ? '搓短连跳得分！' : '己方连跳两下');
            return;
          }
        }
      }

      // Human-like AI Strike Check: covers BOTH short drops (z < tc.z - 0.22) and deep drives, with realistic stretch error!
      if (
        pp.lastHitter === 'player' &&
        pp.bouncesOnSide >= 1 &&
        pp.pos.z < tc.z - 0.22 &&
        (pp.pos.z < tc.z - 0.86 || pp.vel.y < 0.25)
      ) {
        const aiDiffX = Math.abs(ppOpponent.position.x - pp.pos.x);
        const aiDiffZ = Math.abs((ppOpponent.position.z + 0.35) - pp.pos.z);
        const stretch = aiDiffX / aiLv.ppReach + Math.max(0, aiDiffZ - 0.75) * 0.45;
        if (stretch <= 1.05) {
          // Under heavy wide-angle or drop-smash stretch, human opponent occasionally forces an error or pops up a soft ball!
          const forcedErrProb = aiLv.errBase + Math.max(0, stretch - 0.58) * 0.48 + Math.min(0.14, pp.rally * 0.015);
          const makeError = Math.random() < forcedErrProb && pp.rally >= 2;
          const defensivePop = !makeError && stretch > 0.65;

          const pTargetX = makeError
            ? tc.x + (Math.random() < 0.5 ? -1 : 1) * (halfW + 0.22)
            : THREE.MathUtils.clamp(player.pos.x + (Math.random() - 0.5) * 0.88, tc.x - 0.56, tc.x + 0.56);
          const pTargetZ = tc.z + (defensivePop ? 0.68 : 0.82 + Math.random() * 0.28);
          const flightT = defensivePop ? 0.58 : 0.45 + Math.random() * 0.08;
          const vz = (pTargetZ - pp.pos.z) / flightT;
          const vx = (pTargetX - pp.pos.x) / flightT;
          const vy = ((tc.y + 0.04) - pp.pos.y + 0.5 * GRAVITY * flightT * flightT) / flightT;

          pp.vel.set(vx, vy, vz);
          pp.spin.set(defensivePop ? 8 : 20, 0, 0);
          pp.lastHitter = 'ai';
          pp.bouncesOnSide = 0;
          pp.rally++;
          ppOpponent.userData.playAnim?.('Wave', 0.1, 1.8);
          updateSpeechBubbleSprite(
            ppOppBubble,
            makeError ? '角度太刁了' : defensivePop ? '勉强救起高球' : '好球，继续',
            '#e5a95c'
          );
          targetRing.material.color.setHex(defensivePop ? 0xfde047 : 0x4ade80);
          targetRing.position.set(pTargetX, tc.y + 0.02, pTargetZ);
          targetRing.visible = !makeError;
          sound.playClick();
          updateDockHeader();
        }
      }

      if (pp.pos.y < 0.18 || Math.abs(pp.pos.z - tc.z) > 3.6) {
        const playerWon = pp.bouncesOnSide >= 1 ? pp.lastHitter === 'player' : pp.lastHitter === 'ai';
        finishPingPongPoint(playerWon, playerWon ? '漂亮变线制胜分！' : '出界/漏接');
        return;
      }
    }

    // Human-like AI Footwork with genuine reaction delay!
    if (pp.aiReactionTimer > 0) {
      pp.aiReactionTimer -= dt;
    } else {
      const targetX = pp.lastHitter === 'player'
        ? THREE.MathUtils.clamp(pp.aiPredX, tc.x - 1.05, tc.x + 1.05)
        : tc.x;
      const targetZ = pp.lastHitter === 'player' && pp.lastPlayerShot === 'chop'
        ? tc.z - halfL - 0.18
        : courts.pingpong.opponentPos.z;
      const dx = targetX - ppOpponent.position.x;
      const dz = targetZ - ppOpponent.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.04) {
        const step = Math.min(dist, aiLv.ppSpeed * dt);
        ppOpponent.position.x += (dx / dist) * step;
        ppOpponent.position.z += (dz / dist) * step;
        ppOpponent.userData.playAnim?.('Walk', 0.18, 1.15);
      }
    }

    ppBall.position.copy(pp.pos);
    pushTrail(pp.pos, 0xfbbf24);
  }

  function finishPingPongPoint(playerWon, msg) {
    const pp = sportState.pp;
    if (playerWon) {
      pp.playerScore++;
      sound.playCardBeep(true);
      if (pp.playerScore % 3 === 0 && onRewardCard) {
        onRewardCard(1.5, `乒乓球拿下 ${pp.playerScore} 分 · +¥1.5`);
      }
    } else {
      pp.aiScore++;
      sound.playCardBeep(false);
    }
    pp.lastShotDesc = msg;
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
    const aiLv = AI_LEVELS[sportState.aiLevelIdx];

    if (Math.hypot(player.pos.x - cc.x, player.pos.z - cc.z) > 19) {
      exitSport(true);
      return;
    }

    if (bm.playerJumpY > 0 || bm.playerJumpVel > 0) {
      bm.playerJumpY += bm.playerJumpVel * dt;
      bm.playerJumpVel -= GRAVITY * 1.35 * dt;
      if (bm.playerJumpY <= 0) {
        bm.playerJumpY = 0;
        bm.playerJumpVel = 0;
      }
    }

    if (bm.waitingServe || !bm.inPlay) {
      const aim = getLiveAimRatio();
      shuttleGroup.position.set(player.pos.x + 0.24, player.pos.y + 1.15, Math.max(cc.z + 1.2, player.pos.z - 0.4));
      shuttleGroup.rotation.set(0.4, 0, 0);
      const target = new THREE.Vector3(cc.x + aim * 2.25, 0.05, cc.z - 4.9);
      const v0 = solveBadmintonVelocity(shuttleGroup.position, target, 52);
      const sim = simulateBadmintonPreview(shuttleGroup.position, v0);
      updateParabolicBeads(sim.pts, sim.land, 0x34d399, 0.9);
      bmOpponent.userData.playAnim?.('Idle', 0.25, 1.0);
      return;
    }

    const subSteps = 3;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const prevZ = bm.pos.z;
      const speed = bm.vel.length();
      bm.vel.x -= BM_DRAG_CD * speed * bm.vel.x * subDt;
      bm.vel.y += (-GRAVITY - BM_DRAG_CD * speed * bm.vel.y) * subDt;
      bm.vel.z -= BM_DRAG_CD * speed * bm.vel.z * subDt;
      bm.pos.addScaledVector(bm.vel, subDt);

      if ((prevZ - cc.z) * (bm.pos.z - cc.z) <= 0 && Math.abs(bm.pos.x - cc.x) <= 3.15) {
        if (bm.pos.y < c.netY) {
          finishBadmintonPoint(bm.lastHitter === 'ai', bm.lastHitter === 'ai' ? '对手回球下网得分' : '挂网失分');
          return;
        }
      }

      if (bm.lastHitter === 'player' && bm.pos.z < cc.z - 0.55 && bm.pos.y < 2.35 && bm.vel.y < 1.5) {
        const aiDist = Math.hypot(bmOpponent.position.x - bm.pos.x, bmOpponent.position.z - bm.pos.z);
        if (aiDist <= aiLv.bmReach && bm.pos.y > 0.30) {
          const stretch = aiDist / aiLv.bmReach;
          const forcedErr = Math.random() < (aiLv.errBase + Math.max(0, stretch - 0.62) * 0.45) && bm.rally >= 2;
          const popUpLift = !forcedErr && stretch > 0.68;
          const isDrop = !forcedErr && !popUpLift && Math.random() < 0.28;

          const pTarget = forcedErr
            ? new THREE.Vector3(cc.x + (Math.random() < 0.5 ? -1 : 1) * 3.45, 0.05, cc.z + 4.5)
            : new THREE.Vector3(
                THREE.MathUtils.clamp(player.pos.x + (Math.random() - 0.5) * 3.1, cc.x - 2.45, cc.x + 2.45),
                0.05,
                cc.z + (popUpLift ? 3.2 : isDrop ? 2.15 : 4.65 + Math.random() * 0.9)
              );
          const aiDeg = popUpLift ? 58 : isDrop ? 29 : 50;
          bm.vel.copy(solveBadmintonVelocity(bm.pos, pTarget, aiDeg));
          bm.lastHitter = 'ai';
          bm.rally++;
          bmOpponent.userData.playAnim?.('Wave', 0.12, 1.7);
          updateSpeechBubbleSprite(
            bmOppBubble,
            forcedErr ? '这球没救回来' : popUpLift ? '被动挑高球' : isDrop ? '网前轻吊' : '后场高远',
            '#e5a95c'
          );
          sound.playBookPack();
          updateDockHeader();
        }
      }

      if (bm.pos.y <= 0.05) {
        const inCourtX = Math.abs(bm.pos.x - cc.x) <= c.courtWidth / 2 + 0.12;
        const onAiHalf = bm.pos.z < cc.z && bm.pos.z >= cc.z - c.courtLength / 2 - 0.15;
        const onPlayerHalf = bm.pos.z > cc.z && bm.pos.z <= cc.z + c.courtLength / 2 + 0.15;
        const playerWon = bm.lastHitter === 'player' ? (inCourtX && onAiHalf) : !(inCourtX && onPlayerHalf);
        finishBadmintonPoint(playerWon, playerWon ? '精准落点得分！' : '球落地失分');
        return;
      }
    }

    if (bm.queuedShot) {
      bm.queueTimer -= dt;
      if (bm.queueTimer <= 0) bm.queuedShot = null;
      else if (bm.lastHitter === 'ai' && bm.pos.z >= cc.z - 0.1) playerHitBadminton(bm.queuedShot, true);
    }
    if (bm.lastHitter === 'ai') {
      const sim = simulateBadmintonPreview(bm.pos, bm.vel);
      updateParabolicBeads(sim.pts, sim.land, 0x4ade80, 0.85);
    } else {
      hidePreviewBeads();
    }

    // Human-like 2D Badminton AI Footwork with reaction delay & center-court recovery!
    if (bm.aiReactionTimer > 0) {
      bm.aiReactionTimer -= dt;
    } else {
      const tx = bm.lastHitter === 'player' ? bm.aiTargetX : cc.x;
      const tz = bm.lastHitter === 'player' ? bm.aiTargetZ : cc.z - 3.6;
      const dxAi = tx - bmOpponent.position.x;
      const dzAi = tz - bmOpponent.position.z;
      const dAi = Math.hypot(dxAi, dzAi);
      if (dAi > 0.08) {
        const step = Math.min(dAi, aiLv.bmSpeed * dt);
        bmOpponent.position.x += (dxAi / dAi) * step;
        bmOpponent.position.z += (dzAi / dAi) * step;
        bmOpponent.rotation.y = Math.atan2(dxAi, dzAi);
        bmOpponent.userData.playAnim?.('Run', 0.18, 0.95);
      } else {
        bmOpponent.rotation.y = 0;
        bmOpponent.userData.playAnim?.('Idle', 0.22, 1.0);
      }
    }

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
      if (bm.playerScore % 3 === 0 && onRewardCard) {
        onRewardCard(2.0, `羽毛球拿下 ${bm.playerScore} 分 · +¥2.0`);
      }
    } else {
      bm.aiScore++;
      sound.playCardBeep(false);
    }
    bm.lastShotDesc = msg;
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
    if (!sportState.mode) return;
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
