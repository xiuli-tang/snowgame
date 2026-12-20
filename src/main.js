import * as THREE from 'three';
import { buildCampusWorld } from './world.js';
import { buildNPCManager } from './npc.js';
import { buildClassroomSystem, KNOWLEDGE_CARDS } from './classroom.js';
import { buildPlaygroundSports } from './sports.js';
import {
  createPersonMesh,
  createDetailedBookMesh,
  WARDROBE_BY_GENDER,
  MALE_WARDROBE_OUTFITS,
  FEMALE_WARDROBE_OUTFITS
} from './helpers.js';
import { LIB_FLOOR_H } from './sduLibrary.js';
import { updateAllGlbMixers } from './modelLoader.js';
import { sound } from './audio.js';
import { createMobileInput } from './mobileInput.js';
import { createCampusActivities } from './campusActivities.js';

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

  // Mobility, Gender Wardrobe, Thermos, Library & Dynamic Random Events
  playerGender: 'male',
  currentOutfitId: 'winter_puffer',
  packedThermos: false,
  thermosWaterType: null,
  heldBookSpec: null,
  hasLuckinCup: false,
  swipedLibraryFace: false,
  reservedLibSeatNo: null,
  punchTimer: 0,
  ridingScooter: null,
  vehicleTurnBank: 0,
  prevPlayerYaw: 0.05,
  podiumWarnCooldown: 0,
  leaveWarnCooldown: 0,
  questionCooldown: 0,
  classroomStayTimer: 0,
  classroomLastActiveRoom: null,
  speedBuffTimer: 0,
  canteenDiscountTimer: 0,
  snowFlurryTimer: 0,
  nextRandomEventIn: 34,

  syncRealTime: true,
  selectedSpotKey: 'auto',
  activeLandingSpot: null,
  touchdownFxTimer: 0,
  touchdownFired: false,
  introZoneInit: false,
  introSkyColor: null,
  introFogColor: null,

  gameMinutes: 420, // overwritten at landing (real clock or 07:00)
  timeMultiplier: 1.0,
  elapsed: 0,
  rollCallActive: false
};

// ==================== THREE.JS SCENE & LOW-HEAT THERMAL RENDERER ====================
const container = document.getElementById('canvas-container');
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'low-power',
  stencil: false
});
renderer.setPixelRatio(1.0);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.15, 340);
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
  velY: 0,
  stepAccum: 0
};

// ==================== DOM ELEMENTS ====================
const elTitleScreen = document.getElementById('title-screen');
const elLandingRoleLabel = document.getElementById('landing-role-label');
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
const elBtnViewSchedule = document.getElementById('btn-view-schedule');
const elBtnOpenSettings = document.getElementById('btn-open-settings');
const elSettingsModal = document.getElementById('settings-modal');
const elSettingsTimeStatus = document.getElementById('settings-time-status');
const elOnboardingCard = document.getElementById('onboarding-card');
const elOnboardingBadge = document.getElementById('onboarding-step-badge');
const elOnboardingTitle = document.getElementById('onboarding-title');
const elOnboardingBody = document.getElementById('onboarding-body');
const elBtnOnboardingNext = document.getElementById('btn-onboarding-next');
const elBtnOnboardingSkip = document.getElementById('btn-onboarding-skip');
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

function trimToastStack() {
  while (elToastContainer && elToastContainer.children.length >= 2) {
    elToastContainer.firstElementChild?.remove();
  }
}

function stripNoisyToastDecor(str) {
  return String(str || '')
    .replace(/^[✨💡🚨💥❄️🥤💧😊🏛️💳📖🍲⚠️⚽🖥️🚧🏃🙋‍♂️🙋🤫👀👋🐱🐶📚☕🛗🦌🖨️📥👕👗]+\s*/u, '')
    .trim();
}

function showToast(message, type = 'info') {
  const cleanMsg = stripNoisyToastDecor(message);
  if (!cleanMsg) return;
  const now = performance.now();
  if (cleanMsg === lastToastText && now - lastToastTime < 1500) return;
  lastToastText = cleanMsg;
  lastToastTime = now;

  trimToastStack();
  const div = document.createElement('div');
  div.className = `toast ${type}`;
  div.textContent = cleanMsg;
  elToastContainer.appendChild(div);

  setTimeout(() => {
    div.style.opacity = '0';
    div.style.transform = 'translateX(-8px)';
    div.style.transition = 'opacity 0.28s ease, transform 0.28s ease';
    setTimeout(() => div.remove(), 300);
  }, 3200);
}

function showEncounter(title, desc, badge = '') {
  trimToastStack();
  const div = document.createElement('div');
  div.className = 'toast encounter';
  div.innerHTML = `
    <div class="enc-head">
      <span class="enc-tag">偶遇</span>
      <span class="enc-title">${title}</span>
      ${badge ? `<span class="enc-badge">${badge}</span>` : ''}
    </div>
    <div class="enc-desc">${desc}</div>
  `;
  elToastContainer.appendChild(div);

  setTimeout(() => {
    div.style.opacity = '0';
    div.style.transform = 'translateX(-8px)';
    div.style.transition = 'opacity 0.34s ease, transform 0.34s ease';
    setTimeout(() => div.remove(), 360);
  }, 4400);
}

function updateCardHUD() {
  if (!elCardBalance) return;
  if (state.pendingMeal) {
    elCardBalance.textContent = `¥${state.cardBalance.toFixed(1)} (待刷 ¥${state.pendingMeal.effectivePrice.toFixed(1)})`;
  } else {
    elCardBalance.textContent = `¥${state.cardBalance.toFixed(1)}`;
  }
}

let resetAllInputState = () => {};

const campusActivities = createCampusActivities({
  world,
  player,
  renderer,
  scene,
  camera,
  sound,
  showToast,
  onRewardCardBalance: (bonus) => {
    state.cardBalance += bonus;
    updateCardHUD();
  },
  onQuickTeleport: (sp) => {
    resetAllInputState();
    if (state.isSeated) standUpFromSeat();
    if (state.ridingScooter) dismountScooter(true);
    ensureDormExitUnlocked();
    player.pos.set(sp.x, sp.y, sp.z);
    player.velY = 0;
    if (typeof sp.yaw === 'number') player.yaw = sp.yaw;
    world.updateZoneVisibility(player.pos);
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
  },
  onModalStateChange: (open) => {
    resetAllInputState();
    state.pausedModal = open;
    if (open && document.pointerLockElement) document.exitPointerLock();
  }
});

const mobileInput = createMobileInput({
  scene,
  player,
  hooks: {
    isIndoors: () => world.getIndoorRoofY(player.pos.x, player.pos.z) > 0,
    onPrimaryDown: () => {
      if (campusActivities.fishing.active) {
        campusActivities.setFishingHold(true);
        return;
      }
      if (player.velY === 0 && !state.isSeated && !state.ridingScooter) {
        player.velY = 4.6;
      }
    },
    onPrimaryUp: () => {
      if (campusActivities.fishing.active) {
        campusActivities.setFishingHold(false);
      }
    },
    onContextInteract: (target) => {
      if (target) triggerInteraction(target);
    },
    isSportsActive: () => Boolean(playgroundSports.getActiveMode()),
    onSportsAction: () => {
      playgroundSports.handleKeyDown('Space');
    },
    onToggleView: () => toggleCameraMode(),
    onThrowSnowball: (mul) => throwParabolicSnowball(mul),
    onUseHeldItem: (item) => {
      if (item === 'camera') {
        campusActivities.openCameraViewfinder(state.gameMinutes);
      } else if (item === 'snowball') {
        throwParabolicSnowball(1.0);
      } else if (item === 'coffee') {
        state.speedBuffTimer = 60;
        showToast('轻啜热咖啡，步履轻快', 'success');
      } else if (item === 'rover') {
        campusActivities.toggleCompanionRover();
      }
    },
    onSelectHeldItem: (item) => {
      const names = { coffee: '热咖啡', rover: '301跟宠小车', camera: '冬日相机', snowball: '雪球' };
      showToast(`已切换随身物品：${names[item] || item}`, 'info');
    }
  }
});

const classroomSystem = buildClassroomSystem(scene, world.classrooms, {
  onAnnouncement: showLectureSubtitle,
  onRollCallStart: (slot) => {
    // High-freedom class attendance: ONLY show roll-call prompt if player actually chose to attend that classroom!
    const inTargetRoom =
      getPlayerRoomId() === slot.roomId ||
      (state.isSeated && state.activeSeat && state.activeSeat.roomId === slot.roomId);
    if (!inTargetRoom) return;
    state.rollCallActive = true;
    elRollCallTitle.textContent = `${slot.roomId} 点名 · 1号同学`;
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

function clearPlayerHandProps() {
  if (!playerAvatar) return;
  const toRemove = [];
  playerAvatar.traverse((o) => {
    if (o.name === '__PlayerHandProp__' || o.name === '__PlayerLuckinCup__') {
      toRemove.push(o);
    }
  });
  toRemove.forEach((o) => o.parent?.remove(o));
}

function reattachPlayerHandProps() {
  if (!playerAvatar) return;
  clearPlayerHandProps();

  let prop = null;
  if (state.heldBookSpec) {
    prop = createDetailedBookMesh({
      title: state.heldBookSpec.shortTitle || state.heldBookSpec.title,
      subtitle: state.heldBookSpec.subtitle,
      badge: state.heldBookSpec.badge,
      coverColor: state.heldBookSpec.coverColor,
      accentColor: state.heldBookSpec.accentColor,
      width: 0.22,
      depth: 0.30,
      thickness: 0.042
    });
  } else if (state.hasLuckinCup) {
    prop = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.035, 0.135, 10),
      new THREE.MeshLambertMaterial({ color: 0x0022ab })
    );
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.018, 10),
      new THREE.MeshLambertMaterial({ color: 0xffffff })
    );
    lid.position.y = 0.075;
    prop.add(body, lid);
  } else if (state.thermosWaterType) {
    prop = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.036, 0.175, 12),
      new THREE.MeshLambertMaterial({ color: 0x1e3a5f })
    );
    const goldRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.039, 0.022, 12),
      new THREE.MeshLambertMaterial({ color: 0xd4af37 })
    );
    goldRing.position.y = 0.068;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.037, 0.038, 0.034, 12),
      new THREE.MeshLambertMaterial({ color: 0xf8fafc })
    );
    cap.position.y = 0.095;
    prop.add(body, goldRing, cap);
  }

  if (!prop) return;
  prop.name = '__PlayerHandProp__';
  if (playerAvatar.userData?.attachRightHandProp) {
    playerAvatar.userData.attachRightHandProp(prop);
  } else {
    prop.position.set(-0.22, 0.84, 0.04);
    playerAvatar.add(prop);
  }
}

function attachPlayerLuckinCup() {
  reattachPlayerHandProps();
}

function swapPlayerOutfit(outfit, { showThirdPerson = true } = {}) {
  state.currentOutfitId = outfit.id;
  if (outfit.gender && outfit.gender !== state.playerGender) {
    state.playerGender = outfit.gender;
  }
  scene.remove(playerAvatar);
  playerAvatar = createPersonMesh({ model: outfit.model });
  playerAvatar.position.copy(player.pos);
  playerAvatar.rotation.y = player.avatarYaw;
  if (!state.isSeated && state.started && showThirdPerson) {
    state.thirdPerson = true;
    playerAvatar.visible = true;
    syncSettingsUI();
  } else {
    playerAvatar.visible = state.started && state.thirdPerson && !state.isSeated;
  }
  scene.add(playerAvatar);
  reattachPlayerHandProps();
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
const elWardrobeModalTitle = document.getElementById('wardrobe-modal-title');
const elWardrobeGrid = document.getElementById('wardrobe-items-grid');
const elWardrobeStatus = document.getElementById('wardrobe-status');
const elBookshelfModal = document.getElementById('bookshelf-modal');
const elBookshelfTitle = document.getElementById('bookshelf-modal-title');
const elBookshelfGrid = document.getElementById('bookshelf-items-grid');
const elBookshelfStatus = document.getElementById('bookshelf-status');
const elBtnPutbackBook = document.getElementById('btn-putback-book');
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

function syncGenderWardrobeUI() {
  const isFemale = state.playerGender === 'female';
  if (elLandingRoleLabel) {
    elLandingRoleLabel.textContent = isFemale
      ? 'CS专业 · 女生角色'
      : 'CS专业 · 男生角色';
  }
  document.querySelectorAll('.gender-wardrobe-btn[data-wgender]').forEach((b) => {
    b.classList.toggle('active', b.dataset.wgender === state.playerGender);
  });
  if (elWardrobeModalTitle) {
    elWardrobeModalTitle.textContent = isFemale
      ? '👗 101寝室 · 女大学生专属四季衣橱（9套夏/秋/冬精致穿搭）'
      : '👕 101寝室 · 男大学生专属四季衣橱（11套夏/秋/冬精致穿搭）';
  }
}

function setPlayerGender(gender, { showThirdPerson = false, silent = false } = {}) {
  const nextGender = gender === 'female' ? 'female' : 'male';
  state.playerGender = nextGender;
  const genderPool = WARDROBE_BY_GENDER[nextGender] || MALE_WARDROBE_OUTFITS;
  if (!genderPool.some((o) => o.id === state.currentOutfitId)) {
    const defaultOutfit =
      nextGender === 'female'
        ? FEMALE_WARDROBE_OUTFITS.find((o) => o.id === 'f_winter_berry') || FEMALE_WARDROBE_OUTFITS[0]
        : MALE_WARDROBE_OUTFITS.find((o) => o.id === 'winter_puffer') || MALE_WARDROBE_OUTFITS[0];
    if (defaultOutfit) {
      swapPlayerOutfit(defaultOutfit, { showThirdPerson });
    }
  }
  syncGenderWardrobeUI();
  renderWardrobeItems();
  if (!silent && state.started) {
    const label = nextGender === 'female' ? '👧 女大学生主角（专属9套四季女装衣橱）' : '👦 男大学生主角（专属11套四季男装衣橱）';
    showToast(`✨ 已切换为${label}！`, 'success');
  }
}

function renderWardrobeItems() {
  if (!elWardrobeGrid) return;
  elWardrobeGrid.innerHTML = '';
  const genderPool = WARDROBE_BY_GENDER[state.playerGender] || MALE_WARDROBE_OUTFITS;
  const list = genderPool.filter(
    (o) => activeWardrobeFilter === 'all' || o.season === activeWardrobeFilter
  );
  list.forEach((outfit) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `vending-item-card ${state.currentOutfitId === outfit.id ? 'active-outfit' : ''}`.trim();
    btn.innerHTML = `
      <div class="outfit-season-badge">${outfit.seasonLabel}</div>
      <div class="vending-item-name">${outfit.name}</div>
      <div class="outfit-desc-sub">${outfit.desc}</div>
      <div class="vending-item-price">${state.currentOutfitId === outfit.id ? '当前穿着' : '更换'}</div>
    `;
    btn.addEventListener('click', () => {
      sound.playBookPack();
      swapPlayerOutfit(outfit, { showThirdPerson: true });
      syncSettingsUI();
      renderWardrobeItems();
      elWardrobeStatus.textContent = `已更换：${outfit.name}`;
      showToast(`已换装：${outfit.name}`, 'success');
    });
    elWardrobeGrid.appendChild(btn);
  });
}

