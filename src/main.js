import * as THREE from 'three';
import { buildCampusWorld } from './world.js';
import { buildNPCManager } from './npc.js';
import { buildClassroomSystem, KNOWLEDGE_CARDS } from './classroom.js';
import { createPersonMesh } from './helpers.js';
import { sound } from './audio.js';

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

  // Campus Account & Food
  cardBalance: 100.0,
  pendingMeal: null,
  mealsPaid: 0,
  greetedCount: 0,
  rollCallsAnswered: 0,

  // Morning progression (Starts at 07:00 AM = 420 mins!)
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
  dismissedShown: false,

  gameMinutes: 420, // 07:00 AM!
  timeMultiplier: 1.0,
  elapsed: 0,
  rollCallActive: false
};

// ==================== THREE.JS SCENE & CAMERA ====================
const container = document.getElementById('canvas-container');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 600);
camera.rotation.order = 'YXZ';

const world = buildCampusWorld(scene);
const npcManager = buildNPCManager(scene, world.classrooms, world.interactables);

const classroomSystem = buildClassroomSystem(scene, world.classrooms, {
  onAnnouncement: showLectureSubtitle,
  onRollCallStart: (slot) => {
    state.rollCallActive = true;
    elRollCallTitle.textContent = `📋 ${slot.roomId}教室点名：「1号同学！1号到了吗？」`;
    elRollCallBanner.classList.remove('hidden');
    sound.playClick();
  },
  onRollCallEnd: () => {
    state.rollCallActive = false;
    elRollCallBanner.classList.add('hidden');
  },
  onNPCRollCall: (roomId, studentNo, studentLabel, teacherName) => {
    npcManager.triggerNPCRollCall(roomId, studentNo);
    if (getPlayerRoomId() === roomId || state.isSeated) {
      showLectureSubtitle(teacherName, `点名：「${studentLabel}！」 ── ${studentLabel}：「到！！」`, false);
    }
  }
});

// Refined 3rd-person Player Avatar
const playerAvatar = createPersonMesh({
  coatColor: 0x1d4ed8,
  scarfColor: 0xfacc15,
  hairStyle: 0,
  hasBackpack: true
});
playerAvatar.visible = false;
scene.add(playerAvatar);

// Spawn inside 6-person Room 101 (-31.8, 0, 99.8) facing the 3-seat desk (Phone + Laptop + Named Textbooks)
const player = {
  pos: new THREE.Vector3(-31.8, 0.0, 99.8),
  yaw: 0.06,
  pitch: -0.18,
  radius: 0.34,
  eyeHeight: 1.65,
  stepAccum: 0
};

const sports = {
  soccerVel: new THREE.Vector3(0, 0, 0),
  bballAnim: null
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
const elNotesModal = document.getElementById('notes-modal');
const elNotesContent = document.getElementById('notes-content');
const elDismissalModal = document.getElementById('dismissal-modal');
const elVictoryStats = document.getElementById('victory-stats');
const elBtnWashQuick = document.getElementById('btn-wash-quick');
const elBtnViewSchedule = document.getElementById('btn-view-schedule');
const elBtnOpenNotes = document.getElementById('btn-open-notes');
const elBtnToggleView = document.getElementById('btn-toggle-view');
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
  }, 3300);
}

function updateCardHUD() {
  if (state.pendingMeal) {
    elCardBalance.textContent = `💳 校园账户：¥${state.cardBalance.toFixed(2)}（待刷卡：${state.pendingMeal.dish} ¥${state.pendingMeal.price.toFixed(1)}）`;
  } else {
    elCardBalance.textContent = `💳 校园账户：¥${state.cardBalance.toFixed(2)}`;
  }
}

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
  const tasks = [
    { done: state.checkedSchedule, text: '点桌上手机查看今日课表' },
    { done: state.packedLaptop, text: '带上桌上的笔记本电脑' },
    { done: state.packedBooks, text: '将C与Python教材装入书包' },
    { done: state.washedUp, text: '点击“一键洗漱”完成洗漱' },
    { done: state.lockedDoor && state.pushedMainDoor, text: '锁门 → 走过宿舍长廊 → 刷门禁' },
    { done: state.mealsPaid > 0, text: '(可选) 刷脸售货机或至单餐厅买食物' },
    { done: state.satIn501, text: '08:00 理科楼501上C语言(含1号点名)' },
    { done: state.satIn502, text: '10:10 换去502上Python(含1号点名)' },
    { done: state.gameMinutes >= 720, text: '12:00 完成上午四节课放学' }
  ];

  let foundCurrent = false;
  elQuestList.innerHTML = '';
  tasks.forEach((t) => {
    const li = document.createElement('li');
    let cls = 'quest-item';
    let icon = '○';
    if (t.done) {
      cls += ' done';
      icon = '✦';
    } else if (!foundCurrent) {
      cls += ' current';
      icon = '◈';
      foundCurrent = true;
    }
    li.className = cls;
    li.textContent = `${icon} ${t.text}`;
    elQuestList.appendChild(li);
  });
}

