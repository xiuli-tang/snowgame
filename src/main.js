import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCampusWorld } from './world.js';
import { buildNPCManager } from './npc.js';
import { buildClassroomSystem, KNOWLEDGE_CARDS } from './classroom.js';
import { buildPlaygroundSports } from './sports.js';
import { createPersonMesh, SEASONAL_WARDROBE_OUTFITS } from './helpers.js';
import { LIB_FLOOR_H } from './sduLibrary.js';
import { updateAllGlbMixers } from './modelLoader.js';
import { sound } from './audio.js';

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// ==================== GAME STATE ====================
const state = {
  started: false,
  introPlaying: false,
  introTimer: 0,
  portalFadeTimer: 0,
  pausedModal: false,
  thirdPerson: false,
  isSeated: false,
  activeSeat: null,

  // Campus Account, Food, Pet Treats & CS Mastery
  cardBalance: 100.0,
  pendingMeal: null,
  mealsPaid: 0,
  petTreats: 1, // Start with 1 complimentary pet snack in pocket!
  petsFed: 0,
  knowledgePoints: 0,
  libraryVisits: 0,
  snowballsThrown: 0,
  eventsTriggered: 0,
  greetedCount: 0,
  rollCallsAnswered: 0,

  // Progression & Freedom Flags (Starts at 07:00 AM = 420 mins -> Full Day 22:30+)
  checkedSchedule: false,
  packedLaptop: false,
  packedBooks: false,
  washedUp: false,
  dormDoorOpen: false,
  lockedDoor: false,
  swipedGate: false,
  pushedMainDoor: false,
  satIn501: false,
  satIn502: false,
  satAfternoon: false,
  satEvening: false,
  noonToastShown: false,
  afternoonToastShown: false,
  eveningToastShown: false,
  dismissedShown: false,

  // Mobility, Wardrobe, Library & Dynamic Random Events
  currentOutfitId: 'winter_puffer',
  hasLuckinCup: false,
  swipedLibraryFace: false,
  reservedLibSeatNo: null,
  punchTimer: 0,
  ridingScooter: null,
  speedBuffTimer: 0,
  canteenDiscountTimer: 0,
  snowFlurryTimer: 0,
  nextRandomEventIn: 34,

  gameMinutes: 420, // 07:00 AM!
  timeMultiplier: 1.0,
  elapsed: 0,
  rollCallActive: false
};

// ==================== THREE.JS SCENE & CAMERA ====================
const container = document.getElementById('canvas-container');
const renderer = new THREE.WebGLRenderer({
  antialias: window.devicePixelRatio < 2,
  powerPreference: 'high-performance'
});
// Cap Retina DPR at 1.35 to cut GPU fragment & MSAA overdraw by ~55% while staying razor-sharp!
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.68;
pmremGenerator.dispose();

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 600);
camera.rotation.order = 'YXZ';

const world = buildCampusWorld(scene);
const npcManager = buildNPCManager(scene, world.classrooms, world.interactables);

// Spawn inside spacious enlarged Room 101 (-32.5, 0.0, 98.8)
const player = {
  pos: new THREE.Vector3(-32.5, 0.0, 98.8),
  yaw: 0.05,
  pitch: -0.10,
  avatarYaw: 0.05,
  radius: 0.34,
  eyeHeight: 1.65,
  stepAccum: 0
};

// ==================== DOM ELEMENTS ====================
const elTitleScreen = document.getElementById('title-screen');
const elCatBubbleMsg = document.getElementById('cat-bubble-msg');
const elCosmicOverlay = document.getElementById('cosmic-overlay');
const elCosmicSub = document.getElementById('cosmic-sub');
const elCosmicFlash = document.getElementById('cosmic-flash');
const elHud = document.getElementById('hud');
const elClock = document.getElementById('hud-clock');
const elPhase = document.getElementById('hud-phase');
const elLocation = document.getElementById('hud-location');
const elCardBalance = document.getElementById('hud-card-balance');
const elQuestList = document.getElementById('quest-list');
const elInteractPrompt = document.getElementById('interact-prompt');
const elToastContainer = document.getElementById('toast-container');
const elTimetableModal = document.getElementById('timetable-modal');
const elFaceVendingModal = document.getElementById('face-vending-modal');
const elVendingGrid = document.getElementById('vending-items-grid');
const elFaceScanStatus = document.getElementById('face-scan-status');
const elKioskModal = document.getElementById('kiosk-modal');
const elKioskGrid = document.getElementById('kiosk-items-grid');
const elKioskStatus = document.getElementById('kiosk-status');
const elNotesModal = document.getElementById('notes-modal');
const elNotesContent = document.getElementById('notes-content');
const elDismissalModal = document.getElementById('dismissal-modal');
const elVictoryStats = document.getElementById('victory-stats');
const elBtnWashQuick = document.getElementById('btn-wash-quick');
const elBtnViewSchedule = document.getElementById('btn-view-schedule');
const elBtnOpenNotes = document.getElementById('btn-open-notes');
const elBtnThrowSnowball = document.getElementById('btn-throw-snowball');
const elBtnQuickSports = document.getElementById('btn-quick-sports');
const elBtnToggleView = document.getElementById('btn-toggle-view');
const elBtnDismountScooter = document.getElementById('btn-dismount-scooter');
const elBtnStandUp = document.getElementById('btn-stand-up');
const elClassControls = document.getElementById('class-time-controls');
const elRollCallBanner = document.getElementById('rollcall-banner');
const elRollCallTitle = document.getElementById('rollcall-title');
const elBtnAnswerRollCall = document.getElementById('btn-answer-rollcall');
const elLectureBox = document.getElementById('lecture-subtitle');
const elLectureSpeaker = document.getElementById('lecture-speaker');
const elLectureText = document.getElementById('lecture-text');
const minimapCanvas = document.getElementById('minimap-canvas');
const minimapCtx = minimapCanvas.getContext('2d');

// ==================== UI HELPERS ====================
let lastToastText = '';
let lastToastTime = 0;

function showToast(message, type = 'info') {
  const now = performance.now();
  if (message === lastToastText && now - lastToastTime < 1500) return;
  lastToastText = message;
  lastToastTime = now;

  const div = document.createElement('div');
  div.className = `toast ${type}`;
  div.textContent = message;
  elToastContainer.appendChild(div);

  setTimeout(() => {
    div.style.opacity = '0';
    div.style.transition = 'opacity 0.28s ease';
    setTimeout(() => div.remove(), 300);
  }, 3500);
}

function updateCardHUD() {
  if (state.pendingMeal) {
    elCardBalance.textContent = `¥${state.cardBalance.toFixed(1)} (待刷 ¥${state.pendingMeal.effectivePrice.toFixed(1)})`;
  } else {
    elCardBalance.textContent = `¥${state.cardBalance.toFixed(1)}`;
  }
}

const classroomSystem = buildClassroomSystem(scene, world.classrooms, {
  onAnnouncement: showLectureSubtitle,
  onRollCallStart: (slot) => {
    // High-freedom class attendance: ONLY show roll-call prompt if player actually chose to attend that classroom!
    const inTargetRoom =
      getPlayerRoomId() === slot.roomId ||
      (state.isSeated && state.activeSeat && state.activeSeat.roomId === slot.roomId);
    if (!inTargetRoom) return;
    state.rollCallActive = true;
    elRollCallTitle.textContent = `📋 ${slot.roomId}点名：「1号同学到了吗？」`;
    elRollCallBanner.classList.remove('hidden');
    sound.playClick();
  },
  onRollCallEnd: () => {
    state.rollCallActive = false;
    elRollCallBanner.classList.add('hidden');
  },
  onNPCRollCall: (roomId, studentNo, studentLabel, teacherName) => {
    npcManager.triggerNPCRollCall(roomId, studentNo);
    if (getPlayerRoomId() === roomId || (state.isSeated && state.activeSeat?.roomId === roomId)) {
      showLectureSubtitle(teacherName, `点名：「${studentLabel}！」 ── ${studentLabel}：「到！！」`, false);
    }
  }
});

const playgroundSports = buildPlaygroundSports(scene, world, {
  player,
  showToast,
  onRewardCard: (amount, msg) => {
    state.cardBalance += amount;
    updateCardHUD();
    showToast(msg, 'success');
  },
  onPlaySoccer: () => {
    if (state.ridingScooter) dismountScooter(true);
    const ball = world.refs.soccerBall;
    if (Math.hypot(player.pos.x - ball.position.x, player.pos.z - ball.position.z) > 8.0) {
      ball.position.set(54, 0.28, 30);
      player.pos.set(51.8, 0, 30);
      player.yaw = -Math.PI / 2;
      player.pitch = -0.12;
    }
    triggerInteraction({ id: 'soccerBall' });
  }
});

// Swappable 3rd-person Player Avatar (supports Summer, Autumn & Winter wardrobe outfits!)
let playerAvatar = createPersonMesh({
  model: 'cs_male.glb'
});
playerAvatar.visible = false;
scene.add(playerAvatar);

function attachPlayerLuckinCup() {
  if (!state.hasLuckinCup || !playerAvatar) return;
  if (playerAvatar.getObjectByName('__PlayerLuckinCup__')) return;
  const cup = new THREE.Group();
  cup.name = '__PlayerLuckinCup__';
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.035, 0.135, 12),
    new THREE.MeshStandardMaterial({ color: 0x0022ab, roughness: 0.38 })
  );
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.018, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
  );
  lid.position.y = 0.075;
  cup.add(body, lid);
  if (playerAvatar.userData?.attachRightHandProp) {
    playerAvatar.userData.attachRightHandProp(cup);
  } else {
    cup.position.set(-0.22, 0.84, 0.04);
    playerAvatar.add(cup);
  }
}

function swapPlayerOutfit(outfit) {
  state.currentOutfitId = outfit.id;
  scene.remove(playerAvatar);
  playerAvatar = createPersonMesh({ model: outfit.model });
  playerAvatar.position.copy(player.pos);
  playerAvatar.rotation.y = player.avatarYaw;
  if (!state.isSeated) {
    state.thirdPerson = true;
    playerAvatar.visible = true;
    elBtnToggleView.textContent = '👁️ 第三人称';
  } else {
    playerAvatar.visible = false;
  }
  scene.add(playerAvatar);
  attachPlayerLuckinCup();
}

const soccer = {
  vel: new THREE.Vector3(0, 0, 0)
};

function getPlayerRoomId() {
  if (player.pos.y >= 15.2 && player.pos.x >= 150.0) {
    if (player.pos.z > -65.5 && player.pos.z < -48.8) return '501';
    if (player.pos.z <= -65.5 && player.pos.z > -82.4) return '502';
  }
  return null;
}

let subtitleTimeout = null;
function showLectureSubtitle(speaker, text, persistLonger = false) {
  if (player.pos.y < 14.5 && !state.isSeated) return;
  elLectureSpeaker.textContent = speaker;
  elLectureText.textContent = text;
  elLectureBox.classList.remove('hidden');
  if (subtitleTimeout) clearTimeout(subtitleTimeout);
  subtitleTimeout = setTimeout(() => {
    if (!state.isSeated) elLectureBox.classList.add('hidden');
  }, persistLonger ? 9500 : 7800);
}

function updateQuestUI() {
  // Serene minimalist HUD: punch-card quest checklist is intentionally suppressed for open-world immersion!
}

// ==================== NEW MODALS: FOUR-SEASON WARDROBE, ELEVATORS, LUCKIN COFFEE & 2F/4F PRINTERS ====================
const elWardrobeModal = document.getElementById('wardrobe-modal');
const elWardrobeGrid = document.getElementById('wardrobe-items-grid');
const elWardrobeStatus = document.getElementById('wardrobe-status');
const elElevatorModal = document.getElementById('elevator-modal');
const elElevatorTitle = document.getElementById('elevator-modal-title');
const elElevatorLed = document.getElementById('elevator-led-screen');
const elElevatorGrid = document.getElementById('elevator-buttons-grid');
const elLuckinModal = document.getElementById('luckin-modal');
const elLuckinGrid = document.getElementById('luckin-items-grid');
const elLuckinStatus = document.getElementById('luckin-status');
const elPrinterModal = document.getElementById('printer-modal');
const elPrinterTitle = document.getElementById('printer-modal-title');
const elPrinterGrid = document.getElementById('printer-items-grid');
const elPrinterStatus = document.getElementById('printer-status');