['btn-role-prev', 'btn-role-next'].forEach((id) => {
  document.getElementById(id)?.addEventListener('click', () => {
    sound.ensure();
    sound.playClick();
    setPlayerGender(state.playerGender === 'male' ? 'female' : 'male', {
      showThirdPerson: false,
      silent: true
    });
  });
});

document.querySelectorAll('.gender-wardrobe-btn[data-wgender]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playClick();
    setPlayerGender(btn.dataset.wgender, { showThirdPerson: true, silent: false });
    if (elWardrobeStatus) {
      elWardrobeStatus.textContent =
        state.playerGender === 'female' ? '女装衣橱' : '男装衣橱';
    }
  });
});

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

// Building Elevator System (理科楼 1F-5F & 山西大学图书馆 1F-4F)
const ELEVATOR_SPECS = {
  science: {
    title: '理科楼电梯',
    floors: [
      { f: 1, desc: '一楼大厅', y: 0.0 },
      { f: 2, desc: '物理实验室', y: 4.0 },
      { f: 3, desc: '机器人实验室', y: 8.0 },
      { f: 4, desc: '机房', y: 12.0 },
      { f: 5, desc: '专业课教室', y: 16.0 }
    ],
    arrive: (fy) => {
      player.pos.set(144.9, fy, -41.4);
      player.yaw = Math.PI;
      player.pitch = -0.04;
    }
  },
  library: {
    title: '图书馆电梯',
    floors: [
      { f: 1, desc: '一楼大厅 · 瑞幸咖啡', y: 0.0 },
      { f: 2, desc: '阅览区 · 打印机', y: LIB_FLOOR_H * 1 },
      { f: 3, desc: '计算机典藏区', y: LIB_FLOOR_H * 2 },
      { f: 4, desc: '静音研讨区 · 打印机', y: LIB_FLOOR_H * 3 }
    ],
    arrive: (fy) => {
      player.pos.set(165.4, fy, -146.4);
      player.yaw = Math.PI;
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
  elElevatorLed.textContent = `当前 ${curFloor}F`;
  elElevatorGrid.innerHTML = '';

  spec.floors.forEach((fl) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `elevator-floor-btn ${fl.f === curFloor ? 'current-floor' : ''}`.trim();
    b.innerHTML = `<span>${fl.f}F</span><small style="font-weight:500;opacity:0.72">${fl.desc}</small>`;
    b.addEventListener('click', () => {
      if (state.isSeated) standUpFromSeat();
      if (state.ridingScooter) dismountScooter(true);
      spec.arrive(fl.y);
      world.updateZoneVisibility(player.pos);
      if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
      closeElevatorModal();
      sound.playBell();
      showToast(`已抵达 ${fl.f}F · ${fl.desc}`, 'success');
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
      <div class="vending-item-name">${item.name}</div>
      <div class="vending-item-price">¥${item.price.toFixed(1)}</div>
    `;
    btn.addEventListener('click', () => {
      if (state.cardBalance < item.price) {
        sound.playCardBeep(false);
        elLuckinStatus.textContent = '校园卡余额不足';
        return;
      }
      state.cardBalance -= item.price;
      state.mealsPaid++;
      state.speedBuffTimer = 110;
      state.hasLuckinCup = true;
      attachPlayerLuckinCup();
      sound.playCardBeep(true);
      updateCardHUD();
      elLuckinStatus.textContent = `已取餐：${item.name}（-¥${item.price.toFixed(1)}）`;
      showToast(`瑞幸取餐：${item.name}`, 'success');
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
      <div class="vending-item-name">${job.name}</div>
      <div class="vending-item-price">¥${job.price.toFixed(1)}</div>
    `;
    btn.addEventListener('click', () => {
      if (state.cardBalance < job.price) {
        sound.playCardBeep(false);
        elPrinterStatus.textContent = '校园卡余额不足';
        return;
      }
      state.cardBalance -= job.price;
      state.knowledgePoints += job.kp;
      sound.playBookPack();
      updateCardHUD();
      elPrinterStatus.textContent = `已打印：${job.name}（-¥${job.price.toFixed(1)}）`;
      showToast(`打印完成：${job.name}`, 'success');
    });
    elPrinterGrid.appendChild(btn);
  });
}
initPrinterUI();

function openPrinterModal(floorNum = 2) {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  if (elPrinterTitle) elPrinterTitle.textContent = `自助打印 · ${floorNum}F`;
  elPrinterModal?.classList.remove('hidden');
  sound.playClick();
}
function closePrinterModal() {
  state.pausedModal = false;
  elPrinterModal?.classList.add('hidden');
}
document.getElementById('btn-close-printer')?.addEventListener('click', closePrinterModal);

// SXU Library 1F-4F Interactive Neoclassical Bookshelf Book Picker (靠近书架可选书拿在手中!)
const LIBRARY_SHELF_BOOKS = [
  {
    id: 'clrs',
    icon: '📕',
    title: '《算法导论 (CLRS 原书第4版)》',
    shortTitle: '算法导论',
    subtitle: 'Introduction to Algorithms',
    badge: '计算机典藏',
    coverColor: '#7f1d1d',
    accentColor: '#fde047',
    kp: 10,
    excerpt: '红黑树通过五条着色性质保证最长路径不超过最短路径的两倍，维持 O(log n) 平衡检索！'
  },
  {
    id: 'csapp',
    icon: '📘',
    title: '《深入理解计算机系统 (CS:APP)》',
    shortTitle: 'CS:APP',
    subtitle: 'Computer Systems',
    badge: '系统圣经',
    coverColor: '#1e3a8a',
    accentColor: '#38bdf8',
    kp: 10,
    excerpt: '信息就是位 + 上下文；善用空间局部性与时间局部性可让 L1/L2 Cache 命中率大幅跃升！'
  },
  {
    id: 'palladio',
    icon: '🏛️',
    title: '《建筑四书 · 欧洲古典柱式与拱券美学》',
    shortTitle: '古典建筑史',
    subtitle: 'Quattro Libri',
    badge: '欧美艺术馆藏',
    coverColor: '#3f2e21',
    accentColor: '#eab308',
    kp: 10,
    excerpt: '帕拉第奥母题以拱券与爱奥尼柱式构筑秩序与光影比例，恰如这座四层主馆的欧美艺廊空间！'
  },
  {
    id: 'aima',
    icon: '🤖',
    title: '《人工智能：现代方法 (AIMA)》',
    shortTitle: '人工智能',
    subtitle: 'Artificial Intelligence',
    badge: 'AI前沿文献',
    coverColor: '#065f46',
    accentColor: '#6ee7b7',
    kp: 10,
    excerpt: '从启发式 A* 搜索、贝叶斯推理到 Transformer 注意力机制，智能体在环境中持续感知与决策！'
  },
  {
    id: 'renaissance',
    icon: '🎨',
    title: '《文艺复兴天球仪与达·芬奇手稿图录》',
    shortTitle: '文艺复兴图录',
    subtitle: 'Renaissance Codex',
    badge: '善本特展配套',
    coverColor: '#4c1d95',
    accentColor: '#f5d0fe',
    kp: 10,
    excerpt: '黄铜经纬天球仪与透视学手稿将几何理性与人文艺术完美交融，可在一楼进门特展区对照赏析！'
  },
  {
    id: 'threebody',
    icon: '🌌',
    title: '《三体 · 黑暗森林与宇宙社会学》',
    shortTitle: '三体典藏版',
    subtitle: 'The Three-Body Problem',
    badge: '科幻人文热榜',
    coverColor: '#0f172a',
    accentColor: '#38bdf8',
    kp: 8,
    excerpt: '给岁月以文明，而不是给文明以岁月——冬日午后坐在绿罩台灯旁翻阅科幻经典格外沉浸！'
  }
];
const readShelfBookIds = new Set();

function renderBookshelfItems() {
  if (!elBookshelfGrid) return;
  elBookshelfGrid.innerHTML = '';
  if (elBtnPutbackBook) {
    elBtnPutbackBook.classList.toggle('hidden', !state.heldBookSpec);
  }
  LIBRARY_SHELF_BOOKS.forEach((bk) => {
    const isHeld = state.heldBookSpec?.id === bk.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `vending-item-card ${isHeld ? 'active-outfit' : ''}`.trim();
    btn.innerHTML = `
      <div class="outfit-season-badge">${bk.badge}</div>
      <div class="vending-item-name">${bk.title}</div>
      <div class="outfit-desc-sub">${bk.excerpt}</div>
      <div class="vending-item-price">${isHeld ? '手持中' : '取阅'}</div>
    `;
    btn.addEventListener('click', () => {
      state.heldBookSpec = bk;
      state.hasLuckinCup = false;
      reattachPlayerHandProps();
      if (!state.isSeated) {
        state.thirdPerson = true;
        playerAvatar.visible = true;
        syncSettingsUI();
      }
      let gain = 2;
      if (!readShelfBookIds.has(bk.id)) {
        readShelfBookIds.add(bk.id);
        gain = bk.kp;
        state.libraryVisits++;
      }
      state.knowledgePoints += gain;
      sound.playBookPack();
      updateCardHUD();
      renderBookshelfItems();
      if (elBookshelfStatus) {
        elBookshelfStatus.textContent = `正在阅读：${bk.title}`;
      }
      showToast(`已取下《${bk.title}》`, 'success');
    });
    elBookshelfGrid.appendChild(btn);
  });
}

function openBookshelfModal(shelfTitle = '书架') {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  if (elBookshelfTitle) elBookshelfTitle.textContent = shelfTitle;
  renderBookshelfItems();
  elBookshelfModal?.classList.remove('hidden');
  sound.playClick();
}
function closeBookshelfModal() {
  state.pausedModal = false;
  elBookshelfModal?.classList.add('hidden');
}
document.getElementById('btn-close-bookshelf')?.addEventListener('click', closeBookshelfModal);
elBtnPutbackBook?.addEventListener('click', () => {
  if (!state.heldBookSpec) return;
  const oldTitle = state.heldBookSpec.title;
  state.heldBookSpec = null;
  reattachPlayerHandProps();
  sound.playBookPack();
  renderBookshelfItems();
  if (elBookshelfStatus) elBookshelfStatus.textContent = `已归还：${oldTitle}`;
  showToast(`已归还：${oldTitle}`, 'info');
});

// High-Freedom Classroom Interactions (Raise Hand Question [H] & Whisper/Pass Note)
function triggerClassroomQuestion() {
  if (!state.started || state.pausedModal) return;
  const curRoom = (state.isSeated && state.activeSeat?.roomId) || getPlayerRoomId();
  const slot = classroomSystem.getSlotForTime(state.gameMinutes);
  if (!curRoom) {
    showToast('进入理科楼 5 楼教室后可举手提问', 'info');
    return;
  }
  if (!slot.isClass || slot.roomId !== curRoom) {
    showToast(`当前 ${curRoom} 为课间自习时段`, 'info');
    return;
  }
  if (state.questionCooldown > 0) {
    showToast('老师正在解答上一个问题', 'info');
    return;
  }
  state.questionCooldown = 10;
  state.knowledgePoints += 8;
  state.greetedCount++;
  if (!state.isSeated) {
    playerAvatar.userData.playAnim?.('Wave', 0.12, 1.1);
  }
  sound.playCardBeep(true);
  updateCardHUD();
  npcManager.triggerClassroomReaction(curRoom, 'question');
  const teacherReplies = [
    `“1号同学这个问题问到点子上了，底层内存与复杂度边界正是核心考点。”`,
    `“思路很清晰，大家可以把刚才这个边界条件记进课堂笔记。”`,
    `“问得好，能当堂发现这个细节说明听进去了。”`
  ];
  const line = teacherReplies[Math.floor(Math.random() * teacherReplies.length)];
  showLectureSubtitle(slot.teacher || '授课教师', line, true);
  showToast(`课堂提问获赞 · 学力 +8`, 'success');
}

function triggerClassroomWhisper() {
  if (!state.started || state.pausedModal) return;
  const curRoom = (state.isSeated && state.activeSeat?.roomId) || getPlayerRoomId();
  if (!curRoom) {
    showToast('走进教室后才能与同学传纸条', 'info');
    return;
  }
  const slot = classroomSystem.getSlotForTime(state.gameMinutes);
  sound.playBookPack();
  state.greetedCount++;
  if (slot.isClass && slot.roomId === curRoom && Math.random() < 0.28) {
    npcManager.triggerClassroomReaction(curRoom, 'podium');
    showLectureSubtitle(
      slot.teacher || '授课教师',
      '“底下哪两位同学在传纸条？抬头看黑板推导。”',
      false
    );
    showToast('传纸条被老师注意到了', 'warn');
    return;
  }
  state.knowledgePoints += 3;
  updateCardHUD();
  const notes = [
    '同桌纸条：「下课一起去图书馆一楼瑞幸喝生椰拿铁。」',
    '前排纸条：「黑板第三行是重点，随堂自测会考。」',
    '后排纸条：「午休去操场投两轮三分球？」'
  ];
  showToast(notes[Math.floor(Math.random() * notes.length)], 'success');
}

document.getElementById('btn-class-question')?.addEventListener('click', triggerClassroomQuestion);
document.getElementById('btn-class-whisper')?.addEventListener('click', triggerClassroomWhisper);

// Player [V] Fighting / Sparring Action
function triggerPlayerPunch() {
  if (!state.started || state.pausedModal || state.isSeated) return;
  if (state.ridingScooter) dismountScooter(true);
  state.punchTimer = 0.48;
  sound.playBookPack();
  playerAvatar.userData.playAnim?.('Brawl', 0.08, 1.35);

  // Abnormal Classroom Behavior Feedback: Fighting inside an active lecture!
  const curRoom = getPlayerRoomId();
  const curSlot = classroomSystem.getSlotForTime(state.gameMinutes);
  if (curRoom && curSlot.isClass && curSlot.roomId === curRoom) {
    npcManager.triggerClassroomReaction(curRoom, 'chaos');
    showLectureSubtitle(
      curSlot.teacher || '授课教师',
      '“1号同学，上课期间请保持课堂安静。”',
      true
    );
    showToast('上课期间请勿在教室内打闹', 'warn');
    return;
  }

  const res = npcManager.throwPunchAtNearest(player.pos, player.yaw, (attackerName, pushX, pushZ) => {
    const nx = player.pos.x + pushX * 0.45;
    const nz = player.pos.z + pushZ * 0.45;
    if (!collidesAt(nx, player.pos.y, nz)) {
      player.pos.x = nx;
      player.pos.z = nz;
    }
    sound.playLock();
    showToast(`${attackerName}回敬了一招`, 'warn');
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
      <div class="vending-item-name">${food.name}</div>
      <div class="vending-item-price">¥${food.price.toFixed(1)}</div>
    `;
    btn.addEventListener('click', () => {
      if (state.cardBalance < food.price) {
        sound.playCardBeep(false);
        elFaceScanStatus.textContent = '校园卡余额不足';
        return;
      }
      state.cardBalance -= food.price;
      state.mealsPaid++;
      sound.playFaceScan();
      updateCardHUD();
      updateQuestUI();
      elFaceScanStatus.textContent = `已购买：${food.name}（余额 ¥${state.cardBalance.toFixed(2)}）`;
      showToast(`已购买：${food.name}（-¥${food.price.toFixed(1)}）`, 'success');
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
      <div class="vending-item-name">${item.name}</div>
      <div class="vending-item-price">¥${item.price.toFixed(1)}</div>
    `;
    btn.addEventListener('click', () => {
      if (state.cardBalance < item.price) {
        sound.playCardBeep(false);
        elKioskStatus.textContent = '校园卡余额不足';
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
      elKioskStatus.textContent = `已购买：${item.name}（-¥${item.price.toFixed(1)}）`;
      showToast(`已购买：${item.name}`, 'success');
    });
    elKioskGrid.appendChild(btn);
  });
}
initKioskUI();

function openFaceVendingModal() {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  elFaceScanStatus.textContent = '点击商品即可购买';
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
        <div class="quiz-q">随堂自测：${card.quiz.q}</div>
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
          explainEl.textContent = card.quiz.explain;
          explainEl.style.color = '#86efac';
          if (!completedQuizSet.has(cIdx)) {
            completedQuizSet.add(cIdx);
            state.knowledgePoints += 10;
            updateCardHUD();
          }
          sound.playCardBeep(true);
        } else {
          btn.classList.add('wrong');
          explainEl.textContent = `提示：${card.quiz.explain}`;
          explainEl.style.color = '#fca5a5';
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

// ==================== MULTI-VEHICLE RIDING (BICYCLE / KICK SCOOTER / WINTER SLED / E-SCOOTER) ====================
function mountScooter(scooterRec) {
  if (!scooterRec || state.isSeated) return;
  if (playgroundSports.getActiveMode()) playgroundSports.exitSport(true);
  if (state.ridingScooter) dismountScooter(true);

  state.ridingScooter = scooterRec;
  state.vehicleTurnBank = 0;
  state.prevPlayerYaw = player.yaw;
  scooterRec.collider.enabled = false;
  // Mount at the vehicle's actual surface height (important for bikes parked on an arch bridge).
  player.pos.set(
    scooterRec.mesh.position.x,
    scooterRec.mesh.position.y - (scooterRec.meshY ?? 0.04),
    scooterRec.mesh.position.z
  );

  // Switch automatically to 3rd-person view so the player sees the character's dedicated riding posture & banking!
  state.thirdPerson = true;
  playerAvatar.visible = true;
  syncSettingsUI();

  const vName = scooterRec.name || '载具';
  if (elBtnDismountScooter) {
    elBtnDismountScooter.textContent = `下车 (F)`;
    elBtnDismountScooter.classList.remove('hidden');
  }

  playerAvatar.userData.playAnim?.(scooterRec.rideClip || 'RideScooter', 0.16, 0.85);
  sound.playCardBeep(true);
  showToast(`已骑上 ${vName}（按 F 下车）`, 'success');
}

function isVehicleParkingFree(px, pz, py, sc) {
  const halfLen = ((sc.hitBox?.[0] || 1.4) * (sc.scale || 1)) / 2;
  const halfWid = ((sc.hitBox?.[2] || 0.68) * (sc.scale || 1)) / 2;
  const rotY = sc.mesh.rotation.y;
  const cosV = Math.abs(Math.cos(rotY));
  const sinV = Math.abs(Math.sin(rotY));
  const halfX = halfLen * cosV + halfWid * sinV;
  const halfZ = halfLen * sinV + halfWid * cosV;
  const clearance = player.radius + 0.08;
  // Never park where the player's capsule overlaps the vehicle's collider (that used to lock movement).
  if (
    Math.abs(player.pos.x - px) < halfX + clearance &&
    Math.abs(player.pos.z - pz) < halfZ + clearance
  ) {
    return false;
  }
  // Keep the vehicle on the same floor/surface (no floating off the arch bridges/steps).
  const floorY = world.resolveFloorY(px, pz, py);
  if (!Number.isFinite(floorY) || Math.abs(floorY - py) > 0.35) return false;
  for (const c of world.colliders) {
    if (!c.enabled) continue;
    if (
      px - halfX < c.maxX && px + halfX > c.minX &&
      pz - halfZ < c.maxZ && pz + halfZ > c.minZ &&
      py < c.maxY && py + 1.15 > c.minY
    ) {
      return false;
    }
  }
  return true;
}

function dismountScooter(silent = false) {
  const sc = state.ridingScooter;
  if (!sc) return;
  state.ridingScooter = null;
  state.vehicleTurnBank = 0;
  // Reset vehicle & character roll/banking cleanly
  sc.mesh.rotation.x = 0;
  sc.mesh.rotation.z = 0;
  playerAvatar.rotation.x = 0;
  playerAvatar.rotation.z = 0;
  playerAvatar.userData.playAnim?.(state.hasLuckinCup ? 'Phone' : 'Idle', 0.18, 1.0);

  // Park the vehicle to the side/behind in a collision-free spot instead of always
  // dropping it 0.88 m to the right (which could intersect walls or trap the player).
  const rightX = Math.cos(player.yaw);
  const rightZ = -Math.sin(player.yaw);
  const fwdX = -Math.sin(player.yaw);
  const fwdZ = -Math.cos(player.yaw);
  let parkX = player.pos.x + rightX * 1.25;
  let parkZ = player.pos.z + rightZ * 1.25;
  let parkSafe = false;
  const distances = [1.25, 1.6];
  outer: for (const d of distances) {
    const spots = [
      [player.pos.x + rightX * d, player.pos.z + rightZ * d],
      [player.pos.x - rightX * d, player.pos.z - rightZ * d],
      [player.pos.x - fwdX * d, player.pos.z - fwdZ * d],
      [player.pos.x + fwdX * d, player.pos.z + fwdZ * d]
    ];
    for (const [sx, sz] of spots) {
      if (isVehicleParkingFree(sx, sz, player.pos.y, sc)) {
        parkX = sx;
        parkZ = sz;
        parkSafe = true;
        break outer;
      }
    }
  }
  const parkFloorY = world.resolveFloorY(parkX, parkZ, player.pos.y);
  const vehicleBaseY = Number.isFinite(parkFloorY) ? parkFloorY : player.pos.y;
  sc.mesh.position.set(parkX, vehicleBaseY + (sc.meshY ?? 0.04), parkZ);
  const halfLen = ((sc.hitBox?.[0] || 1.4) * (sc.scale || 1)) / 2;
  const halfWid = ((sc.hitBox?.[2] || 0.68) * (sc.scale || 1)) / 2;
  const cosV = Math.abs(Math.cos(sc.mesh.rotation.y));
  const sinV = Math.abs(Math.sin(sc.mesh.rotation.y));
  const ex = halfLen * cosV + halfWid * sinV;
  const ez = halfLen * sinV + halfWid * cosV;
  sc.collider.minX = parkX - ex;
  sc.collider.maxX = parkX + ex;
  sc.collider.minZ = parkZ - ez;
  sc.collider.maxZ = parkZ + ez;
  // Match the collider's vertical band to the surface it is parked on (bridge/elevated path).
  sc.collider.minY = vehicleBaseY;
  sc.collider.maxY = vehicleBaseY + (sc.hitBox?.[1] || 1.2) * (sc.scale || 1);
  // If every side is blocked, keep the collider off rather than trapping the player.
  sc.collider.enabled = parkSafe;
  elBtnDismountScooter?.classList.add('hidden');
  if (!silent) {
    sound.playLock();
    showToast(`${sc.name || '载具'}已停好`, 'info');
  }
}
elBtnDismountScooter?.addEventListener('click', () => dismountScooter(false));

// ==================== 3D PARABOLIC SNOWBALL THROWING (KeyG / HUD Button) ====================
const activeSnowballs = [];
const snowPuffs = [];
const snowballGeo = new THREE.SphereGeometry(0.085, 10, 10);
const snowballMat = new THREE.MeshLambertMaterial({ color: 0xf8fbff });

function throwParabolicSnowball(powerMul = 1.0) {
  if (!state.started || state.pausedModal || state.isSeated) return;
  const curRoom = getPlayerRoomId();
  const curSlot = classroomSystem.getSlotForTime(state.gameMinutes);
  if (curRoom && curSlot.isClass && curSlot.roomId === curRoom) {
    npcManager.triggerClassroomReaction(curRoom, 'chaos');
    showLectureSubtitle(
      curSlot.teacher || '授课教师',
      '“谁在教室里扔雪球？！请保持课堂秩序！”',
      true
    );
    showToast('上课期间请勿在教室内扔雪球', 'warn');
  }
  const isIndoors = world.getIndoorRoofY(player.pos.x, player.pos.z) > 0 && player.pos.y < 1;
  if (isIndoors && player.pos.z > 95) {
    showToast('请到室外雪地再扔雪球吧', 'info');
    return;
  }

  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ')).normalize();
  const start = new THREE.Vector3(player.pos.x, player.pos.y + 1.48, player.pos.z).addScaledVector(dir, 0.55);
  const vel = dir.multiplyScalar(15.5 * powerMul);
  vel.y += 3.1; // Crisp upward parabolic arc!

  const mesh = new THREE.Mesh(snowballGeo, snowballMat);
  mesh.position.copy(start);
  mesh.castShadow = true;
  scene.add(mesh);

  activeSnowballs.push({ mesh, vel, life: 3.5 });
  state.snowballsThrown++;
  sound.playBookPack();
}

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
        showToast(`雪球落在${hitNpc}脚边`, 'info');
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

// ==================== POETIC AMBIENT CAMPUS ENCOUNTERS ====================
function triggerRandomCampusEvent() {
  state.eventsTriggered++;
  const events = [
    () => {
      state.snowFlurryTimer = 28;
      showEncounter('初雪微扬', '风雪渐密，林荫道落满新雪');
    },
    () => {
      state.canteenDiscountTimer = 95;
      showEncounter('至单暖冬', '餐厅各窗口开启限时七折', '7 折');
    },
    () => {
      state.cardBalance += 4.5;
      updateCardHUD();
      showEncounter('雪地柴犬', '路过的小柴在雪地刨出一枚纪念章', '+¥4.5');
    },
    () => {
      state.knowledgePoints += 12;
      updateCardHUD();
      showEncounter('馆内偶遇', '学长留下一张红黑树与指针速记卡', '学力 +12');
    },
    () => {
      state.petTreats += 1;
      updateCardHUD();
      showEncounter('冬日猫社', '动保社同学递来一小包冻干零食', '宠粮 +1');
    },
    () => {
      state.speedBuffTimer = 60;
      showEncounter('舍友顺路', '103 舍友递来一杯热美式，步履轻快');
    }
  ];
  const fn = events[Math.floor(Math.random() * events.length)];
  fn();
}

// ==================== LANDING SCREEN, SPOT SELECTION & CINEMATIC ORBITAL DROP ====================
const LANDING_SPOTS = [
  { key: 'auto', name: '智能匹配' },
  { key: 'dorm', name: '1号公寓 101寝室', pos: new THREE.Vector3(-32.5, 0.0, 98.8), yaw: 0.05, pitch: -0.08, isIndoor: true },
  { key: 'library', name: '山西大学图书馆广场', pos: new THREE.Vector3(132.5, 0.0, -126.0), yaw: -Math.PI / 2, pitch: -0.04, isIndoor: false },
  { key: 'playground', name: '综合运动操场', pos: new THREE.Vector3(98.5, 0.0, 24.5), yaw: -0.25, pitch: -0.04, isIndoor: false },
  { key: 'bridge', name: '听雪拱桥', pos: new THREE.Vector3(38.0, 1.46, -19.0), yaw: 0.0, pitch: -0.04, isIndoor: false },
  { key: 'canteen', name: '至单餐厅门前', pos: new THREE.Vector3(-3.2, 0.0, -2.0), yaw: Math.PI / 2, pitch: -0.04, isIndoor: false },
  { key: 'science', name: '理科楼前广场', pos: new THREE.Vector3(133.5, 0.0, -44.0), yaw: -Math.PI / 2, pitch: -0.04, isIndoor: false },
  { key: 'cscollege', name: '计算机学院', pos: new THREE.Vector3(163.5, 0.0, -160.5), yaw: 0.0, pitch: 0.11, isIndoor: false },
  { key: 'random', name: '随机地点' }
];

function resolveLandingSpot(key, mins) {
  const concrete = LANDING_SPOTS.filter((s) => s.pos);
  if (key === 'random') return concrete[Math.floor(Math.random() * concrete.length)];
  if (key === 'auto') {
    let k = 'dorm';
    if (mins >= 510 && mins < 705) k = 'science';
    else if (mins >= 705 && mins < 810) k = 'canteen';
    else if (mins >= 810 && mins < 990) k = 'library';
    else if (mins >= 990 && mins < 1140) k = 'playground';
    else if (mins >= 1140 && mins < 1320) k = 'bridge';
    return concrete.find((s) => s.key === k);
  }
  return concrete.find((s) => s.key === key) || concrete[0];
}

function formatClockHM(mins) {
  const m = Math.floor(mins) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
function realNowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}
function realNowMinutesExact() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

const elLandingSpotLabel = document.getElementById('landing-spot-label');
const elTimeSyncBtn = document.getElementById('btn-time-sync');
const elCosmicTime = document.getElementById('cosmic-time');
const elCosmicTelemetry = document.getElementById('cosmic-telemetry');
const elCosmicProgress = document.getElementById('cosmic-progress-bar');
const elCosmicReticle = document.getElementById('cosmic-reticle');
const elCosmicVignette = document.getElementById('cosmic-vignette');

function refreshLandingControls() {
  const spot = LANDING_SPOTS.find((s) => s.key === state.selectedSpotKey) || LANDING_SPOTS[0];
  if (elLandingSpotLabel) elLandingSpotLabel.textContent = `降落：${spot.name}`;
  if (elTimeSyncBtn) {
    elTimeSyncBtn.innerHTML = state.syncRealTime
      ? `现实同步 <span id="landing-live-clock">${formatClockHM(realNowMinutes())}</span>`
      : '早八模式 <span id="landing-live-clock">07:00</span>';
  }
}
function cycleSpot(dir) {
  const idx = LANDING_SPOTS.findIndex((s) => s.key === state.selectedSpotKey);
  state.selectedSpotKey = LANDING_SPOTS[(idx + dir + LANDING_SPOTS.length) % LANDING_SPOTS.length].key;
  sound.ensure();
  sound.playClick();
  refreshLandingControls();
}
document.getElementById('btn-spot-prev')?.addEventListener('click', () => cycleSpot(-1));
document.getElementById('btn-spot-next')?.addEventListener('click', () => cycleSpot(1));
elTimeSyncBtn?.addEventListener('click', () => {
  state.syncRealTime = !state.syncRealTime;
  sound.ensure();
  sound.playClick();
  refreshLandingControls();
});
refreshLandingControls();
const landingClockTimer = setInterval(() => {
  if (state.started || state.introPlaying) {
    clearInterval(landingClockTimer);
    return;
  }
  refreshLandingControls();
}, 30000);

// Touchdown aurora beam, shockwave rings & frost sparks (hidden when idle -> zero draw calls)
const touchdownFx = new THREE.Group();
touchdownFx.visible = false;
const tdBeamMat = new THREE.MeshBasicMaterial({
  color: 0x7dd3fc,
  transparent: true,
  opacity: 0,
  side: THREE.DoubleSide,
  depthWrite: false
});
const tdBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.35, 36, 16, 1, true), tdBeamMat);
tdBeam.position.y = 18;
touchdownFx.add(tdBeam);
const tdRings = [0, 1, 2].map((i) => {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.0, 48),
    new THREE.MeshBasicMaterial({
      color: i === 1 ? 0xffffff : 0xbae6fd,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.04 + i * 0.01;
  touchdownFx.add(m);
  return m;
});
const TD_SPARKS = 60;
const tdSparkVel = new Float32Array(TD_SPARKS * 3);
const tdSparkGeo = new THREE.BufferGeometry();
tdSparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TD_SPARKS * 3), 3));
for (let i = 0; i < TD_SPARKS; i++) {
  const a = Math.random() * Math.PI * 2;
  const sp = 1.5 + Math.random() * 3.6;
  tdSparkVel[i * 3] = Math.cos(a) * sp;
  tdSparkVel[i * 3 + 1] = 1.8 + Math.random() * 3.2;
  tdSparkVel[i * 3 + 2] = Math.sin(a) * sp;
}
const tdSparkMat = new THREE.PointsMaterial({
  color: 0xe0f2fe,
  size: 0.16,
  transparent: true,
  opacity: 0,
  depthWrite: false
});
const tdSparks = new THREE.Points(tdSparkGeo, tdSparkMat);
tdSparks.frustumCulled = false;
touchdownFx.add(tdSparks);
scene.add(touchdownFx);

function updateTouchdownFx(dt) {
  if (state.touchdownFxTimer <= 0) return;
  state.touchdownFxTimer -= dt;
  const u = Math.max(0, 2.4 - state.touchdownFxTimer);
  tdBeamMat.opacity = Math.max(0, 0.55 * (1 - u / 0.8));
  tdRings.forEach((ring, i) => {
    const q = Math.max(0, u - i * 0.25);
    const s = 1 + q * 6.5;
    ring.scale.set(s, s, 1);
    ring.material.opacity = Math.max(0, 0.9 * (1 - q / 1.6));
  });
  const pos = tdSparkGeo.attributes.position.array;
  for (let i = 0; i < TD_SPARKS; i++) {
    pos[i * 3] = tdSparkVel[i * 3] * u;
    pos[i * 3 + 1] = 0.1 + tdSparkVel[i * 3 + 1] * u - 2.2 * u * u;
    pos[i * 3 + 2] = tdSparkVel[i * 3 + 2] * u;
  }
  tdSparkGeo.attributes.position.needsUpdate = true;
  tdSparkMat.opacity = Math.max(0, 0.9 * (1 - u / 2.2));
  if (state.touchdownFxTimer <= 0) {
    touchdownFx.visible = false;
    tdBeamMat.opacity = 0;
  }
}

document.getElementById('btn-become-cs')?.addEventListener('click', () => {
  if (state.introPlaying || state.started) return;
  sound.ensure();
  sound.playCosmicDrop();

  state.gameMinutes = state.syncRealTime ? realNowMinutes() : 420;
  const spot = resolveLandingSpot(state.selectedSpotKey, state.gameMinutes);
  state.activeLandingSpot = spot;
  player.pos.copy(spot.pos);
  player.yaw = spot.yaw;
  player.pitch = spot.pitch;
  player.avatarYaw = Math.atan2(-Math.sin(spot.yaw), -Math.cos(spot.yaw));
  if (!spot.isIndoor) ensureDormExitUnlocked();

  touchdownFx.position.set(spot.pos.x, spot.pos.y + 0.06, spot.pos.z);
  touchdownFx.visible = true;
  tdBeamMat.opacity = 0;
  tdRings.forEach((r) => (r.material.opacity = 0));
  tdSparkMat.opacity = 0;
  state.touchdownFxTimer = 0;
  state.introZoneInit = false;

  updateDayNightLighting(state.gameMinutes, 0.016);
  state.introSkyColor = scene.background.clone();
  state.introFogColor = scene.fog.color.clone();

  if (elCosmicTime) elCosmicTime.textContent = formatClockHM(state.gameMinutes);
  elCosmicSub.textContent = `正在锁定山西大学 · ${spot.name}`;

  state.introPlaying = true;
  state.introTimer = 0;
  world.refs.spaceStage.stage.visible = true;
  world.refs.portalGroup.visible = false;

  elTitleScreen.classList.add('fade-out');
  elCosmicOverlay.classList.remove('hidden');
  setTimeout(() => elTitleScreen.classList.add('hidden'), 650);
});

const _introDir = new THREE.Vector3();
const _introCam = new THREE.Vector3();
const _introLook = new THREE.Vector3();
const _spaceBg = new THREE.Color(0x030712);

function updateCosmicIntro(dt) {
  state.introTimer += dt;
  const t = state.introTimer;
  const sp = world.refs.spaceStage;
  const spot = state.activeLandingSpot;
  const stageCenter = sp.stage.position;
  const smooth = (p) => p * p * (3 - 2 * p);
  const TOTAL = 4.5;

  if (elCosmicProgress) elCosmicProgress.style.width = `${Math.min(100, (t / TOTAL) * 100)}%`;

  if (t < 2.65) {
    scene.background.copy(_spaceBg);
    scene.fog.density = 0;
    sp.earthMesh.rotation.y += dt * 0.05;
    sp.orbitRingA.rotation.z += dt * 0.35;
    sp.orbitRingB.rotation.z -= dt * 0.22;
    sp.beacon.scale.setScalar(1 + Math.sin(t * 9) * 0.18);

    let r;
    let ang;
    let fov;
    if (t < 1.45) {
      const p = t / 1.45;
      const e = smooth(p);
      r = THREE.MathUtils.lerp(64, 44, e);
      ang = THREE.MathUtils.lerp(1.0, 0.3, e);
      fov = THREE.MathUtils.lerp(56, 46, e);
      sp.warpStreakMat.opacity = 0.12;
      sp.cloudVeilMat.opacity = 0;
      elCosmicTelemetry.textContent = `37.80°N · 112.59°E · ALT ${Math.round(THREE.MathUtils.lerp(420, 180, e))} KM · ORBIT LOCK`;
      if (elCosmicVignette) elCosmicVignette.style.opacity = '0.35';
    } else {
      const p = (t - 1.45) / 1.2;
      const e = p * p;
      r = THREE.MathUtils.lerp(44, 26.2, e);
      ang = THREE.MathUtils.lerp(0.3, 0, e);
      fov = THREE.MathUtils.lerp(46, 92, e);
      sp.warpStreakMat.opacity = THREE.MathUtils.lerp(0.12, 0.85, e);
      sp.cloudVeilMat.opacity = 0.85 * smooth(THREE.MathUtils.clamp((p - 0.35) / 0.45, 0, 1));
      elCosmicTelemetry.textContent = `ALT ${Math.round(THREE.MathUtils.lerp(180, 12, e))} KM · MACH ${(THREE.MathUtils.lerp(2.1, 6.4, e)).toFixed(1)} · RE-ENTRY`;
      if (elCosmicVignette) elCosmicVignette.style.opacity = String(THREE.MathUtils.lerp(0.35, 1, e));
    }
    _introDir.copy(sp.beaconDir).applyAxisAngle(THREE.Object3D.DEFAULT_UP, ang);
    _introCam.copy(stageCenter).addScaledVector(_introDir, r);
    const shake = t > 1.45 ? 0.05 * ((t - 1.45) / 1.2) : 0;
    _introCam.x += (Math.random() - 0.5) * shake;
    _introCam.y += (Math.random() - 0.5) * shake;
    camera.position.copy(_introCam);
    _introLook.copy(stageCenter).addScaledVector(sp.beaconDir, 24);
    camera.lookAt(_introLook);
    camera.fov = fov;
    camera.updateProjectionMatrix();

    elCosmicFlash.style.opacity = t > 2.55 ? '0.95' : '0';
  } else if (t < 3.85) {
    if (!state.introZoneInit) {
      state.introZoneInit = true;
      sp.stage.visible = false;
      sp.warpStreakMat.opacity = 0.12;
      sp.cloudVeilMat.opacity = 0;
      world.updateZoneVisibility(player.pos);
      if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
    }
    const p = (t - 2.65) / 1.2;
    const e = 1 - Math.pow(1 - p, 3);
    scene.background.copy(_spaceBg).lerp(state.introSkyColor, THREE.MathUtils.clamp(p * 2.2, 0, 1));
    scene.fog.color.copy(state.introFogColor);
    scene.fog.density = THREE.MathUtils.lerp(0.001, 0.0042, e);

    const eyeY = spot.pos.y + player.eyeHeight;
    camera.position.set(
      THREE.MathUtils.lerp(spot.pos.x + 28, spot.pos.x, e),
      THREE.MathUtils.lerp(spot.pos.y + 115, eyeY, e),
      THREE.MathUtils.lerp(spot.pos.z + 32, spot.pos.z, e)
    );
    const fwdX = -Math.sin(spot.yaw) * Math.cos(spot.pitch);
    const fwdY = Math.sin(spot.pitch);
    const fwdZ = -Math.cos(spot.yaw) * Math.cos(spot.pitch);
    _introLook.set(
      THREE.MathUtils.lerp(spot.pos.x, spot.pos.x + fwdX, e),
      THREE.MathUtils.lerp(spot.pos.y + 1, eyeY + fwdY, e),
      THREE.MathUtils.lerp(spot.pos.z, spot.pos.z + fwdZ, e)
    );
    camera.lookAt(_introLook);
    camera.fov = THREE.MathUtils.lerp(92, 68, e);
    camera.updateProjectionMatrix();

    tdBeamMat.opacity = 0.55 * smooth(THREE.MathUtils.clamp(p * 1.6, 0, 1));
    elCosmicTelemetry.textContent = `ALT ${Math.max(0, 12 - 12 * e).toFixed(1)} KM · TOUCHDOWN LOCK`;
    elCosmicSub.textContent = `锁定降落点 · ${spot.name}`;
    if (elCosmicReticle) {
      elCosmicReticle.style.opacity = String(0.85 * (1 - p));
      elCosmicReticle.style.transform = `scale(${1 + p * 1.6})`;
    }
    if (elCosmicVignette) elCosmicVignette.style.opacity = String(1 - p);
    if (t < 2.95) elCosmicFlash.style.opacity = '0.95';
    else if (t > 3.72) elCosmicFlash.style.opacity = '0.9';
    else elCosmicFlash.style.opacity = '0';
  } else {
    const q = THREE.MathUtils.clamp((t - 3.85) / 0.65, 0, 1);
    if (!state.touchdownFired) {
      state.touchdownFired = true;
      state.touchdownFxTimer = 2.4;
    }
    scene.background.copy(state.introSkyColor);
    scene.fog.color.copy(state.introFogColor);
    scene.fog.density = 0.0042;
    camera.fov = 68;
    camera.updateProjectionMatrix();
    if (elCosmicReticle) elCosmicReticle.style.opacity = '0';
    if (elCosmicVignette) elCosmicVignette.style.opacity = '0';
    elCosmicFlash.style.opacity = q < 0.2 ? '0.6' : '0';
    elCosmicTelemetry.textContent = 'TOUCHDOWN CONFIRMED';

    const bob = -0.16 * Math.pow(1 - q, 2);
    camera.position.set(player.pos.x, player.pos.y + player.eyeHeight + bob, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');

    if (t >= TOTAL) {
      state.introPlaying = false;
      state.started = true;
      state.touchdownFired = false;
      elCosmicFlash.style.opacity = '0';
      if (elCosmicReticle) elCosmicReticle.style.transform = '';
      elCosmicOverlay.classList.add('hidden');
      elHud.classList.remove('hidden');
      world.updateZoneVisibility(player.pos);
      if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
      updateQuestUI();
      updateCardHUD();
      syncSettingsUI();
      startOnboarding(false);
      setTimeout(() => {
        document.getElementById('bottom-key-hint')?.classList.add('faded-hint');
      }, 8500);
    }
  }
}

// ==================== HUD MODALS, SETTINGS, ONBOARDING & TIME SYNC ====================
const ONBOARDING_STORAGE_KEY = 'sxu_winter_onboarding_done';
const ONBOARDING_STEPS = [
  {
    title: '移动与视角',
    body: 'WASD 移动，拖动鼠标环顾四周，按 C 切换人称视角。'
  },
  {
    title: '校园互动',
    body: '靠近门、衣橱、咖啡店、书架或载具时，按 E 互动。'
  },
  {
    title: '课程与自由时间',
    body: '时间与现实同步；在右上角「设置」中可打开课表或切换时段。'
  },
  {
    title: '随时调整',
    body: '校园卡、衣橱、画质、视角与运动场入口都收在右上角「设置」中。'
  }
];
let onboardingIdx = 0;

function renderOnboardingStep() {
  const step = ONBOARDING_STEPS[onboardingIdx];
  if (!step || !elOnboardingCard) return;
  if (elOnboardingBadge) elOnboardingBadge.textContent = `${onboardingIdx + 1} / ${ONBOARDING_STEPS.length}`;
  if (elOnboardingTitle) elOnboardingTitle.textContent = step.title;
  if (elOnboardingBody) elOnboardingBody.textContent = step.body;
  if (elBtnOnboardingNext) {
    elBtnOnboardingNext.textContent =
      onboardingIdx >= ONBOARDING_STEPS.length - 1 ? '开始探索' : '下一步';
  }
}

function startOnboarding(force = false) {
  if (!elOnboardingCard) return;
  if (!force) {
    try {
      if (localStorage.getItem(ONBOARDING_STORAGE_KEY) === '1') return;
    } catch (_) {}
  }
  onboardingIdx = 0;
  renderOnboardingStep();
  elOnboardingCard.classList.remove('hidden');
}

function dismissOnboarding() {
  if (!elOnboardingCard) return;
  elOnboardingCard.classList.add('hidden');
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
  } catch (_) {}
}

elBtnOnboardingNext?.addEventListener('click', () => {
  sound.playClick();
  if (onboardingIdx < ONBOARDING_STEPS.length - 1) {
    onboardingIdx++;
    renderOnboardingStep();
  } else {
    dismissOnboarding();
  }
});

elBtnOnboardingSkip?.addEventListener('click', () => {
  sound.playClick();
  dismissOnboarding();
});

function syncSettingsUI() {
  document.querySelectorAll('#settings-thermal-group .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.thermal) === thermalProfileIdx);
  });
  document.querySelectorAll('#settings-view-group .seg-btn').forEach((btn) => {
    const isThird = btn.dataset.view === 'third';
    btn.classList.toggle('active', isThird === state.thirdPerson);
  });
  document.querySelectorAll('#settings-timesync-group .seg-btn').forEach((btn) => {
    const isReal = btn.dataset.timesync === 'real';
    btn.classList.toggle('active', isReal === state.syncRealTime);
  });
  document.querySelectorAll('#settings-touch-group .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.touch === mobileInput.state.mode);
  });
  if (elSettingsTimeStatus) {
    elSettingsTimeStatus.textContent = `${state.syncRealTime ? '现实同步' : '自由时段'} · ${formatClockHM(state.gameMinutes)}`;
  }
  updateCardHUD();
}