// ==================== AI FACE-RECOGNITION VENDING MACHINE BUILDER ====================
const VENDING_FOODS = [
  { icon: '🥪', name: '全麦培根鸡蛋三明治', price: 5.5 },
  { icon: '🌭', name: '爆汁芝士烤肠面包', price: 4.5 },
  { icon: '🥛', name: '冬日暖心热纯牛奶', price: 3.5 },
  { icon: '🍙', name: '照烧鸡排加热饭团', price: 5.0 },
  { icon: '🍫', name: '榛果黑巧威化能量棒', price: 3.0 },
  { icon: '⚡', name: '早八无糖气泡能量饮', price: 6.0 }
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
      showToast(`😊 滴！刷脸识别成功，买到了热乎的【${food.name}】(-¥${food.price.toFixed(1)})！`, 'success');
    });
    elVendingGrid.appendChild(btn);
  });
}
initFaceVendingUI();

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

// ==================== STUDY NOTES & INTERACTIVE QUIZ BUILDER ====================
function renderNotesModalContent() {
  elNotesContent.innerHTML = '';
  KNOWLEDGE_CARDS.forEach((card) => {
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

// ==================== LANDING SCREEN CAT & COSMIC OUTER-SPACE DIVE ====================
document.querySelector('.campus-cat-wrap').addEventListener('click', () => {
  sound.ensure();
  sound.playClick();
  elCatBubbleMsg.innerHTML =
    '喵呜~ 呼噜呼噜~ 冬天的山大最美啦，快点下面的 <strong>Become CS人</strong> 穿越回早上7点的宿舍吧！';
});

document.querySelectorAll('.major-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    sound.ensure();
    if (pill.dataset.major === 'cs') {
      sound.playClick();
      elCatBubbleMsg.innerHTML =
        '喵~ 已选定 <strong>CS专业</strong>！早八C语言 + Python满课充实的一天等着你哦~';
    } else {
      sound.playCardBeep(false);
      const name = pill.textContent.trim();
      elCatBubbleMsg.innerHTML = `喵呜~ <strong>${name}</strong> 的课表程序猿还在建设中，先体验超好玩的 <strong>CS专业</strong> 吧！`;
    }
  });
});