let activeWardrobeFilter = 'all';
function renderWardrobeItems() {
  if (!elWardrobeGrid) return;
  elWardrobeGrid.innerHTML = '';
  const list = SEASONAL_WARDROBE_OUTFITS.filter(
    (o) => activeWardrobeFilter === 'all' || o.season === activeWardrobeFilter
  );
  list.forEach((outfit) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `vending-item-card ${state.currentOutfitId === outfit.id ? 'active-outfit' : ''}`.trim();
    btn.innerHTML = `
      <div class="outfit-season-badge">${outfit.seasonLabel}</div>
      <div class="vending-item-icon">${outfit.icon}</div>
      <div class="vending-item-name">${outfit.name}</div>
      <div class="vending-item-price">${state.currentOutfitId === outfit.id ? '✅ 当前穿着' : '点击立即换穿'}</div>
    `;
    btn.addEventListener('click', () => {
      sound.playBookPack();
      swapPlayerOutfit(outfit);
      renderWardrobeItems();
      elWardrobeStatus.textContent = `✅ 已换上【${outfit.seasonLabel} · ${outfit.name}】（${outfit.desc}）！`;
      showToast(`👕 已换装：【${outfit.name}】！`, 'success');
    });
    elWardrobeGrid.appendChild(btn);
  });
}

document.querySelectorAll('#wardrobe-season-tabs .season-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('#wardrobe-season-tabs .season-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    activeWardrobeFilter = tab.dataset.season || 'all';
    sound.playClick();
    renderWardrobeItems();
  });
});

function openWardrobeModal() {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  renderWardrobeItems();
  elWardrobeModal?.classList.remove('hidden');
  sound.playClick();
}
function closeWardrobeModal() {
  state.pausedModal = false;
  elWardrobeModal?.classList.add('hidden');
}
document.getElementById('btn-close-wardrobe')?.addEventListener('click', closeWardrobeModal);
document.getElementById('btn-open-wardrobe-hud')?.addEventListener('click', () => {
  if (!state.started) return;
  openWardrobeModal();
});

// Building Elevator System (理科楼 1F-5F & 山东大学图书馆 1F-4F)
const ELEVATOR_SPECS = {
  science: {
    title: '🛗 理科楼电梯控制面板 (1F - 5F)',
    floors: [
      { f: 1, desc: '公共自习室 & 出口大厅', y: 0.0 },
      { f: 2, desc: '大学物理与光学实验室', y: 4.0 },
      { f: 3, desc: '嵌入式与机器人实验室', y: 8.0 },
      { f: 4, desc: 'AI算力集群服务器机房', y: 12.0 },
      { f: 5, desc: '501 / 502 专业课教室', y: 16.0 }
    ],
    arrive: (fy) => {
      player.pos.set(144.9, fy, -41.4);
      player.yaw = Math.PI; // Face South (+Z) into corridor!
      player.pitch = -0.04;
    }
  },
  library: {
    title: '🛗 山东大学图书馆 · 中央电梯 (1F - 4F)',
    floors: [
      { f: 1, desc: '总大厅 · 瑞幸咖啡 · 选座阅览', y: 0.0 },
      { f: 2, desc: '自然科学区 · 自助打印机', y: LIB_FLOOR_H * 1 },
      { f: 3, desc: '计算机与人工智能文献区', y: LIB_FLOOR_H * 2 },
      { f: 4, desc: '静音研讨区 · 自助打印机', y: LIB_FLOOR_H * 3 }
    ],
    arrive: (fy) => {
      player.pos.set(161.8, fy, -126.0);
      player.yaw = Math.PI / 2; // Face West (-X) out of central elevator passage!
      player.pitch = -0.04;
    }
  }
};

function openElevatorModal(buildingKey, curFloor) {
  const spec = ELEVATOR_SPECS[buildingKey];
  if (!spec || !elElevatorModal) return;
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  elElevatorTitle.textContent = spec.title;
  elElevatorLed.textContent = `LED FLOOR · ${curFloor}F`;
  elElevatorGrid.innerHTML = '';

  spec.floors.forEach((fl) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `elevator-floor-btn ${fl.f === curFloor ? 'current-floor' : ''}`.trim();
    b.innerHTML = `<span>${fl.f}F</span><small style="font-weight:600;opacity:0.78">${fl.desc}</small>`;
    b.addEventListener('click', () => {
      if (state.isSeated) standUpFromSeat();
      if (state.ridingScooter) dismountScooter(true);
      spec.arrive(fl.y);
      closeElevatorModal();
      sound.playBell();
      showToast(`🛗 叮~ 电梯已平稳抵达 ${fl.f}F（${fl.desc}）`, 'success');
    });
    elElevatorGrid.appendChild(b);
  });

  elElevatorModal.classList.remove('hidden');
  sound.playClick();
}
function closeElevatorModal() {
  state.pausedModal = false;
  elElevatorModal?.classList.add('hidden');
}
document.getElementById('btn-close-elevator')?.addEventListener('click', closeElevatorModal);

// Luckin Coffee 1F Left Wing Menu
const LUCKIN_DRINKS = [
  { icon: '🥥', name: '招牌生椰拿铁 (热/冰)', price: 9.9, desc: '瑞幸王牌爆款，椰香浓郁提神！' },
  { icon: '🥛', name: '北海道丝绒拿铁', price: 9.9, desc: '丝滑绵密奶香，自习幸福感拉满！' },
  { icon: '🧊', name: '冰吸生椰拿铁', price: 9.9, desc: '清凉薄荷撞上椰香浓缩，瞬间清醒！' },
  { icon: '🍊', name: '鲜萃橙C冰美式', price: 9.9, desc: '清爽果香美式，零负担赶走困意！' },
  { icon: '🍫', name: '摩卡瑞纳冰', price: 11.9, desc: '浓郁可可冰沙顶奶油，超满足！' },
  { icon: '🍰', name: '大福生巧提拉米苏', price: 6.5, desc: '图书馆下午茶绝配甜点~' }
];
function initLuckinUI() {
  if (!elLuckinGrid) return;
  elLuckinGrid.innerHTML = '';
  LUCKIN_DRINKS.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vending-item-card';
    btn.innerHTML = `
      <div class="vending-item-icon">${item.icon}</div>
      <div class="vending-item-name">${item.name}</div>
      <div class="vending-item-price">🦌 券后 ¥${item.price.toFixed(1)}</div>
    `;
    btn.addEventListener('click', () => {
      if (state.cardBalance < item.price) {
        sound.playCardBeep(false);
        elLuckinStatus.textContent = '⚠️ 校园卡余额不足！';
        return;
      }
      state.cardBalance -= item.price;
      state.mealsPaid++;
      state.speedBuffTimer = 110;
      state.hasLuckinCup = true;
      attachPlayerLuckinCup();
      sound.playCardBeep(true);
      updateCardHUD();
      elLuckinStatus.textContent = `✅ 取餐成功：【${item.name}】(-¥${item.price.toFixed(1)})！已握持瑞幸小蓝杯~`;
      showToast(`🦌 瑞幸取餐：【${item.name}】！${item.desc}`, 'success');
    });
    elLuckinGrid.appendChild(btn);
  });
}
initLuckinUI();

function openLuckinModal() {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  elLuckinModal?.classList.remove('hidden');
  sound.playClick();
}
function closeLuckinModal() {
  state.pausedModal = false;
  elLuckinModal?.classList.add('hidden');
}
document.getElementById('btn-close-luckin')?.addEventListener('click', closeLuckinModal);

// Library 2F & 4F Self-Service Laser Printer
const PRINT_JOBS = [
  { icon: '📑', name: '《数据结构与C语言》历年真题卷', price: 1.0, kp: 12 },
  { icon: '📐', name: '《离散数学》图论与逻辑速记讲义', price: 0.8, kp: 10 },
  { icon: '📄', name: 'IEEE / ACM 双栏学术论文文献打印', price: 1.5, kp: 15 },
  { icon: '🪪', name: '个人实验报告与竞赛简历彩色激光打印', price: 1.2, kp: 8 }
];
function initPrinterUI() {
  if (!elPrinterGrid) return;
  elPrinterGrid.innerHTML = '';
  PRINT_JOBS.forEach((job) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vending-item-card';
    btn.innerHTML = `
      <div class="vending-item-icon">${job.icon}</div>
      <div class="vending-item-name">${job.name}</div>
      <div class="vending-item-price">🖨️ 刷卡打印 ¥${job.price.toFixed(1)}</div>
    `;
    btn.addEventListener('click', () => {
      if (state.cardBalance < job.price) {
        sound.playCardBeep(false);
        elPrinterStatus.textContent = '⚠️ 校园卡余额不足！';
        return;
      }
      state.cardBalance -= job.price;
      state.knowledgePoints += job.kp;
      sound.playBookPack();
      updateCardHUD();
      elPrinterStatus.textContent = `✅ 激光打印完成：【${job.name}】(-¥${job.price.toFixed(1)})，温热的 A4 纸张已出纸！`;
      showToast(`🖨️ 打印完成：拿到了【${job.name}】！`, 'success');
    });
    elPrinterGrid.appendChild(btn);
  });
}
initPrinterUI();

function openPrinterModal(floorNum = 2) {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  if (elPrinterTitle) elPrinterTitle.textContent = `🖨️ 山东大学图书馆 ${floorNum}F · 自助刷卡文印一体机`;
  elPrinterModal?.classList.remove('hidden');
  sound.playClick();
}
function closePrinterModal() {
  state.pausedModal = false;
  elPrinterModal?.classList.add('hidden');
}
document.getElementById('btn-close-printer')?.addEventListener('click', closePrinterModal);

// Player [V] Fighting / Sparring Action
function triggerPlayerPunch() {
  if (!state.started || state.pausedModal || state.isSeated) return;
  if (state.ridingScooter) dismountScooter(true);
  state.punchTimer = 0.48;
  sound.playBookPack();
  playerAvatar.userData.playAnim?.('Brawl', 0.08, 1.35);

  const res = npcManager.throwPunchAtNearest(player.pos, player.yaw, (attackerName, pushX, pushZ) => {
    // Counter-punch knockback from feisty NPC!
    const nx = player.pos.x + pushX * 0.45;
    const nz = player.pos.z + pushZ * 0.45;
    if (!collidesAt(nx, player.pos.y, nz)) {
      player.pos.x = nx;
      player.pos.z = nz;
    }
    sound.playLock();
    showToast(`💥 哎哟！【${attackerName}】反手回敬了你一拳！（按 V 继续反击或跑开）`, 'warn');
  });
  showToast(res.msg, res.hit ? 'success' : 'info');
}

// ==================== SHOPS: FACE VENDING MACHINE & BLUE-DEER CONVENIENCE KIOSK ====================
const VENDING_FOODS = [
  { icon: '🥪', name: '全麦培根鸡蛋三明治', price: 5.5 },
  { icon: '🌭', name: '爆汁芝士烤肠面包', price: 4.5 },
  { icon: '🥛', name: '冬日暖心热纯牛奶', price: 3.5 },
  { icon: '🍙', name: '照烧鸡排加热饭团', price: 5.0 },
  { icon: '🍫', name: '榛果黑巧威化能量棒', price: 3.0 },
  { icon: '⚡', name: '早八无糖气泡能量饮', price: 6.0 }
];

const KIOSK_ITEMS = [
  { icon: '☕', name: '蓝鹿招牌热生椰拿铁', price: 6.5, buff: 'speed', desc: '暖手提神，步履轻快！' },
  { icon: '🍢', name: '暖冬日式关东煮全家桶', price: 8.0, buff: 'meal', desc: '萝卜昆布鱼籽福袋超满足！' },
  { icon: '🍖', name: '萌宠冻干猫狗零食包(×3)', price: 5.0, buff: 'treats', desc: '喂校园猫咪或柴犬柯基，让它跟你走！' },
  { icon: '🍠', name: '流蜜糖心炭烤红薯', price: 4.5, buff: 'meal', desc: '冬日雪天捧在手里超幸福~' },
  { icon: '🍵', name: '桂花乌龙热奶茶', price: 6.0, buff: 'speed', desc: '香气扑鼻，学习效率 UP！' },
  { icon: '📘', name: 'CS期末速通口袋手账', price: 4.0, buff: 'kp', desc: '随手翻阅学力 +10！' }
];

