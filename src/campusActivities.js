import { DESIGN_TOKENS } from './designTokens.js';
import { triggerHaptic } from './mobileInput.js';

const STORAGE_KEY = 'sxu_winter_activities_v2';

export const FISH_SPECIES = [
  { id: 'kohaku', name: '红白锦鲤', colorHex: 0xe05a47, desc: '雪白底色点缀绯红斑纹，常见于静谧冰湖。', credit: 8 },
  { id: 'sanke', name: '大正三色', colorHex: 0xd98a3c, desc: '红、白、墨三色交织，游姿沉稳。', credit: 10 },
  { id: 'mirror', name: '镜鲤', colorHex: 0x8da2a8, desc: '体侧大鳞如镜，耐寒性极佳的本土鲤鱼。', credit: 6 },
  { id: 'grass', name: '草鱼', colorHex: 0x4f7868, desc: '修长青灰，常在浅水草区活动。', credit: 5 },
  { id: 'bleak', name: '白条鱼', colorHex: 0xcfdbe6, desc: '银白灵动的小型鱼类，冰下成群游弋。', credit: 4 }
];

const WOODSHOP_RECIPES = [
  {
    id: 'bookend',
    name: '胡桃木书立',
    desc: '打磨边角后适合放在 101 书桌或图书馆自习席。',
    cost: { ginkgo: 1, pine: 0, cone: 1 },
    credit: 8
  },
  {
    id: 'birdhouse',
    name: '鸟类越冬木屋',
    desc: '可亲手悬挂在林荫道树干上，为喜鹊与松鼠遮风避雪。',
    cost: { ginkgo: 1, pine: 1, cone: 1 },
    credit: 12
  },
  {
    id: 'musicbox',
    name: '机械齿轮八音盒',
    desc: '木质外壳搭配铜制齿轮，拨动发条奏出冬日旋律。',
    cost: { ginkgo: 2, pine: 1, cone: 2 },
    credit: 15
  }
];

const POETIC_PROMPTS = [
  { id: 'morning_lib', text: '清晨穿过图书馆的微光', check: (pos, mins) => pos.z < -95 && mins >= 360 && mins <= 600 },
  { id: 'night_canteen', text: '雪夜暖灯下的至单餐厅', check: (pos, mins) => pos.x < 10 && pos.z > -20 && pos.z < 20 && (mins >= 1050 || mins < 360) },
  { id: 'lake_pier', text: '静谧冰湖与原木栈道', check: (pos) => pos.x > 40 && pos.x < 80 && pos.z > -28 && pos.z < 0 },
  { id: 'avenue_snow', text: '风雪林荫道与路灯暖光', check: () => true }
];

function fishSvgArt(colorHex) {
  const hex = `#${colorHex.toString(16).padStart(6, '0')}`;
  return `<svg width="64" height="32" viewBox="0 0 64 32" fill="none" aria-hidden="true">
    <path d="M8 16 C18 5, 38 5, 48 16 C38 27, 18 27, 8 16 Z" fill="${hex}" fill-opacity="0.28" stroke="${hex}" stroke-width="1.5"/>
    <path d="M48 16 L59 8 L56 16 L59 24 Z" fill="${hex}" fill-opacity="0.22" stroke="${hex}" stroke-width="1.5"/>
    <circle cx="17" cy="14" r="1.6" fill="#F4F7FA"/>
  </svg>`;
}