document.getElementById('btn-become-cs').addEventListener('click', () => {
  if (state.introPlaying || state.started) return;
  sound.ensure();
  sound.playCosmicDrop();

  // Start 4.0s Cosmic Dive from Outer Space -> Earth -> SDU Campus -> Room 101 at 07:00 AM!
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

  // Phase 1 (0.0s -> 1.85s): Outer Space Orbit & Hyperspace Dive toward 3D Earth!
  if (t < 1.85) {
    const p = t / 1.85;
    const ease = p * p * (3 - 2 * p);
    scene.background.setHex(0x030712);
    scene.fog.density = 0;

    sp.earthMesh.rotation.y = -0.35 + p * 0.45;
    sp.beacon.scale.setScalar(1 + Math.sin(t * 14) * 0.25);

    // Fly camera from orbital vantage (18, 1428, 66) through warp rings right into East Asia beacon!
    const camX = THREE.MathUtils.lerp(18, 6.8, ease);
    const camY = THREE.MathUtils.lerp(1428, 1411.5, ease);
    const camZ = THREE.MathUtils.lerp(66, 23.2, ease);
    camera.position.set(camX, camY, camZ);
    camera.lookAt(5.5, 1408, 16);

    elCosmicSub.textContent = '🪐 正在从外太空锁定地球 · 东经 117° 北纬 36° 山东大学';
  } else if (t < 3.55) {
    // Phase 2 (1.85s -> 3.55s): Plunge through winter clouds over 3D Snowy SDU Campus into Dorm 1!
    const p = (t - 1.85) / 1.7;
    const ease = 1 - Math.pow(1 - p, 3);

    sp.stage.visible = false;
    const skyCol = new THREE.Color(0x0f2547).lerp(new THREE.Color(0xd6e6f7), ease);
    scene.background.copy(skyCol);
    scene.fog.density = THREE.MathUtils.lerp(0.001, 0.0046, ease);

    const camX = THREE.MathUtils.lerp(42, player.pos.x, ease);
    const camY = THREE.MathUtils.lerp(145, player.eyeHeight + 0.6, ease);
    const camZ = THREE.MathUtils.lerp(18, player.pos.z, ease);
    camera.position.set(camX, camY, camZ);
    camera.lookAt(-32.2, THREE.MathUtils.lerp(6, 1.1, ease), 96.6);

    elCosmicSub.textContent = '🌠 穿越冬日云层 · 降落山大 1号学生公寓 101室...';

    if (t > 3.25) {
      elCosmicFlash.style.opacity = '0.92';
    }
  } else {
    // Phase 3: Landed inside Dorm Room 101 at 07:00 AM!
    elCosmicFlash.style.opacity = '0';
    sp.stage.visible = false;
    scene.background.setHex(0xd6e6f7);
    scene.fog.density = 0.0046;

    camera.position.set(player.pos.x, player.eyeHeight, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');

    if (t >= 4.0) {
      state.introPlaying = false;
      state.started = true;
      state.portalFadeTimer = 3.2; // Keep glowing magic landing circle pulsing under feet for 3.2s
      elCosmicOverlay.classList.add('hidden');
      elHud.classList.remove('hidden');
      updateQuestUI();
      updateCardHUD();
      showToast(
        '🌅 早上 07:00 降落成功！开启山大 CS人的一天：先看桌上【手机课表】，带上【电脑】和【两本教材】吧！',
        'success'
      );
    }
  }
}

// ==================== HUD MODALS & ACTIONS ====================
function openTimetableModal() {
  state.pausedModal = true;
  if (document.pointerLockElement) document.exitPointerLock();
  elTimetableModal.classList.remove('hidden');
  if (!state.checkedSchedule) {
    state.checkedSchedule = true;
    sound.playClick();
    updateQuestUI();
    showToast('📱 已在手机查看课表：8:00-9:50 C语言(501)，10:10-12:00 Python(502)！', 'success');
  }
}

function closeTimetableModal() {
  state.pausedModal = false;
  elTimetableModal.classList.add('hidden');
}

document.getElementById('btn-close-timetable').addEventListener('click', closeTimetableModal);
document.getElementById('btn-confirm-timetable').addEventListener('click', closeTimetableModal);
elBtnViewSchedule.addEventListener('click', openTimetableModal);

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
  elBtnWashQuick.classList.remove('highlight-btn');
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
    sound.playCardBeep(true);
    updateQuestUI();
    showToast('🙋‍♂️ 1号同学答：“到！！” —— 考勤签到成功！', 'success');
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
    player.pos.set(state.activeSeat.seatPos.x - 0.55, 16.0, state.activeSeat.seatPos.z);
  }
  playerAvatar.visible = state.thirdPerson;
  showToast('🚶 已收好电脑课本从座位站起！可与同学互动，或换去隔壁 502 教室', 'info');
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

  if (slot.id === 'CHANGE_ROOM_BREAK' && (!state.isSeated || state.activeSeat?.roomId !== '502')) {
    showToast('⚠️ 10:10 要在【502 教室】上 Python 并点名！请先起身走到隔壁 502 入座再快进哦', 'warn');
    return;
  }

  if (slot.isClass) {
    const midPoint = slot.start + (slot.end - slot.start) * 0.4;
    if (state.gameMinutes < midPoint - 2) {
      state.gameMinutes = midPoint;
      sound.playClick();
      showToast('⏩ 已快进至本节课【黑板代码 & 内存 Video 详解】阶段', 'info');
      return;
    }
  }
  state.gameMinutes = slot.end + 0.05;
  sound.playClick();
});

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
      showToast('💻 已将笔记本电脑装入书包！到教室入座后会自动摆在课桌上同步敲代码！', 'success');
      break;

    case 'books':
      if (state.packedBooks) return;
      state.packedBooks = true;
      world.refs.booksGroup.visible = false;
      sound.playBookPack();
      updateQuestUI();
      showToast('📚 已将精装《C程序设计语言》与《Python核心编程》装进书包！', 'success');
      break;

    case 'wash':
      performQuickWash();
      break;

    case 'dormRoomDoor':
      // Inside Room 101 is z < 103.5; Outside in Long Corridor is z >= 103.5!
      if (player.pos.z < 103.5) {
        const missing = [];
        if (!state.checkedSchedule) missing.push('点手机看课表');
        if (!state.packedLaptop) missing.push('带上桌上的电脑');
        if (!state.packedBooks) missing.push('把两本教材装进书包');
        if (!state.washedUp) missing.push('一键洗漱');
        if (missing.length > 0) {
          sound.playCardBeep(false);
          showToast(`⚠️ 出门前请先完成：${missing.join('、')}！`, 'warn');
          return;
        }
        state.dormDoorOpen = true;
        world.refs.dormDoorCollider.enabled = false;
        sound.playDoorOpen();
        showToast('🚪 101寝室门已打开！走入走廊后记得转身【锁门】，再沿走廊经过其他宿舍去门禁！', 'info');
      } else {
        if (!state.lockedDoor) {
          state.dormDoorOpen = false;
          if (player.pos.z < 104.05) player.pos.z = 104.05;
          world.refs.dormDoorCollider.enabled = true;
          state.lockedDoor = true;
          sound.playLock();
          updateQuestUI();
          showToast('🔒 咔哒！101寝室门已锁好！沿着走廊往东走，门禁内还有刷脸自动售货机哦~', 'success');
        } else {
          showToast('🔒 101寝室门已经锁好啦！', 'info');
        }
      }
      break;

    case 'neighborDorm':
      sound.playLock();
      showToast(target.dormInfo.msg, 'info');
      break;

    case 'faceVending':
      openFaceVendingModal();
      break;

    case 'gateReader': {
      if (state.swipedGate) {
        showToast('💳 门禁已刷开，请直接向前推开玻璃大门！', 'info');
        return;
      }
      if (!state.lockedDoor) {
        sound.playCardBeep(false);
        showToast('⚠️ 还没锁 101 寝室门呢！请沿走廊回去把 101 房门锁好再来刷门禁！', 'warn');
        return;
      }
      const distToPad = Math.hypot(
        player.pos.x - world.refs.sensorPos.x,
        player.pos.z - world.refs.sensorPos.y
      );
      if (distToPad > 1.55) {
        sound.playCardBeep(false);
        showToast('⚠️ 刷卡失败：需要站到地面【绿色门禁感应区】内才能刷出！', 'warn');
        return;
      }
      state.swipedGate = true;
      world.refs.gateCollider.enabled = false;
      world.refs.gateLedMat.color.setHex(0x22c55e);
      sound.playCardBeep(true);
      updateQuestUI();
      showToast('💳 滴！门禁刷卡成功，请向前推门走出宿舍楼！', 'success');
      break;
    }

    case 'dormMainDoor': {
      if (!state.swipedGate) {
        const distToPad = Math.hypot(
          player.pos.x - world.refs.sensorPos.x,
          player.pos.z - world.refs.sensorPos.y
        );
        if (distToPad <= 1.55) {
          triggerInteraction({ id: 'gateReader' });
          return;
        }
        sound.playCardBeep(false);
        showToast('⚠️ 请先站到地面【绿色门禁感应区】刷门禁，才能推门出去！', 'warn');
        return;
      }
      if (!state.pushedMainDoor) {
        state.pushedMainDoor = true;
        world.refs.mainDoorCollider.enabled = false;
        elBtnWashQuick.classList.add('hidden');
        sound.playDoorOpen();
        updateQuestUI();
        showToast('❄️ 推门出楼！沿路可逛至单餐厅、操场、理科楼1-4F实验室，8点前到501上C语言！', 'success');
      }
      break;
    }

    case 'vehicle':
      sound.playCardBeep(false);
      showToast('程序猿还未开发，暂时不允许使用载具', 'warn');
      break;

    case 'canteenWindow': {
      const win = target.windowData;
      state.pendingMeal = win;
      sound.playClick();
      updateCardHUD();
      showToast(
        `🍲 已在【${win.title}】选好：${win.dish}（¥${win.price.toFixed(1)}），请点击柜台上的【黄色POS机】刷卡支付！`,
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
      if (state.cardBalance < meal.price) {
        sound.playCardBeep(false);
        showToast('⚠️ 校园账户余额不足！', 'warn');
        return;
      }
      state.cardBalance -= meal.price;
      state.pendingMeal = null;
      state.mealsPaid++;
      sound.playCardBeep(true);
      updateCardHUD();
      updateQuestUI();
      showToast(
        `💳 滴！刷卡支付 ¥${meal.price.toFixed(1)} 成功！热腾腾的【${meal.dish}】超美味，精神百倍！`,
        'success'
      );
      break;
    }

    case 'trackCheckin':
      sound.playCardBeep(true);
      showToast('🏃 滴！田径操场冬日运动打卡成功！今日活力值 +100！', 'success');
      break;

    case 'soccerBall': {
      const ball = world.refs.soccerBall;
      const targetGoalX = ball.position.x > 62 ? 89.2 : 34.8;
      const dir = new THREE.Vector3(
        targetGoalX - ball.position.x,
        0,
        30 + (Math.random() - 0.5) * 2.8 - ball.position.z
      ).normalize();
      sports.soccerVel.copy(dir.multiplyScalar(18.5));
      sound.playBookPack();
      showToast('⚽ 砰！大力抽射直奔球门！', 'info');
      break;
    }

    case 'basketball': {
      if (sports.bballAnim) return;
      sports.bballAnim = { t: 0, start: world.refs.basketball.position.clone() };
      sound.playBookPack();
      break;
    }

    case 'vending':
      if (state.cardBalance >= 3.5) {
        state.cardBalance -= 3.5;
        sound.playCardBeep(true);
        updateCardHUD();
        showToast('☕ 滴！理科楼1F售货机刷卡 -¥3.5，获得一杯热美式，写C指针绝不犯困！', 'success');
      }
      break;

    case 'labPhysics':
      sound.playClick();
      showToast('🔬【2F 物理光学实验】白光经三棱镜因不同波长折射率 n(λ) 不同而色散成光谱！', 'info');
      break;

    case 'labRobot':
      sound.playClick();
      showToast('🤖【3F 嵌入式实验室】STM32 通过红外阵列采集偏差 e(t)，用 PID 算法实时调节左右轮 PWM！', 'info');
      break;

    case 'labAI':
      sound.playClick();
      showToast('🖥️【4F AI算力机房】GPU 拥有数千个 Tensor Core，可将矩阵乘法 C = A×B 并行吞吐提升百倍！', 'info');
      break;

    case 'construction':
      sound.playCardBeep(false);
      showToast('还在施工，请左转', 'warn');
      break;

    case 'npcGreet': {
      sound.playClick();
      state.greetedCount++;
      const line = npcManager.greetNPC(target.npcData, player.pos);
      showToast(line, 'success');
      break;
    }

    case 'seat': {
      const seat = target.seatData;
      state.isSeated = true;
      state.activeSeat = seat;
      if (seat.roomId === '501') state.satIn501 = true;
      if (seat.roomId === '502') state.satIn502 = true;

      npcManager.notifyPlayerEnteredClassroom(seat.roomId);

      // Place player's Laptop & Textbook right onto their classroom desk!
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

      if (state.gameMinutes < 590 && seat.roomId === '502') {
        showToast('⚠️ 08:00-09:50 第一二节是《C语言》，在隔壁【501 教室】上课点名哦！', 'warn');
      } else if (state.gameMinutes >= 590 && state.gameMinutes < 720 && seat.roomId === '501') {
        showToast('⚠️ 10:10-12:00 第三四节是《Python》，请站起换去隔壁【502 教室】上课哦！', 'warn');
      } else {
        const gearHint = state.packedLaptop ? '已将你的笔记本电脑与教材摆上课桌，' : '';
        showToast(
          `🪑 已在 ${seat.roomTitle}（第${seat.row}排${seat.col}座）入座！${gearHint}准备上课！`,
          'success'
        );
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

  if (e.code === 'KeyE') {
    if (activeHoverTarget) {
      triggerInteraction(activeHoverTarget);
    } else {
      const distPad = Math.hypot(
        player.pos.x - world.refs.sensorPos.x,
        player.pos.z - world.refs.sensorPos.y
      );
      if (!state.swipedGate && player.pos.x > -12 && player.pos.x < -5 && distPad <= 1.55) {
        const readerTarget = world.interactables.find((it) => it.id === 'gateReader');
        triggerInteraction(readerTarget);
      }
    }
  } else if (e.code === 'KeyV') {
    toggleCameraMode();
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
      renderer.domElement.requestPointerLock();
    }
  }
});