function initFaceVendingUI() {
  elVendingGrid.innerHTML = '';
  VENDING_FOODS.forEach((food) => {
    const btn = document.createElement('button');
    btn.className = 'vending-item-card';
    btn.innerHTML = `
      <div class="vending-item-icon">${food.icon}</div>
      <div class="vending-item-name">${food.name}</div>
      <div class="vending-item-price">😊 刷脸价 ¥${food.price.toFixed(1)}</div>
    `;
    btn.addEventListener('click', () => {
      if (state.cardBalance < food.price) {
        sound.playCardBeep(false);
        elFaceScanStatus.innerHTML = '⚠️ 校园账户余额不足！';
        return;
      }
      state.cardBalance -= food.price;
      state.mealsPaid++;
      sound.playFaceScan();
      updateCardHUD();
      updateQuestUI();
      elFaceScanStatus.innerHTML = `✅ 刷脸支付成功 (-¥${food.price.toFixed(1)})！<br/><span>已出货：${food.icon} ${food.name}，余额 ¥${state.cardBalance.toFixed(2)}</span>`;
      showToast(`😊 滴！刷脸买到了热乎的【${food.name}】(-¥${food.price.toFixed(1)})！`, 'success');
    });
    elVendingGrid.appendChild(btn);
  });
}
initFaceVendingUI();

function initKioskUI() {
  if (!elKioskGrid) return;
  elKioskGrid.innerHTML = '';
  KIOSK_ITEMS.forEach((item) => {
    const btn = document.createElement('button');
    btn.className = 'vending-item-card';
    btn.innerHTML = `
      <div class="vending-item-icon">${item.icon}</div>
      <div class="vending-item-name">${item.name}</div>
      <div class="vending-item-price">💳 校园卡 ¥${item.price.toFixed(1)}</div>
    `;
    btn.addEventListener('click', () => {
      if (state.cardBalance < item.price) {
        sound.playCardBeep(false);
        elKioskStatus.textContent = '⚠️ 校园卡余额不足啦！去操场连中投篮或触发校园奇遇可赢奖励哦~';
        return;
      }
      state.cardBalance -= item.price;
      sound.playCardBeep(true);
      if (item.buff === 'treats') {
        state.petTreats += 3;
      } else if (item.buff === 'speed') {
        state.speedBuffTimer = 90;
        state.mealsPaid++;
      } else if (item.buff === 'kp') {
        state.knowledgePoints += 10;
      } else {
        state.mealsPaid++;
      }
      updateCardHUD();
      updateQuestUI();
      elKioskStatus.textContent = `✅ 已购买【${item.name}】(-¥${item.price.toFixed(1)})：${item.desc}（当前宠粮 ×${state.petTreats}）`;
      showToast(`${item.icon} 购买成功：【${item.name}】！${item.desc}`, 'success');
    });
    elKioskGrid.appendChild(btn);
  });
}
initKioskUI();

function openFaceVendingModal() {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  elFaceScanStatus.innerHTML = `✅ AI面容已锁定：山大CS · 1号同学<br/><span>点击右侧食物即可直接【刷脸扣款取货】</span>`;
  elFaceVendingModal.classList.remove('hidden');
  sound.playClick();
}
function closeFaceVendingModal() {
  state.pausedModal = false;
  elFaceVendingModal.classList.add('hidden');
}
document.getElementById('btn-close-vending').addEventListener('click', closeFaceVendingModal);

function openKioskModal() {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  elKioskModal.classList.remove('hidden');
  sound.playClick();
}
function closeKioskModal() {
  state.pausedModal = false;
  elKioskModal.classList.add('hidden');
}
document.getElementById('btn-close-kiosk')?.addEventListener('click', closeKioskModal);

// ==================== STUDY NOTES & INTERACTIVE QUIZ BUILDER ====================
const completedQuizSet = new Set();
function renderNotesModalContent() {
  elNotesContent.innerHTML = '';
  KNOWLEDGE_CARDS.forEach((card, cIdx) => {
    const cardEl = document.createElement('div');
    cardEl.className = 'note-card';
    cardEl.innerHTML = `
      <div class="note-course">${card.course}</div>
      <h3>${card.title}</h3>
      <div class="note-summary">${card.summary}</div>
      <div class="quiz-box">
        <div class="quiz-q">💡 随堂自测：${card.quiz.q}</div>
        <div class="quiz-opts"></div>
        <div class="quiz-explain hidden"></div>
      </div>
    `;
    const optsContainer = cardEl.querySelector('.quiz-opts');
    const explainEl = cardEl.querySelector('.quiz-explain');

    card.quiz.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt-btn';
      btn.textContent = optText;
      btn.addEventListener('click', () => {
        optsContainer.querySelectorAll('.quiz-opt-btn').forEach((b) => {
          b.classList.remove('correct', 'wrong');
        });
        if (idx === card.quiz.answer) {
          btn.classList.add('correct');
          explainEl.textContent = `✅ ${card.quiz.explain}`;
          explainEl.style.color = '#15803d';
          if (!completedQuizSet.has(cIdx)) {
            completedQuizSet.add(cIdx);
            state.knowledgePoints += 10;
            updateCardHUD();
          }
          sound.playCardBeep(true);
        } else {
          btn.classList.add('wrong');
          explainEl.textContent = `❌ 再想想看！提示：${card.quiz.explain}`;
          explainEl.style.color = '#b91c1c';
          sound.playCardBeep(false);
        }
        explainEl.classList.remove('hidden');
      });
      optsContainer.appendChild(btn);
    });

    elNotesContent.appendChild(cardEl);
  });
}
renderNotesModalContent();

// ==================== RIDEABLE CAMPUS ELECTRIC SCOOTER ====================
function mountScooter(scooterRec) {
  if (!scooterRec || state.isSeated) return;
  if (playgroundSports.getActiveMode()) playgroundSports.exitSport(true);
  if (state.ridingScooter) dismountScooter(true);

  state.ridingScooter = scooterRec;
  scooterRec.collider.enabled = false;
  player.pos.set(scooterRec.mesh.position.x, 0, scooterRec.mesh.position.z);
  elBtnDismountScooter?.classList.remove('hidden');
  sound.playCardBeep(true);
  showToast(`🛵 已骑上共享小电驴 #${scooterRec.index}！WASD 极速畅行校园，按 [F] 或点右上角按钮随时停车！`, 'success');
}

function dismountScooter(silent = false) {
  const sc = state.ridingScooter;
  if (!sc) return;
  state.ridingScooter = null;
  // Park scooter neatly beside player so player doesn't get stuck inside its collider
  const parkX = player.pos.x + Math.cos(player.yaw) * 0.85;
  const parkZ = player.pos.z - Math.sin(player.yaw) * 0.85;
  sc.mesh.position.set(parkX, player.pos.y + 0.06, parkZ);
  sc.collider.minX = parkX - 0.65;
  sc.collider.maxX = parkX + 0.65;
  sc.collider.minZ = parkZ - 0.35;
  sc.collider.maxZ = parkZ + 0.35;
  sc.collider.enabled = true;
  elBtnDismountScooter?.classList.add('hidden');
  if (!silent) {
    sound.playLock();
    showToast('🛵 小电驴已稳稳停好！随时可再次骑乘~', 'info');
  }
}
elBtnDismountScooter?.addEventListener('click', () => dismountScooter(false));

// ==================== 3D PARABOLIC SNOWBALL THROWING (KeyG / HUD Button) ====================
const activeSnowballs = [];
const snowPuffs = [];
const snowballGeo = new THREE.SphereGeometry(0.085, 12, 12);
const snowballMat = new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.7 });

function throwParabolicSnowball() {
  if (!state.started || state.pausedModal || state.isSeated) return;
  const isIndoors = world.getIndoorRoofY(player.pos.x, player.pos.z) > 0 && player.pos.y < 1;
  if (isIndoors && player.pos.z > 95) {
    showToast('❄️ 寝室里别打雪仗哈哈，出门到雪地里尽情扔雪球吧！', 'info');
    return;
  }

  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ')).normalize();
  const start = new THREE.Vector3(player.pos.x, player.pos.y + 1.48, player.pos.z).addScaledVector(dir, 0.55);
  const vel = dir.multiplyScalar(15.5);
  vel.y += 3.1; // Crisp upward parabolic arc!

  const mesh = new THREE.Mesh(snowballGeo, snowballMat);
  mesh.position.copy(start);
  mesh.castShadow = true;
  scene.add(mesh);

  activeSnowballs.push({ mesh, vel, life: 3.5 });
  state.snowballsThrown++;
  sound.playBookPack();
}
elBtnThrowSnowball?.addEventListener('click', throwParabolicSnowball);

function spawnSnowBurst(pos) {
  for (let i = 0; i < 12; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
    );
    puff.position.copy(pos);
    scene.add(puff);
    snowPuffs.push({
      mesh: puff,
      vel: new THREE.Vector3((Math.random() - 0.5) * 3.6, 1.2 + Math.random() * 2.4, (Math.random() - 0.5) * 3.6),
      life: 0.55
    });
  }
}

function updateSnowballs(dt) {
  for (let i = activeSnowballs.length - 1; i >= 0; i--) {
    const sb = activeSnowballs[i];
    sb.life -= dt;
    sb.vel.y -= 9.81 * dt;
    sb.mesh.position.addScaledVector(sb.vel, dt);

    const floorY = world.resolveFloorY(sb.mesh.position.x, sb.mesh.position.z, sb.mesh.position.y);
    if (sb.mesh.position.y <= floorY + 0.08 || sb.life <= 0) {
      const hitPos = sb.mesh.position.clone();
      hitPos.y = Math.max(floorY + 0.1, hitPos.y);
      spawnSnowBurst(hitPos);
      const hitNpc = npcManager.notifySnowballHitNear(hitPos);
      if (hitNpc) {
        showToast(`❄️ 噗！雪球落在【${hitNpc}】脚边，引发欢乐冬日互动！`, 'info');
      }
      scene.remove(sb.mesh);
      activeSnowballs.splice(i, 1);
    }
  }

  for (let i = snowPuffs.length - 1; i >= 0; i--) {
    const pf = snowPuffs[i];
    pf.life -= dt;
    pf.vel.y -= 7.5 * dt;
    pf.mesh.position.addScaledVector(pf.vel, dt);
    pf.mesh.material.opacity = Math.max(0, pf.life / 0.55);
    if (pf.life <= 0) {
      scene.remove(pf.mesh);
      snowPuffs.splice(i, 1);
    }
  }
}

// ==================== DYNAMIC RANDOM CAMPUS EVENTS ENGINE ====================
function triggerRandomCampusEvent() {
  state.eventsTriggered++;
  const events = [
    () => {
      state.snowFlurryTimer = 28;
      showToast('🌨️【随机校园奇遇 · 瑞雪纷飞】冬日暖阳映照鹅毛瑞雪，漫步校园格外浪漫！', 'info');
    },
    () => {
      state.canteenDiscountTimer = 95;
      showToast('🍲【随机校园奇遇 · 至单餐厅限时特惠】广播通知：餐厅全场菜品限时 7 折优惠！', 'success');
    },
    () => {
      state.cardBalance += 4.5;
      updateCardHUD();
      showToast('🐶【随机校园奇遇 · 萌犬送福】路过的校园小柴犬在雪地里刨出一枚幸运纪念章，兑换奖励 +¥4.5！', 'success');
    },
    () => {
      state.knowledgePoints += 12;
      updateCardHUD();
      showToast('📚【随机校园奇遇 · 学霸笔记】偶遇知新图书馆 ACM 学长分享《指针与红黑树速记卡》，学力 +12！', 'success');
    },
    () => {
      state.petTreats += 1;
      updateCardHUD();
      showToast('🐱【随机校园奇遇 · 爱猫社团派发】校园动保社学姐送了你 1 份【萌宠冻干零食】，快去投喂猫狗吧！', 'success');
    },
    () => {
      state.speedBuffTimer = 60;
      showToast('☕【随机校园奇遇 · 舍友顺路投喂】103 舍友阿泽塞给你一杯热美式，步履生风活力满满！', 'success');
    }
  ];
  const fn = events[Math.floor(Math.random() * events.length)];
  fn();
}