function openSettingsModal() {
  if (!state.started || !elSettingsModal) return;
  resetAllInputState();
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  syncSettingsUI();
  elSettingsModal.classList.remove('hidden');
  sound.playClick();
}

function closeSettingsModal() {
  state.pausedModal = false;
  elSettingsModal?.classList.add('hidden');
}

elBtnOpenSettings?.addEventListener('click', openSettingsModal);
document.getElementById('btn-close-settings')?.addEventListener('click', closeSettingsModal);

document.querySelectorAll('#settings-thermal-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.thermal);
    if (Number.isFinite(idx)) {
      applyThermalProfile(idx, false);
      syncSettingsUI();
    }
  });
});

document.querySelectorAll('#settings-view-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const wantThird = btn.dataset.view === 'third';
    if (wantThird !== state.thirdPerson) {
      toggleCameraMode();
    }
    syncSettingsUI();
  });
});

document.querySelectorAll('#settings-touch-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const nextMode = btn.dataset.touch || 'auto';
    mobileInput.setMode(nextMode);
    syncSettingsUI();
    showToast(`触屏操控：${btn.textContent}`, 'info');
  });
});

document.querySelectorAll('#settings-timesync-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const wantReal = btn.dataset.timesync === 'real';
    state.syncRealTime = wantReal;
    if (wantReal) {
      state.gameMinutes = realNowMinutesExact();
      updateDayNightLighting(state.gameMinutes, 0.25);
      updateQuestUI();
      showToast(`已恢复现实时间同步（${formatClockHM(state.gameMinutes)}）`, 'success');
    } else {
      showToast('已切换为自由时段模式', 'info');
    }
    syncSettingsUI();
  });
});