elInteractPrompt.addEventListener('click', () => {
  if (activeHoverTarget) triggerInteraction(activeHoverTarget);
});

function pickInteractableAtNDC(ndc) {
  raycaster.setFromCamera(ndc, camera);
  let best = null;
  let bestDist = Infinity;

  for (const item of world.interactables) {
    if (!item.mesh.visible) continue;
    if (item.id === 'books' && state.packedBooks) continue;
    if (item.id === 'laptop' && state.packedLaptop) continue;
    if (item.id === 'seat' && state.isSeated) continue;
    if (item.id === 'dormMainDoor' && !state.swipedGate) continue;
    if (item.id === 'gateReader' && state.swipedGate) continue;

    const hits = raycaster.intersectObject(item.mesh, true);
    if (hits.length > 0) {
      const playerDist = hits[0].point.distanceTo(
        new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z)
      );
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

  // Proximity helpers in Dorm 1 Corridor & Access Lobby
  if (!state.isSeated) {
    // Near 101 room door from outside in corridor before locking
    if (
      !target &&
      !state.lockedDoor &&
      player.pos.z >= 103.5 &&
      player.pos.z < 105.6 &&
      Math.abs(player.pos.x - -28.4) < 1.6
    ) {
      target = world.interactables.find((it) => it.id === 'dormRoomDoor');
    }

    // In Access Gate Lobby
    if (player.pos.x > -12 && player.pos.x < -4.8 && player.pos.z > 100.5 && player.pos.z < 109.5) {
      const distPad = Math.hypot(
        player.pos.x - world.refs.sensorPos.x,
        player.pos.z - world.refs.sensorPos.y
      );
      if (!state.swipedGate && distPad <= 1.55) {
        target = world.interactables.find((it) => it.id === 'gateReader');
      } else if (
        state.swipedGate &&
        !state.pushedMainDoor &&
        player.pos.x > -6.6 &&
        Math.abs(player.pos.z - 105.0) < 1.8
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
      const distPad = Math.hypot(
        player.pos.x - world.refs.sensorPos.x,
        player.pos.z - world.refs.sensorPos.y
      );
      if (state.swipedGate) {
        labelText = '✅ 门禁已刷开，请推门';
      } else if (!state.lockedDoor) {
        labelText = '⚠️ 请先回走廊锁好 101 寝室门，再来刷门禁';
      } else if (distPad <= 1.55) {
        labelText = '💳 已站到感应区！点击或按 [E] 刷门禁';
      } else {
        labelText = '⚠️ 请先站到绿色圆圈感应区内再刷门禁';
      }
    } else if (target.id === 'canteenPOS' && state.pendingMeal) {
      labelText = `💳 刷校园卡支付【${state.pendingMeal.dish}】¥${state.pendingMeal.price.toFixed(1)}`;
    }

    activeHoverTarget = target;
    elInteractPrompt.textContent = `[点击 / 按 E] ${labelText}`;
    elInteractPrompt.classList.remove('hidden');
  } else {
    activeHoverTarget = null;
    elInteractPrompt.classList.add('hidden');
  }
}

// ==================== MOVEMENT & COLLISION ====================
function collidesAt(nx, ny, nz) {
  const r = player.radius;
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

  let moveForward = 0;
  let moveRight = 0;
  if (keys['KeyW'] || keys['ArrowUp']) moveForward += 1;
  if (keys['KeyS'] || keys['ArrowDown']) moveForward -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) moveRight += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) moveRight -= 1;

  const isRunning = keys['ShiftLeft'] || keys['ShiftRight'];
  const speed = isRunning ? 10.6 : 6.6;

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

    player.stepAccum += Math.hypot(vx, vz);
    if (player.stepAccum > 2.3) {
      player.stepAccum = 0;
      const isIndoors = world.getIndoorRoofY(player.pos.x, player.pos.z) > 0;
      sound.playStep(!isIndoors);
    }

    const ball = world.refs.soccerBall;
    const dBall = Math.hypot(player.pos.x - ball.position.x, player.pos.z - ball.position.z);
    if (player.pos.y < 1 && dBall < 0.85) {
      const pushDir = new THREE.Vector3(
        ball.position.x - player.pos.x,
        0,
        ball.position.z - player.pos.z
      ).normalize();
      sports.soccerVel.copy(pushDir.multiplyScalar(speed * 1.45));
    }

    playerAvatar.position.copy(player.pos);
    playerAvatar.rotation.y = Math.atan2(vx, vz);
    const swing = Math.sin(state.elapsed * (isRunning ? 13 : 9)) * 0.52;
    const parts = playerAvatar.userData.parts;
    parts.leftLeg.rotation.x = swing;
    parts.rightLeg.rotation.x = -swing;
    parts.leftArm.rotation.x = -swing * 0.78;
    parts.rightArm.rotation.x = swing * 0.78;
  } else {
    playerAvatar.position.copy(player.pos);
  }

  // Auto-close Room 101 door behind player once they step out into the corridor (z > 104.25)
  if (state.dormDoorOpen && !state.lockedDoor && player.pos.z > 104.25) {
    state.dormDoorOpen = false;
    world.refs.dormDoorCollider.enabled = true;
    updateQuestUI();
    showToast('🚪 已走出 101 寝室，请转身点击房门【锁门】！', 'info');
  }

  // Gate sensor pad auto-induction when lockedDoor === true
  if (!state.swipedGate && player.pos.x > -12 && player.pos.x < -5.2) {
    const distPad = Math.hypot(
      player.pos.x - world.refs.sensorPos.x,
      player.pos.z - world.refs.sensorPos.y
    );
    if (distPad <= 1.45) {
      if (!state.lockedDoor) {
        showToast('⚠️ 还没锁 101 寝室门！请先回走廊把 101 木门【锁门】！', 'warn');
      } else {
        state.gateStandTimer = (state.gateStandTimer || 0) + dt;
        if (state.gateStandTimer >= 0.38) {
          triggerInteraction({ id: 'gateReader' });
        }
      }
    } else {
      state.gateStandTimer = 0;
    }
  }

  if (player.pos.x >= 142 && player.pos.y >= 15.5) {
    elClassControls.classList.remove('hidden');
  }

  if (!state.thirdPerson) {
    camera.position.set(player.pos.x, player.pos.y + player.eyeHeight, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  } else {
    const camDist = 3.2;
    const lookX = player.pos.x;
    const lookY = player.pos.y + 1.45;
    const lookZ = player.pos.z;
    const offsetX = Math.sin(player.yaw) * Math.cos(player.pitch) * camDist;
    const offsetZ = Math.cos(player.yaw) * Math.cos(player.pitch) * camDist;
    const offsetY = Math.max(0.4, -Math.sin(player.pitch) * camDist + 1.5);
    camera.position.set(lookX + offsetX, player.pos.y + offsetY, lookZ + offsetZ);
    camera.lookAt(lookX, lookY, lookZ);
  }
}