// ==================== LANDING SCREEN & COSMIC DIVE ====================
document.querySelector('.campus-cat-wrap').addEventListener('click', () => {
  sound.ensure();
  sound.playClick();
  elCatBubbleMsg.innerHTML =
    '喵呜~ 呼噜呼噜~ 全天早中晚 10 节专业课 + 图书馆 + 操场篮球/乒乓/羽毛球 + 柴犬柯基都在等你啦！';
});

document.querySelectorAll('.major-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    sound.ensure();
    if (pill.dataset.major === 'cs') {
      sound.playClick();
      elCatBubbleMsg.innerHTML =
        '喵~ 已选定 <strong>CS专业</strong>！早八C语言、Python、下午数据结构与离散数学、晚课Linux/Git全天开放~';
    } else {
      sound.playCardBeep(false);
      const name = pill.textContent.trim();
      elCatBubbleMsg.innerHTML = `喵呜~ <strong>${name}</strong> 的课表程序猿还在建设中，先体验高自由度的 <strong>CS专业</strong> 吧！`;
    }
  });
});

document.getElementById('btn-become-cs').addEventListener('click', () => {
  if (state.introPlaying || state.started) return;
  sound.ensure();
  sound.playCosmicDrop();

  state.introPlaying = true;
  state.introTimer = 0;
  world.refs.spaceStage.stage.visible = true;
  world.refs.portalGroup.visible = true;

  elTitleScreen.classList.add('fade-out');
  elCosmicOverlay.classList.remove('hidden');
  setTimeout(() => elTitleScreen.classList.add('hidden'), 650);
});

function updateCosmicIntro(dt) {
  state.introTimer += dt;
  const t = state.introTimer;
  const sp = world.refs.spaceStage;

  if (t < 1.85) {
    const p = t / 1.85;
    const ease = p * p * (3 - 2 * p);
    scene.background.setHex(0x030712);
    scene.fog.density = 0;

    sp.earthMesh.rotation.y = -0.35 + p * 0.45;
    sp.beacon.scale.setScalar(1 + Math.sin(t * 14) * 0.25);

    const camX = THREE.MathUtils.lerp(18, 6.8, ease);
    const camY = THREE.MathUtils.lerp(1428, 1411.5, ease);
    const camZ = THREE.MathUtils.lerp(66, 23.2, ease);
    camera.position.set(camX, camY, camZ);
    camera.lookAt(5.5, 1408, 16);

    elCosmicSub.textContent = '🪐 正在从外太空锁定地球 · 东经 117° 北纬 36° 山东大学';
  } else if (t < 3.55) {
    const p = (t - 1.85) / 1.7;
    const ease = 1 - Math.pow(1 - p, 3);

    sp.stage.visible = false;
    const skyCol = new THREE.Color(0x0f2547).lerp(new THREE.Color(0xd6e6f7), ease);
    scene.background.copy(skyCol);
    scene.fog.density = THREE.MathUtils.lerp(0.001, 0.0042, ease);

    const camX = THREE.MathUtils.lerp(42, player.pos.x, ease);
    const camY = THREE.MathUtils.lerp(145, player.eyeHeight + 0.6, ease);
    const camZ = THREE.MathUtils.lerp(18, player.pos.z, ease);
    camera.position.set(camX, camY, camZ);
    camera.lookAt(-33.6, THREE.MathUtils.lerp(6, 1.1, ease), 94.6);

    elCosmicSub.textContent = '🌠 穿越冬日云层 · 降落山大 1号学生公寓 101室...';
    if (t > 3.25) elCosmicFlash.style.opacity = '0.92';
  } else {
    elCosmicFlash.style.opacity = '0';
    sp.stage.visible = false;
    scene.background.setHex(0xd6e6f7);
    scene.fog.density = 0.0042;

    camera.position.set(player.pos.x, player.eyeHeight, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');

    if (t >= 4.0) {
      state.introPlaying = false;
      state.started = true;
      state.portalFadeTimer = 3.2;
      elCosmicOverlay.classList.add('hidden');
      elHud.classList.remove('hidden');
      updateQuestUI();
      updateCardHUD();
      showToast(
        '🌅 欢迎来到高自由度山大校园！寝室衣柜可换夏/秋/冬装，沿理科楼往前就是四层主图书馆（刷脸进门·1F瑞幸·电梯·打印）~',
        'info'
      );
      setTimeout(() => {
        document.getElementById('bottom-key-hint')?.classList.add('faded-hint');
      }, 8500);
    }
  }
}

// ==================== HUD MODALS, TIME JUMP & QUICK SPORTS ====================
function ensureDormExitUnlocked() {
  state.dormDoorOpen = true;
  state.lockedDoor = true;
  state.swipedGate = true;
  state.pushedMainDoor = true;
  world.refs.dormDoorCollider.enabled = false;
  world.refs.gateCollider.enabled = false;
  world.refs.mainDoorCollider.enabled = false;
  world.refs.gateLedMat.color.setHex(0x22c55e);
  elBtnWashQuick.classList.add('hidden');
}

function openTimetableModal() {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  elTimetableModal.classList.remove('hidden');
  if (!state.checkedSchedule) {
    state.checkedSchedule = true;
    sound.playClick();
    updateQuestUI();
  }
}

function closeTimetableModal() {
  state.pausedModal = false;
  elTimetableModal.classList.add('hidden');
}

document.getElementById('btn-close-timetable').addEventListener('click', closeTimetableModal);
document.getElementById('btn-confirm-timetable').addEventListener('click', closeTimetableModal);
elBtnViewSchedule.addEventListener('click', openTimetableModal);

// Time-Jump buttons inside Smartphone Timetable Modal!
document.querySelectorAll('.time-jump-btn[data-jump]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetMin = parseFloat(btn.dataset.jump);
    if (!Number.isFinite(targetMin)) return;
    state.gameMinutes = targetMin;
    state.checkedSchedule = true;
    closeTimetableModal();
    sound.playBell();
    updateDayNightLighting(state.gameMinutes, 0.25);
    updateQuestUI();
    showToast(`⏩ 已穿越至 ${classroomSystem.formatClock(targetMin)}！高自由度校园任你探索~`, 'success');
  });
});

// Quick Playground Sports HUD Button!
elBtnQuickSports?.addEventListener('click', () => {
  if (!state.started) return;
  if (state.pausedModal) {
    closeTimetableModal();
    closeNotesModal();
    closeKioskModal();
    closeFaceVendingModal();
    closeWardrobeModal();
    closeElevatorModal();
    closeLuckinModal();
    closePrinterModal();
  }
  if (state.isSeated) standUpFromSeat();
  if (state.ridingScooter) dismountScooter(true);
  ensureDormExitUnlocked();

  const cur = playgroundSports.getActiveMode();
  const nextMode = cur === 'basketball' ? 'pingpong' : cur === 'pingpong' ? 'badminton' : 'basketball';
  player.pos.y = 0;
  playgroundSports.enterSport(nextMode);
  updateQuestUI();
});

function openNotesModal() {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  elNotesModal.classList.remove('hidden');
  sound.playClick();
}
function closeNotesModal() {
  state.pausedModal = false;
  elNotesModal.classList.add('hidden');
}
elBtnOpenNotes.addEventListener('click', openNotesModal);
document.getElementById('btn-close-notes').addEventListener('click', closeNotesModal);
document.getElementById('btn-done-notes').addEventListener('click', closeNotesModal);

function performQuickWash() {
  if (state.washedUp) {
    showToast('✨ 已经洗漱完毕啦，清爽满分！', 'info');
    return;
  }
  state.washedUp = true;
  sound.playWash();
  elBtnWashQuick.textContent = '✅ 已洗漱';
  elBtnWashQuick.classList.remove('highlight-btn', 'highlight-item');
  elBtnWashQuick.classList.add('done-btn');
  updateQuestUI();
  showToast('🪥 一键洗漱完成！精神饱满准备出门！', 'success');
}
elBtnWashQuick.addEventListener('click', performQuickWash);

function handleRollCallAnswer() {
  if (!state.rollCallActive) return;
  const roomId = state.isSeated && state.activeSeat ? state.activeSeat.roomId : getPlayerRoomId();
  const res = classroomSystem.answerRollCall(roomId);
  if (res && res.ok) {
    state.rollCallsAnswered++;
    state.knowledgePoints += 8;
    sound.playCardBeep(true);
    updateCardHUD();
    updateQuestUI();
    showToast('🙋‍♂️ 1号同学答：“到！！” —— 考勤签到成功（学力 +8）！', 'success');
  } else if (res && res.reason) {
    sound.playCardBeep(false);
    showToast(res.reason, 'warn');
  }
}
elBtnAnswerRollCall.addEventListener('click', handleRollCallAnswer);

function toggleCameraMode() {
  if (state.isSeated) {
    showToast('🪑 入座听课中固定为第一人称黑板视角，站起后可切换第三人称', 'info');
    return;
  }
  state.thirdPerson = !state.thirdPerson;
  playerAvatar.visible = state.thirdPerson;
  elBtnToggleView.textContent = state.thirdPerson ? '👁️ 第三人称' : '👁️ 第一人称';
}
elBtnToggleView.addEventListener('click', toggleCameraMode);

function standUpFromSeat() {
  if (!state.isSeated) return;
  state.isSeated = false;
  world.refs.classroomDeskKit.visible = false;
  elBtnStandUp.classList.add('hidden');
  if (state.activeSeat) {
    if (state.activeSeat.isLibrarySeat) {
      player.pos.set(state.activeSeat.seatPos.x, state.activeSeat.seatPos.y, state.activeSeat.seatPos.z + 0.55);
    } else {
      player.pos.set(state.activeSeat.seatPos.x - 0.55, 16.0, state.activeSeat.seatPos.z);
    }
  }
  playerAvatar.visible = state.thirdPerson;
  showToast('🚶 已从座位站起！可与同学交流、换教室，或下楼逛校园', 'info');
}
elBtnStandUp.addEventListener('click', standUpFromSeat);

document.querySelectorAll('.speed-btn[data-speed]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.speed-btn[data-speed]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.timeMultiplier = parseFloat(btn.dataset.speed) || 1;
    sound.playClick();
  });
});

document.getElementById('btn-skip-node').addEventListener('click', () => {
  const slot = classroomSystem.getSlotForTime(state.gameMinutes);
  if (!slot || slot.end >= 9000) return;

  if (slot.isClass) {
    const midPoint = slot.start + (slot.end - slot.start) * 0.4;
    if (state.gameMinutes < midPoint - 2) {
      state.gameMinutes = midPoint;
      sound.playClick();
      showToast('⏩ 已快进至本节课【黑板代码 & 动态投影详解】阶段', 'info');
      return;
    }
  }
  state.gameMinutes = Math.min(1380, slot.end + 0.1);
  sound.playClick();
});

function openDaySummaryModal() {
  state.dismissedShown = true;
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  updateQuestUI();
  const spStats = playgroundSports.getStats();
  elVictoryStats.innerHTML = `
    <div>🪪 学子身份：<strong>山东大学 CS专业 · 1号</strong></div>
    <div>⏰ 当前时刻：<strong>${classroomSystem.formatClock(state.gameMinutes)}</strong></div>
    <div>🧠 专业学力：<strong>${state.knowledgePoints} 点（图书馆 ${state.libraryVisits} 次）</strong></div>
    <div>🙋 课堂点名：<strong>答到 ${state.rollCallsAnswered} 次</strong></div>
    <div>🏀 球场战绩：<strong>篮球 ${spStats.bballScore}分 · 乒乓 ${spStats.ppWins}分 · 羽球 ${spStats.bmWins}分</strong></div>
    <div>🐾 校园奇遇：<strong>互动 ${state.greetedCount} 次 · 投喂萌宠 ${state.petsFed} 次</strong></div>
    <div>❄️ 冬日玩雪：<strong>掷雪球 ${state.snowballsThrown} 次 · 随机事件 ${state.eventsTriggered} 次</strong></div>
    <div>💳 校园卡余额：<strong>¥${state.cardBalance.toFixed(2)}（美食消费 ${state.mealsPaid} 次）</strong></div>
  `;
  elDismissalModal.classList.remove('hidden');
}