document.querySelectorAll('#settings-touch-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const nextMode = btn.dataset.touch || 'auto';
    mobileInput.setMode(nextMode);
    syncSettingsUI();
    showToast(`触屏操控：${btn.textContent}`, 'info');
  });
});

function enterQuickSportsMode() {
  if (!state.started) return;
  if (state.pausedModal) {
    closeSettingsModal();
    closeTimetableModal();
    closeNotesModal();
    closeKioskModal();
    closeFaceVendingModal();
    closeWardrobeModal();
    closeBookshelfModal();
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
  world.updateZoneVisibility(player.pos);
  if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
  updateQuestUI();
}

document.getElementById('btn-settings-schedule')?.addEventListener('click', () => {
  closeSettingsModal();
  openTimetableModal();
});
document.getElementById('btn-settings-wardrobe')?.addEventListener('click', () => {
  closeSettingsModal();
  openWardrobeModal();
});
document.getElementById('btn-settings-sports')?.addEventListener('click', enterQuickSportsMode);
document.getElementById('btn-settings-notes')?.addEventListener('click', () => {
  closeSettingsModal();
  openNotesModal();
});
document.getElementById('btn-settings-replay-guide')?.addEventListener('click', () => {
  closeSettingsModal();
  startOnboarding(true);
});

function ensureDormExitUnlocked() {
  state.dormDoorOpen = true;
  state.lockedDoor = true;
  state.swipedGate = true;
  state.pushedMainDoor = true;
  world.refs.dormDoorCollider.enabled = false;
  world.refs.gateCollider.enabled = false;
  world.refs.mainDoorCollider.enabled = false;
  world.refs.gateLedMat.color.setHex(0x22c55e);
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
elBtnViewSchedule?.addEventListener('click', openTimetableModal);

document.getElementById('btn-sync-realtime-now')?.addEventListener('click', () => {
  state.syncRealTime = true;
  state.gameMinutes = realNowMinutesExact();
  closeTimetableModal();
  sound.playBell();
  updateDayNightLighting(state.gameMinutes, 0.25);
  updateQuestUI();
  syncSettingsUI();
  showToast(`已同步现实时间：${formatClockHM(state.gameMinutes)}`, 'success');
});

// Time-Jump buttons inside Timetable Modal
document.querySelectorAll('.time-jump-btn[data-jump]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetMin = parseFloat(btn.dataset.jump);
    if (!Number.isFinite(targetMin)) return;
    state.syncRealTime = false;
    state.gameMinutes = targetMin;
    state.checkedSchedule = true;
    closeTimetableModal();
    sound.playBell();
    updateDayNightLighting(state.gameMinutes, 0.25);
    updateQuestUI();
    syncSettingsUI();
    showToast(`时间已切换至 ${classroomSystem.formatClock(targetMin)}`, 'success');
  });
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
document.getElementById('btn-close-notes')?.addEventListener('click', closeNotesModal);
document.getElementById('btn-done-notes')?.addEventListener('click', closeNotesModal);

function performQuickWash() {
  if (state.washedUp) {
    showToast('已经洗漱过了', 'info');
    return;
  }
  state.washedUp = true;
  sound.playWash();
  updateQuestUI();
  showToast('洗漱完成', 'success');
}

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
    showToast('就座听课中，站起后可切换视角', 'info');
    return;
  }
  state.thirdPerson = !state.thirdPerson;
  playerAvatar.visible = state.thirdPerson;
  syncSettingsUI();
}