export function createCampusActivities({ world, player, renderer, scene, camera, sound, showToast, onModalStateChange }) {
  const defaultSave = {
    ecoCredits: 0,
    caughtFish: {},
    aquariumFish: [],
    materials: { ginkgo: 1, pine: 1, cone: 1 },
    craftedItems: {},
    prunedTrees: [],
    hungBirdhouses: [],
    labSolved: { pid: false, optics: false },
    postcards: [],
    lostFound: { notes: false, card: false, scarf: false },
    snowmanStage: 0
  };

  let save = { ...defaultSave };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) save = { ...defaultSave, ...JSON.parse(raw) };
  } catch (_) {}

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  // Restore 3D world state from save
  function syncWorldFromSave() {
    save.aquariumFish.forEach((fId) => {
      const sp = FISH_SPECIES.find((f) => f.id === fId);
      if (sp) world.addAquariumFish?.(sp.colorHex);
    });
    save.hungBirdhouses.forEach((idx) => {
      const node = world.refs.birdhouseNodes?.[idx];
      if (node) node.group.visible = true;
    });
    Object.entries(save.lostFound).forEach(([k, found]) => {
      const mesh = world.refs.lostItemMeshes?.[k];
      if (mesh && found) mesh.visible = false;
    });
    world.setSnowmanStage?.(save.snowmanStage);
  }
  syncWorldFromSave();

  // ==================== MODULE A: LAKESIDE ICE FISHING STATE MACHINE ====================
  const elFishHud = document.getElementById('fishing-hud');
  const elFishStatus = document.getElementById('fishing-status-text');
  const elFishDot = document.getElementById('fishing-arc-dot');
  const elBtnReel = document.getElementById('btn-fishing-reel');
  const elBtnExitFish = document.getElementById('btn-fishing-exit');

  const fishing = {
    active: false,
    phase: 'IDLE', // IDLE | WAITING | BITING | REELING
    waitTimer: 0,
    tension: 0.5,
    progress: 0,
    holdingReel: false
  };

  function enterFishing() {
    fishing.active = true;
    fishing.phase = 'WAITING';
    fishing.waitTimer = 1.6 + Math.random() * 1.8;
    fishing.tension = 0.5;
    fishing.progress = 0;
    fishing.holdingReel = false;
    elFishHud?.classList.remove('hidden');
    if (elFishStatus) elFishStatus.textContent = '已抛竿，静候冰下浮标动静…';
    sound.playClick();
  }

  function exitFishing() {
    fishing.active = false;
    fishing.phase = 'IDLE';
    fishing.holdingReel = false;
    elFishHud?.classList.add('hidden');
  }

  elBtnReel?.addEventListener('pointerdown', () => {
    fishing.holdingReel = true;
  });
  elBtnReel?.addEventListener('pointerup', () => {
    fishing.holdingReel = false;
  });
  elBtnReel?.addEventListener('pointercancel', () => {
    fishing.holdingReel = false;
  });
  elBtnExitFish?.addEventListener('click', exitFishing);

  function updateFishing(dt, elapsed) {
    // Animate hung birdhouses' birds gently
    world.refs.birdhouseNodes?.forEach((node, idx) => {
      if (node.group.visible) {
        node.bird.position.y = 0.28 + Math.abs(Math.sin(elapsed * 3.2 + idx)) * 0.05;
      }
    });

    if (!fishing.active) return;

    const bob = world.refs.fishingBobber;
    if (fishing.phase === 'WAITING') {
      fishing.waitTimer -= dt;
      if (bob) bob.position.y = 0.02 + Math.sin(elapsed * 2.5) * 0.012;
      if (fishing.waitTimer <= 0) {
        fishing.phase = 'BITING';
        fishing.waitTimer = 3.0;
        triggerHaptic(DESIGN_TOKENS.haptics.bite);
        sound.playCardBeep(true);
        if (elFishStatus) elFishStatus.textContent = '浮标轻颤，鱼儿咬钩了！按住「收线」保持在琥珀区间';
      }
    } else if (fishing.phase === 'BITING' || fishing.phase === 'REELING') {
      if (bob) bob.position.y = -0.02 + Math.sin(elapsed * 18) * 0.03;
      if (fishing.holdingReel) {
        fishing.phase = 'REELING';
        fishing.tension = Math.min(1, fishing.tension + dt * 0.62);
      } else {
        fishing.tension = Math.max(0, fishing.tension - dt * 0.45);
      }

      // Sweet zone: 0.32 .. 0.68
      const inSweet = fishing.tension >= 0.32 && fishing.tension <= 0.68;
      if (inSweet) {
        fishing.progress += dt * 0.48;
      } else if (fishing.phase === 'REELING') {
        fishing.progress += dt * 0.12;
      }

      // Position dot along SVG arc M 24 92 A 86 86 0 0 1 196 92 (center 110,92 r=86, angle PI -> 0)
      if (elFishDot) {
        const ang = Math.PI * (1 - fishing.tension);
        const cx = 110 + Math.cos(ang) * 86;
        const cy = 92 - Math.sin(ang) * 86;
        elFishDot.setAttribute('cx', cx.toFixed(1));
        elFishDot.setAttribute('cy', cy.toFixed(1));
      }

      if (fishing.progress >= 1.0) {
        const species = FISH_SPECIES[Math.floor(Math.random() * FISH_SPECIES.length)];
        save.caughtFish[species.id] = (save.caughtFish[species.id] || 0) + 1;
        save.ecoCredits += species.credit;
        if (save.aquariumFish.length < 12) {
          save.aquariumFish.push(species.id);
          world.addAquariumFish?.(species.colorHex);
        }
        persist();
        triggerHaptic(DESIGN_TOKENS.haptics.success);
        sound.playBell();
        showToast(`钓获「${species.name}」！已收录图鉴并放入生态箱（学分 +${species.credit}）`, 'success');
        exitFishing();
      }
    }
  }

  // ==================== MODULE A: WOODSHOP & PRUNING ====================
  const elWoodshopModal = document.getElementById('woodshop-modal');
  const elWoodMatBar = document.getElementById('woodshop-materials-bar');
  const elWoodGrid = document.getElementById('woodshop-recipes-grid');

  function renderWoodshop() {
    if (elWoodMatBar) {
      elWoodMatBar.textContent = `银杏木段 ${save.materials.ginkgo} · 油松枝 ${save.materials.pine} · 雪松果 ${save.materials.cone}`;
    }
    if (!elWoodGrid) return;
    elWoodGrid.innerHTML = '';
    WOODSHOP_RECIPES.forEach((rec) => {
      const canCraft =
        save.materials.ginkgo >= rec.cost.ginkgo &&
        save.materials.pine >= rec.cost.pine &&
        save.materials.cone >= rec.cost.cone;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vending-item-card';
      btn.innerHTML = `
        <div class="vending-item-name">${rec.name}（已制 ${save.craftedItems[rec.id] || 0}）</div>
        <div class="outfit-desc-sub">${rec.desc}</div>
        <div class="vending-item-price">需：银杏木 ${rec.cost.ginkgo} · 油松枝 ${rec.cost.pine} · 雪松果 ${rec.cost.cone}</div>
      `;
      btn.addEventListener('click', () => {
        if (!canCraft) {
          sound.playCardBeep(false);
          showToast('材料不足，先去林荫道修剪积雪枯枝收集木材吧', 'warn');
          return;
        }
        save.materials.ginkgo -= rec.cost.ginkgo;
        save.materials.pine -= rec.cost.pine;
        save.materials.cone -= rec.cost.cone;
        save.craftedItems[rec.id] = (save.craftedItems[rec.id] || 0) + 1;
        save.ecoCredits += rec.credit;
        persist();
        sound.playBookPack();
        triggerHaptic(DESIGN_TOKENS.haptics.success);
        renderWoodshop();
        showToast(`制作完成：${rec.name}（学分 +${rec.credit}）`, 'success');
      });
      elWoodGrid.appendChild(btn);
    });
  }

  function openWoodshopModal() {
    onModalStateChange(true);
    renderWoodshop();
    elWoodshopModal?.classList.remove('hidden');
    sound.playClick();
  }
  function closeWoodshopModal() {
    onModalStateChange(false);
    elWoodshopModal?.classList.add('hidden');
  }
  document.getElementById('btn-close-woodshop')?.addEventListener('click', closeWoodshopModal);

  function pruneTree(idx) {
    if (save.prunedTrees.includes(idx)) {
      showToast('这棵树的枯枝已清理完毕', 'info');
      return;
    }
    save.prunedTrees.push(idx);
    save.materials.ginkgo += 1;
    save.materials.pine += 1;
    save.materials.cone += 1;
    save.ecoCredits += 5;
    persist();
    sound.playBookPack();
    triggerHaptic(DESIGN_TOKENS.haptics.success);
    showToast('修剪完成，获得银杏木段、油松枝与雪松果（学分 +5）', 'success');
  }

  function hangBirdhouse(idx) {
    if (save.hungBirdhouses.includes(idx)) {
      showToast('越冬木屋已挂好，喜鹊正在栖息', 'info');
      return;
    }
    if ((save.craftedItems.birdhouse || 0) <= 0) {
      showToast('背包暂无「鸟类越冬木屋」，请前往北岸创客木工坊制作', 'warn');
      return;
    }
    save.craftedItems.birdhouse -= 1;
    save.hungBirdhouses.push(idx);
    save.ecoCredits += 10;
    const node = world.refs.birdhouseNodes?.[idx];
    if (node) node.group.visible = true;
    persist();
    sound.playBell();
    triggerHaptic(DESIGN_TOKENS.haptics.success);
    showToast('已将越冬木屋挂上树干，冬日飞鸟前来栖息（学分 +10）', 'success');
  }

  // ==================== MODULE B: SCIENCE LABS (PID & OPTICS) ====================
  const elPidModal = document.getElementById('pid-lab-modal');
  const elPidCanvas = document.getElementById('pid-track-canvas');
  const elPidStatus = document.getElementById('pid-lab-status');
  const pidCtx = elPidCanvas?.getContext('2d');
  let pidAnimId = null;

  function drawPidTrack(carX, carY, err) {
    if (!pidCtx || !elPidCanvas) return;
    const w = elPidCanvas.width;
    const h = elPidCanvas.height;
    pidCtx.fillStyle = '#2B323B';
    pidCtx.fillRect(0, 0, w, h);
    // Wooden track curve
    pidCtx.strokeStyle = 'rgba(229, 169, 92, 0.35)';
    pidCtx.lineWidth = 26;
    pidCtx.beginPath();
    for (let x = 20; x <= w - 20; x += 6) {
      const y = h / 2 + Math.sin(x * 0.022) * 58;
      if (x === 20) pidCtx.moveTo(x, y);
      else pidCtx.lineTo(x, y);
    }
    pidCtx.stroke();
    // Center guide line
    pidCtx.strokeStyle = '#F4F7FA';
    pidCtx.lineWidth = 2;
    pidCtx.stroke();
    // Car
    pidCtx.fillStyle = Math.abs(err) > 22 ? '#e05a47' : '#E5A95C';
    pidCtx.beginPath();
    pidCtx.arc(carX, carY, 8, 0, Math.PI * 2);
    pidCtx.fill();
  }

  function openPidLab() {
    onModalStateChange(true);
    elPidModal?.classList.remove('hidden');
    drawPidTrack(24, 120, 0);
    sound.playClick();
  }
  function closePidLab() {
    cancelAnimationFrame(pidAnimId);
    onModalStateChange(false);
    elPidModal?.classList.add('hidden');
  }
  document.getElementById('btn-close-pid-lab')?.addEventListener('click', closePidLab);

  ['pid-kp', 'pid-ki', 'pid-kd', 'pid-spd'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', (e) => {
      const valSpan = document.getElementById(`${id}-val`);
      if (valSpan) valSpan.textContent = e.target.value;
    });
  });

  document.getElementById('btn-pid-start')?.addEventListener('click', () => {
    cancelAnimationFrame(pidAnimId);
    const kp = parseFloat(document.getElementById('pid-kp')?.value || '1.6');
    const ki = parseFloat(document.getElementById('pid-ki')?.value || '0.08');
    const kd = parseFloat(document.getElementById('pid-kd')?.value || '0.65');
    const spd = parseFloat(document.getElementById('pid-spd')?.value || '2.4');

    let cx = 24;
    let cy = 155;
    let vy = 0;
    let integral = 0;
    let prevErr = 0;
    let maxErr = 0;
    const startMs = performance.now();

    function step() {
      const targetY = 120 + Math.sin(cx * 0.022) * 58;
      const err = targetY - cy;
      maxErr = Math.max(maxErr, Math.abs(err));
      integral += err * 0.016;
      const deriv = (err - prevErr) / 0.016;
      prevErr = err;
      const steer = kp * err + ki * integral + kd * deriv * 0.06;
      vy += (steer * 0.14 - vy) * 0.25;
      cy += vy * 0.18;
      cx += spd * 1.65;
      drawPidTrack(cx, cy, err);

      if (cx < 520) {
        pidAnimId = requestAnimationFrame(step);
      } else {
        const sec = ((performance.now() - startMs) / 1000).toFixed(2);
        if (maxErr < 26) {
          save.labSolved.pid = true;
          save.ecoCredits += 10;
          persist();
          sound.playBell();
          if (elPidStatus) elPidStatus.textContent = `循迹成功！用时 ${sec}s，已解锁《PID 循迹手札》`;
          showToast(`301 循迹挑战通过（${sec}s）`, 'success');
        } else {
          sound.playCardBeep(false);
          if (elPidStatus) elPidStatus.textContent = `偏移过大（${Math.round(maxErr)}px），建议微调 Kp 与 Kd`;
        }
      }
    }
    pidAnimId = requestAnimationFrame(step);
  });

  // 201 Optics Tyndall Laser Puzzle
  const elOptModal = document.getElementById('optics-lab-modal');
  const elOptCanvas = document.getElementById('optics-bench-canvas');
  const elOptStatus = document.getElementById('optics-lab-status');
  const optCtx = elOptCanvas?.getContext('2d');

  function renderOpticsPuzzle() {
    if (!optCtx || !elOptCanvas) return;
    const m1 = parseFloat(document.getElementById('opt-m1')?.value || '45');
    const p1 = parseFloat(document.getElementById('opt-p1')?.value || '15');
    const m2 = parseFloat(document.getElementById('opt-m2')?.value || '135');
    const m1El = document.getElementById('opt-m1-val');
    const p1El = document.getElementById('opt-p1-val');
    const m2El = document.getElementById('opt-m2-val');
    if (m1El) m1El.textContent = `${m1}°`;
    if (p1El) p1El.textContent = `${p1}°`;
    if (m2El) m2El.textContent = `${m2}°`;

    const w = elOptCanvas.width;
    const h = elOptCanvas.height;
    optCtx.fillStyle = '#20262e';
    optCtx.fillRect(0, 0, w, h);

    // Emitter (40, 200) -> Mirror A (180, 200) -> Prism B (180, 75) -> Mirror C (360, 75 + offset) -> Receiver (490, 195)
    const dir1 = (m1 - 45) * 0.04;
    const bx = 180 + Math.sin(dir1) * 90;
    const by = 75;
    const dir2 = (p1 - 12) * 0.035;
    const cx = 360;
    const cy = 75 + Math.sin(dir2) * 65;
    const dir3 = (m2 - 135) * 0.045;
    const rx = 490;
    const ry = 195 + Math.sin(dir3) * 80;

    // Draw Tyndall glow laser
    optCtx.save();
    optCtx.shadowColor = '#E5A95C';
    optCtx.shadowBlur = 12;
    optCtx.strokeStyle = '#E5A95C';
    optCtx.lineWidth = 2.5;
    optCtx.beginPath();
    optCtx.moveTo(40, 200);
    optCtx.lineTo(180, 200);
    optCtx.lineTo(bx, by);
    optCtx.lineTo(cx, cy);
    optCtx.lineTo(rx, ry);
    optCtx.stroke();
    optCtx.restore();

    // Draw optical elements
    optCtx.fillStyle = '#F4F7FA';
    optCtx.fillRect(30, 194, 16, 12);
    optCtx.fillRect(172, 194, 16, 12);
    optCtx.fillRect(bx - 8, by - 8, 16, 16);
    optCtx.fillRect(cx - 8, cy - 8, 16, 16);

    // Receiver
    const hit = Math.abs(rx - 490) < 12 && Math.abs(ry - 195) < 16 && Math.abs(bx - 180) < 18 && Math.abs(cy - 75) < 18;
    optCtx.strokeStyle = hit ? '#E5A95C' : '#3A5A54';
    optCtx.lineWidth = 2.5;
    optCtx.beginPath();
    optCtx.arc(490, 195, 14, 0, Math.PI * 2);
    optCtx.stroke();

    if (hit && !save.labSolved.optics) {
      save.labSolved.optics = true;
      save.ecoCredits += 12;
      persist();
      sound.playBell();
      if (elOptStatus) elOptStatus.textContent = '光束命中接收器！已解锁《丁达尔光学手札》';
      showToast('201 光学实验通关，解锁科研手札', 'success');
    }
  }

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
    onModalStateChange(true);
    elOptModal?.classList.remove('hidden');
    renderOpticsPuzzle();
    sound.playClick();
  }
  function closeOpticsLab() {
    onModalStateChange(false);
    elOptModal?.classList.add('hidden');
  }
  document.getElementById('btn-close-optics-lab')?.addEventListener('click', closeOpticsLab);

  // ==================== MODULE C: CAMERA, POSTCARDS, LOST&FOUND, SNOWMAN ====================
  const elCamOverlay = document.getElementById('camera-overlay');
  const elCamPoem = document.getElementById('camera-poem-tag');
  const elCorkModal = document.getElementById('corkboard-modal');
  const elCorkGrid = document.getElementById('corkboard-grid');
  let camFilter = 'warm';

  function openCameraViewfinder(gameMinutes) {
    elCamOverlay?.classList.remove('hidden');
    elCamOverlay?.classList.toggle('filter-warm', camFilter === 'warm');
    elCamOverlay?.classList.toggle('filter-night', camFilter === 'night');
    const match = POETIC_PROMPTS.find((p) => p.check(player.pos, gameMinutes)) || POETIC_PROMPTS[3];
    if (elCamPoem) elCamPoem.textContent = match.text;
    sound.playClick();
  }

  function closeCameraViewfinder() {
    elCamOverlay?.classList.add('hidden');
  }

  document.querySelectorAll('.cam-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      camFilter = btn.dataset.filter || 'warm';
      document.querySelectorAll('.cam-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      elCamOverlay?.classList.toggle('filter-warm', camFilter === 'warm');
      elCamOverlay?.classList.toggle('filter-night', camFilter === 'night');
    });
  });

  document.getElementById('btn-camera-close')?.addEventListener('click', closeCameraViewfinder);
  document.getElementById('btn-camera-album')?.addEventListener('click', () => {
    closeCameraViewfinder();
    openPracticeDrawer('journal');
  });

  document.getElementById('btn-camera-shutter')?.addEventListener('click', () => {
    // Synchronous render + capture so preserveDrawingBuffer stays false
    renderer.render(scene, camera);
    const shotUrl = renderer.domElement.toDataURL('image/jpeg', 0.72);
    const caption = elCamPoem?.textContent || '山大冬日剪影';
    const d = new Date();
    const stamp = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    save.postcards.unshift({ url: shotUrl, caption, filter: camFilter, stamp });
    if (save.postcards.length > 12) save.postcards.pop();
    save.ecoCredits += 4;
    persist();
    triggerHaptic(DESIGN_TOKENS.haptics.shutter);
    sound.playBookPack();
    showToast(`已生成明信片「${caption}」并收入手账`, 'success');
  });

  function openCorkboardModal() {
    onModalStateChange(true);
    if (elCorkGrid) {
      elCorkGrid.innerHTML = save.postcards.length
        ? save.postcards
            .map(
              (pc) => `<div class="postcard-tile">
                <img src="${pc.url}" alt="${pc.caption}" />
                <div class="postcard-meta"><strong>${pc.caption}</strong><br/>山西大学 · ${pc.stamp}</div>
              </div>`
            )
            .join('')
        : '<div class="timetable-note">暂无明信片，打开随身相机拍一张冬日校园吧。</div>';
    }
    elCorkModal?.classList.remove('hidden');
    sound.playClick();
  }
  function closeCorkboardModal() {
    onModalStateChange(false);
    elCorkModal?.classList.add('hidden');
  }
  document.getElementById('btn-close-corkboard')?.addEventListener('click', closeCorkboardModal);

  function collectLostItem(target) {
    const key = target.lostKey;
    if (!key || save.lostFound[key]) return;
    save.lostFound[key] = true;
    save.ecoCredits += 6;
    if (target.mesh) target.mesh.visible = false;
    persist();
    sound.playBell();
    triggerHaptic(DESIGN_TOKENS.haptics.success);
    showToast(`已拾取并归还「${target.lostTitle}」，${target.lostOwner}向你致谢（学分 +6）`, 'success');
  }

  function advanceSnowman() {
    if (save.snowmanStage >= 3) {
      showToast('雪人已经装扮完成，在冬日广场散发暖光', 'info');
      return;
    }
    save.snowmanStage += 1;
    save.ecoCredits += 5;
    world.setSnowmanStage?.(save.snowmanStage);
    persist();
    sound.playBookPack();
    triggerHaptic(DESIGN_TOKENS.haptics.success);
    const msgs = [
      '滚好了扎实的大雪球底座',
      '堆起了雪人身体与圆圆的脑袋',
      '戴上红围巾与松果装饰，雪人点亮了暖光'
    ];
    showToast(msgs[save.snowmanStage - 1], 'success');
  }

  // ==================== PRACTICE SLIDE-OVER DRAWER ====================
  const elDrawer = document.getElementById('practice-drawer');
  const elDrawerBody = document.getElementById('practice-drawer-body');
  const elCreditsLbl = document.getElementById('practice-credits-label');
  let activeTab = 'atlas';

  function renderPracticeDrawer() {
    if (elCreditsLbl) elCreditsLbl.textContent = `生态与实践学分 ${save.ecoCredits}`;
    if (!elDrawerBody) return;

    if (activeTab === 'atlas') {
      elDrawerBody.innerHTML = FISH_SPECIES.map((sp) => {
        const count = save.caughtFish[sp.id] || 0;
        return `<div class="drawer-card">
          <div class="drawer-card-head">
            <span class="drawer-card-title">${sp.name}</span>
            <span class="drawer-card-tag ${count > 0 ? 'amber' : ''}">${count > 0 ? `已钓获 ${count}` : '未发现'}</span>
          </div>
          ${fishSvgArt(sp.colorHex)}
          <div class="drawer-card-desc">${sp.desc}</div>
        </div>`;
      }).join('');
    } else if (activeTab === 'woodshop') {
      elDrawerBody.innerHTML = `
        <div class="drawer-card">
          <div class="drawer-card-head"><span class="drawer-card-title">林木材料</span><span class="drawer-card-tag">林荫道修剪获取</span></div>
          <div class="drawer-card-desc">银杏木段：${save.materials.ginkgo} · 油松枝：${save.materials.pine} · 雪松果：${save.materials.cone}</div>
        </div>
        ${WOODSHOP_RECIPES.map(
          (r) => `<div class="drawer-card">
            <div class="drawer-card-head"><span class="drawer-card-title">${r.name}</span><span class="drawer-card-tag amber">已制作 ${save.craftedItems[r.id] || 0}</span></div>
            <div class="drawer-card-desc">${r.desc}</div>
          </div>`
        ).join('')}
        <div class="drawer-card">
          <div class="drawer-card-head"><span class="drawer-card-title">越冬木屋生态</span><span class="drawer-card-tag">${save.hungBirdhouses.length} / 3 已悬挂</span></div>
          <div class="drawer-card-desc">在林荫道树干悬挂木屋后，喜鹊与松鼠会前来栖息。</div>
        </div>`;
    } else if (activeTab === 'labs') {
      elDrawerBody.innerHTML = `
        <div class="drawer-card">
          <div class="drawer-card-head"><span class="drawer-card-title">301 嵌入式 PID 循迹</span><span class="drawer-card-tag ${save.labSolved.pid ? 'amber' : ''}">${save.labSolved.pid ? '已解锁' : '未完成'}</span></div>
          <div class="drawer-card-desc">比例 Kp 决定响应速度，微分 Kd 抑制弯道过冲与抖动，积分 Ki 消除稳态误差。</div>
        </div>
        <div class="drawer-card">
          <div class="drawer-card-head"><span class="drawer-card-title">201 物理光学丁达尔实验</span><span class="drawer-card-tag ${save.labSolved.optics ? 'amber' : ''}">${save.labSolved.optics ? '已解锁' : '未完成'}</span></div>
          <div class="drawer-card-desc">利用平面镜全反射与三棱镜折射角调节光路，激光穿过微粒形成清晰丁达尔光束。</div>
        </div>`;
    } else if (activeTab === 'journal') {
      elDrawerBody.innerHTML = save.postcards.length
        ? save.postcards
            .map(
              (pc) => `<div class="drawer-card">
                <div class="drawer-card-head"><span class="drawer-card-title">${pc.caption}</span><span class="drawer-card-tag amber">${pc.stamp}</span></div>
                <img src="${pc.url}" alt="${pc.caption}" style="width:100%;border-radius:6px;" />
              </div>`
            )
            .join('')
        : '<div class="drawer-card"><div class="drawer-card-desc">暂未拍摄明信片。点击触屏右侧小图标或进入自由取景拍下冬日校园。</div></div>';
    }
  }

  function openPracticeDrawer(tab = activeTab) {
    activeTab = tab;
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

  function isAnyModalOpen() {
    return Boolean(
      (elDrawer && !elDrawer.classList.contains('hidden')) ||
        (elWoodshopModal && !elWoodshopModal.classList.contains('hidden')) ||
        (elPidModal && !elPidModal.classList.contains('hidden')) ||
        (elOptModal && !elOptModal.classList.contains('hidden')) ||
        (elCorkModal && !elCorkModal.classList.contains('hidden'))
    );
  }

  function closeAll() {
    closePracticeDrawer();
    closeWoodshopModal();
    closePidLab();
    closeOpticsLab();
    closeCorkboardModal();
    closeCameraViewfinder();
    exitFishing();
  }

  return {
    fishing,
    update: updateFishing,
    enterFishing,
    exitFishing,
    setFishingHold: (h) => {
      fishing.holdingReel = h;
    },
    openWoodshopModal,
    pruneTree,
    hangBirdhouse,
    openPidLab,
    openOpticsLab,
    openCameraViewfinder,
    openCorkboardModal,
    collectLostItem,
    advanceSnowman,
    openPracticeDrawer,
    closeAll,
    isAnyModalOpen
  };
}