document.getElementById('btn-continue-roam').addEventListener('click', () => {
  elDismissalModal.classList.add('hidden');
  state.pausedModal = false;
  if (state.isSeated) standUpFromSeat();
});

document.getElementById('btn-replay').addEventListener('click', () => {
  window.location.reload();
});

// ==================== INTERACTION HANDLER ====================
function triggerInteraction(target) {
  if (!target) return;

  switch (target.id) {
    case 'timetable':
      openTimetableModal();
      break;

    case 'laptop':
      if (state.packedLaptop) return;
      state.packedLaptop = true;
      world.refs.dormLaptop.visible = false;
      sound.playBookPack();
      updateQuestUI();
      showToast('💻 已将笔记本电脑装入书包！到教室入座后会自动摆在课桌上！', 'success');
      break;

    case 'books':
      if (state.packedBooks) return;
      state.packedBooks = true;
      world.refs.booksGroup.visible = false;
      sound.playBookPack();
      updateQuestUI();
      showToast('📚 已将《C程序设计语言》与《Python核心编程》等教材装进书包！', 'success');
      break;

    case 'wash':
      performQuickWash();
      break;

    case 'dormWardrobe':
      openWardrobeModal();
      break;

    case 'buildingElevator':
      openElevatorModal(target.elevatorBuilding || 'science', target.currentFloor || 1);
      break;

    case 'libraryFaceGate':
      if (!state.swipedLibraryFace) {
        state.swipedLibraryFace = true;
        world.refs.sduLibrary.libFaceGateCollider.enabled = false;
        sound.playFaceScan();
        showToast('😊 滴！人脸识别通过：1号同学，欢迎进入山东大学图书馆（左转1F瑞幸，直行中央电梯，中左大楼梯）！', 'success');
      } else {
        showToast('✅ 刷脸闸机已开启，请直接入馆！', 'info');
      }
      break;

    case 'luckinCoffee':
      openLuckinModal();
      break;

    case 'librarySeatKiosk': {
      const fNum = target.floorNum || 1;
      const floorSeats = world.refs.sduLibrary.libraryStudySeats.filter((s) => s.floorNum === fNum);
      const chosen = floorSeats[Math.floor(Math.random() * Math.max(1, floorSeats.length))];
      sound.playCardBeep(true);
      if (chosen) {
        state.reservedLibSeatNo = chosen.seatNo;
        world.refs.sduLibrary.libraryStudySeats.forEach((s) => {
          s.mesh.material.color.setHex(s.seatNo === chosen.seatNo ? 0x4ade80 : 0x38bdf8);
        });
        showToast(`💳 刷卡选座成功！已为你分配【${fNum}F · ${chosen.seatNo}号绿色亮灯座位】，走过去点击即可入座自习！`, 'success');
      }
      break;
    }

    case 'librarySeat': {
      if (state.ridingScooter) dismountScooter(true);
      if (playgroundSports.getActiveMode()) playgroundSports.exitSport(true);
      const lSeat = target.libSeatData;
      state.isSeated = true;
      state.activeSeat = { ...lSeat, isLibrarySeat: true };
      state.libraryVisits++;
      state.knowledgePoints += 12;
      world.refs.classroomDeskKit.position.copy(lSeat.deskPos);
      world.refs.deskLaptop.visible = true;
      world.refs.deskBook.visible = true;
      world.refs.classroomDeskKit.visible = true;
      playerAvatar.visible = false;
      player.pos.copy(lSeat.seatPos);
      player.yaw = lSeat.lookYaw ?? 0;
      player.pitch = -0.08;
      elBtnStandUp.classList.remove('hidden');
      sound.playClick();
      showToast(`📖 已在山东大学图书馆 ${lSeat.floorNum}F（${lSeat.seatNo}号座）静心自习（按空格或右上角【站起】离开）`, 'success');
      break;
    }

    case 'libraryPrinter':
      openPrinterModal(target.floorNum || 2);
      break;

    case 'npcBrawlMediate': {
      sound.playClick();
      const msg = npcManager.mediateBrawl();
      showToast(msg, 'success');
      break;
    }

    case 'dormBed':
      if (state.gameMinutes >= 1110) {
        sound.playBell();
        openDaySummaryModal();
      } else {
        state.gameMinutes = Math.min(1135, state.gameMinutes + 25);
        state.speedBuffTimer = 60;
        sound.playWash();
        showToast(`🛏️ 在 101 温暖的床铺小憩 25 分钟（当前 ${classroomSystem.formatClock(state.gameMinutes)}），精神百倍！`, 'success');
      }
      break;

    case 'dormRoomDoor':
      // High-freedom exit: opens anytime while reminding if items are still on desk!
      if (player.pos.z < 103.5) {
        const missing = [];
        if (!state.packedLaptop) missing.push('电脑');
        if (!state.packedBooks) missing.push('教材');
        if (!state.washedUp) missing.push('洗漱');
        state.dormDoorOpen = true;
        world.refs.dormDoorCollider.enabled = false;
        sound.playDoorOpen();
        if (missing.length > 0) {
          showToast(`🚪 101寝室门已打开！（自由模式：未拿${missing.join('/')}也可直接出门，或回桌前收拾）`, 'info');
        } else {
          showToast('🚪 101寝室门已打开！走入走廊后可锁门，经过门禁刷脸售货机出楼~', 'success');
        }
      } else {
        state.dormDoorOpen = false;
        if (player.pos.z < 104.05) player.pos.z = 104.05;
        world.refs.dormDoorCollider.enabled = true;
        state.lockedDoor = true;
        sound.playLock();
        updateQuestUI();
        showToast('🔒 咔哒！101寝室门已锁好！', 'success');
      }
      break;

    case 'neighborDorm':
      sound.playLock();
      showToast(target.dormInfo.msg, 'info');
      break;

    case 'faceVending':
      openFaceVendingModal();
      break;

    case 'campusKiosk':
      openKioskModal();
      break;

    case 'libraryStudy': {
      state.libraryVisits++;
      state.knowledgePoints += 15;
      state.gameMinutes = Math.min(1360, state.gameMinutes + 20);
      sound.playBookPack();
      updateCardHUD();
      updateQuestUI();
      const books = [
        '《深入理解计算机系统 CS:APP》虚拟内存与缓存局部性',
        '《算法导论 CLRS》红黑树旋转与摊还分析',
        '《UNIX环境高级编程》进程间管道与信号机制',
        '《离散数学及其应用》欧拉图与哈密顿回路证明'
      ];
      const pick = books[(state.libraryVisits - 1) % books.length];
      showToast(`🏛️ 在【知新图书馆】沉浸研读 ${pick}（+20分钟 · 专业学力 +15）！`, 'success');
      break;
    }

    case 'gateReader': {
      if (state.swipedGate) {
        showToast('💳 门禁已刷开，请直接向前推开玻璃大门！', 'info');
        return;
      }
      if (!state.lockedDoor) {
        state.lockedDoor = true; // Auto-assist lock so player is never tediously forced back down the hall!
      }
      state.swipedGate = true;
      world.refs.gateCollider.enabled = false;
      world.refs.gateLedMat.color.setHex(0x22c55e);
      sound.playCardBeep(true);
      updateQuestUI();
      showToast('💳 滴！宿舍门禁刷卡成功，请向前推门走出宿舍楼！', 'success');
      break;
    }

    case 'dormMainDoor': {
      if (!state.swipedGate) {
        triggerInteraction({ id: 'gateReader' });
      }
      if (!state.pushedMainDoor) {
        state.pushedMainDoor = true;
        world.refs.mainDoorCollider.enabled = false;
        elBtnWashQuick.classList.add('hidden');
        sound.playDoorOpen();
        updateQuestUI();
        showToast('❄️ 走出1栋！右边载具棚可骑【共享小电驴】，前方可逛便利店、餐厅、图书馆与综合球场！', 'success');
      }
      break;
    }

    case 'vehicle':
      if (state.ridingScooter) {
        dismountScooter(false);
      } else {
        mountScooter(target.scooterData || world.refs.campusScooters[0]);
      }
      break;

    case 'canteenWindow': {
      const win = target.windowData;
      const discount = state.canteenDiscountTimer > 0 ? 0.7 : 1.0;
      const effPrice = Math.round(win.price * discount * 10) / 10;
      state.pendingMeal = { ...win, effectivePrice: effPrice };
      win.chefMesh?.userData?.playAnim?.('Wave', 0.18, 1.0);
      setTimeout(() => win.chefMesh?.userData?.playAnim?.('Idle', 0.3, 1.0), 2600);
      sound.playClick();
      updateCardHUD();
      const discTxt = discount < 1 ? '（特惠7折！）' : '';
      showToast(
        `🍲 已在【${win.title}】选好：${win.dish} ¥${effPrice.toFixed(1)}${discTxt}，请点柜台【黄色POS机】刷卡！`,
        'info'
      );
      break;
    }

    case 'canteenPOS': {
      if (!state.pendingMeal) {
        sound.playCardBeep(false);
        showToast('⚠️ 请先点击档口招牌或餐盘【选餐】，再来刷校园卡支付哦！', 'warn');
        return;
      }
      const meal = state.pendingMeal;
      const cost = meal.effectivePrice ?? meal.price;
      if (state.cardBalance < cost) {
        sound.playCardBeep(false);
        showToast('⚠️ 校园账户余额不足！', 'warn');
        return;
      }
      state.cardBalance -= cost;
      state.pendingMeal = null;
      state.mealsPaid++;
      sound.playCardBeep(true);
      updateCardHUD();
      updateQuestUI();
      showToast(`💳 滴！刷卡 ¥${cost.toFixed(1)} 成功！热腾腾的【${meal.dish}】超暖胃！`, 'success');
      break;
    }

    case 'trackCheckin':
      state.cardBalance += 1.0;
      sound.playCardBeep(true);
      updateCardHUD();
      showToast('🏃 滴！田径操场冬日运动打卡成功！阳光体育奖励 +¥1.0！', 'success');
      break;

    case 'soccerBall': {
      const ball = world.refs.soccerBall;
      const targetGoalX = ball.position.x >= 58 ? 81.2 : ball.position.x <= 42 ? 34.8 : (Math.sin(player.yaw) < 0 ? 81.2 : 34.8);
      const dir = new THREE.Vector3(
        targetGoalX - ball.position.x,
        0,
        30 + (Math.random() - 0.5) * 2.4 - ball.position.z
      ).normalize();
      soccer.vel.set(dir.x * 16.5, 5.2, dir.z * 16.5);
      sound.playBookPack();
      showToast('⚽ 砰！高吊抛物线抽射直奔球门！（也可直接走近带球突破）', 'info');
      break;
    }

    case 'sportBasketball':
      if (state.ridingScooter) dismountScooter(true);
      playgroundSports.enterSport('basketball');
      updateQuestUI();
      break;

    case 'sportPingPong':
      if (state.ridingScooter) dismountScooter(true);
      playgroundSports.enterSport('pingpong');
      updateQuestUI();
      break;

    case 'sportBadminton':
      if (state.ridingScooter) dismountScooter(true);
      playgroundSports.enterSport('badminton');
      updateQuestUI();
      break;

    case 'vending':
      if (state.cardBalance >= 3.5) {
        state.cardBalance -= 3.5;
        state.speedBuffTimer = 60;
        sound.playCardBeep(true);
        updateCardHUD();
        showToast('☕ 滴！理科楼1F售货机刷卡 -¥3.5，获得热美式，精神焕发！', 'success');
      }
      break;

    case 'labPhysics':
      state.knowledgePoints += 4;
      updateCardHUD();
      sound.playClick();
      showToast('🔬【2F 物理光学实验】白光经三棱镜因折射率 n(λ) 不同色散成光谱（学力 +4）！', 'info');
      break;

    case 'labRobot':
      state.knowledgePoints += 4;
      updateCardHUD();
      sound.playClick();
      showToast('🤖【3F 嵌入式实验室】STM32 通过红外偏差 e(t) 用 PID 实时调节 PWM（学力 +4）！', 'info');
      break;

    case 'labAI':
      state.knowledgePoints += 4;
      updateCardHUD();
      sound.playClick();
      showToast('🖥️【4F AI算力机房】GPU Tensor Core 将矩阵乘加 C = A×B 并行吞吐提升百倍（学力 +4）！', 'info');
      break;

    case 'construction':
      sound.playCardBeep(false);
      showToast('🚧 前方冬日管网维护，请左转前往【理科楼 1F-5F】', 'warn');
      break;

    case 'npcGreet': {
      sound.playClick();
      state.greetedCount++;
      const line = npcManager.greetNPC(target.npcData, player.pos);
      showToast(line, 'success');
      break;
    }

    case 'campusCat': {
      sound.playFaceScan();
      state.greetedCount++;
      const catLine = npcManager.petCampusCat(target.catData, player.pos, () => {
        if (state.petTreats > 0 && !target.catData.following) {
          state.petTreats--;
          state.petsFed++;
          updateCardHUD();
          return true;
        }
        return false;
      });
      showToast(catLine, 'success');
      break;
    }

    case 'seat': {
      if (state.ridingScooter) dismountScooter(true);
      if (playgroundSports.getActiveMode()) playgroundSports.exitSport(true);
      const seat = target.seatData;
      state.isSeated = true;
      state.activeSeat = seat;
      if (seat.roomId === '501') state.satIn501 = true;
      if (seat.roomId === '502') state.satIn502 = true;
      if (state.gameMinutes >= 830 && state.gameMinutes < 1090) state.satAfternoon = true;
      if (state.gameMinutes >= 1130) state.satEvening = true;

      npcManager.notifyPlayerEnteredClassroom(seat.roomId);

      if (state.packedLaptop || state.packedBooks) {
        world.refs.classroomDeskKit.position.set(seat.seatPos.x + 0.62, 16.765, seat.seatPos.z);
        world.refs.deskLaptop.visible = state.packedLaptop;
        world.refs.deskBook.visible = state.packedBooks;
        world.refs.classroomDeskKit.visible = true;
      }

      playerAvatar.visible = false;
      player.pos.copy(seat.seatPos);
      player.yaw = -Math.PI / 2;
      player.pitch = 0.02;
      elBtnStandUp.classList.remove('hidden');
      elClassControls.classList.remove('hidden');
      sound.playClick();
      updateQuestUI();

      const nextCls = classroomSystem.getNextClass(state.gameMinutes);
      const curSlot = classroomSystem.getSlotForTime(state.gameMinutes);
      if (curSlot.isClass && curSlot.roomId && curSlot.roomId !== seat.roomId) {
        showToast(`⚠️ 当前《${curSlot.course}》正在隔壁【${curSlot.roomId} 教室】上课点名哦！`, 'warn');
      } else if (!curSlot.isClass && nextCls && nextCls.roomId !== seat.roomId && nextCls.start - state.gameMinutes < 30) {
        showToast(`💡 提示：下一节《${nextCls.course}》将在【${nextCls.roomId} 教室】上课哦！`, 'info');
      } else {
        showToast(`🪑 已在 ${seat.roomTitle}（第${seat.row}排${seat.col}座）入座！可调节课堂流速或听讲答到`, 'success');
      }
      break;
    }
  }
}