function standUpFromSeat() {
  if (!state.isSeated) return;
  state.isSeated = false;
  world.refs.classroomDeskKit.visible = false;
  elBtnStandUp.classList.add('hidden');
  if (state.activeSeat) {
    if (state.activeSeat.isLibrarySeat) {
      player.pos.set(state.activeSeat.seatPos.x, state.activeSeat.seatPos.y, state.activeSeat.seatPos.z + 0.58);
    } else {
      player.pos.set(state.activeSeat.seatPos.x, 16.0, state.activeSeat.seatPos.z - 0.46);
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
      showToast('已快进至黑板推导阶段', 'info');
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
    <div>身份：<strong>山西大学 CS · 1号</strong></div>
    <div>时刻：<strong>${classroomSystem.formatClock(state.gameMinutes)}</strong></div>
    <div>学力：<strong>${state.knowledgePoints}（入馆 ${state.libraryVisits} 次）</strong></div>
    <div>出勤：<strong>答到 ${state.rollCallsAnswered} 次</strong></div>
    <div>运动：<strong>篮球 ${spStats.bballScore} · 乒乓 ${spStats.ppWins} · 羽球 ${spStats.bmWins}</strong></div>
    <div>交流：<strong>互动 ${state.greetedCount} 次 · 投喂 ${state.petsFed} 次</strong></div>
    <div>踏雪：<strong>雪球 ${state.snowballsThrown} 次 · 偶遇 ${state.eventsTriggered} 次</strong></div>
    <div>校园卡：<strong>¥${state.cardBalance.toFixed(2)}（餐饮 ${state.mealsPaid} 次）</strong></div>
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
      showToast('已收好笔记本电脑', 'success');
      break;

    case 'books':
      if (state.packedBooks) return;
      state.packedBooks = true;
      world.refs.booksGroup.visible = false;
      sound.playBookPack();
      updateQuestUI();
      showToast('已带上专业课教材', 'success');
      break;

    case 'thermosCup':
      if (state.packedThermos) return;
      state.packedThermos = true;
      if (world.refs.dormThermos) world.refs.dormThermos.visible = false;
      sound.playBookPack();
      showToast('已带上随行保温杯', 'success');
      break;

    case 'waterDispenser': {
      const loc = target.locationName || '直饮水站';
      if (state.packedThermos) {
        const teaChoices = ['温开水', '红枣热茶', '茉莉热茶'];
        const chosenDrink = teaChoices[(state.mealsPaid + state.knowledgePoints) % teaChoices.length];
        state.thermosWaterType = chosenDrink;
        state.hasLuckinCup = false;
        state.heldBookSpec = null;
        reattachPlayerHandProps();
        state.speedBuffTimer = 95;
        state.knowledgePoints += 3;
        sound.playWash();
        updateCardHUD();
        showToast(`已在${loc}接满${chosenDrink}`, 'success');
      } else {
        state.speedBuffTimer = 35;
        sound.playWash();
        showToast(`已在${loc}饮水`, 'info');
      }
      break;
    }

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
        showToast('门禁已通过，欢迎进入图书馆', 'success');
      } else {
        showToast('门禁已开启', 'info');
      }
      break;

    case 'libraryExhibition':
      state.knowledgePoints += 8;
      state.libraryVisits++;
      sound.playBell();
      updateCardHUD();
      showToast('驻足参观馆藏善本特展 · 学力 +8', 'success');
      break;

    case 'libraryBookshelf':
      openBookshelfModal(target.shelfTitle || '书架');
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
          s.mesh.material.color.setHex(s.seatNo === chosen.seatNo ? 0xe5a95c : 0x3a5a54);
        });
        showToast(`已预约 ${fNum}F · ${chosen.seatNo} 号阅览座`, 'success');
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
      world.refs.classroomDeskKit.rotation.y = 0;
      world.refs.deskLaptop.visible = true;
      world.refs.deskBook.visible = true;
      world.refs.classroomDeskKit.visible = true;
      playerAvatar.visible = false;
      player.pos.copy(lSeat.seatPos);
      player.yaw = lSeat.lookYaw ?? 0;
      player.pitch = -0.08;
      elBtnStandUp.classList.remove('hidden');
      sound.playClick();
      showToast(`已在图书馆 ${lSeat.floorNum}F · ${lSeat.seatNo} 号座入座`, 'success');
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
        sound.playDoorOpen();
        updateQuestUI();
        showToast('已走出宿舍楼', 'success');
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
      const discTxt = discount < 1 ? '（七折）' : '';
      showToast(`已选餐：${win.dish} ¥${effPrice.toFixed(1)}${discTxt}，请前往刷卡机结算`, 'info');
      break;
    }

    case 'canteenPOS': {
      if (!state.pendingMeal) {
        sound.playCardBeep(false);
        showToast('请先在窗口选餐再刷卡结算', 'warn');
        return;
      }
      const meal = state.pendingMeal;
      const cost = meal.effectivePrice ?? meal.price;
      if (state.cardBalance < cost) {
        sound.playCardBeep(false);
        showToast('校园卡余额不足', 'warn');
        return;
      }
      state.cardBalance -= cost;
      state.pendingMeal = null;
      state.mealsPaid++;
      sound.playCardBeep(true);
      updateCardHUD();
      updateQuestUI();
      showToast(`已支付 ¥${cost.toFixed(1)} · ${meal.dish}`, 'success');
      break;
    }

    case 'trackCheckin':
      state.cardBalance += 1.0;
      sound.playCardBeep(true);
      updateCardHUD();
      showToast('田径场打卡完成 · +¥1.0', 'success');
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
      showToast('抽射攻门', 'info');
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
      campusActivities.openOpticsLab();
      break;

    case 'labRobot':
      campusActivities.openPidLab();
      break;

    case 'iceFishing':
      campusActivities.enterFishing(state.gameMinutes);
      break;

    case 'aquarium':
      campusActivities.feedAquarium();
      break;

    case 'dormCorkboard':
      campusActivities.openCorkboardModal();
      break;

    case 'snowmanSpot':
      campusActivities.advanceSnowman();
      break;

    case 'labAI':
      state.knowledgePoints += 4;
      updateCardHUD();
      sound.playClick();
      showToast('401 算力集群巡检 · 学力 +4', 'info');
      break;

    case 'construction':
      sound.playCardBeep(false);
      showToast('前方管网维护，请左转前往理科楼', 'warn');
      break;

    case 'csCollege': {
      sound.playClick();
      const hr = Math.floor(state.gameMinutes / 60) % 24;
      const line = hr >= 18 || hr < 6
        ? '夜色里的学院楼灯火通明，实验室里还有同学在调试代码'
        : '学院大厅里展示着历届程序设计竞赛的奖杯';
      showEncounter('计算机与信息技术学院', line);
      break;
    }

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

    case 'classroomDoor': {
      const door = target.doorData;
      if (!door) break;
      // Refuse to close a door on top of the player, otherwise the re-enabled collider can trap them.
      if (door.isOpen && door.collider) {
        const r = player.radius + 0.06;
        const c = door.collider;
        if (
          player.pos.x + r > c.minX && player.pos.x - r < c.maxX &&
          player.pos.z + r > c.minZ && player.pos.z - r < c.maxZ &&
          player.pos.y + 1.65 > c.minY && player.pos.y + 0.15 < c.maxY
        ) {
          showToast('🚪 你正站在门框中间，先挪一步再关门吧~', 'warn');
          break;
        }
      }
      door.isOpen = !door.isOpen;
      door.collider.enabled = !door.isOpen;
      sound.playDoorOpen();

      const curSlot = classroomSystem.getSlotForTime(state.gameMinutes);
      const inActiveClass = curSlot.isClass && curSlot.roomId === door.roomId;
      if (door.kind === 'back' && door.isOpen && inActiveClass) {
        npcManager.triggerClassroomReaction(door.roomId, 'backdoor');
        showLectureSubtitle(
          curSlot.teacher || '👨‍🏫 授课教师',
          '👀 “后门谁推开了？迟到了想从后门悄悄溜进后排？我都看见了啊，快找位置坐下！”',
          true
        );
        showToast('👀【环境反馈】你推开了关闭的教室后门，讲台老师和后排同学纷纷回头看你！', 'warn');
      } else if (door.kind === 'front' && !door.isOpen && inActiveClass) {
        showLectureSubtitle(
          curSlot.teacher || '👨‍🏫 授课教师',
          '🚪 “前门别关上哈，一般前门保持常开通风，也方便同学进出！”',
          false
        );
        showToast(`🚪 你关上了 ${door.roomId} 前门，老师提醒前门一般保持开启通风~`, 'info');
      } else {
        showToast(
          `🚪 已${door.isOpen ? '推开' : '关上'}【${door.roomId}教室 · ${door.kind === 'front' ? '前门' : '后门'}】`,
          'info'
        );
      }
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

      if (state.packedLaptop || state.packedBooks || state.heldBookSpec) {
        if (seat.deskPos) {
          world.refs.classroomDeskKit.position.copy(seat.deskPos);
        } else {
          world.refs.classroomDeskKit.position.set(seat.seatPos.x, 16.765, seat.seatPos.z + 0.58);
        }
        world.refs.classroomDeskKit.rotation.y = Math.PI;
        world.refs.deskLaptop.visible = state.packedLaptop;
        world.refs.deskBook.visible = Boolean(state.packedBooks || state.heldBookSpec);
        world.refs.classroomDeskKit.visible = true;
      }

      playerAvatar.visible = false;
      player.pos.copy(seat.seatPos);
      player.yaw = seat.lookYaw ?? Math.PI; // Facing South (+Z) toward Center Projector & Flanking Left/Right Chalkboards!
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

  if (e.code === 'Escape') {
    if (state.pausedModal) {
      closeSettingsModal();
      closeTimetableModal();
      closeNotesModal();
      closeKioskModal();
      closeFaceVendingModal();
      closeWardrobeModal();
      closeBookshelfModal();
      closeElevatorModal();
      closeLuckinModal();
      closePrinterModal();
      campusActivities.closeAll();
      return;
    }
    if (elOnboardingCard && !elOnboardingCard.classList.contains('hidden')) {
      dismissOnboarding();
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

  if (e.code === 'KeyH') {
    triggerClassroomQuestion();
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

resetAllInputState = () => {
  Object.keys(keys).forEach((k) => {
    keys[k] = false;
  });
  isDragging = false;
  dragMoved = false;
  mobileInput.resetAllInputs();
};
window.addEventListener('blur', resetAllInputState);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetAllInputState();
});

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
    if (item.id === 'thermosCup' && state.packedThermos) continue;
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
        labelText = state.lockedDoor ? '寝室门已锁' : '锁上寝室门';
      } else {
        labelText = state.dormDoorOpen ? '走出寝室' : '打开寝室门';
      }
    } else if (target.id === 'gateReader') {
      labelText = state.swipedGate ? '推门出楼' : '通过门禁';
    } else if (target.id === 'canteenPOS' && state.pendingMeal) {
      labelText = `刷卡支付 ${state.pendingMeal.dish} · ¥${state.pendingMeal.effectivePrice.toFixed(1)}`;
    } else if (target.id === 'campusCat' && state.petTreats > 0 && !target.catData.following) {
      labelText = `喂食 ${target.catData.name}`;
    } else if (target.id === 'dormBed') {
      labelText = state.gameMinutes >= 1110 ? '入睡并结算今日' : '小憩 (+25分钟)';
    } else if (target.id === 'classroomDoor' && target.doorData) {
      const dd = target.doorData;
      const dTitle = dd.kind === 'front' ? '前门' : '后门';
      labelText = dd.isOpen ? `关上${dTitle}` : `推开${dTitle}`;
    } else if (target.id === 'waterDispenser') {
      labelText = state.packedThermos ? '接温水' : '饮水';
    }

    activeHoverTarget = target;
    elInteractPrompt.innerHTML = `<kbd>E</kbd> ${labelText}`;
    elInteractPrompt.classList.remove('hidden');
  } else {
    activeHoverTarget = null;
    elInteractPrompt.classList.add('hidden');
  }
}

