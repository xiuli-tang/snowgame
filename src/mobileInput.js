import * as THREE from 'three';
import { DESIGN_TOKENS, LINE_ICONS } from './designTokens.js';

export function triggerHaptic(pattern = DESIGN_TOKENS.haptics.tap) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch (_) {}
  }
}

export function createMobileInput({ scene, player, hooks }) {
  const elLayer = document.getElementById('mobile-touch-layer');
  const elMoveZone = document.getElementById('touch-move-zone');
  const elLookZone = document.getElementById('touch-look-zone');
  const elRing = document.getElementById('joystick-ring');
  const elKnob = document.getElementById('joystick-knob');

  const elPrimaryBtn = document.getElementById('touch-btn-primary');
  const elPrimaryIcon = document.getElementById('touch-primary-icon');
  const elPrimaryLabel = document.getElementById('touch-primary-label');

  const elSecABtn = document.getElementById('touch-btn-sec-a');
  const elSecAIcon = document.getElementById('touch-sec-a-icon');
  const elSecALabel = document.getElementById('touch-sec-a-label');

  const elSecBBtn = document.getElementById('touch-btn-sec-b');
  const elSecBIcon = document.getElementById('touch-sec-b-icon');
  const elSecBLabel = document.getElementById('touch-sec-b-label');

  const elRadial = document.getElementById('touch-radial-menu');

  // 3D dashed parabolic trajectory line for snowball charge preview
  const arcPoints = Array.from({ length: 22 }, () => new THREE.Vector3());
  const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPoints);
  const arcMat = new THREE.LineDashedMaterial({
    color: 0xe5a95c,
    dashSize: 0.25,
    gapSize: 0.16,
    transparent: true,
    opacity: 0.85
  });
  const arcLine = new THREE.Line(arcGeo, arcMat);
  arcLine.visible = false;
  scene.add(arcLine);

  const state = {
    mode: 'auto', // 'auto' | 'on' | 'off'
    enabled: false,
    moveX: 0,
    moveY: 0,
    sprint: false,
    lookDX: 0,
    lookDY: 0,
    heldItem: 'camera', // 'coffee' | 'treats' | 'camera' | 'snowball'
    chargingSnowball: false,
    snowballCharge: 0,
    contextId: '__init__',
    contextLabel: '跳跃'
  };

  function detectTouchDevice() {
    return (
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 860)
    );
  }

  function refreshVisibility(isStarted, isPausedModal) {
    const shouldShow =
      isStarted &&
      !isPausedModal &&
      (state.mode === 'on' || (state.mode === 'auto' && detectTouchDevice()));
    state.enabled = shouldShow;
    if (elLayer) {
      elLayer.classList.toggle('hidden', !shouldShow);
      elLayer.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
    }
    if (!shouldShow) {
      arcLine.visible = false;
      elRadial?.classList.add('hidden');
    }
  }

  function setMode(nextMode) {
    state.mode = nextMode;
  }

  // ==================== LEFT-HALF INVISIBLE-TO-SUBTLE JOYSTICK ====================
  let joyPointerId = null;
  let joyOriginX = 0;
  let joyOriginY = 0;
  let joyFadeTimer = null;

  function updateJoystickVisual(dx, dy) {
    const R = DESIGN_TOKENS.touch.joystickRadiusPx;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, R);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    if (elKnob) elKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    const ratio = clamped / R;
    state.moveX = clamped > 4 ? kx / R : 0;
    state.moveY = clamped > 4 ? -ky / R : 0;
    state.sprint = ratio >= DESIGN_TOKENS.touch.sprintThreshold;
    elRing?.classList.toggle('sprinting', state.sprint);
  }

  elMoveZone?.addEventListener('pointerdown', (e) => {
    if (!state.enabled || joyPointerId !== null) return;
    joyPointerId = e.pointerId;
    elMoveZone.setPointerCapture(e.pointerId);
    joyOriginX = e.clientX;
    joyOriginY = e.clientY;
    clearTimeout(joyFadeTimer);
    if (elRing) {
      elRing.style.left = `${joyOriginX}px`;
      elRing.style.top = `${joyOriginY}px`;
      elRing.classList.add('visible');
    }
    updateJoystickVisual(0, 0);
  });

  elMoveZone?.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    updateJoystickVisual(e.clientX - joyOriginX, e.clientY - joyOriginY);
  });

  function endJoystick(e) {
    if (e.pointerId !== joyPointerId) return;
    joyPointerId = null;
    state.moveX = 0;
    state.moveY = 0;
    state.sprint = false;
    if (elKnob) elKnob.style.transform = 'translate(0px, 0px)';
    elRing?.classList.remove('sprinting');
    joyFadeTimer = setTimeout(() => {
      elRing?.classList.remove('visible');
    }, DESIGN_TOKENS.motion.joystickFadeMs);
  }
  elMoveZone?.addEventListener('pointerup', endJoystick);
  elMoveZone?.addEventListener('pointercancel', endJoystick);

  // ==================== RIGHT-HALF SWIPE CAMERA LOOK ====================
  let lookPointerId = null;
  let lastLookX = 0;
  let lastLookY = 0;

  elLookZone?.addEventListener('pointerdown', (e) => {
    if (!state.enabled || lookPointerId !== null) return;
    lookPointerId = e.pointerId;
    lastLookX = e.clientX;
    lastLookY = e.clientY;
    elLookZone.setPointerCapture(e.pointerId);
  });

  elLookZone?.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookPointerId) return;
    const dx = e.clientX - lastLookX;
    const dy = e.clientY - lastLookY;
    lastLookX = e.clientX;
    lastLookY = e.clientY;
    state.lookDX += dx * DESIGN_TOKENS.touch.lookSensitivity;
    state.lookDY += dy * DESIGN_TOKENS.touch.lookSensitivity;
  });

  function endLook(e) {
    if (e.pointerId !== lookPointerId) return;
    lookPointerId = null;
  }
  elLookZone?.addEventListener('pointerup', endLook);
  elLookZone?.addEventListener('pointercancel', endLook);

  // ==================== CONTEXT-SENSITIVE 3-BUTTON FAN CLUSTER ====================
  function resolvePrimaryVisual(target) {
    if (!target) return { icon: LINE_ICONS.jump, label: '跳跃', active: false };
    const id = target.id;
    if (id === 'vehicle') return { icon: LINE_ICONS.ride, label: '上车', active: true };
    if (id === 'iceFishing') return { icon: LINE_ICONS.fish, label: '垂钓', active: true };
    if (id === 'pruneTree') return { icon: LINE_ICONS.prune, label: '修剪', active: true };
    if (id === 'woodshop') return { icon: LINE_ICONS.craft, label: '木工', active: true };
    if (id === 'labPhysics' || id === 'labRobot' || id === 'labAI') {
      return { icon: LINE_ICONS.lab, label: '实验', active: true };
    }
    if (id === 'libraryBookshelf') return { icon: LINE_ICONS.book, label: '取书', active: true };
    if (id === 'npcStudent' || id === 'campusCat' || id === 'neighborDorm') {
      return { icon: LINE_ICONS.talk, label: '交谈', active: true };
    }
    if (id === 'snowmanSpot') return { icon: LINE_ICONS.snowman, label: '雪人', active: true };
    if (id === 'lostItem') return { icon: LINE_ICONS.lost, label: '拾取', active: true };
    return { icon: LINE_ICONS.interact, label: '互动', active: true };
  }

  function updateContext(hoverTarget, inSportsMode, isFishingMode) {
    const nextId = hoverTarget ? `${hoverTarget.id}:${hoverTarget.label}` : null;
    if (nextId !== state.contextId) {
      state.contextId = nextId;
      const vis = isFishingMode
        ? { icon: LINE_ICONS.fish, label: '收线', active: true }
        : resolvePrimaryVisual(hoverTarget);
      if (elPrimaryIcon) elPrimaryIcon.innerHTML = vis.icon;
      if (elPrimaryLabel) elPrimaryLabel.textContent = vis.label;
      elPrimaryBtn?.classList.toggle('context-active', vis.active);
      if (vis.active) triggerHaptic(DESIGN_TOKENS.haptics.morph);
    }

    // Secondary A: Sports hit / Snowball throw / View toggle
    if (inSportsMode) {
      if (elSecAIcon) elSecAIcon.innerHTML = LINE_ICONS.sport;
      if (elSecALabel) elSecALabel.textContent = '击球';
    } else if (state.heldItem === 'snowball') {
      if (elSecAIcon) elSecAIcon.innerHTML = LINE_ICONS.snowball;
      if (elSecALabel) elSecALabel.textContent = '雪球';
    } else {
      if (elSecAIcon) elSecAIcon.innerHTML = LINE_ICONS.view;
      if (elSecALabel) elSecALabel.textContent = '视角';
    }

    // Secondary B: Handheld Item
    const itemMap = {
      coffee: { icon: LINE_ICONS.coffee, label: '咖啡' },
      treats: { icon: LINE_ICONS.treats, label: '宠粮' },
      camera: { icon: LINE_ICONS.camera, label: '相机' },
      snowball: { icon: LINE_ICONS.snowball, label: '雪球' }
    };
    const itemVis = itemMap[state.heldItem] || itemMap.snowball;
    if (elSecBIcon) elSecBIcon.innerHTML = itemVis.icon;
    if (elSecBLabel) elSecBLabel.textContent = itemVis.label;
  }

  // Primary Action Press/Hold
  elPrimaryBtn?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    triggerHaptic(DESIGN_TOKENS.haptics.tap);
    hooks.onPrimaryDown?.();
  });
  elPrimaryBtn?.addEventListener('pointerup', (e) => {
    e.stopPropagation();
    hooks.onPrimaryUp?.();
  });

  // Secondary A: Hold to charge snowball arc OR tap for sports/view
  elSecABtn?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    triggerHaptic(DESIGN_TOKENS.haptics.tap);
    if (hooks.isSportsActive?.()) {
      hooks.onSportsAction?.();
      return;
    }
    if (state.heldItem === 'snowball') {
      state.chargingSnowball = true;
      state.snowballCharge = 0.2;
      arcLine.visible = true;
    } else {
      hooks.onToggleView?.();
    }
  });

  function releaseSecA(e) {
    e.stopPropagation();
    if (state.chargingSnowball) {
      state.chargingSnowball = false;
      arcLine.visible = false;
      hooks.onThrowSnowball?.(0.75 + state.snowballCharge * 0.65);
    }
  }
  elSecABtn?.addEventListener('pointerup', releaseSecA);
  elSecABtn?.addEventListener('pointercancel', releaseSecA);

  // Secondary B: Short tap uses held item; 320ms long press opens 4-slot radial wheel
  let radialTimer = null;
  let radialOpened = false;

  elSecBBtn?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    radialOpened = false;
    radialTimer = setTimeout(() => {
      radialOpened = true;
      triggerHaptic(DESIGN_TOKENS.haptics.morph);
      elRadial?.classList.remove('hidden');
      document.querySelectorAll('.radial-slot').forEach((s) => {
        s.classList.toggle('active', s.dataset.item === state.heldItem);
      });
    }, DESIGN_TOKENS.touch.longPressMs);
  });

  elSecBBtn?.addEventListener('pointerup', (e) => {
    e.stopPropagation();
    clearTimeout(radialTimer);
    if (!radialOpened) {
      triggerHaptic(DESIGN_TOKENS.haptics.tap);
      hooks.onUseHeldItem?.(state.heldItem);
    }
  });
  elSecBBtn?.addEventListener('pointercancel', () => clearTimeout(radialTimer));

  document.querySelectorAll('.radial-slot').forEach((slot) => {
    slot.addEventListener('pointerdown', (e) => e.stopPropagation());
    slot.addEventListener('click', (e) => {
      e.stopPropagation();
      const chosen = slot.dataset.item;
      if (chosen) {
        state.heldItem = chosen;
        triggerHaptic(DESIGN_TOKENS.haptics.tap);
        elRadial?.classList.add('hidden');
        hooks.onSelectHeldItem?.(chosen);
      }
    });
  });

  // Update snowball dashed arc preview when charging
  function update(dt) {
    if (state.chargingSnowball) {
      state.snowballCharge = Math.min(1, state.snowballCharge + dt * 1.15);
      const speed = 15.5 * (0.75 + state.snowballCharge * 0.65);
      const dir = new THREE.Vector3(
        -Math.sin(player.yaw) * Math.cos(player.pitch),
        Math.sin(player.pitch) + 0.28,
        -Math.cos(player.yaw) * Math.cos(player.pitch)
      ).normalize();
      const start = new THREE.Vector3(player.pos.x, player.pos.y + 1.4, player.pos.z);
      const posAttr = arcGeo.attributes.position;
      for (let i = 0; i < 22; i++) {
        const t = i * 0.08;
        posAttr.setXYZ(
          i,
          start.x + dir.x * speed * t,
          Math.max(0.05, start.y + dir.y * speed * t - 0.5 * 14.5 * t * t),
          start.z + dir.z * speed * t
        );
      }
      posAttr.needsUpdate = true;
      arcLine.computeLineDistances();
    }
  }

  function consumeLookDelta() {
    const dx = state.lookDX;
    const dy = state.lookDY;
    state.lookDX = 0;
    state.lookDY = 0;
    return { dx, dy };
  }

  return {
    state,
    setMode,
    refreshVisibility,
    updateContext,
    update,
    consumeLookDelta
  };
}