// ==================== INPUT & RAYCASTING ====================
const keys = {};
let activeHoverTarget = null;
const raycaster = new THREE.Raycaster();

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (!state.started || state.pausedModal) return;

  if (e.code === 'Space' && state.rollCallActive) {
    e.preventDefault();
    handleRollCallAnswer();
    return;
  }

  // Delegate sport hotkeys (Space / R / T / J / K / L / Z / X / C / Q) when active!
  if (playgroundSports.getActiveMode()) {
    if (playgroundSports.handleKeyDown(e.code)) {
      e.preventDefault();
      updateQuestUI();
      return;
    }
  }

  if (e.code === 'KeyG') {
    throwParabolicSnowball();
    return;
  }

  if (e.code === 'KeyV') {
    triggerPlayerPunch();
    return;
  }

  if (e.code === 'KeyC') {
    toggleCameraMode();
    return;
  }

  if (e.code === 'Space' && state.isSeated && state.activeSeat?.isLibrarySeat) {
    e.preventDefault();
    standUpFromSeat();
    return;
  }

  if (e.code === 'KeyF') {
    if (state.ridingScooter) {
      dismountScooter(false);
      return;
    }
    if (activeHoverTarget && activeHoverTarget.id === 'vehicle') {
      triggerInteraction(activeHoverTarget);
      return;
    }
  }

  if (e.code === 'KeyE') {
    if (activeHoverTarget) {
      triggerInteraction(activeHoverTarget);
    } else {
      const distPad = Math.hypot(
        player.pos.x - world.refs.sensorPos.x,
        player.pos.z - world.refs.sensorPos.y
      );
      if (!state.swipedGate && player.pos.x > -12 && player.pos.x < -5 && distPad <= 1.85) {
        triggerInteraction({ id: 'gateReader' });
      }
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

let isDragging = false;
let dragMoved = false;
let lastMouseX = 0;
let lastMouseY = 0;

renderer.domElement.addEventListener('mousedown', (e) => {
  if (!state.started || state.pausedModal) return;
  sound.ensure();

  if (document.pointerLockElement === renderer.domElement) {
    if (e.button === 0 && activeHoverTarget) {
      triggerInteraction(activeHoverTarget);
    }
    return;
  }

  isDragging = true;
  dragMoved = false;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('mousemove', (e) => {
  if (!state.started || state.pausedModal) return;

  if (document.pointerLockElement === renderer.domElement) {
    player.yaw -= e.movementX * 0.0022;
    player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0022, -1.35, 1.35);
  } else if (isDragging) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
    player.yaw -= dx * 0.0035;
    player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0035, -1.35, 1.35);
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }
});

window.addEventListener('mouseup', (e) => {
  if (!state.started || state.pausedModal) return;
  if (document.pointerLockElement === renderer.domElement) return;

  const wasClick = isDragging && !dragMoved;
  isDragging = false;

  if (wasClick && e.target === renderer.domElement) {
    const ndc = new THREE.Vector2(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1
    );
    const clickedTarget = pickInteractableAtNDC(ndc);
    if (clickedTarget) {
      triggerInteraction(clickedTarget);
      return;
    }
    if (
      activeHoverTarget &&
      (activeHoverTarget.id === 'gateReader' || activeHoverTarget.id === 'dormMainDoor')
    ) {
      triggerInteraction(activeHoverTarget);
      return;
    }
    if (renderer.domElement.requestPointerLock) {
      try {
        const lockPromise = renderer.domElement.requestPointerLock();
        if (lockPromise && typeof lockPromise.catch === 'function') {
          lockPromise.catch(() => {});
        }
      } catch (_) {}
    }
  }
});

elInteractPrompt.addEventListener('click', () => {
  if (activeHoverTarget) triggerInteraction(activeHoverTarget);
});

const _broadItemPos = new THREE.Vector3();
const _broadEyePos = new THREE.Vector3();

function pickInteractableAtNDC(ndc) {
  raycaster.setFromCamera(ndc, camera);
  _broadEyePos.set(player.pos.x, player.pos.y + 1.2, player.pos.z);
  let best = null;
  let bestDist = Infinity;

  for (let i = 0; i < world.interactables.length; i++) {
    const item = world.interactables[i];
    if (!item.mesh.visible) continue;
    if (item.id === 'books' && state.packedBooks) continue;
    if (item.id === 'laptop' && state.packedLaptop) continue;
    if (item.id === 'seat' && state.isSeated) continue;
    if (item.id === 'dormMainDoor' && !state.swipedGate) continue;
    if (item.id === 'gateReader' && state.swipedGate) continue;
    if (item.id === 'vehicle' && state.ridingScooter && item.scooterData === state.ridingScooter) continue;

    // Broad-phase O(1) sphere pre-filter: skip raycasting 96%+ of campus objects far from player!
    item.mesh.getWorldPosition(_broadItemPos);
    const broadR = (item.maxDist || 4.0) + 12.0;
    if (_broadItemPos.distanceToSquared(_broadEyePos) > broadR * broadR) continue;

    const hits = raycaster.intersectObject(item.mesh, true);
    if (hits.length > 0) {
      const playerDist = hits[0].point.distanceTo(_broadEyePos);
      if (playerDist <= (item.maxDist || 4.0) && hits[0].distance < bestDist) {
        bestDist = hits[0].distance;
        best = item;
      }
    }
  }
  return best;
}

function updateHoverInteractable() {
  let target = pickInteractableAtNDC(new THREE.Vector2(0, 0));
  const curSport = playgroundSports.getActiveMode();
  if (
    target &&
    ((curSport === 'basketball' && target.id === 'sportBasketball') ||
      (curSport === 'pingpong' && target.id === 'sportPingPong') ||
      (curSport === 'badminton' && target.id === 'sportBadminton'))
  ) {
    target = null;
  }

  if (!state.isSeated) {
    if (
      !target &&
      !state.lockedDoor &&
      player.pos.z >= 103.5 &&
      player.pos.z < 106.4 &&
      Math.abs(player.pos.x - -28.65) < 1.8
    ) {
      target = world.interactables.find((it) => it.id === 'dormRoomDoor');
    }

    if (player.pos.x > -12 && player.pos.x < -4.8 && player.pos.z > 100.3 && player.pos.z < 111.7) {
      const distPad = Math.hypot(
        player.pos.x - world.refs.sensorPos.x,
        player.pos.z - world.refs.sensorPos.y
      );
      if (!state.swipedGate && distPad <= 1.85) {
        target = world.interactables.find((it) => it.id === 'gateReader');
      } else if (
        state.swipedGate &&
        !state.pushedMainDoor &&
        player.pos.x > -6.8 &&
        Math.abs(player.pos.z - 106.0) < 2.2
      ) {
        target = world.interactables.find((it) => it.id === 'dormMainDoor');
      }
    }
  }

  if (target) {
    let labelText = target.label;
    if (target.id === 'dormRoomDoor') {
      if (player.pos.z >= 103.5) {
        labelText = state.lockedDoor ? '🔒 101寝室门已锁好' : '🔒 点击锁上 101 寝室门';
      } else {
        labelText = state.dormDoorOpen ? '🚪 走出 101 寝室' : '🚪 打开 101 寝室门';
      }
    } else if (target.id === 'gateReader') {
      labelText = state.swipedGate ? '✅ 门禁已刷开，请推门' : '💳 点击或按 [E] 刷门禁出楼';
    } else if (target.id === 'canteenPOS' && state.pendingMeal) {
      labelText = `💳 刷校园卡支付【${state.pendingMeal.dish}】¥${state.pendingMeal.effectivePrice.toFixed(1)}`;
    } else if (target.id === 'campusCat' && state.petTreats > 0 && !target.catData.following) {
      labelText = `🍖 投喂宠粮并摸摸【${target.catData.name}】（让它跟着你！）`;
    } else if (target.id === 'dormBed') {
      labelText = state.gameMinutes >= 1110 ? '🌙 在 1号床铺 入睡并查看今日总结' : '🛏️ 在 1号床铺 午休小憩 (+25分钟)';
    }

    activeHoverTarget = target;
    elInteractPrompt.textContent = `[点击 / 按 E] ${labelText}`;
    elInteractPrompt.classList.remove('hidden');
  } else {
    activeHoverTarget = null;
    elInteractPrompt.classList.add('hidden');
  }
}

// ==================== MOVEMENT (NATURAL HUMAN STRIDE + RIDEABLE SCOOTER!) ====================
function collidesAt(nx, ny, nz) {
  const r = state.ridingScooter ? 0.44 : player.radius;
  for (const c of world.colliders) {
    if (!c.enabled) continue;
    if (ny + 1.65 < c.minY || ny + 0.15 > c.maxY) continue;
    if (nx + r > c.minX && nx - r < c.maxX && nz + r > c.minZ && nz - r < c.maxZ) {
      return true;
    }
  }
  return false;
}

function updatePlayerMovement(dt) {
  if (state.isSeated) {
    const eyeY = player.pos.y + 1.26;
    camera.position.set(player.pos.x + 0.08, eyeY, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    return;
  }

  if (state.speedBuffTimer > 0) state.speedBuffTimer -= dt;

  let moveForward = 0;
  let moveRight = 0;
  if (keys['KeyW'] || keys['ArrowUp']) moveForward += 1;
  if (keys['KeyS'] || keys['ArrowDown']) moveForward -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) moveRight += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) moveRight -= 1;

  const isRunning = keys['ShiftLeft'] || keys['ShiftRight'];
  const buffMul = state.speedBuffTimer > 0 ? 1.16 : 1.0;

  // Calibrated natural human speeds (3.25 m/s brisk walk, 5.45 m/s run) + fast 11.8 / 14.5 m/s electric scooter!
  let speed;
  if (state.ridingScooter) {
    speed = isRunning ? 14.5 : 11.8;
  } else {
    speed = (isRunning ? 5.45 : 3.25) * buffMul;
  }

  if (moveForward !== 0 || moveRight !== 0) {
    const len = Math.hypot(moveForward, moveRight);
    moveForward /= len;
    moveRight /= len;

    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw);
    const rz = -Math.sin(player.yaw);

    const vx = (fx * moveForward + rx * moveRight) * speed * dt;
    const vz = (fz * moveForward + rz * moveRight) * speed * dt;

    const tryX = player.pos.x + vx;
    if (!collidesAt(tryX, player.pos.y, player.pos.z)) {
      player.pos.x = tryX;
    }
    const tryZ = player.pos.z + vz;
    if (!collidesAt(player.pos.x, player.pos.y, tryZ)) {
      player.pos.z = tryZ;
    }

    const targetY = world.resolveFloorY(player.pos.x, player.pos.z, player.pos.y);
    player.pos.y = THREE.MathUtils.lerp(player.pos.y, targetY, Math.min(1, dt * 22));

    // Auto-dismount scooter if entering Science Building stairwell
    if (state.ridingScooter && player.pos.x >= 141.5 && player.pos.y > 0.35) {
      dismountScooter(false);
    }

    if (!state.ridingScooter) {
      player.stepAccum += Math.hypot(vx, vz);
      if (player.stepAccum > (isRunning ? 2.45 : 1.85)) {
        player.stepAccum = 0;
        const isIndoors = world.getIndoorRoofY(player.pos.x, player.pos.z) > 0;
        sound.playStep(!isIndoors);
      }
    }

    // Dribble/kick soccer ball on contact
    const ball = world.refs.soccerBall;
    const dBall = Math.hypot(player.pos.x - ball.position.x, player.pos.z - ball.position.z);
    if (player.pos.y < 1 && dBall < 0.85) {
      const pushDir = new THREE.Vector3(
        ball.position.x - player.pos.x,
        0,
        ball.position.z - player.pos.z
      ).normalize();
      soccer.vel.copy(pushDir.multiplyScalar(Math.min(16, speed * 1.65)));
    }

    playerAvatar.position.copy(player.pos);
    player.avatarYaw = lerpAngle(player.avatarYaw, Math.atan2(vx, vz), Math.min(1, dt * 12));
    playerAvatar.rotation.y = player.avatarYaw;

    if (state.punchTimer > 0) {
      state.punchTimer -= dt;
      playerAvatar.userData.playAnim?.('Brawl', 0.1, 1.35);
    } else if (state.ridingScooter) {
      playerAvatar.userData.playAnim?.('Idle', 0.2, 1.0);
    } else if (isRunning) {
      playerAvatar.userData.playAnim?.('Run', 0.18, speed / 5.15);
    } else {
      playerAvatar.userData.playAnim?.('Walk', 0.18, speed / 2.25);
    }
  } else {
    playerAvatar.position.copy(player.pos);
    if (state.punchTimer > 0) {
      state.punchTimer -= dt;
      playerAvatar.userData.playAnim?.('Brawl', 0.1, 1.35);
    } else {
      playerAvatar.userData.playAnim?.(state.hasLuckinCup ? 'Phone' : 'Idle', 0.22, 1.0);
    }
  }

  // Keep mounted electric scooter smoothly aligned under player (-X front basket points along travel yaw!)
  if (state.ridingScooter) {
    const scMesh = state.ridingScooter.mesh;
    scMesh.position.set(player.pos.x, player.pos.y + 0.05, player.pos.z);
    scMesh.rotation.y = player.yaw - Math.PI / 2;
  }

  // Auto-close Room 101 door behind player once they step out into the corridor
  if (state.dormDoorOpen && !state.lockedDoor && player.pos.z > 104.25) {
    state.dormDoorOpen = false;
    world.refs.dormDoorCollider.enabled = true;
    updateQuestUI();
  }

  // Gate sensor pad auto-induction (Dorm 1 + SDU Library AI Face-Scan Turnstile!)
  if (!state.swipedGate && player.pos.x > -12 && player.pos.x < -5.2) {
    const distPad = Math.hypot(
      player.pos.x - world.refs.sensorPos.x,
      player.pos.z - world.refs.sensorPos.y
    );
    if (distPad <= 1.65) {
      state.gateStandTimer = (state.gateStandTimer || 0) + dt;
      if (state.gateStandTimer >= 0.28) {
        triggerInteraction({ id: 'gateReader' });
      }
    } else {
      state.gateStandTimer = 0;
    }
  }

  if (!state.swipedLibraryFace && player.pos.y < 1.5 && player.pos.x > 143.0 && player.pos.x < 149.0) {
    const fg = world.refs.sduLibrary.faceGatePos;
    if (Math.hypot(player.pos.x - fg.x, player.pos.z - fg.y) <= 2.35) {
      triggerInteraction({ id: 'libraryFaceGate' });
    }
  }

  if (player.pos.x >= 142 && player.pos.y >= 15.5 && player.pos.z > -84) {
    elClassControls.classList.remove('hidden');
  } else if (!state.isSeated) {
    elClassControls.classList.add('hidden');
  }

  const jumpOffset = playgroundSports.getCameraJumpOffset();
  const rideEyeBoost = state.ridingScooter ? 0.14 : 0;

  if (!state.thirdPerson) {
    camera.position.set(player.pos.x, player.pos.y + player.eyeHeight + rideEyeBoost + jumpOffset, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  } else {
    const camDist = state.ridingScooter ? 3.8 : 3.2;
    const lookX = player.pos.x;
    const lookY = player.pos.y + 1.45 + jumpOffset;
    const lookZ = player.pos.z;
    const offsetX = Math.sin(player.yaw) * Math.cos(player.pitch) * camDist;
    const offsetZ = Math.cos(player.yaw) * Math.cos(player.pitch) * camDist;
    const offsetY = Math.max(0.4, -Math.sin(player.pitch) * camDist + 1.5);
    camera.position.set(lookX + offsetX, player.pos.y + offsetY + jumpOffset, lookZ + offsetZ);
    camera.lookAt(lookX, lookY, lookZ);
  }
}