// ==================== MOVEMENT (NATURAL HUMAN STRIDE + RIDEABLE SCOOTER!) ====================
function pointCollidesAt(nx, ny, nz, r) {
  for (const c of world.colliders) {
    if (!c.enabled) continue;
    if (ny + 1.65 < c.minY || ny + 0.15 > c.maxY) continue;
    if (nx + r > c.minX && nx - r < c.maxX && nz + r > c.minZ && nz - r < c.maxZ) {
      return true;
    }
  }
  return false;
}

function collidesAt(nx, ny, nz) {
  const sc = state.ridingScooter;
  if (!sc) return pointCollidesAt(nx, ny, nz, player.radius);

  // Vehicles are much longer than they are wide: probe nose, centre and tail so the
  // 3D body cannot poke through walls/railings while riding alongside them.
  const scale = sc.scale || 1;
  const halfLen = Math.max(0.3, ((sc.hitBox?.[0] || 1.4) * scale) * 0.5 - 0.24);
  const radius = Math.max(0.28, (sc.hitBox?.[2] || 0.68) * scale * 0.5);
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  return (
    pointCollidesAt(nx - fx * halfLen, ny, nz - fz * halfLen, radius) ||
    pointCollidesAt(nx, ny, nz, radius) ||
    pointCollidesAt(nx + fx * halfLen, ny, nz + fz * halfLen, radius)
  );
}

// Segment-vs-AABB slab test; returns the nearest entry t in [0, 1] (Infinity if no hit).
function segmentAabbHit(ox, oy, oz, dx, dy, dz, minX, maxX, minY, maxY, minZ, maxZ) {
  let tMin = 0;
  let tMax = 1;
  const slabs = [
    [ox, dx, minX, maxX],
    [oy, dy, minY, maxY],
    [oz, dz, minZ, maxZ]
  ];
  for (let i = 0; i < 3; i++) {
    const o = slabs[i][0];
    const d = slabs[i][1];
    const lo = slabs[i][2];
    const hi = slabs[i][3];
    if (Math.abs(d) < 1e-8) {
      if (o < lo || o > hi) return Infinity;
      continue;
    }
    let t1 = (lo - o) / d;
    let t2 = (hi - o) / d;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return Infinity;
  }
  return tMin;
}

