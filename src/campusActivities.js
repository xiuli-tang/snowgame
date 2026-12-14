import { DESIGN_TOKENS } from './designTokens.js';
import { triggerHaptic } from './mobileInput.js';

const STORAGE_KEY = 'sxu_winter_activities_v2_focused';

// Phase-2 Extension Slots (reserved without occupying Phase-1 legwork or UI tabs)
export const EXTENSION_SLOTS = Object.freeze({
  woodshop: { enabled: false, note: 'Phase-2: 北岸创客木工坊手作交互家具' },
  treePruning: { enabled: false, note: 'Phase-2: 林荫道园林修枝采集' },
  lostAndFound: { enabled: false, note: 'Phase-2: 暖心失物招领与学霸笔记彩蛋' }
});

export const FISH_SPECIES = [
  {
    id: 'gold_koi',
    name: '雪夜鎏金锦鲤',
    colorHex: 0xf2b84b,
    desc: '通体金鳞映着雪夜路灯，仅在傍晚与夜间偶遇的稀有锦鲤。',
    credit: 16,
    cardBonus: 2.5,
    minJin: 2.6,
    maxJin: 5.8,
    sweetHalf: 0.15,
    driftAmp: 0.22,
    driftFreq: 2.3,
    pullRate: 0.54,
    nightOnly: true
  },
  {
    id: 'kohaku',
    name: '红白锦鲤',
    colorHex: 0xe05a47,
    desc: '雪白底色点缀绯红斑纹，常见于静谧冰湖栈道下。',
    credit: 9,
    cardBonus: 0,
    minJin: 1.8,
    maxJin: 4.6,
    sweetHalf: 0.19,
    driftAmp: 0.14,
    driftFreq: 1.6,
    pullRate: 0.46,
    nightOnly: false
  },
  {
    id: 'sanke',
    name: '大正三色',
    colorHex: 0xd98a3c,
    desc: '红、白、墨三色交织，游姿沉稳有力。',
    credit: 10,
    cardBonus: 0,
    minJin: 2.0,
    maxJin: 4.9,
    sweetHalf: 0.18,
    driftAmp: 0.16,
    driftFreq: 1.8,
    pullRate: 0.48,
    nightOnly: false
  },
  {
    id: 'mirror',
    name: '镜鲤',
    colorHex: 0x8da2a8,
    desc: '体侧大鳞如镜，沉底拉力厚重的耐寒鲤鱼。',
    credit: 7,
    cardBonus: 0,
    minJin: 2.4,
    maxJin: 6.2,
    sweetHalf: 0.20,
    driftAmp: 0.12,
    driftFreq: 1.1,
    pullRate: 0.52,
    nightOnly: false
  },
  {
    id: 'bleak',
    name: '白条鱼',
    colorHex: 0xcfdbe6,
    desc: '银白灵动的小型鱼类，咬钩轻快乱窜。',
    credit: 5,
    cardBonus: 0,
    minJin: 0.3,
    maxJin: 1.1,
    sweetHalf: 0.22,
    driftAmp: 0.18,
    driftFreq: 2.6,
    pullRate: 0.38,
    nightOnly: false
  }
];

const QUICK_SPOTS = {
  icePier: { name: '冰湖栈道', hint: '听雪拱桥南侧湖畔', x: 60.0, y: 0.2, z: -11.4, yaw: 0 },
  aquarium1F: { name: '1F 生态鱼缸', hint: '理科楼一楼大厅', x: 150.2, y: 0.0, z: -47.0, yaw: -Math.PI / 2 },
  lab201: { name: '201 光学实验台', hint: '理科楼二楼 201', x: 155.8, y: 4.0, z: -54.2, yaw: Math.PI },
  lab301: { name: '301 循迹实验台', hint: '理科楼三楼 301', x: 156.2, y: 8.0, z: -59.5, yaw: Math.PI },
  snowmanSquare: { name: '广场雪人点', hint: '校园中央广场东侧', x: 20.2, y: 0.0, z: 15.8, yaw: -0.7 }
};

const POETIC_TARGETS = [
  { id: 'lib_dawn', title: '书院微光 · 图书馆', targetX: 158, targetZ: -125, maxR: 75 },
  { id: 'lake_pier', title: '冰湖栈道 · 听雪桥', targetX: 60, targetZ: -16, maxR: 52 },
  { id: 'canteen_lamp', title: '雪夜烟火 · 至单餐厅', targetX: -6, targetZ: -2, maxR: 55 },
  { id: 'square_snowman', title: '冬日雪人 · 校园广场', targetX: 22, targetZ: 14, maxR: 48 }
];

function fishSvgArt(colorHex) {
  const hex = `#${colorHex.toString(16).padStart(6, '0')}`;
  return `<svg width="64" height="30" viewBox="0 0 64 30" fill="none" aria-hidden="true">
    <path d="M8 15 C18 4, 38 4, 48 15 C38 26, 18 26, 8 15 Z" fill="${hex}" fill-opacity="0.28" stroke="${hex}" stroke-width="1.5"/>
    <path d="M48 15 L59 7 L56 15 L59 23 Z" fill="${hex}" fill-opacity="0.22" stroke="${hex}" stroke-width="1.5"/>
    <circle cx="17" cy="13" r="1.6" fill="#F4F7FA"/>
  </svg>`;
}