// ==================== DYNAMIC FULL-DAY SKY, SUNSET & NIGHT STREETLAMP LIGHTING ====================
const skyMorning = new THREE.Color(0xd6e6f7);
const skyNoon = new THREE.Color(0xc9e2ff);
const skySunset = new THREE.Color(0xf4a27e);
const skyNight = new THREE.Color(0x0c1933);
const sunDayCol = new THREE.Color(0xfff8e7);
const sunSunsetCol = new THREE.Color(0xff9e64);
const sunMoonCol = new THREE.Color(0x8ab4f8);
const workSky = new THREE.Color();
const workSun = new THREE.Color();

let lightPoolTimer = 0;

function updateDayNightLighting(mins, dt = 0.016) {
  // mins: 420 (07:00) -> 780 (13:00) -> 1050 (17:30 sunset) -> 1140 (19:00 night) -> 1380 (23:00)
  let lampPower = 0;
  let sunOffX = 45;
  let sunOffY = 95;
  let sunOffZ = 50;

  if (mins < 660) {
    // 07:00 - 11:00 Crisp Winter Morning
    const t = THREE.MathUtils.clamp((mins - 420) / 240, 0, 1);
    workSky.copy(skyMorning).lerp(skyNoon, t);
    workSun.copy(sunDayCol);
    world.refs.dirLight.intensity = THREE.MathUtils.lerp(1.18, 1.42, t);
    world.refs.hemiLight.intensity = THREE.MathUtils.lerp(0.95, 1.12, t);
    sunOffX = 65 - t * 20;
    sunOffY = 75 + t * 30;
    sunOffZ = 52;
  } else if (mins < 975) {
    // 11:00 - 16:15 Bright Snowy Afternoon
    workSky.copy(skyNoon);
    workSun.copy(sunDayCol);
    world.refs.dirLight.intensity = 1.38;
    world.refs.hemiLight.intensity = 1.1;
    sunOffX = 35;
    sunOffY = 105;
    sunOffZ = 48;
  } else if (mins < 1105) {
    // 16:15 - 18:25 Golden Winter Sunset Glow!
    const t = (mins - 975) / 130;
    if (t < 0.55) {
      workSky.copy(skyNoon).lerp(skySunset, t / 0.55);
      workSun.copy(sunDayCol).lerp(sunSunsetCol, t / 0.55);
    } else {
      workSky.copy(skySunset).lerp(skyNight, (t - 0.55) / 0.45);
      workSun.copy(sunSunsetCol).lerp(sunMoonCol, (t - 0.55) / 0.45);
    }
    world.refs.dirLight.intensity = THREE.MathUtils.lerp(1.35, 0.52, t);
    world.refs.hemiLight.intensity = THREE.MathUtils.lerp(1.05, 0.48, t);
    sunOffX = -55 * t + 25;
    sunOffY = THREE.MathUtils.lerp(90, 42, t);
    sunOffZ = 50;
    lampPower = THREE.MathUtils.clamp((t - 0.35) / 0.65, 0, 1);
  } else {
    // 18:25 - 23:30 Cozy Starlit Snowy Campus Night with Glowing Streetlamps!
    workSky.copy(skyNight);
    workSun.copy(sunMoonCol);
    world.refs.dirLight.intensity = 0.48;
    world.refs.hemiLight.intensity = 0.44;
    sunOffX = -45;
    sunOffY = 75;
    sunOffZ = 42;
    lampPower = 1.0;
  }

  // Texel-snapped player-following shadow frustum (68m x 68m local shadow box)
  const snapX = Math.round(player.pos.x * 0.5) * 2;
  const snapY = Math.round(player.pos.y);
  const snapZ = Math.round(player.pos.z * 0.5) * 2;
  world.refs.dirLight.target.position.set(snapX, snapY, snapZ);
  world.refs.dirLight.target.updateMatrixWorld();
  world.refs.dirLight.position.set(snapX + sunOffX, snapY + sunOffY, snapZ + sunOffZ);

  scene.background.copy(workSky);
  scene.fog.color.copy(workSky);
  world.refs.dirLight.color.copy(workSun);

  // Update K=3 nearest PointLight pool at ~8Hz (zero shader recompilations, 92% less fragment BRDF work!)
  lightPoolTimer -= dt;
  if (lightPoolTimer <= 0) {
    lightPoolTimer = 0.12;
    world.updateActiveLights(player.pos, lampPower);
  }
}

