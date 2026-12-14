import * as THREE from 'three';
import { DESIGN_TOKENS, LINE_ICONS } from './designTokens.js';

export function triggerHaptic(pattern = DESIGN_TOKENS.haptics.tap) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch (_) {}
  }
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function createMobileInput({ scene, player, hooks }) {
  const T = DESIGN_TOKENS.touch;

  const elLayer = document.getElementById('mobile-touch-layer');
  const elMoveZone = document.getElementById('touch-move-zone');
  const elLookZone = document.getElementById('touch-look-zone');
  const elRing = document.getElementById('joystick-ring');
  const elKnob = document.getElementById('joystick-knob');

  const elPrimaryBtn = document.getElementById('touch-btn-primary');
  const elPrimaryIcon = document.getElementById('touch-primary-icon');
  const elPrimaryLabel = document.getElementById('touch-primary-label');

  const elContextPill = document.getElementById('touch-context-pill');
  const elContextIcon = document.getElementById('touch-context-icon');
  const elContextText = document.getElementById('touch-context-text');

  const elCancelZone = document.getElementById('touch-cancel-zone');

  const elSecABtn = document.getElementById('touch-btn-sec-a');
  const elSecAIcon = document.getElementById('touch-sec-a-icon');
  const elSecALabel = document.getElementById('touch-sec-a-label');

  const elSecBBtn = document.getElementById('touch-btn-sec-b');
  const elSecBIcon = document.getElementById('touch-sec-b-icon');
  const elSecBLabel = document.getElementById('touch-sec-b-label');

  const elRadial = document.getElementById('touch-radial-menu');

  // 3D dashed parabolic trajectory line for hold-and-drag snowball aiming
  const arcPoints = Array.from({ length: 22 }, () => new THREE.Vector3());
  const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPoints);
  const arcMat = new THREE.LineDashedMaterial({
    color: 0xe5a95c,
    dashSize: 0.25,
    gapSize: 0.16,
    transparent: true,
    opacity: 0.88
  });
  const arcLine = new THREE.Line(arcGeo, arcMat);
  arcLine.visible = false;
  scene.add(arcLine);

  const state = {
    mode: 'auto', // 'auto' | 'on' | 'off'
    enabled: false,
    moveX: 0,
    moveY: 0,
    rawRatio: 0,
    sprint: false,
    sprintAccumMs: 0,
    lookDX: 0,
    lookDY: 0,
    heldItem: 'camera', // 'coffee' | 'rover' | 'camera' | 'snowball'
    chargingSnowball: false,
    cancelCharge: false,
    snowballCharge: 0,
    fishingMode: false,
    contextId: '__init__'
  };

  let currentHoverTarget = null;
  let joyPointerId = null;
  let joyOriginX = 0;
  let joyOriginY = 0;
  let joyFadeTimer = null;

  let lookPointerId = null;
  let lastLookX = 0;
  let lastLookY = 0;

  let secAPointerId = null;
  let secAStartY = 0;
  let secALastX = 0;
  let secALastY = 0;

  let secBPointerId = null;
  let secBCenterX = 0;
  let secBCenterY = 0;
  let radialTimer = null;
  let radialOpened = false;
  let radialCandidate = 'camera';

  function detectTouchDevice() {
    return (
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 860)
    );
  }

  // ==================== FULL ANOMALY & FOCUS-LOSS RESET ====================
  function resetAllInputs() {
    joyPointerId = null;
    lookPointerId = null;
    secAPointerId = null;
    secBPointerId = null;
    clearTimeout(joyFadeTimer);
    clearTimeout(radialTimer);
    radialOpened = false;

    state.moveX = 0;
    state.moveY = 0;
    state.rawRatio = 0;
    state.sprint = false;
    state.sprintAccumMs = 0;
    state.lookDX = 0;
    state.lookDY = 0;
    state.chargingSnowball = false;
    state.cancelCharge = false;
    state.snowballCharge = 0;

    if (elKnob) elKnob.style.transform = 'translate(0px, 0px)';
    elRing?.classList.remove('visible', 'sprinting');
    arcLine.visible = false;
    elCancelZone?.classList.add('hidden');
    elCancelZone?.classList.remove('armed');
    elRadial?.classList.add('hidden');
    hooks.onPrimaryUp?.();
  }

  window.addEventListener('blur', resetAllInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetAllInputs();
  });

  function refreshVisibility(isStarted, isPausedModal) {
    const shouldShow =
      isStarted &&
      !isPausedModal &&
      (state.mode === 'on' || (state.mode === 'auto' && detectTouchDevice()));
    if (state.enabled && !shouldShow) {
      resetAllInputs();
    }
    state.enabled = shouldShow;
    if (elLayer) {
      elLayer.classList.toggle('hidden', !shouldShow);
      elLayer.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
    }
  }

  function setMode(nextMode) {
    state.mode = nextMode;
    if (nextMode === 'off') resetAllInputs();
  }

  // ==================== LEFT-HALF JOYSTICK (SAFE CLAMP + DYNAMIC FOLLOW + HYSTERESIS) ====================
  function isInSystemEdgeGuard(x, y) {
    const g = T.edgeGuardPx;
    return x < g || x > window.innerWidth - g || y > window.innerHeight - 20;
  }

  function clampJoystickOrigin(x, y) {
    const maxX = Math.max(T.safeBounds.minX + 20, window.innerWidth * T.safeBounds.maxXRatio);
    const maxY = Math.max(T.safeBounds.minY + 20, window.innerHeight - T.safeBounds.bottomPad);
    return {
      x: clamp(x, T.safeBounds.minX, maxX),
      y: clamp(y, T.safeBounds.minY, maxY)
    };
  }

  function syncRingPosition() {
    if (elRing) {
      elRing.style.left = `${joyOriginX}px`;
      elRing.style.top = `${joyOriginY}px`;
    }
  }

  function updateJoystickFromPointer(clientX, clientY) {
    const R = T.joystickRadiusPx;
    let dx = clientX - joyOriginX;
    let dy = clientY - joyOriginY;
    let dist = Math.hypot(dx, dy);

    // Dynamic follow base when thumb drags past R so reversing thumb direction has zero slack
    if (dist > R) {
      const shift = (dist - R) * T.joystickFollowGain;
      const ux = dx / dist;
      const uy = dy / dist;
      const clampedOrigin = clampJoystickOrigin(joyOriginX + ux * shift, joyOriginY + uy * shift);
      joyOriginX = clampedOrigin.x;
      joyOriginY = clampedOrigin.y;
      syncRingPosition();
      dx = clientX - joyOriginX;
      dy = clientY - joyOriginY;
      dist = Math.hypot(dx, dy);
    }

    const clamped = Math.min(dist, R);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    if (elKnob) elKnob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;

    state.rawRatio = clamped / R;
    if (clamped <= T.joystickDeadzonePx) {
      state.moveX = 0;
      state.moveY = 0;
    } else {
      const norm = (clamped - T.joystickDeadzonePx) / (R - T.joystickDeadzonePx);
      const curved = Math.pow(norm, T.joystickResponsePow);
      state.moveX = Math.cos(ang) * curved;
      state.moveY = -Math.sin(ang) * curved;
    }
  }

  elMoveZone?.addEventListener('pointerdown', (e) => {
    if (!state.enabled || joyPointerId !== null) return;
    if (isInSystemEdgeGuard(e.clientX, e.clientY)) return;
    joyPointerId = e.pointerId;
    try {
      elMoveZone.setPointerCapture(e.pointerId);
    } catch (_) {}
    const safe = clampJoystickOrigin(e.clientX, e.clientY);
    joyOriginX = safe.x;
    joyOriginY = safe.y;
    clearTimeout(joyFadeTimer);
    syncRingPosition();
    elRing?.classList.add('visible');
    updateJoystickFromPointer(e.clientX, e.clientY);
  });

  elMoveZone?.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    updateJoystickFromPointer(e.clientX, e.clientY);
  });

  function endJoystick(e) {
    if (e.pointerId !== joyPointerId) return;
    joyPointerId = null;
    state.moveX = 0;
    state.moveY = 0;
    state.rawRatio = 0;
    state.sprint = false;
    state.sprintAccumMs = 0;
    if (elKnob) elKnob.style.transform = 'translate(0px, 0px)';
    elRing?.classList.remove('sprinting');
    joyFadeTimer = setTimeout(() => {
      elRing?.classList.remove('visible');
    }, DESIGN_TOKENS.motion.joystickFadeMs);
  }
  elMoveZone?.addEventListener('pointerup', endJoystick);
  elMoveZone?.addEventListener('pointercancel', endJoystick);
  elMoveZone?.addEventListener('lostpointercapture', endJoystick);

  // ==================== RIGHT-HALF SWIPE CAMERA LOOK ====================
  elLookZone?.addEventListener('pointerdown', (e) => {
    if (!state.enabled || lookPointerId !== null) return;
    if (!elRadial?.classList.contains('hidden')) {
      elRadial.classList.add('hidden');
    }
    lookPointerId = e.pointerId;
    lastLookX = e.clientX;
    lastLookY = e.clientY;
    try {
      elLookZone.setPointerCapture(e.pointerId);
    } catch (_) {}
  });

  elLookZone?.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookPointerId) return;
    const dx = e.clientX - lastLookX;
    const dy = e.clientY - lastLookY;
    lastLookX = e.clientX;
    lastLookY = e.clientY;
    state.lookDX += dx * T.lookSensitivity;
    state.lookDY += dy * T.lookSensitivity;
  });

  function endLook(e) {
    if (e.pointerId !== lookPointerId) return;
    lookPointerId = null;
  }
  elLookZone?.addEventListener('pointerup', endLook);
  elLookZone?.addEventListener('pointercancel', endLook);
  elLookZone?.addEventListener('lostpointercapture', endLook);

  // ==================== DECOUPLED JUMP vs. FLOATING CONTEXT PILL ====================
  function resolveContextPillVisual(target) {
    const id = target.id;
    if (id === 'vehicle') return { icon: LINE_ICONS.ride, label: '上车' };
    if (id === 'iceFishing') return { icon: LINE_ICONS.fish, label: '湖畔冰钓' };
    if (id === 'labPhysics') return { icon: LINE_ICONS.lab, label: '201 光学实验' };
    if (id === 'labRobot') return { icon: LINE_ICONS.lab, label: '301 循迹实验' };
    if (id === 'labAI') return { icon: LINE_ICONS.lab, label: '算力机房' };
    if (id === 'libraryBookshelf') return { icon: LINE_ICONS.book, label: '取阅书籍' };
    if (id === 'aquarium') return { icon: LINE_ICONS.fish, label: '生态鱼缸' };
    if (id === 'dormCorkboard') return { icon: LINE_ICONS.camera, label: '光影软木板' };
    if (id === 'snowmanSpot') return { icon: LINE_ICONS.snowman, label: '堆塑雪人' };
    if (id === 'npcStudent' || id === 'campusCat' || id === 'neighborDorm') {
      return { icon: LINE_ICONS.talk, label: target.label || '交谈' };
    }
    return { icon: LINE_ICONS.interact, label: target.label || '互动' };
  }

  function updateContext(hoverTarget, inSportsMode, isFishingMode) {
    currentHoverTarget = hoverTarget || null;
    state.fishingMode = Boolean(isFishingMode);

    // Primary 68dp button NEVER hijacks jump for world interactions! Only becomes '收线' inside active fishing mini-game.
    if (state.fishingMode) {
      if (elPrimaryIcon) elPrimaryIcon.innerHTML = LINE_ICONS.fish;
      if (elPrimaryLabel) elPrimaryLabel.textContent = '收线';
      elPrimaryBtn?.classList.add('fishing-reel');
    } else {
      if (elPrimaryIcon) elPrimaryIcon.innerHTML = LINE_ICONS.jump;
      if (elPrimaryLabel) elPrimaryLabel.textContent = '跳跃';
      elPrimaryBtn?.classList.remove('fishing-reel');
    }

    // Floating Context Pill handles all nearby object interactions cleanly
    const nextCtxKey = !state.fishingMode && hoverTarget ? `${hoverTarget.id}:${hoverTarget.label}` : null;
    if (nextCtxKey !== state.contextId) {
      state.contextId = nextCtxKey;
      if (nextCtxKey && hoverTarget) {
        const pillVis = resolveContextPillVisual(hoverTarget);
        if (elContextIcon) elContextIcon.innerHTML = pillVis.icon;
        if (elContextText) elContextText.textContent = pillVis.label;
        elContextPill?.classList.remove('hidden');
        triggerHaptic(DESIGN_TOKENS.haptics.morph);
      } else {
        elContextPill?.classList.add('hidden');
      }
    }

    // Secondary A: Sports hit / Hold-Drag Snowball Aim / View toggle
    if (inSportsMode) {
      if (elSecAIcon) elSecAIcon.innerHTML = LINE_ICONS.sport;
      if (elSecALabel) elSecALabel.textContent = '击球';
    } else if (state.heldItem === 'snowball') {
      if (elSecAIcon) elSecAIcon.innerHTML = LINE_ICONS.snowball;
      if (elSecALabel) elSecALabel.textContent = '蓄力雪球';
    } else {
      if (elSecAIcon) elSecAIcon.innerHTML = LINE_ICONS.view;
      if (elSecALabel) elSecALabel.textContent = '视角';
    }

    // Secondary B: Handheld Item
    const itemMap = {
      coffee: { icon: LINE_ICONS.coffee, label: '咖啡' },
      rover: { icon: LINE_ICONS.rover, label: '跟宠车' },
      camera: { icon: LINE_ICONS.camera, label: '相机' },
      snowball: { icon: LINE_ICONS.snowball, label: '雪球' }
    };
    const itemVis = itemMap[state.heldItem] || itemMap.camera;
    if (elSecBIcon) elSecBIcon.innerHTML = itemVis.icon;
    if (elSecBLabel) elSecBLabel.textContent = itemVis.label;
  }

  // Dedicated Jump / Fishing-Reel Button
  elPrimaryBtn?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    try {
      elPrimaryBtn.setPointerCapture(e.pointerId);
    } catch (_) {}
    triggerHaptic(DESIGN_TOKENS.haptics.tap);
    hooks.onPrimaryDown?.();
  });
  function releasePrimary(e) {
    e.stopPropagation();
    hooks.onPrimaryUp?.();
  }
  elPrimaryBtn?.addEventListener('pointerup', releasePrimary);
  elPrimaryBtn?.addEventListener('pointercancel', releasePrimary);
  elPrimaryBtn?.addEventListener('lostpointercapture', releasePrimary);

  // Independent Context Interaction Pill
  elContextPill?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (!currentHoverTarget) return;
    triggerHaptic(DESIGN_TOKENS.haptics.tap);
    hooks.onContextInteract?.(currentHoverTarget);
  });

  // ==================== SECONDARY A: HOLD-AND-DRAG AIMING + SLIDE-UP CANCEL ====================
  elSecABtn?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    triggerHaptic(DESIGN_TOKENS.haptics.tap);
    if (hooks.isSportsActive?.()) {
      hooks.onSportsAction?.();
      return;
    }
    if (state.heldItem === 'snowball') {
      secAPointerId = e.pointerId;
      secAStartY = e.clientY;
      secALastX = e.clientX;
      secALastY = e.clientY;
      try {
        elSecABtn.setPointerCapture(e.pointerId);
      } catch (_) {}
      state.chargingSnowball = true;
      state.cancelCharge = false;
      state.snowballCharge = 0.2;
      arcMat.color.setHex(0xe5a95c);
      arcLine.visible = true;
      elCancelZone?.classList.remove('hidden', 'armed');
    } else {
      hooks.onToggleView?.();
    }
  });

  elSecABtn?.addEventListener('pointermove', (e) => {
    if (e.pointerId !== secAPointerId || !state.chargingSnowball) return;
    const dx = e.clientX - secALastX;
    const dy = e.clientY - secALastY;
    secALastX = e.clientX;
    secALastY = e.clientY;

    // One-thumb hold-and-drag camera aiming while charging!
    state.lookDX += dx * T.aimDragSensitivityX;
    state.lookDY += dy * T.aimDragSensitivityY;

    const shouldCancel = e.clientY - secAStartY < -T.aimCancelUpPx;
    if (shouldCancel !== state.cancelCharge) {
      state.cancelCharge = shouldCancel;
      elCancelZone?.classList.toggle('armed', shouldCancel);
      arcMat.color.setHex(shouldCancel ? 0x64748b : 0xe5a95c);
      triggerHaptic(DESIGN_TOKENS.haptics.slotTick);
    }
  });

  function finishSecA(e, aborted = false) {
    if (e.pointerId !== secAPointerId) return;
    secAPointerId = null;
    const wasCharging = state.chargingSnowball;
    const wasCancelled = aborted || state.cancelCharge;
    const charge = state.snowballCharge;
    state.chargingSnowball = false;
    state.cancelCharge = false;
    arcLine.visible = false;
    elCancelZone?.classList.add('hidden');
    elCancelZone?.classList.remove('armed');
    if (wasCharging && !wasCancelled) {
      hooks.onThrowSnowball?.(0.75 + charge * 0.65);
    }
  }
  elSecABtn?.addEventListener('pointerup', (e) => finishSecA(e, false));
  elSecABtn?.addEventListener('pointercancel', (e) => finishSecA(e, true));
  elSecABtn?.addEventListener('lostpointercapture', (e) => finishSecA(e, true));

  // ==================== SECONDARY B: PRESS-SLIDE-RELEASE RADIAL WHEEL ====================
  function highlightRadialCandidate(itemKey) {
    document.querySelectorAll('.radial-slot').forEach((s) => {
      s.classList.toggle('active', s.dataset.item === itemKey);
    });
  }

  function resolveRadialSlotFromDelta(dx, dy) {
    // 0: top (coffee), 1: left (rover), 2: bottom (camera), 3: right (snowball)
    if (Math.abs(dy) >= Math.abs(dx)) {
      return dy < 0 ? 'coffee' : 'camera';
    }
    return dx < 0 ? 'rover' : 'snowball';
  }

  elSecBBtn?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (secBPointerId !== null) return;
    secBPointerId = e.pointerId;
    const rect = elSecBBtn.getBoundingClientRect();
    secBCenterX = rect.left + rect.width * 0.5;
    secBCenterY = rect.top + rect.height * 0.5;
    try {
      elSecBBtn.setPointerCapture(e.pointerId);
    } catch (_) {}

    radialOpened = false;
    radialCandidate = state.heldItem;
    clearTimeout(radialTimer);
    radialTimer = setTimeout(() => {
      radialOpened = true;
      triggerHaptic(DESIGN_TOKENS.haptics.morph);
      highlightRadialCandidate(radialCandidate);
      elRadial?.classList.remove('hidden');
    }, T.radialHoldMs);
  });

  elSecBBtn?.addEventListener('pointermove', (e) => {
    if (e.pointerId !== secBPointerId || !radialOpened) return;
    const dx = e.clientX - secBCenterX;
    const dy = e.clientY - secBCenterY;
    if (Math.hypot(dx, dy) >= T.radialSelectDistPx) {
      const nextSlot = resolveRadialSlotFromDelta(dx, dy);
      if (nextSlot !== radialCandidate) {
        radialCandidate = nextSlot;
        highlightRadialCandidate(radialCandidate);
        triggerHaptic(DESIGN_TOKENS.haptics.slotTick);
      }
    }
  });

  function finishSecB(e, aborted = false) {
    if (e.pointerId !== secBPointerId) return;
    secBPointerId = null;
    clearTimeout(radialTimer);
    if (aborted) {
      radialOpened = false;
      elRadial?.classList.add('hidden');
      return;
    }
    if (radialOpened) {
      radialOpened = false;
      elRadial?.classList.add('hidden');
      if (radialCandidate && radialCandidate !== state.heldItem) {
        state.heldItem = radialCandidate;
        triggerHaptic(DESIGN_TOKENS.haptics.tap);
        hooks.onSelectHeldItem?.(radialCandidate);
      }
    } else {
      triggerHaptic(DESIGN_TOKENS.haptics.tap);
      hooks.onUseHeldItem?.(state.heldItem);
    }
  }
  elSecBBtn?.addEventListener('pointerup', (e) => finishSecB(e, false));
  elSecBBtn?.addEventListener('pointercancel', (e) => finishSecB(e, true));
  elSecBBtn?.addEventListener('lostpointercapture', (e) => finishSecB(e, true));

  // ==================== PER-FRAME HYSTERESIS & TRAJECTORY UPDATE ====================
  function update(dt) {
    // Indoor speed cap + outdoor sprint hysteresis (enter >= 0.88 for 220ms; exit < 0.72)
    const indoors = Boolean(hooks.isIndoors?.());
    if (indoors || joyPointerId === null) {
      state.sprint = false;
      state.sprintAccumMs = 0;
    } else if (!state.sprint) {
      if (state.rawRatio >= T.sprintEnterRatio) {
        state.sprintAccumMs += dt * 1000;
        if (state.sprintAccumMs >= T.sprintHoldMs) {
          state.sprint = true;
          triggerHaptic(DESIGN_TOKENS.haptics.slotTick);
        }
      } else {
        state.sprintAccumMs = 0;
      }
    } else if (state.rawRatio < T.sprintExitRatio) {
      state.sprint = false;
      state.sprintAccumMs = 0;
    }
    elRing?.classList.toggle('sprinting', state.sprint);

    // Update 3D dashed trajectory arc while charging snowball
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
    resetAllInputs,
    refreshVisibility,
    updateContext,
    update,
    consumeLookDelta
  };
}