function polarArcPath(cx, cy, r, tStart, tEnd) {
  const a1 = Math.PI * (1 - tStart);
  const a2 = Math.PI * (1 - tEnd);
  const x1 = cx + Math.cos(a1) * r;
  const y1 = cy - Math.sin(a1) * r;
  const x2 = cx + Math.cos(a2) * r;
  const y2 = cy - Math.sin(a2) * r;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function createCampusActivities({
  world,
  player,
  renderer,
  scene,
  camera,
  sound,
  showToast,
  onRewardCardBalance,
  onQuickTeleport,
  onModalStateChange
}) {
  const defaultSave = {
    ecoCredits: 0,
    caughtFish: {},
    bestWeightJin: {},
    aquariumFish: [],
    releasedCount: 0,
    labSolved: { pid: false, optics: false },
    bestPidLap: { gentle: null, hairpin: null },
    roverSummoned: false,
    postcards: [],
    snowmanStage: 0,
    snowmanStyle: 0,
    visitedSpots: {}
  };

  let save = { ...defaultSave };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      save = {
        ...defaultSave,
        ...parsed,
        labSolved: { ...defaultSave.labSolved, ...(parsed.labSolved || {}) },
        bestPidLap: { ...defaultSave.bestPidLap, ...(parsed.bestPidLap || {}) },
        visitedSpots: { ...defaultSave.visitedSpots, ...(parsed.visitedSpots || {}) }
      };
    }
  } catch (_) {}

  let quickTravelCooldown = 0;
  let aquariumFeedTimer = 0;

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  function markVisited(spotKey) {
    if (!save.visitedSpots[spotKey]) {
      save.visitedSpots[spotKey] = true;
      persist();
    }
  }

  // Restore persistent 3D world state
  save.aquariumFish.forEach((fId) => {
    const sp = FISH_SPECIES.find((f) => f.id === fId);
    if (sp) world.addAquariumFish?.(sp.colorHex);
  });
  world.setSnowmanStage?.(save.snowmanStage, save.snowmanStyle);

  // ==================== LOOP 1: LAKESIDE ICE FISHING & 1F AQUARIUM ====================
  const elFishHud = document.getElementById('fishing-hud');
  const elFishStatus = document.getElementById('fishing-status-text');
  const elFishArcSvg = document.getElementById('fishing-arc-svg');
  const elFishSweet = document.getElementById('fishing-arc-sweet');
  const elFishDot = document.getElementById('fishing-arc-dot');
  const elFishReelBar = document.getElementById('fishing-reel-bar');
  const elFishChoiceBar = document.getElementById('fishing-choice-bar');
  const elBtnReel = document.getElementById('btn-fishing-reel');
  const elBtnExitFish = document.getElementById('btn-fishing-exit');
  const elBtnRelease = document.getElementById('btn-fish-release');
  const elBtnKeep = document.getElementById('btn-fish-keep');

  const fishing = {
    active: false,
    phase: 'IDLE', // IDLE | WAITING | REELING | CHOICE
    waitTimer: 0,
    tension: 0.5,
    sweetCenter: 0.5,
    progress: 0,
    holdingReel: false,
    targetSpecies: null,
    caughtJin: 0
  };

  function pickSpeciesForTime(gameMinutes) {
    const isEveningOrNight = gameMinutes >= 1030 || gameMinutes < 390;
    const pool = FISH_SPECIES.filter((s) => !s.nightOnly || isEveningOrNight);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function enterFishing(gameMinutes = 720) {
    markVisited('icePier');
    const P = DESIGN_TOKENS.pacing;
    fishing.active = true;
    fishing.phase = 'WAITING';
    fishing.waitTimer = P.fishingWaitMinSec + Math.random() * (P.fishingWaitMaxSec - P.fishingWaitMinSec);
    fishing.tension = 0.5;
    fishing.sweetCenter = 0.5;
    fishing.progress = 0;
    fishing.holdingReel = false;
    fishing.targetSpecies = pickSpeciesForTime(gameMinutes);
    elFishArcSvg?.classList.remove('hidden');
    elFishReelBar?.classList.remove('hidden');
    elFishChoiceBar?.classList.add('hidden');
    elFishHud?.classList.remove('hidden');
    if (elFishStatus) elFishStatus.textContent = '已抛竿，冰洞水波微漾，鱼影正在靠近…';
    sound.playClick();
  }

  function exitFishing() {
    fishing.active = false;
    fishing.phase = 'IDLE';
    fishing.holdingReel = false;
    if (world.refs.fishingRipple) world.refs.fishingRipple.material.opacity = 0;
    elFishHud?.classList.add('hidden');
  }

  elBtnReel?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    fishing.holdingReel = true;
  });
  function stopReelBtn() {
    fishing.holdingReel = false;
  }
  elBtnReel?.addEventListener('pointerup', stopReelBtn);
  elBtnReel?.addEventListener('pointercancel', stopReelBtn);
  elBtnExitFish?.addEventListener('click', exitFishing);

  elBtnRelease?.addEventListener('click', () => {
    if (fishing.phase !== 'CHOICE' || !fishing.targetSpecies) return;
    const sp = fishing.targetSpecies;
    save.releasedCount += 1;
    const bonusCredit = sp.credit + 4;
    save.ecoCredits += bonusCredit;
    if (sp.cardBonus > 0) onRewardCardBalance?.(sp.cardBonus);
    persist();
    sound.playBell();
    triggerHaptic(DESIGN_TOKENS.haptics.success);
    if (world.refs.fishingRipple) {
      world.refs.fishingRipple.scale.setScalar(2.2);
      world.refs.fishingRipple.material.opacity = 0.85;
    }
    const extraMsg = sp.cardBonus > 0 ? `，获赠生态奖励 ¥${sp.cardBonus.toFixed(1)}` : '';
    showToast(`已科学放流 ${fishing.caughtJin}斤「${sp.name}」（学分 +${bonusCredit}${extraMsg}）`, 'success');
    exitFishing();
  });

  elBtnKeep?.addEventListener('click', () => {
    if (fishing.phase !== 'CHOICE' || !fishing.targetSpecies) return;
    const sp = fishing.targetSpecies;
    save.ecoCredits += sp.credit;
    if (save.aquariumFish.length < 14) {
      save.aquariumFish.push(sp.id);
      world.addAquariumFish?.(sp.colorHex);
    }
    persist();
    sound.playBookPack();
    triggerHaptic(DESIGN_TOKENS.haptics.success);
    showToast(`已将 ${fishing.caughtJin}斤「${sp.name}」养入理科楼 1F 生态鱼缸`, 'success');
    exitFishing();
  });

  function feedAquarium() {
    markVisited('aquarium1F');
    aquariumFeedTimer = 4.5;
    sound.playClick();
    triggerHaptic(DESIGN_TOKENS.haptics.tap);
    if (save.aquariumFish.length === 0) {
      showToast('生态鱼缸暂无鱼群，去听雪桥南侧冰湖栈道垂钓吧', 'info');
    } else {
      showToast(`撒下鱼食，${save.aquariumFish.length} 尾校园鱼儿聚拢水面抢食`, 'success');
    }
  }

  function updateActivities(dt, elapsed) {
    if (quickTravelCooldown > 0) quickTravelCooldown = Math.max(0, quickTravelCooldown - dt);
    if (aquariumFeedTimer > 0) aquariumFeedTimer = Math.max(0, aquariumFeedTimer - dt);

    // Animate 1F aquarium fish & 301 companion mini-rover
    world.animateAquariumFish?.(elapsed, aquariumFeedTimer > 0 ? Math.min(1, aquariumFeedTimer * 0.5) : 0);
    world.updateCompanionRover?.(dt, player.pos, player.yaw, save.labSolved.pid && save.roverSummoned);

    if (!fishing.active) return;

    const bob = world.refs.fishingBobber;
    const rip = world.refs.fishingRipple;
    const sp = fishing.targetSpecies || FISH_SPECIES[1];

    if (fishing.phase === 'WAITING') {
      fishing.waitTimer -= dt;
      if (bob) bob.position.y = 0.02 + Math.sin(elapsed * 3.0) * 0.012;
      if (rip) {
        const pulse = (elapsed * 1.4) % 1;
        rip.scale.setScalar(0.8 + pulse * 1.3);
        rip.material.opacity = 0.45 * (1 - pulse);
      }
      if (fishing.waitTimer <= 0) {
        fishing.phase = 'REELING';
        triggerHaptic(DESIGN_TOKENS.haptics.bite);
        sound.playCardBeep(true);
        if (elFishStatus) elFishStatus.textContent = '咬钩了！按住收线，跟随游移的琥珀色区间';
      }
    } else if (fishing.phase === 'REELING') {
      if (bob) bob.position.y = -0.025 + Math.sin(elapsed * 18) * 0.03;

      // Dynamic species-personality sweet-spot drift
      fishing.sweetCenter = 0.5 + Math.sin(elapsed * sp.driftFreq) * sp.driftAmp;
      const sMin = Math.max(0.08, fishing.sweetCenter - sp.sweetHalf);
      const sMax = Math.min(0.92, fishing.sweetCenter + sp.sweetHalf);
      if (elFishSweet) {
        elFishSweet.setAttribute('d', polarArcPath(110, 92, 86, sMin, sMax));
      }

      if (fishing.holdingReel) {
        fishing.tension = Math.min(1, fishing.tension + dt * 0.68);
      } else {
        fishing.tension = Math.max(0, fishing.tension - dt * sp.pullRate);
      }

      const inSweet = fishing.tension >= sMin && fishing.tension <= sMax;
      if (inSweet) {
        fishing.progress += dt * 0.46;
      } else {
        fishing.progress = Math.max(0, fishing.progress - dt * 0.08);
      }

      if (elFishDot) {
        const ang = Math.PI * (1 - fishing.tension);
        elFishDot.setAttribute('cx', (110 + Math.cos(ang) * 86).toFixed(1));
        elFishDot.setAttribute('cy', (92 - Math.sin(ang) * 86).toFixed(1));
        elFishDot.style.fill = inSweet ? '#E5A95C' : '#F4F7FA';
      }

      if (fishing.progress >= 1.0) {
        fishing.phase = 'CHOICE';
        fishing.holdingReel = false;
        const jin = Number((sp.minJin + Math.random() * (sp.maxJin - sp.minJin)).toFixed(2));
        fishing.caughtJin = jin;
        save.caughtFish[sp.id] = (save.caughtFish[sp.id] || 0) + 1;
        const prevBest = save.bestWeightJin[sp.id] || 0;
        const isRecord = jin > prevBest;
        if (isRecord) save.bestWeightJin[sp.id] = jin;
        persist();

        triggerHaptic(DESIGN_TOKENS.haptics.success);
        sound.playBell();
        elFishArcSvg?.classList.add('hidden');
        elFishReelBar?.classList.add('hidden');
        elFishChoiceBar?.classList.remove('hidden');
        if (elFishStatus) {
          elFishStatus.textContent = `钓获 ${jin} 斤「${sp.name}」${isRecord ? '（新纪录！）' : ''}，请选择处置方式：`;
        }
      }
    }
  }

  // ==================== UNIVERSAL STEP BUTTONS FOR FAT-FINGER LAB SLIDERS ====================
  document.querySelectorAll('.step-btn[data-step-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.stepTarget);
      if (!input) return;
      const step = parseFloat(btn.dataset.step || '1');
      const min = parseFloat(input.min);
      const max = parseFloat(input.max);
      const decimals = (String(Math.abs(step)).split('.')[1] || '').length;
      const next = Math.max(min, Math.min(max, parseFloat(input.value) + step));
      input.value = next.toFixed(decimals);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      triggerHaptic(DESIGN_TOKENS.haptics.slotTick);
    });
  });

  // ==================== LOOP 2A: 301 EMBEDDED PID TRACK & COMPANION ROVER ====================
  const elPidModal = document.getElementById('pid-lab-modal');
  const elPidCanvas = document.getElementById('pid-track-canvas');
  const elPidStatus = document.getElementById('pid-lab-status');
  const pidCtx = elPidCanvas?.getContext('2d');
  let pidAnimId = null;
  let activePidTrack = 'gentle'; // 'gentle' | 'hairpin'

  function pidCurveY(x) {
    return activePidTrack === 'hairpin'
      ? 110 + Math.sin(x * 0.031) * 64 + Math.cos(x * 0.015) * 16
      : 110 + Math.sin(x * 0.021) * 52;
  }

  function drawPidTrack(carX, carY, err) {
    if (!pidCtx || !elPidCanvas) return;
    const w = elPidCanvas.width;
    const h = elPidCanvas.height;
    pidCtx.fillStyle = '#232931';
    pidCtx.fillRect(0, 0, w, h);

    pidCtx.strokeStyle = 'rgba(229, 169, 92, 0.32)';
    pidCtx.lineWidth = 28;
    pidCtx.beginPath();
    for (let x = 20; x <= w - 20; x += 6) {
      const y = pidCurveY(x);
      if (x === 20) pidCtx.moveTo(x, y);
      else pidCtx.lineTo(x, y);
    }
    pidCtx.stroke();

    pidCtx.strokeStyle = '#F4F7FA';
    pidCtx.lineWidth = 2;
    pidCtx.stroke();

    pidCtx.fillStyle = Math.abs(err) > 24 ? '#e05a47' : '#E5A95C';
    pidCtx.beginPath();
    pidCtx.arc(carX, carY, 8, 0, Math.PI * 2);
    pidCtx.fill();
  }

  document.querySelectorAll('[data-pidtrack]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cancelAnimationFrame(pidAnimId);
      activePidTrack = btn.dataset.pidtrack || 'gentle';
      document.querySelectorAll('[data-pidtrack]').forEach((b) => b.classList.toggle('active', b === btn));
      drawPidTrack(24, pidCurveY(24), 0);
    });
  });

  function openPidLab() {
    markVisited('lab301');
    onModalStateChange(true);
    elPidModal?.classList.remove('hidden');
    drawPidTrack(24, pidCurveY(24), 0);
    sound.playClick();
  }
  function closePidLab() {
    cancelAnimationFrame(pidAnimId);
    onModalStateChange(false);
    elPidModal?.classList.add('hidden');
  }
  document.getElementById('btn-close-pid-lab')?.addEventListener('click', closePidLab);

  ['pid-kp', 'pid-kd', 'pid-spd'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', (e) => {
      const valSpan = document.getElementById(`${id}-val`);
      if (valSpan) valSpan.textContent = e.target.value;
    });
  });

  document.getElementById('btn-pid-start')?.addEventListener('click', () => {
    cancelAnimationFrame(pidAnimId);
    const kp = parseFloat(document.getElementById('pid-kp')?.value || '1.6');
    const kd = parseFloat(document.getElementById('pid-kd')?.value || '0.65');
    const spd = parseFloat(document.getElementById('pid-spd')?.value || '2.4');

    let cx = 24;
    let cy = pidCurveY(24) + 26;
    let vy = 0;
    let prevErr = 0;
    let maxErr = 0;
    const startMs = performance.now();

    function step() {
      const targetY = pidCurveY(cx);
      const err = targetY - cy;
      maxErr = Math.max(maxErr, Math.abs(err));
      const deriv = (err - prevErr) / 0.016;
      prevErr = err;
      const steer = kp * err + kd * deriv * 0.065;
      vy += (steer * 0.15 - vy) * 0.26;
      cy += vy * 0.18;
      cx += spd * 1.7;
      drawPidTrack(cx, cy, err);

      if (cx < 520) {
        pidAnimId = requestAnimationFrame(step);
      } else {
        const sec = Number(((performance.now() - startMs) / 1000).toFixed(2));
        if (maxErr < 28) {
          const firstClear = !save.labSolved.pid;
          save.labSolved.pid = true;
          save.roverSummoned = true;
          const prevBest = save.bestPidLap[activePidTrack];
          if (!prevBest || sec < prevBest) save.bestPidLap[activePidTrack] = sec;
          if (firstClear) save.ecoCredits += 12;
          persist();
          sound.playBell();
          triggerHaptic(DESIGN_TOKENS.haptics.success);
          if (elPidStatus) {
            elPidStatus.textContent = `循迹通过！圈速 ${sec}s（最佳 ${save.bestPidLap[activePidTrack]}s），室外跟宠小车已就绪`;
          }
          showToast(`301 循迹成功（${sec}s），室外跟宠小车已召唤`, 'success');
        } else {
          sound.playCardBeep(false);
          if (elPidStatus) elPidStatus.textContent = `弯道偏移过大（${Math.round(maxErr)}px），可适当提高 Kp 或 Kd`;
        }
      }
    }
    pidAnimId = requestAnimationFrame(step);
  });

  // ==================== LOOP 2B: 201 OPTICS DIRECT-TOUCH MIRROR PUZZLE & PRISM FILTER ====================
  const elOptModal = document.getElementById('optics-lab-modal');
  const elOptCanvas = document.getElementById('optics-bench-canvas');
  const elOptStatus = document.getElementById('optics-lab-status');
  const optCtx = elOptCanvas?.getContext('2d');
  let optNodes = [
    { inputId: 'opt-m1', x: 180, y: 190, min: 0, max: 90 },
    { inputId: 'opt-p1', x: 180, y: 72, min: -35, max: 35 },
    { inputId: 'opt-m2', x: 360, y: 72, min: 90, max: 180 }
  ];
  let draggingOptNode = null;
  let dragStartX = 0;
  let dragStartVal = 0;

  function syncPrismFilterBtn() {
    const btn = document.getElementById('btn-cam-filter-prism');
    if (btn) {
      btn.textContent = save.labSolved.optics ? '丁达尔棱镜' : '丁达尔棱镜 (201解锁)';
    }
  }
  syncPrismFilterBtn();

  function renderOpticsPuzzle() {
    if (!optCtx || !elOptCanvas) return;
    const m1 = parseFloat(document.getElementById('opt-m1')?.value || '32');
    const p1 = parseFloat(document.getElementById('opt-p1')?.value || '0');
    const m2 = parseFloat(document.getElementById('opt-m2')?.value || '120');
    const m1El = document.getElementById('opt-m1-val');
    const p1El = document.getElementById('opt-p1-val');
    const m2El = document.getElementById('opt-m2-val');
    if (m1El) m1El.textContent = `${m1}°`;
    if (p1El) p1El.textContent = `${p1}°`;
    if (m2El) m2El.textContent = `${m2}°`;

    const w = elOptCanvas.width;
    const h = elOptCanvas.height;
    optCtx.fillStyle = '#1f252d';
    optCtx.fillRect(0, 0, w, h);

    // Target angles: m1 ~ 45, p1 ~ 12, m2 ~ 135 (generous ±22px tolerance!)
    const bx = 180 + Math.sin((m1 - 45) * 0.04) * 90;
    const by = 72;
    const cx = 360;
    const cy = 72 + Math.sin((p1 - 12) * 0.035) * 65;
    const rx = 490;
    const ry = 190 + Math.sin((m2 - 135) * 0.042) * 82;

    optNodes[0].x = 180;
    optNodes[0].y = 190;
    optNodes[1].x = bx;
    optNodes[1].y = by;
    optNodes[2].x = cx;
    optNodes[2].y = cy;

    const errDist = Math.max(Math.abs(bx - 180), Math.abs(cy - 72), Math.abs(ry - 190));
    const nearHit = errDist < 38;
    const hit = errDist <= 22;

    // Subtle prism chromatic dispersion sub-beams from Prism B -> C
    ['rgba(244, 162, 126, 0.34)', 'rgba(125, 211, 252, 0.34)'].forEach((col, idx) => {
      optCtx.strokeStyle = col;
      optCtx.lineWidth = 1.6;
      optCtx.beginPath();
      optCtx.moveTo(bx, by);
      optCtx.lineTo(cx, cy + (idx === 0 ? -7 : 7));
      optCtx.stroke();
    });

    // Main Tyndall beam
    optCtx.save();
    optCtx.shadowColor = hit || nearHit ? '#E5A95C' : '#93c5fd';
    optCtx.shadowBlur = hit ? 16 : 10;
    optCtx.strokeStyle = hit || nearHit ? '#E5A95C' : '#F4F7FA';
    optCtx.lineWidth = 2.6;
    optCtx.beginPath();
    optCtx.moveTo(40, 190);
    optCtx.lineTo(180, 190);
    optCtx.lineTo(bx, by);
    optCtx.lineTo(cx, cy);
    optCtx.lineTo(rx, ry);
    optCtx.stroke();
    optCtx.restore();

    // Draw interactive mirror/prism handles
    optCtx.fillStyle = '#F4F7FA';
    optCtx.fillRect(30, 184, 16, 12);
    optNodes.forEach((nd, i) => {
      optCtx.fillStyle = draggingOptNode === nd ? '#E5A95C' : '#F4F7FA';
      optCtx.beginPath();
      optCtx.arc(nd.x, nd.y, 11, 0, Math.PI * 2);
      optCtx.fill();
      optCtx.fillStyle = '#1f252d';
      optCtx.font = 'bold 11px sans-serif';
      optCtx.textAlign = 'center';
      optCtx.textBaseline = 'middle';
      optCtx.fillText(['A', 'B', 'C'][i], nd.x, nd.y);
    });

    // Receiver with warm proximity hint
    optCtx.strokeStyle = hit ? '#E5A95C' : nearHit ? 'rgba(229, 169, 92, 0.65)' : '#3A5A54';
    optCtx.lineWidth = hit ? 3.2 : 2.2;
    optCtx.beginPath();
    optCtx.arc(490, 190, 16, 0, Math.PI * 2);
    optCtx.stroke();

    if (hit && !save.labSolved.optics) {
      save.labSolved.optics = true;
      save.ecoCredits += 12;
      persist();
      syncPrismFilterBtn();
      sound.playBell();
      triggerHaptic(DESIGN_TOKENS.haptics.success);
      if (elOptStatus) elOptStatus.textContent = '光束命中接收器！已永久解锁随身相机「丁达尔棱镜」滤镜';
      showToast('201 光学实验通关，已解锁相机「丁达尔棱镜」滤镜', 'success');
    }
  }

  // Direct finger drag on the optics canvas to rotate mirrors A/B/C!
  elOptCanvas?.addEventListener('pointerdown', (e) => {
    const rect = elOptCanvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * elOptCanvas.width;
    const sy = ((e.clientY - rect.top) / rect.height) * elOptCanvas.height;
    let best = null;
    let bestD = 44;
    optNodes.forEach((nd) => {
      const d = Math.hypot(sx - nd.x, sy - nd.y);
      if (d < bestD) {
        bestD = d;
        best = nd;
      }
    });
    if (best) {
      draggingOptNode = best;
      dragStartX = e.clientX;
      dragStartVal = parseFloat(document.getElementById(best.inputId)?.value || '0');
      try {
        elOptCanvas.setPointerCapture(e.pointerId);
      } catch (_) {}
      renderOpticsPuzzle();
    }
  });

  elOptCanvas?.addEventListener('pointermove', (e) => {
    if (!draggingOptNode) return;
    const input = document.getElementById(draggingOptNode.inputId);
    if (!input) return;
    const deltaDeg = Math.round((e.clientX - dragStartX) * 0.35);
    const next = Math.max(draggingOptNode.min, Math.min(draggingOptNode.max, dragStartVal + deltaDeg));
    input.value = String(next);
    renderOpticsPuzzle();
  });

  function stopOptDrag() {
    if (draggingOptNode) {
      draggingOptNode = null;
      renderOpticsPuzzle();
    }
  }
  elOptCanvas?.addEventListener('pointerup', stopOptDrag);
  elOptCanvas?.addEventListener('pointercancel', stopOptDrag);

  ['opt-m1', 'opt-p1', 'opt-m2'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', renderOpticsPuzzle);
  });
  document.getElementById('btn-optics-reset')?.addEventListener('click', () => {
    const m1 = document.getElementById('opt-m1');
    const p1 = document.getElementById('opt-p1');
    const m2 = document.getElementById('opt-m2');
    if (m1) m1.value = '32';
    if (p1) p1.value = '0';
    if (m2) m2.value = '120';
    renderOpticsPuzzle();
  });

  function openOpticsLab() {
    markVisited('lab201');
    onModalStateChange(true);
    elOptModal?.classList.remove('hidden');
    renderOpticsPuzzle();
    sound.playClick();
  }
  function closeOpticsLab() {
    draggingOptNode = null;
    onModalStateChange(false);
    elOptModal?.classList.add('hidden');
  }
  document.getElementById('btn-close-optics-lab')?.addEventListener('click', closeOpticsLab);

  // ==================== LOOP 3: FORGIVING WINTER CAMERA & 3-STYLE DIY SNOWMAN ====================
  const elCamOverlay = document.getElementById('camera-overlay');
  const elCamPoem = document.getElementById('camera-poem-tag');
  const elCorkModal = document.getElementById('corkboard-modal');
  const elCorkGrid = document.getElementById('corkboard-grid');
  let camFilter = 'warm';

  function evaluatePhotoSubject() {
    const lookX = -Math.sin(player.yaw);
    const lookZ = -Math.cos(player.yaw);
    for (const pt of POETIC_TARGETS) {
      const dx = pt.targetX - player.pos.x;
      const dz = pt.targetZ - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= pt.maxR && dist > 1) {
        const cosAng = (dx * lookX + dz * lookZ) / dist;
        if (cosAng >= 0.40) {
          const stars = cosAng >= 0.86 ? '★★★' : cosAng >= 0.65 ? '★★' : '★';
          return { caption: pt.title, stars };
        }
      }
    }
    return { caption: '冬日漫步 · 雪景随拍', stars: '★★' };
  }

  function applyCamFilterClasses() {
    elCamOverlay?.classList.toggle('filter-warm', camFilter === 'warm');
    elCamOverlay?.classList.toggle('filter-night', camFilter === 'night');
    elCamOverlay?.classList.toggle('filter-prism', camFilter === 'prism');
  }

  function openCameraViewfinder() {
    elCamOverlay?.classList.remove('hidden');
    applyCamFilterClasses();
    const res = evaluatePhotoSubject();
    if (elCamPoem) elCamPoem.textContent = `${res.caption} · 构图 ${res.stars}`;
    sound.playClick();
  }

  function closeCameraViewfinder() {
    elCamOverlay?.classList.add('hidden');
  }

  document.querySelectorAll('.cam-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.filter || 'warm';
      if (next === 'prism' && !save.labSolved.optics) {
        showToast('前往理科楼 201 完成物理光学实验即可解锁「丁达尔棱镜」', 'info');
        return;
      }
      camFilter = next;
      document.querySelectorAll('.cam-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      applyCamFilterClasses();
    });
  });

  document.getElementById('btn-camera-close')?.addEventListener('click', closeCameraViewfinder);
  document.getElementById('btn-camera-album')?.addEventListener('click', () => {
    closeCameraViewfinder();
    openPracticeDrawer('journal');
  });

  document.getElementById('btn-camera-shutter')?.addEventListener('click', () => {
    renderer.render(scene, camera);
    // Composite WebGL frame + subtle film tint & SXU stamp onto postcard canvas
    const srcCanvas = renderer.domElement;
    const out = document.createElement('canvas');
    out.width = 480;
    out.height = 300;
    const octx = out.getContext('2d');
    octx.drawImage(srcCanvas, 0, 0, out.width, out.height);
    if (camFilter === 'warm') {
      octx.fillStyle = 'rgba(229, 169, 92, 0.10)';
      octx.fillRect(0, 0, out.width, out.height);
    } else if (camFilter === 'night') {
      octx.fillStyle = 'rgba(26, 56, 76, 0.16)';
      octx.fillRect(0, 0, out.width, out.height);
    } else if (camFilter === 'prism') {
      const g = octx.createLinearGradient(0, 0, out.width, out.height);
      g.addColorStop(0, 'rgba(229, 169, 92, 0.20)');
      g.addColorStop(0.5, 'rgba(125, 211, 252, 0.10)');
      g.addColorStop(1, 'rgba(244, 162, 126, 0.18)');
      octx.fillStyle = g;
      octx.fillRect(0, 0, out.width, out.height);
    }

    const res = evaluatePhotoSubject();
    const d = new Date();
    const stamp = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    const shotUrl = out.toDataURL('image/jpeg', 0.78);
    save.postcards.unshift({ url: shotUrl, caption: `${res.caption} ${res.stars}`, filter: camFilter, stamp });
    if (save.postcards.length > 12) save.postcards.pop();
    save.ecoCredits += 4;
    persist();
    triggerHaptic(DESIGN_TOKENS.haptics.shutter);
    sound.playBookPack();
    showToast(`已生成明信片「${res.caption} ${res.stars}」并钉入 101 软木板`, 'success');
  });

  function openCorkboardModal() {
    onModalStateChange(true);
    if (elCorkGrid) {
      elCorkGrid.innerHTML = save.postcards.length
        ? save.postcards
            .map(
              (pc) => `<div class="postcard-tile">
                <img src="${pc.url}" alt="${pc.caption}" />
                <div class="postcard-meta"><strong>${pc.caption}</strong><br/>山西大学邮戳 · ${pc.stamp}</div>
              </div>`
            )
            .join('')
        : '<div class="timetable-note">软木板还是空的，用随身相机记录一张冬日校园光影吧。</div>';
    }
    elCorkModal?.classList.remove('hidden');
    sound.playClick();
  }
  function closeCorkboardModal() {
    onModalStateChange(false);
    elCorkModal?.classList.add('hidden');
  }
  document.getElementById('btn-close-corkboard')?.addEventListener('click', closeCorkboardModal);

  function advanceSnowman() {
    markVisited('snowmanSquare');
    const styleNames = ['红围巾松果款', '山大学士帽款', '冬夜暖灯款'];
    if (save.snowmanStage < 3) {
      save.snowmanStage += 1;
      save.ecoCredits += 5;
      world.setSnowmanStage?.(save.snowmanStage, save.snowmanStyle);
      persist();
      sound.playBookPack();
      triggerHaptic(DESIGN_TOKENS.haptics.success);
      const msgs = [
        '滚好了扎实的大雪球底座',
        '堆起了雪人圆滚滚的身子与脑袋',
        `雪人堆塑完成！已点亮暖光（${styleNames[save.snowmanStyle]}，再次互动可换装）`
      ];
      showToast(msgs[save.snowmanStage - 1], 'success');
    } else {
      save.snowmanStyle = (save.snowmanStyle + 1) % 3;
      world.setSnowmanStage?.(3, save.snowmanStyle);
      persist();
      sound.playClick();
      triggerHaptic(DESIGN_TOKENS.haptics.tap);
      showToast(`已为广场雪人切换装扮：${styleNames[save.snowmanStyle]}`, 'info');
    }
  }

  function toggleCompanionRover() {
    if (!save.labSolved.pid) {
      showToast('通过理科楼 301 嵌入式循迹挑战后即可召唤跟宠小车', 'info');
      return;
    }
    save.roverSummoned = !save.roverSummoned;
    persist();
    sound.playClick();
    showToast(save.roverSummoned ? '已召唤 301 迷你跟宠小车（室外伴行）' : '已收起迷你跟宠小车', 'success');
  }

  // ==================== FOOTPRINT-GATED QUICK TRAVEL & PRACTICE DRAWER ====================
  const elDrawer = document.getElementById('practice-drawer');
  const elDrawerBody = document.getElementById('practice-drawer-body');
  const elCreditsLbl = document.getElementById('practice-credits-label');
  let activeTab = 'atlas';

  function quickTravelButtonHtml(spotKey) {
    const sp = QUICK_SPOTS[spotKey];
    if (!sp) return '';
    if (!save.visitedSpots[spotKey]) {
      return `<div class="drawer-card-foot"><span class="drawer-card-desc">方位：${sp.hint}（到访一次解锁速达）</span></div>`;
    }
    const cd = Math.ceil(quickTravelCooldown);
    const disabled = cd > 0 ? 'disabled' : '';
    const label = cd > 0 ? `漫游冷却 ${cd}s` : `速达 · ${sp.name}`;
    return `<div class="drawer-card-foot">
      <span class="drawer-card-desc">已解锁足迹 · ${sp.hint}</span>
      <button type="button" class="quick-go-btn" data-quickspot="${spotKey}" ${disabled}>${label}</button>
    </div>`;
  }

  function renderPracticeDrawer() {
    if (elCreditsLbl) elCreditsLbl.textContent = `生态与实践学分 ${save.ecoCredits} · 放流 ${save.releasedCount} 尾`;
    if (!elDrawerBody) return;

    if (activeTab === 'atlas') {
      elDrawerBody.innerHTML =
        `<div class="drawer-card">
          <div class="drawer-card-head"><span class="drawer-card-title">湖畔冰钓 & 1F 生态箱</span><span class="drawer-card-tag amber">馆藏 ${save.aquariumFish.length} 尾</span></div>
          <div class="drawer-card-desc">傍晚与雪夜有机会偶遇「雪夜鎏金锦鲤」，科学放流可获额外学分与奖励。</div>
          ${quickTravelButtonHtml('icePier')}
        </div>` +
        FISH_SPECIES.map((sp) => {
          const count = save.caughtFish[sp.id] || 0;
          const best = save.bestWeightJin[sp.id];
          return `<div class="drawer-card">
            <div class="drawer-card-head">
              <span class="drawer-card-title">${sp.name}</span>
              <span class="drawer-card-tag ${count > 0 ? 'amber' : ''}">${count > 0 ? `已获 ${count} · 纪录 ${best || sp.minJin}斤` : '未解锁'}</span>
            </div>
            ${fishSvgArt(sp.colorHex)}
            <div class="drawer-card-desc">${sp.desc}</div>
          </div>`;
        }).join('');
    } else if (activeTab === 'labs') {
      elDrawerBody.innerHTML = `
        <div class="drawer-card">
          <div class="drawer-card-head"><span class="drawer-card-title">201 物理光学丁达尔实验</span><span class="drawer-card-tag ${save.labSolved.optics ? 'amber' : ''}">${save.labSolved.optics ? '已解锁棱镜滤镜' : '未完成'}</span></div>
          <div class="drawer-card-desc">单指拖拽镜片调节反射与三棱镜色散光路，通关永久解锁随身相机「丁达尔棱镜」滤镜。</div>
          ${quickTravelButtonHtml('lab201')}
        </div>
        <div class="drawer-card">
          <div class="drawer-card-head"><span class="drawer-card-title">301 嵌入式 PID 循迹赛</span><span class="drawer-card-tag ${save.labSolved.pid ? 'amber' : ''}">${save.labSolved.pid ? `最佳 ${save.bestPidLap.gentle || save.bestPidLap.hairpin || '--'}s` : '未完成'}</span></div>
          <div class="drawer-card-desc">调节比例 Kp 与微分 Kd 完成双赛道计时，通关可在室外随时召唤「迷你跟宠小车」。</div>
          ${quickTravelButtonHtml('lab301')}
        </div>`;
    } else if (activeTab === 'journal') {
      const styleNames = ['红围巾松果款', '山大学士帽款', '冬夜暖灯款'];
      elDrawerBody.innerHTML =
        `<div class="drawer-card">
          <div class="drawer-card-head"><span class="drawer-card-title">广场雪人共创</span><span class="drawer-card-tag amber">${save.snowmanStage >= 3 ? styleNames[save.snowmanStyle] : `进度 ${save.snowmanStage} / 3`}</span></div>
          <div class="drawer-card-desc">堆好雪人后再次互动可切换山大学士帽、红围巾与暖灯造型。</div>
          ${quickTravelButtonHtml('snowmanSquare')}
        </div>` +
        (save.postcards.length
          ? save.postcards
              .map(
                (pc) => `<div class="drawer-card">
                  <div class="drawer-card-head"><span class="drawer-card-title">${pc.caption}</span><span class="drawer-card-tag amber">${pc.stamp}</span></div>
                  <img src="${pc.url}" alt="${pc.caption}" style="width:100%;border-radius:6px;" />
                </div>`
              )
              .join('')
          : '<div class="drawer-card"><div class="drawer-card-desc">暂未拍摄明信片。点触屏「相机」即可取景生成带山大邮戳的冬日明信片。</div></div>');
    }

    elDrawerBody.querySelectorAll('.quick-go-btn[data-quickspot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.quickspot;
        const sp = QUICK_SPOTS[key];
        if (!sp || quickTravelCooldown > 0) return;
        quickTravelCooldown = DESIGN_TOKENS.pacing.quickTravelCooldownSec;
        closePracticeDrawer();
        onQuickTeleport?.(sp);
        showToast(`已前往「${sp.name}」`, 'success');
      });
    });
  }

  function openPracticeDrawer(tab = activeTab) {
    activeTab = tab === 'woodshop' ? 'atlas' : tab;
    document.querySelectorAll('#practice-tabs .drawer-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.ptab === activeTab);
    });
    onModalStateChange(true);
    renderPracticeDrawer();
    elDrawer?.classList.remove('hidden');
    sound.playClick();
  }

  function closePracticeDrawer() {
    onModalStateChange(false);
    elDrawer?.classList.add('hidden');
  }

  document.getElementById('btn-open-practice')?.addEventListener('click', () => openPracticeDrawer('atlas'));
  document.getElementById('btn-close-practice')?.addEventListener('click', closePracticeDrawer);
  document.querySelectorAll('#practice-tabs .drawer-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.ptab || 'atlas';
      document.querySelectorAll('#practice-tabs .drawer-tab').forEach((t) => t.classList.toggle('active', t === tab));
      renderPracticeDrawer();
    });
  });

  function closeAll() {
    closePracticeDrawer();
    closePidLab();
    closeOpticsLab();
    closeCorkboardModal();
    closeCameraViewfinder();
    exitFishing();
  }

  return {
    fishing,
    update: updateActivities,
    enterFishing,
    exitFishing,
    setFishingHold: (h) => {
      fishing.holdingReel = h;
    },
    feedAquarium,
    openPidLab,
    openOpticsLab,
    openCameraViewfinder,
    openCorkboardModal,
    advanceSnowman,
    toggleCompanionRover,
    openPracticeDrawer,
    closeAll
  };
}