// ==================== WORLD, SNOW & SOCCER ANIMATIONS ====================
function updateWorldAnimations(dt) {
  world.refs.dormDoorPivot.rotation.y = THREE.MathUtils.lerp(
    world.refs.dormDoorPivot.rotation.y,
    state.dormDoorOpen ? Math.PI * 0.55 : 0,
    Math.min(1, dt * 8)
  );
  world.refs.gateFlapPivot.rotation.y = THREE.MathUtils.lerp(
    world.refs.gateFlapPivot.rotation.y,
    state.swipedGate ? Math.PI * 0.52 : 0,
    Math.min(1, dt * 9)
  );
  world.refs.mainDoorLeftPivot.rotation.y = THREE.MathUtils.lerp(
    world.refs.mainDoorLeftPivot.rotation.y,
    state.pushedMainDoor ? Math.PI * 0.55 : 0,
    Math.min(1, dt * 7)
  );
  world.refs.mainDoorRightPivot.rotation.y = THREE.MathUtils.lerp(
    world.refs.mainDoorRightPivot.rotation.y,
    state.pushedMainDoor ? -Math.PI * 0.55 : 0,
    Math.min(1, dt * 7)
  );

  // Animate SDU Library AI Face-Recognition Turnstile Flaps
  const sduLib = world.refs.sduLibrary;
  if (sduLib) {
    sduLib.libGateFlapL.rotation.y = THREE.MathUtils.lerp(
      sduLib.libGateFlapL.rotation.y,
      state.swipedLibraryFace ? -Math.PI * 0.52 : 0,
      Math.min(1, dt * 9)
    );
    sduLib.libGateFlapR.rotation.y = THREE.MathUtils.lerp(
      sduLib.libGateFlapR.rotation.y,
      state.swipedLibraryFace ? Math.PI * 0.52 : 0,
      Math.min(1, dt * 9)
    );
  }

  // Smoothly slide open stainless-steel Elevator Doors whenever player approaches within 3.6m!
  const allElevDoors = [
    ...(world.refs.scienceElevatorDoors || []).map((d) => ({ ...d, wx: 144.9, wz: -39.24, wy: (d.floor - 1) * 4.0 })),
    ...(sduLib?.libraryElevatorDoors || []).map((d) => ({ ...d, wx: 164.1, wz: -126.0, wy: (d.floor - 1) * LIB_FLOOR_H }))
  ];
  for (let i = 0; i < allElevDoors.length; i++) {
    const ed = allElevDoors[i];
    const near =
      Math.abs(player.pos.y - ed.wy) < 1.8 &&
      Math.hypot(player.pos.x - ed.wx, player.pos.z - ed.wz) < 3.8;
    const targetShift = near ? 0.72 : 0.0;
    if (ed.axis === 'x') {
      ed.doorL.position.x = THREE.MathUtils.lerp(ed.doorL.position.x, ed.closedXLeft - targetShift, Math.min(1, dt * 7));
      ed.doorR.position.x = THREE.MathUtils.lerp(ed.doorR.position.x, ed.closedXRight + targetShift, Math.min(1, dt * 7));
    } else {
      ed.doorL.position.z = THREE.MathUtils.lerp(ed.doorL.position.z, ed.closedZLeft - targetShift, Math.min(1, dt * 7));
      ed.doorR.position.z = THREE.MathUtils.lerp(ed.doorR.position.z, ed.closedZRight + targetShift, Math.min(1, dt * 7));
    }
  }

  world.refs.sensorPadMat.opacity = 0.35 + Math.sin(state.elapsed * 4.5) * 0.16;

  if (world.refs.portalGroup.visible) {
    world.refs.portalGroup.rotation.y += dt * 1.8;
    if (state.started && state.portalFadeTimer > 0) {
      state.portalFadeTimer -= dt;
      const s = 1 + (3.2 - state.portalFadeTimer) * 0.25;
      world.refs.portalGroup.scale.setScalar(s);
      if (state.portalFadeTimer <= 0) world.refs.portalGroup.visible = false;
    }
  }

  // Snowflakes (boosted speed during random snow flurry event!)
  if (state.snowFlurryTimer > 0) state.snowFlurryTimer -= dt;
  const fallMult = state.snowFlurryTimer > 0 ? 1.85 : 1.0;
  world.snowParticles.material.size = state.snowFlurryTimer > 0 ? 0.34 : 0.25;

  // Local 92m x 92m Toroidal Snow Window wrapped around player (65% fewer particles, richer local snow!)
  const posAttr = world.snowParticles.geometry.attributes.position;
  const arr = posAttr.array;
  const px = player.pos.x;
  const pz = player.pos.z;
  const windDrift = Math.sin(state.elapsed * 0.8) * dt * 0.42 * fallMult;
  const fallStep = dt * 2.5 * fallMult;

  for (let i = 0; i < arr.length; i += 3) {
    arr[i + 1] -= fallStep;
    arr[i] += (i & 1 ? windDrift : -windDrift * 0.6);

    // Wrap horizontally within [-46m, +46m] of player
    const dx = arr[i] - px;
    if (dx > 46) arr[i] -= 92;
    else if (dx < -46) arr[i] += 92;

    const dz = arr[i + 2] - pz;
    if (dz > 46) arr[i + 2] -= 92;
    else if (dz < -46) arr[i + 2] += 92;

    const roofY = world.getIndoorRoofY(arr[i], arr[i + 2]);
    const minY = roofY > 0 ? roofY + 0.35 : 0;
    if (arr[i + 1] < minY) {
      arr[i + 1] = Math.max(32, minY + 10 + (i % 9));
    }
  }
  posAttr.needsUpdate = true;

  if (world.windRibbons) world.windRibbons.update(dt, state.elapsed);
  if (world.textures?.riverFlowTex) world.textures.riverFlowTex.offset.x -= dt * 0.16;

  world.animatedLabProps.forEach((p) => {
    if (p.type === 'spin') {
      p.mesh.rotation.y += dt * 1.1;
    } else if (p.type === 'orbit') {
      const ang = state.elapsed * 1.6;
      p.mesh.position.set(p.cx + Math.cos(ang) * 1.6, p.y, p.cz + Math.sin(ang) * 1.6);
      p.mesh.rotation.y = -ang;
    }
  });

  // 3D Parabolic Soccer ball physics (aligned to goalposts x = 35.5 & 80.5, crossbar y = 2.5m!)
  {
    const ball = world.refs.soccerBall;
    if (soccer.vel.lengthSq() > 0.01 || ball.position.y > 0.285) {
      soccer.vel.y -= 9.81 * dt;
      ball.position.x += soccer.vel.x * dt;
      ball.position.y += soccer.vel.y * dt;
      ball.position.z += soccer.vel.z * dt;
      ball.rotation.z -= soccer.vel.x * dt * 2.2;
      ball.rotation.x += soccer.vel.z * dt * 2.2;

      if (ball.position.y <= 0.28) {
        ball.position.y = 0.28;
        if (Math.abs(soccer.vel.y) > 0.9) {
          soccer.vel.y = Math.abs(soccer.vel.y) * 0.55;
        } else {
          soccer.vel.y = 0;
        }
        soccer.vel.x *= Math.pow(0.28, dt);
        soccer.vel.z *= Math.pow(0.28, dt);
      } else {
        soccer.vel.x *= Math.pow(0.86, dt);
        soccer.vel.z *= Math.pow(0.86, dt);
      }

      if (
        (ball.position.x <= 35.9 || ball.position.x >= 80.1) &&
        ball.position.z >= 27.3 &&
        ball.position.z <= 32.7 &&
        ball.position.y <= 2.48
      ) {
        soccer.vel.set(0, 0, 0);
        state.cardBalance += 1.5;
        updateCardHUD();
        sound.playBell();
        showToast('⚽ GOAL！！精彩抛物线抽射破门得分！奖励阳光运动金 +¥1.5', 'success');
        ball.position.set(58, 0.28, 30);
      } else {
        ball.position.x = THREE.MathUtils.clamp(ball.position.x, 26, 86);
        ball.position.z = THREE.MathUtils.clamp(ball.position.z, 15, 44);
      }
    }
  }

  updateSnowballs(dt);
  playgroundSports.update(dt);
}

// ==================== FULL-DAY TIME PROGRESSION (07:00 -> 23:30) & RANDOM EVENTS ====================
function updateTimeSystem(dt) {
  if (!state.started || state.pausedModal) return;

  if (state.canteenDiscountTimer > 0) state.canteenDiscountTimer -= dt;

  // Periodic organic random campus events!
  state.nextRandomEventIn -= dt;
  if (state.nextRandomEventIn <= 0) {
    state.nextRandomEventIn = 38 + Math.random() * 22;
    if (!state.isSeated) {
      triggerRandomCampusEvent();
    }
  }

  const slot = classroomSystem.getSlotForTime(state.gameMinutes);
  const currentSeatRoom = state.isSeated && state.activeSeat ? state.activeSeat.roomId : null;

  if (state.gameMinutes < 480) {
    if (currentSeatRoom === '501') {
      state.gameMinutes = Math.min(480, state.gameMinutes + dt * 4.5 * state.timeMultiplier);
    } else {
      state.gameMinutes += dt * 0.42 * state.timeMultiplier;
    }
  } else if (state.gameMinutes < 1380) {
    const baseRate = slot.isClass ? 1.25 : 0.85;
    state.gameMinutes = Math.min(1380, state.gameMinutes + dt * baseRate * state.timeMultiplier);
  }

  updateDayNightLighting(state.gameMinutes, dt);

  const playerOn5F = player.pos.x >= 142 && player.pos.y >= 15.2;
  const activeRoom = currentSeatRoom || getPlayerRoomId();
  const info = classroomSystem.update(dt, state.elapsed, state.gameMinutes, activeRoom, playerOn5F);

  elClock.textContent = info.clockText;
  elPhase.textContent = info.slot.label;
  elLocation.textContent = world.getLocationLabel(player.pos.x, player.pos.y, player.pos.z);
}

// ==================== SERENE MINI-COMPASS RENDERER (WITH EXTENDED LIBRARY AVENUE!) ====================
function renderMinimap() {
  const ctx = minimapCtx;
  const W = minimapCanvas.width;
  const H = minimapCanvas.height;
  const cx = W / 2;
  const cy = H / 2;
  const rad = W / 2 - 2;

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.clip();

  const bgGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, rad);
  bgGrad.addColorStop(0, 'rgba(15, 28, 54, 0.76)');
  bgGrad.addColorStop(1, 'rgba(10, 18, 34, 0.88)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  function toMap(wx, wz) {
    const mx = ((wx + 52) / 256) * (W - 26) + 13;
    const my = ((wz + 178) / 316) * (H - 26) + 13;
    return [mx, my];
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const [x0, y0] = toMap(0, 112);
  const [x1, y1] = toMap(0, 0);
  const [x2, y2] = toMap(130, 0);
  const [x3, y3] = toMap(130, -152);
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();

  const [rx1, ry1] = toMap(10, -19);
  const [rx2, ry2] = toMap(112, -19);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(rx1, ry1);
  ctx.lineTo(rx2, ry2);
  ctx.stroke();

  function drawNode(wx, wz, r, color, label, offY = -6) {
    const [lx, ly] = toMap(wx, wz);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
    ctx.font = '600 8.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, lx, ly + offY);
  }

  drawNode(-22, 102, 3.8, '#3b82f6', '1栋', -6);
  drawNode(-22, -3, 3.8, '#ef4444', '餐厅', -6);
  drawNode(58, 30, 4.2, '#10b981', '操场', 11);
  drawNode(156, -60, 4.2, '#22c55e', '理科楼', 10);
  drawNode(160, -126, 4.6, '#f59e0b', '图书馆', -6);

  const [px, py] = toMap(player.pos.x, player.pos.z);
  ctx.save();
  ctx.translate(px, py);
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  ctx.rotate(Math.atan2(fz, fx));

  ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 16, -0.45, 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

// ==================== MAIN ANIMATION LOOP ====================
const clock = new THREE.Clock();
const _ndcCenter = new THREE.Vector2(0, 0);
let hoverThrottleTimer = 0;
let minimapThrottleTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  state.elapsed += dt;

  if (state.introPlaying) {
    updateCosmicIntro(dt);
  } else if (state.started && !state.pausedModal) {
    updatePlayerMovement(dt);

    // Throttle hover raycasting to ~15Hz
    hoverThrottleTimer -= dt;
    if (hoverThrottleTimer <= 0) {
      hoverThrottleTimer = 0.066;
      updateHoverInteractable();
    }

    updateTimeSystem(dt);

    // Throttle 2D canvas minimap redraw to ~20Hz
    minimapThrottleTimer -= dt;
    if (minimapThrottleTimer <= 0) {
      minimapThrottleTimer = 0.05;
      renderMinimap();
    }
  }

  const slot = classroomSystem.getSlotForTime(state.gameMinutes);
  npcManager.update(dt, state.elapsed, slot, player.pos);
  updateWorldAnimations(dt);
  updateAllGlbMixers(dt, camera, player.pos);

  renderer.render(scene, camera);
}

window.__SNOWGAME_RENDER_INFO__ = () => ({
  calls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  geometries: renderer.info.memory.geometries,
  textures: renderer.info.memory.textures
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

camera.position.set(player.pos.x, player.eyeHeight, player.pos.z);
camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
animate();