function resolveThirdPersonCamera(lookX, lookY, lookZ, desiredX, desiredY, desiredZ) {
  const dx = desiredX - lookX;
  const dy = desiredY - lookY;
  const dz = desiredZ - lookZ;
  const dist = Math.max(0.001, Math.hypot(dx, dy, dz));
  const margin = 0.22;
  let nearestT = Infinity;

  for (const c of world.colliders) {
    if (!c.enabled) continue;
    // Only tall geometry (walls, doors, shelves, trunks, rails) should pull the camera in.
    if (c.maxY < lookY - 0.2) continue;
    const t = segmentAabbHit(
      lookX, lookY, lookZ,
      dx, dy, dz,
      c.minX - margin, c.maxX + margin,
      c.minY - margin, c.maxY + margin,
      c.minZ - margin, c.maxZ + margin
    );
    if (t < nearestT) nearestT = t;
  }

  const safeDist = Number.isFinite(nearestT)
    ? Math.max(0.3, nearestT * dist - 0.16)
    : dist;
  // Hide the avatar when the camera is forced inside it by a wall behind the player.
  playerAvatar.visible = safeDist > 0.65;
  let camX = lookX + (dx / dist) * safeDist;
  let camY = lookY + (dy / dist) * safeDist;
  let camZ = lookZ + (dz / dist) * safeDist;

  // Never let the follow camera sink through a floor/slab or rise through an indoor ceiling.
  const floorY = world.resolveFloorY(camX, camZ, player.pos.y);
  if (Number.isFinite(floorY)) camY = Math.max(camY, floorY + 0.3);
  const roofY = world.getIndoorRoofY(camX, camZ);
  if (roofY > 0) {
    const ceilingY = Math.min(roofY - 0.22, player.pos.y + 3.4);
    camY = Math.min(camY, ceilingY);
  }

  camera.position.set(camX, camY, camZ);
  camera.lookAt(lookX, lookY, lookZ);
}

function resolvePlayerPenetration() {
  if (!collidesAt(player.pos.x, player.pos.y, player.pos.z)) return;
  // Rotating a long vehicle in place (or an unlucky teleport) can leave the body
  // intersecting geometry. Nudge out to the nearest collision-free spot instead of
  // letting the mesh stay embedded in a wall and locking movement.
  for (const dist of [0.08, 0.16, 0.24, 0.32, 0.46]) {
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      const nx = player.pos.x + Math.cos(ang) * dist;
      const nz = player.pos.z + Math.sin(ang) * dist;
      if (collidesAt(nx, player.pos.y, nz)) continue;
      const floorY = world.resolveFloorY(nx, nz, player.pos.y);
      if (Number.isFinite(floorY) && Math.abs(floorY - player.pos.y) > 0.5) continue;
      player.pos.x = nx;
      player.pos.z = nz;
      return;
    }
  }
}

function updatePlayerMovement(dt) {
  if (state.isSeated) {
    const eyeY = player.pos.y + 1.26;
    camera.position.set(player.pos.x + 0.08, eyeY, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    return;
  }

  resolvePlayerPenetration();

  if (state.speedBuffTimer > 0) state.speedBuffTimer -= dt;

  let moveForward = 0;
  let moveRight = 0;
  if (keys['KeyW'] || keys['ArrowUp']) moveForward += 1;
  if (keys['KeyS'] || keys['ArrowDown']) moveForward -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) moveRight += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) moveRight -= 1;

  if (mobileInput.state.moveX !== 0 || mobileInput.state.moveY !== 0) {
    moveForward += mobileInput.state.moveY;
    moveRight += mobileInput.state.moveX;
  }

  const lookDelta = mobileInput.consumeLookDelta();
  if (lookDelta.dx !== 0 || lookDelta.dy !== 0) {
    player.yaw -= lookDelta.dx;
    player.pitch = THREE.MathUtils.clamp(player.pitch - lookDelta.dy, -1.35, 1.35);
  }

  const isRunning = keys['ShiftLeft'] || keys['ShiftRight'] || mobileInput.state.sprint;
  const buffMul = state.speedBuffTimer > 0 ? 1.16 : 1.0;

  // Calibrated natural human speeds (3.25 m/s brisk walk, 5.45 m/s run) + vehicle-specific riding speeds!
  let speed;
  const activeVehicle = state.ridingScooter;
  if (activeVehicle) {
    speed = isRunning ? (activeVehicle.speedBoost || 13.8) : (activeVehicle.speedNormal || 10.5);
  } else {
    speed = (isRunning ? 5.45 : 3.25) * buffMul;
  }

  const isMovingInput = moveForward !== 0 || moveRight !== 0;

  if (isMovingInput) {
    const len = Math.hypot(moveForward, moveRight);
    moveForward /= len;
    moveRight /= len;

    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw);
    const rz = -Math.sin(player.yaw);

    const vx = (fx * moveForward + rx * moveRight) * speed * dt;
    const vz = (fz * moveForward + rz * moveRight) * speed * dt;

    // Sub-step the move: a 14.6 m/s scooter on a long frame would otherwise tunnel
    // straight through thin glass/rail colliders (0.1 m) in a single 0.08 s tick.
    const moveDist = Math.hypot(vx, vz);
    const subSteps = Math.max(1, Math.ceil(moveDist / 0.16));
    const stepX = vx / subSteps;
    const stepZ = vz / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const tryX = player.pos.x + stepX;
      if (!collidesAt(tryX, player.pos.y, player.pos.z)) {
        player.pos.x = tryX;
      }
      const tryZ = player.pos.z + stepZ;
      if (!collidesAt(player.pos.x, player.pos.y, tryZ)) {
        player.pos.z = tryZ;
      }
    }

  const targetY = world.resolveFloorY(player.pos.x, player.pos.z, player.pos.y);
  if (player.velY !== 0 || player.pos.y > targetY + 0.03) {
    player.velY -= 12.5 * dt;
    player.pos.y += player.velY * dt;
    if (player.pos.y <= targetY) {
      player.pos.y = targetY;
      player.velY = 0;
    }
  } else {
    player.pos.y = THREE.MathUtils.lerp(player.pos.y, targetY, Math.min(1, dt * 22));
  }

    // Environmental feedback & auto-dismount if riding any vehicle inside an indoor hall!
    if (state.ridingScooter) {
      const enteredBuilding =
        (player.pos.x >= 143.0 && player.pos.z >= -82.4 && player.pos.z <= -39.0) ||
        (player.pos.x >= 145.6 && player.pos.z >= -151.6 && player.pos.z <= -100.4) ||
        (player.pos.x <= -11.2 && player.pos.z >= -13.8 && player.pos.z <= 7.8) ||
        (player.pos.x <= -5.8 && player.pos.z >= 100.6 && player.pos.z <= 111.4);
      if (enteredBuilding) {
        const vName = state.ridingScooter.name || '载具';
        dismountScooter(true);
        resetAllInputState();
        sound.playCardBeep(false);
        showToast(`${vName}已自动停靠在门外`, 'warn');
      }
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

    if (!state.ridingScooter) {
      playerAvatar.position.copy(player.pos);
      player.avatarYaw = lerpAngle(player.avatarYaw, Math.atan2(vx, vz), Math.min(1, dt * 12));
      playerAvatar.rotation.set(0, player.avatarYaw, 0);

      if (state.punchTimer > 0) {
        state.punchTimer -= dt;
        playerAvatar.userData.playAnim?.('Brawl', 0.1, 1.35);
      } else if (isRunning) {
        playerAvatar.userData.playAnim?.('Run', 0.18, speed / 5.15);
      } else {
        playerAvatar.userData.playAnim?.('Walk', 0.18, speed / 2.25);
      }
    }
  } else if (!state.ridingScooter) {
    playerAvatar.position.copy(player.pos);
    playerAvatar.rotation.x = 0;
    playerAvatar.rotation.z = 0;
    if (state.punchTimer > 0) {
      state.punchTimer -= dt;
      playerAvatar.userData.playAnim?.('Brawl', 0.1, 1.35);
    } else {
      playerAvatar.userData.playAnim?.(state.hasLuckinCup ? 'Phone' : 'Idle', 0.22, 1.0);
    }
  }

  // Keep mounted vehicle & rider posture/angles/banking precisely synchronized!
  if (state.ridingScooter) {
    const sc = state.ridingScooter;
    const scMesh = sc.mesh;
    let yawDiff = ((player.yaw - state.prevPlayerYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    state.prevPlayerYaw = player.yaw;

    const turnRate = yawDiff / Math.max(dt, 0.008);
    const targetBank = isMovingInput
      ? THREE.MathUtils.clamp(-turnRate * (sc.bankFactor || 0.22) * 0.16, -0.24, 0.24)
      : 0;
    state.vehicleTurnBank = THREE.MathUtils.lerp(state.vehicleTurnBank, targetBank, Math.min(1, dt * 10));

    // All vehicle .glbs face local -X -> rotation.y = player.yaw - PI/2 aligns front wheel/prow with travel vector (-sin(yaw), -cos(yaw))!
    scMesh.position.set(player.pos.x, player.pos.y + (sc.meshY ?? 0.04), player.pos.z);
    scMesh.rotation.set(state.vehicleTurnBank, player.yaw - Math.PI / 2, 0, 'YXZ');

    const fwdX = -Math.sin(player.yaw);
    const fwdZ = -Math.cos(player.yaw);
    const fOff = sc.avatarForwardOffset ?? -0.06;
    const yOff = sc.avatarYOffset ?? 0.05;
    player.avatarYaw = Math.atan2(fwdX, fwdZ);
    playerAvatar.position.set(
      player.pos.x + fwdX * fOff,
      player.pos.y + yOff,
      player.pos.z + fwdZ * fOff
    );
    playerAvatar.rotation.set(0, player.avatarYaw, -state.vehicleTurnBank, 'YXZ');

    const clipName = sc.rideClip || 'RideScooter';
    const isPedalOrKick = clipName === 'RideBike' || clipName === 'RideKick';
    const clipSpeed = isMovingInput ? (isRunning ? 1.42 : 1.08) : (isPedalOrKick ? 0.04 : 0.45);
    playerAvatar.userData.playAnim?.(clipName, 0.16, clipSpeed);
  } else {
    state.prevPlayerYaw = player.yaw;
  }

  // Auto-close Room 101 door behind player once they step out into the corridor
  if (state.dormDoorOpen && !state.lockedDoor && player.pos.z > 104.25) {
    state.dormDoorOpen = false;
    world.refs.dormDoorCollider.enabled = true;
    updateQuestUI();
  }

  // Gate sensor pad auto-induction (Dorm 1 + SXU Library AI Face-Scan Turnstile!)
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
    resolveThirdPersonCamera(
      lookX, lookY, lookZ,
      lookX + offsetX, player.pos.y + offsetY + jumpOffset, lookZ + offsetZ
    );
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
  // m: 0..1439 (handles real-time 00:00..06:59 night/dawn as well as 07:00..23:59)
  const m = ((mins % 1440) + 1440) % 1440;
  let lampPower = 0;
  let sunOffX = 45;
  let sunOffY = 95;
  let sunOffZ = 50;

  if (m < 350) {
    // 00:00 - 05:50 Quiet Starlit Winter Night
    workSky.copy(skyNight);
    workSun.copy(sunMoonCol);
    world.refs.dirLight.intensity = 0.48;
    world.refs.hemiLight.intensity = 0.44;
    sunOffX = -45;
    sunOffY = 75;
    sunOffZ = 42;
    lampPower = 1.0;
  } else if (m < 430) {
    // 05:50 - 07:10 Winter Dawn
    const t = (m - 350) / 80;
    if (t < 0.45) {
      workSky.copy(skyNight).lerp(skySunset, t / 0.45);
      workSun.copy(sunMoonCol).lerp(sunSunsetCol, t / 0.45);
    } else {
      workSky.copy(skySunset).lerp(skyMorning, (t - 0.45) / 0.55);
      workSun.copy(sunSunsetCol).lerp(sunDayCol, (t - 0.45) / 0.55);
    }
    world.refs.dirLight.intensity = THREE.MathUtils.lerp(0.48, 1.18, t);
    world.refs.hemiLight.intensity = THREE.MathUtils.lerp(0.44, 0.95, t);
    sunOffX = THREE.MathUtils.lerp(-30, 65, t);
    sunOffY = THREE.MathUtils.lerp(42, 75, t);
    sunOffZ = 52;
    lampPower = THREE.MathUtils.clamp(1 - t / 0.7, 0, 1);
  } else if (m < 660) {
    // 07:10 - 11:00 Crisp Winter Morning
    const t = THREE.MathUtils.clamp((m - 420) / 240, 0, 1);
    workSky.copy(skyMorning).lerp(skyNoon, t);
    workSun.copy(sunDayCol);
    world.refs.dirLight.intensity = THREE.MathUtils.lerp(1.18, 1.42, t);
    world.refs.hemiLight.intensity = THREE.MathUtils.lerp(0.95, 1.12, t);
    sunOffX = 65 - t * 20;
    sunOffY = 75 + t * 30;
    sunOffZ = 52;
  } else if (m < 975) {
    // 11:00 - 16:15 Bright Snowy Afternoon
    workSky.copy(skyNoon);
    workSun.copy(sunDayCol);
    world.refs.dirLight.intensity = 1.38;
    world.refs.hemiLight.intensity = 1.1;
    sunOffX = 35;
    sunOffY = 105;
    sunOffZ = 48;
  } else if (m < 1105) {
    // 16:15 - 18:25 Golden Winter Sunset Glow!
    const t = (m - 975) / 130;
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
  updateTouchdownFx(dt);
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

  // Animate SXU Library AI Face-Recognition Turnstile Flaps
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

  // Smoothly animate 501/502 Classroom Front & Back Doors
  if (world.refs.classroomDoors) {
    for (let i = 0; i < world.refs.classroomDoors.length; i++) {
      const cd = world.refs.classroomDoors[i];
      const targetRot = cd.isOpen ? cd.openAngle : 0;
      cd.pivot.rotation.y = THREE.MathUtils.lerp(cd.pivot.rotation.y, targetRot, Math.min(1, dt * 8));
    }
  }

  // Smoothly slide open stainless-steel Elevator Doors whenever player approaches within 3.8m!
  const allElevDoors = [
    ...(world.refs.scienceElevatorDoors || []).map((d) => ({ ...d, wx: d.wx ?? 144.9, wz: d.wz ?? -39.24, wy: (d.floor - 1) * 4.0 })),
    ...(sduLib?.libraryElevatorDoors || []).map((d) => ({ ...d, wx: d.wx ?? 165.4, wz: d.wz ?? -149.0, wy: (d.floor - 1) * LIB_FLOOR_H }))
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

  // Snowflakes & Wind Ribbons (skip CPU/GPU particle upload when player is deep indoors!)
  if (state.snowFlurryTimer > 0) state.snowFlurryTimer -= dt;
  const px = player.pos.x;
  const pz = player.pos.z;
  const deepIndoors =
    (px < -26.0 && pz > 93.2 && pz < 103.5) ||
    (px >= 143.5 && pz >= -82.5 && pz <= -39.0 && player.pos.y >= 2.5) ||
    (px >= 145.5 && pz >= -151.8 && pz <= -100.2 && player.pos.y >= 2.5) ||
    (px >= -34.0 && px <= -10.5 && pz >= -14.0 && pz <= 8.0);

  if (deepIndoors) {
    if (world.snowParticles.visible) world.snowParticles.visible = false;
  } else {
    if (!world.snowParticles.visible) world.snowParticles.visible = true;
    const fallMult = state.snowFlurryTimer > 0 ? 1.85 : 1.0;
    world.snowParticles.material.size = state.snowFlurryTimer > 0 ? 0.34 : 0.25;

    const posAttr = world.snowParticles.geometry.attributes.position;
    const arr = posAttr.array;
    const windDrift = Math.sin(state.elapsed * 0.8) * dt * 0.42 * fallMult;
    const fallStep = dt * 2.5 * fallMult;

    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] -= fallStep;
      arr[i] += (i & 1 ? windDrift : -windDrift * 0.6);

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
  }

  if (world.windRibbons && !deepIndoors) {
    world.windRibbons.update(dt, state.elapsed, player.pos);
  }
  if (world.textures?.riverFlowTex && Math.abs(pz - -19) < 55) {
    world.textures.riverFlowTex.offset.x -= dt * 0.16;
  }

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
        showToast('足球破门得分 · +¥1.5', 'success');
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

  // Periodic poetic ambient campus encounters
  state.nextRandomEventIn -= dt;
  if (state.nextRandomEventIn <= 0) {
    state.nextRandomEventIn = 55 + Math.random() * 30;
    if (!state.isSeated) {
      triggerRandomCampusEvent();
    }
  }

  const slot = classroomSystem.getSlotForTime(state.gameMinutes);
  const currentSeatRoom = state.isSeated && state.activeSeat ? state.activeSeat.roomId : null;

  if (state.syncRealTime) {
    state.gameMinutes = realNowMinutesExact();
  } else if (state.gameMinutes < 480) {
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

  // Cooldowns & Classroom Abnormal Behavior Environmental Feedback (登上讲台 / 中途早退溜走)
  if (state.podiumWarnCooldown > 0) state.podiumWarnCooldown -= dt;
  if (state.leaveWarnCooldown > 0) state.leaveWarnCooldown -= dt;
  if (state.questionCooldown > 0) state.questionCooldown -= dt;

  if (slot.isClass && activeRoom === slot.roomId) {
    state.classroomStayTimer += dt;
    if (state.classroomStayTimer > 2.5) {
      state.classroomLastActiveRoom = activeRoom;
    }
    if (!state.isSeated && state.podiumWarnCooldown <= 0) {
      const roomObj = world.classrooms.find((r) => r.roomId === activeRoom);
      const pb = roomObj?.podiumBounds;
      if (
        pb &&
        player.pos.x >= pb.minX &&
        player.pos.x <= pb.maxX &&
        player.pos.z >= pb.minZ &&
        player.pos.z <= pb.maxZ
      ) {
        state.podiumWarnCooldown = 14;
        npcManager.triggerClassroomReaction(activeRoom, 'podium');
        showLectureSubtitle(
          slot.teacher || '授课教师',
          '“1号同学，上课时间请先回座位坐好。”',
          true
        );
        showToast('上课期间请勿走上讲台', 'warn');
      }
    }
  } else {
    if (
      slot.isClass &&
      state.classroomLastActiveRoom === slot.roomId &&
      activeRoom !== slot.roomId &&
      playerOn5F &&
      state.leaveWarnCooldown <= 0
    ) {
      state.leaveWarnCooldown = 22;
      npcManager.triggerClassroomReaction(slot.roomId, 'leave');
      showLectureSubtitle(
        slot.teacher || '👨‍🏫 授课教师',
        '🤨 “1号同学，课才讲到一半怎么就往门外溜了？去接水早点回来啊！”',
        false
      );
      showToast('🤨【早退环境反馈】你中途走出正在上课的教室，身后传来老师的叮嘱与同学的议论~', 'info');
    }
    state.classroomStayTimer = 0;
    state.classroomLastActiveRoom = null;
  }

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
    const mx = ((wx + 42) / 264) * (W - 38) + 19;
    const my = ((wz + 225) / 365) * (H - 38) + 19;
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
  const [x3, y3] = toMap(130, -163);
  const [x4, y4] = toMap(188, -163);
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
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
  drawNode(158, -126, 4.5, '#f59e0b', '图书馆', 10);
  drawNode(156, -180, 4.0, '#e5a95c', '计算机学院', -6);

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

// ==================== SMART THERMAL GOVERNOR & ADAPTIVE FRAME-PACED MAIN LOOP ====================
const THERMAL_PROFILES = [
  {
    id: 'cool',
    label: '省电',
    activeFps: 36,
    idleFps: 15,
    dpr: 1.0,
    shadows: true,
    shadowInterval: 0.11
  },
  {
    id: 'ultracool',
    label: '极简',
    activeFps: 30,
    idleFps: 12,
    dpr: 0.9,
    shadows: false,
    shadowInterval: 999
  },
  {
    id: 'smooth',
    label: '流畅',
    activeFps: 60,
    idleFps: 24,
    dpr: Math.min(window.devicePixelRatio || 1, 1.2),
    shadows: true,
    shadowInterval: 0.055
  }
];

let thermalProfileIdx = 0;
let lastUserActivityMs = performance.now();
let lastRenderedFrameMs = 0;
let lastSimTickMs = performance.now();
let shadowRefreshAccum = 0;
let zoneCullAccum = 0;
let hoverThrottleTimer = 0;
let minimapThrottleTimer = 0;
let modalSettledRender = false;
let titleWarmupDone = false;

function markUserActive() {
  lastUserActivityMs = performance.now();
  modalSettledRender = false;
}

['keydown', 'mousedown', 'wheel', 'touchstart', 'pointerdown'].forEach((ev) => {
  window.addEventListener(ev, markUserActive, { passive: true });
});
window.addEventListener(
  'mousemove',
  () => {
    if (isDragging || document.pointerLockElement === renderer.domElement) {
      lastUserActivityMs = performance.now();
    }
  },
  { passive: true }
);

function applyThermalProfile(idx, silent = false) {
  thermalProfileIdx = idx % THERMAL_PROFILES.length;
  const prof = THERMAL_PROFILES[thermalProfileIdx];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, prof.dpr));
  renderer.setSize(window.innerWidth, window.innerHeight);

  if (renderer.shadowMap.enabled !== prof.shadows) {
    renderer.shadowMap.enabled = prof.shadows;
    scene.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => (m.needsUpdate = true));
        else obj.material.needsUpdate = true;
      }
    });
  }
  if (prof.shadows) {
    renderer.shadowMap.needsUpdate = true;
  }
  world.setHaloQuality?.(prof.id === 'smooth');

  markUserActive();
  if (!silent) {
    sound.playClick();
    showToast(`画面已切换为「${prof.label}」模式`, 'success');
  }
}