// ==================== WORLD, PORTAL, SNOW & SPORTS ANIMATIONS ====================
function updateWorldAnimations(dt) {
  // Room 101 door swings inward (+Y rotation moves +X panel toward -Z into Room 101)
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

  world.refs.sensorPadMat.opacity = 0.35 + Math.sin(state.elapsed * 4.5) * 0.16;

  // Portal landing magic circle spin & fade-out after 07:00 cosmic arrival
  if (world.refs.portalGroup.visible) {
    world.refs.portalGroup.rotation.y += dt * 1.8;
    if (state.started && state.portalFadeTimer > 0) {
      state.portalFadeTimer -= dt;
      const s = 1 + (3.2 - state.portalFadeTimer) * 0.25;
      world.refs.portalGroup.scale.setScalar(s);
      if (state.portalFadeTimer <= 0) {
        world.refs.portalGroup.visible = false;
      }
    }
  }

  // Snowflakes (strictly outdoors only!)
  const posAttr = world.snowParticles.geometry.attributes.position;
  const arr = posAttr.array;
  for (let i = 0; i < arr.length; i += 3) {
    arr[i + 1] -= dt * 2.5;
    arr[i] += Math.sin(state.elapsed * 0.8 + i) * dt * 0.42;

    const roofY = world.getIndoorRoofY(arr[i], arr[i + 2]);
    const minY = roofY > 0 ? roofY + 0.35 : 0;
    if (arr[i + 1] < minY) {
      arr[i + 1] = Math.max(40, minY + 12 + (i % 10));
    }
  }
  posAttr.needsUpdate = true;

  // Animate 3D Flowing Wind-Snow Ribbons & Flowing River Streamlines!
  if (world.windRibbons) {
    world.windRibbons.update(dt, state.elapsed);
  }
  if (world.textures && world.textures.riverFlowTex) {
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

  if (sports.soccerVel.lengthSq() > 0.01) {
    const ball = world.refs.soccerBall;
    ball.position.x += sports.soccerVel.x * dt;
    ball.position.z += sports.soccerVel.z * dt;
    ball.rotation.z -= sports.soccerVel.x * dt * 2.2;
    ball.rotation.x += sports.soccerVel.z * dt * 2.2;
    sports.soccerVel.multiplyScalar(Math.pow(0.22, dt));

    if (
      (ball.position.x <= 36.3 || ball.position.x >= 87.7) &&
      ball.position.z >= 27.3 &&
      ball.position.z <= 32.7
    ) {
      sports.soccerVel.set(0, 0, 0);
      sound.playBell();
      showToast('⚽ GOAL！！精彩抽射破门得分！足球已重置回中场', 'success');
      ball.position.set(62, 0.31, 30);
    } else {
      ball.position.x = THREE.MathUtils.clamp(ball.position.x, 26, 91);
      ball.position.z = THREE.MathUtils.clamp(ball.position.z, 14, 45);
    }
  }

  if (sports.bballAnim) {
    const anim = sports.bballAnim;
    anim.t += dt * 1.35;
    const bball = world.refs.basketball;
    const hoop = new THREE.Vector3(95.5, 2.75, 22.8);
    if (anim.t <= 1.0) {
      bball.position.lerpVectors(anim.start, hoop, anim.t);
      bball.position.y += Math.sin(anim.t * Math.PI) * 2.4;
    } else if (anim.t <= 1.45) {
      if (!anim.scored) {
        anim.scored = true;
        sound.playCardBeep(true);
        showToast('🏀 唰！！完美空心三分入网！', 'success');
      }
      const dropT = (anim.t - 1.0) / 0.45;
      bball.position.set(95.5, THREE.MathUtils.lerp(2.75, 0.25, dropT), 22.8 + dropT * 3.8);
    } else {
      bball.position.set(95.5, 0.25, 27.2);
      sports.bballAnim = null;
    }
  }
}

// ==================== TIME PROGRESSION (07:00 -> 12:00) ====================
function updateTimeSystem(dt) {
  if (!state.started || state.pausedModal) return;

  const slot = classroomSystem.getSlotForTime(state.gameMinutes);
  const currentSeatRoom = state.isSeated && state.activeSeat ? state.activeSeat.roomId : null;

  if (state.gameMinutes < 480) {
    // 07:00 -> 08:00 Morning preparation & commute
    if (currentSeatRoom === '501') {
      state.gameMinutes = Math.min(480, state.gameMinutes + dt * 4.5 * state.timeMultiplier);
    } else {
      state.gameMinutes = Math.min(479.8, state.gameMinutes + dt * 0.28);
    }
  } else if (slot.id === 'CHANGE_ROOM_BREAK') {
    if (currentSeatRoom === '502') {
      state.gameMinutes = Math.min(610, state.gameMinutes + dt * 3.2 * state.timeMultiplier);
    } else {
      state.gameMinutes = Math.min(609.8, state.gameMinutes + dt * 0.55);
    }
  } else if (state.gameMinutes < 720) {
    const baseRate = slot.isClass ? 1.25 : 0.95;
    state.gameMinutes += dt * baseRate * state.timeMultiplier;
  }

  const playerOn5F = player.pos.x >= 142 && player.pos.y >= 15.2;
  const activeRoom = currentSeatRoom || getPlayerRoomId();
  const info = classroomSystem.update(dt, state.elapsed, state.gameMinutes, activeRoom, playerOn5F);

  elClock.textContent = info.clockText;
  elPhase.textContent = info.slot.label;
  elLocation.textContent = world.getLocationLabel(player.pos.x, player.pos.y, player.pos.z);

  if (state.gameMinutes >= 720 && !state.dismissedShown) {
    state.dismissedShown = true;
    updateQuestUI();
    setTimeout(() => {
      state.pausedModal = true;
      if (document.pointerLockElement) document.exitPointerLock();
      elVictoryStats.innerHTML = `
        <div>🪪 学子身份：<strong>山东大学 CS专业 · 1号</strong></div>
        <div>⏰ 时间跨度：<strong>07:00 降落 ～ 12:00 放学</strong></div>
        <div>💻 完成课程：<strong>C语言(501) + Python(502)</strong></div>
        <div>🙋 课堂点名：<strong>答到 ${state.rollCallsAnswered} 次</strong></div>
        <div>👋 校友互动：<strong>打招呼 ${state.greetedCount} 次</strong></div>
        <div>💳 校园账户：<strong>¥${state.cardBalance.toFixed(2)}（购餐 ${state.mealsPaid} 次）</strong></div>
      `;
      elDismissalModal.classList.remove('hidden');
    }, 2400);
  }
}

// ==================== CIRCULAR ICE-CRYSTAL COMPASS RENDERER ====================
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

  // Deep translucent aurora radar radial gradient
  const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, rad);
  bgGrad.addColorStop(0, 'rgba(15, 32, 64, 0.82)');
  bgGrad.addColorStop(1, 'rgba(10, 18, 36, 0.92)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle concentric radar rings
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
  ctx.lineWidth = 1;
  [rad * 0.36, rad * 0.68].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  function toMap(wx, wz) {
    const mx = ((wx + 38) / 217) * (W - 28) + 14;
    const my = ((wz + 92) / 214) * (H - 28) + 14;
    return [mx, my];
  }

  // Smooth Rounded-Curve Campus Roads (no sharp 90° boxy corners!)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const [x0, y0] = toMap(0, 112);
  const [x1, y1] = toMap(0, 0);
  const [x2, y2] = toMap(130, 0);
  const [x3, y3] = toMap(130, -85);
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1 + 8);
  ctx.quadraticCurveTo(x1, y1, x1 + 8, y1);
  ctx.lineTo(x2 - 8, y2);
  ctx.quadraticCurveTo(x2, y2, x2, y2 - 8);
  ctx.lineTo(x3, y3);
  ctx.stroke();

  // Flowing River Wave Curve
  const [rx1, ry1] = toMap(10, -19);
  const [rx2, ry2] = toMap(112, -19);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(rx1, ry1);
  ctx.bezierCurveTo(
    (rx1 + rx2) * 0.35,
    ry1 - 4,
    (rx1 + rx2) * 0.65,
    ry1 + 4,
    rx2,
    ry2
  );
  ctx.stroke();

  // Arched Bridges dots
  [38, 82].forEach((bx) => {
    const [bmx, bmy] = toMap(bx, -19);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(bmx, bmy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Glowing Organic Circular Pearl Nodes instead of rectangular blocks!
  function drawNode(wx, wz, r, color, label, offY = -7) {
    const [lx, ly] = toMap(wx, wz);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '600 9.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, lx, ly + offY);
  }

  drawNode(-20, 103, 5.5, '#3b82f6', '1栋', -8);
  drawNode(-22, -3, 5.5, '#ef4444', '至单餐厅', -8);
  drawNode(62, 30, 6.5, '#10b981', '操场', 15);
  drawNode(156, -60, 7.0, '#22c55e', '理科楼', -10);

  // Player Vision Light Cone & Glowing Core
  const [px, py] = toMap(player.pos.x, player.pos.z);
  ctx.save();
  ctx.translate(px, py);
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  ctx.rotate(Math.atan2(fz, fx));

  const coneGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
  coneGrad.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
  coneGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 22, -0.45, 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

// ==================== MAIN ANIMATION LOOP ====================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  state.elapsed += dt;

  if (state.introPlaying) {
    updateCosmicIntro(dt);
  } else if (state.started && !state.pausedModal) {
    updatePlayerMovement(dt);
    updateHoverInteractable();
    updateTimeSystem(dt);
    renderMinimap();
  }

  const slot = classroomSystem.getSlotForTime(state.gameMinutes);
  npcManager.update(dt, state.elapsed, slot, player.pos);
  updateWorldAnimations(dt);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

camera.position.set(player.pos.x, player.eyeHeight, player.pos.z);
camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
animate();