applyThermalProfile(0, true);
world.updateZoneVisibility(player.pos);

function isPlayerActivelyMoving() {
  return Boolean(
    keys['KeyW'] ||
      keys['KeyS'] ||
      keys['KeyA'] ||
      keys['KeyD'] ||
      keys['ArrowUp'] ||
      keys['ArrowDown'] ||
      keys['ArrowLeft'] ||
      keys['ArrowRight'] ||
      mobileInput.state.moveX !== 0 ||
      mobileInput.state.moveY !== 0 ||
      mobileInput.state.chargingSnowball ||
      campusActivities.fishing.active ||
      state.introPlaying ||
      state.punchTimer > 0 ||
      activeSnowballs.length > 0 ||
      soccer.vel.lengthSq() > 0.05 ||
      playgroundSports.getActiveMode()
  );
}

function animate(nowMs = performance.now()) {
  requestAnimationFrame(animate);

  // 1) Zero-Wattage Sleep when browser tab is hidden!
  if (document.hidden) {
    lastSimTickMs = nowMs;
    return;
  }

  // 2) Zero-Wattage Sleep on opaque Title Screen (after 1 warmup compile frame)!
  if (!state.started && !state.introPlaying) {
    if (!titleWarmupDone && nowMs > 400) {
      titleWarmupDone = true;
      world.updateZoneVisibility(player.pos);
      updateAllGlbMixers(0.016, camera, player.pos);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    }
    lastSimTickMs = nowMs;
    return;
  }

  // 3) Zero-Wattage Sleep while any UI Modal is open (render 1 settled frame, then 0 GPU draws)!
  if (state.pausedModal) {
    if (!modalSettledRender) {
      modalSettledRender = true;
      updateAllGlbMixers(0.016, camera, player.pos);
      if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    }
    lastSimTickMs = nowMs;
    return;
  }
  modalSettledRender = false;

  // 4) Adaptive FPS Pacer (36 FPS active / 15 FPS when standing still > 1.6s — prevents 120Hz ProMotion overheating!)
  const prof = THERMAL_PROFILES[thermalProfileIdx];
  if (isPlayerActivelyMoving()) {
    lastUserActivityMs = nowMs;
  }
  const isIdle = nowMs - lastUserActivityMs > 1600;
  const targetFps = state.introPlaying ? Math.max(45, prof.activeFps) : isIdle ? prof.idleFps : prof.activeFps;
  const minFrameIntervalMs = 1000 / targetFps - 1.2;

  if (nowMs - lastRenderedFrameMs < minFrameIntervalMs) {
    return;
  }

  const dt = Math.min(0.08, Math.max(0.001, (nowMs - lastSimTickMs) * 0.001));
  lastSimTickMs = nowMs;
  lastRenderedFrameMs = nowMs;
  state.elapsed += dt;

  if (state.introPlaying) {
    updateCosmicIntro(dt);
  } else if (state.started) {
    updatePlayerMovement(dt);

    // Staggered 1-floor-per-frame prewarm for upper building zones (zero turnstile hitch)
    world.stepPrewarmQueue?.();

    // Update indoor/multi-floor static zone visibility at ~10Hz
    zoneCullAccum -= dt;
    if (zoneCullAccum <= 0) {
      zoneCullAccum = 0.1;
      world.updateZoneVisibility(player.pos);
    }

    // Throttle hover raycasting to ~12Hz
    hoverThrottleTimer -= dt;
    if (hoverThrottleTimer <= 0) {
      hoverThrottleTimer = 0.082;
      updateHoverInteractable();
    }

    updateTimeSystem(dt);
    mobileInput.refreshVisibility(state.started, state.pausedModal);
    mobileInput.updateContext(activeHoverTarget, Boolean(playgroundSports.getActiveMode()), campusActivities.fishing.active);
    mobileInput.update(dt);
    campusActivities.update(dt, state.elapsed);

    // Throttle 2D canvas minimap redraw to ~12Hz (skip completely when standing still!)
    minimapThrottleTimer -= dt;
    if (minimapThrottleTimer <= 0 && (!isIdle || minimapThrottleTimer < -0.5)) {
      minimapThrottleTimer = 0.085;
      renderMinimap();
    }
  }

  const slot = classroomSystem.getSlotForTime(state.gameMinutes);
  npcManager.update(dt, state.elapsed, slot, player.pos);
  updateWorldAnimations(dt);
  updateAllGlbMixers(dt, camera, player.pos);

  // 5) Throttle Shadow-Map Depth Render Pass (~9Hz in Cool Mode instead of 120Hz -> 92% less shadow GPU heat!)
  if (prof.shadows) {
    shadowRefreshAccum += dt;
    if (shadowRefreshAccum >= prof.shadowInterval) {
      shadowRefreshAccum = 0;
      renderer.shadowMap.needsUpdate = true;
    }
  }

  renderer.render(scene, camera);
}

window.__SNOWGAME_RENDER_INFO__ = () => ({
  thermalMode: THERMAL_PROFILES[thermalProfileIdx].id,
  calls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  programs: renderer.info.programs ? renderer.info.programs.length : 0,
  geometries: renderer.info.memory.geometries,
  textures: renderer.info.memory.textures
});

window.addEventListener('resize', () => {
  const prof = THERMAL_PROFILES[thermalProfileIdx];
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, prof.dpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  markUserActive();
});

camera.position.set(player.pos.x, player.eyeHeight, player.pos.z);
camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
animate();
