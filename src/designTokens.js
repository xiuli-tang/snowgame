// ==================== NORDIC-SHANXI WINTER DESIGN SYSTEM TOKENS ====================
// Centralized aesthetic & ergonomic constants: snow-readable double-contrast palette, motion curves, touch state thresholds & 1.5px line icons.

export const DESIGN_TOKENS = {
  palette: {
    frostWhite: '#F4F7FA',
    frostGlass: 'rgba(244, 247, 250, 0.16)',
    frostStroke: 'rgba(244, 247, 250, 0.88)',
    brickSlate: '#2B323B',
    brickBtnBg: 'rgba(34, 41, 50, 0.58)',
    brickDeep: 'rgba(28, 34, 42, 0.92)',
    outerContrastRing: 'rgba(18, 23, 29, 0.52)',
    warmAmber: '#E5A95C',
    warmAmberSoft: 'rgba(229, 169, 92, 0.24)',
    pineTeal: '#3A5A54',
    pineTealSoft: 'rgba(58, 90, 84, 0.30)',
    inkLight: '#F4F7FA',
    inkMuted: 'rgba(244, 247, 250, 0.72)',
    hairline: 'rgba(244, 247, 250, 0.15)'
  },
  motion: {
    easeOutSpring: 'cubic-bezier(0.22, 1, 0.36, 1)',
    easeSoft: 'cubic-bezier(0.4, 0, 0.2, 1)',
    durationFastMs: 180,
    durationBaseMs: 260,
    durationSlowMs: 360,
    joystickFadeMs: 280
  },
  touch: {
    primaryBtnDp: 68,
    secondaryBtnDp: 48,
    joystickRadiusPx: 64,
    joystickDeadzonePx: 7,
    joystickResponsePow: 1.32,
    joystickFollowGain: 0.85,
    edgeGuardPx: 24,
    safeBounds: { minX: 72, maxXRatio: 0.42, minY: 120, bottomPad: 84 },
    sprintEnterRatio: 0.88,
    sprintExitRatio: 0.72,
    sprintHoldMs: 220,
    radialHoldMs: 220,
    radialSelectDistPx: 24,
    aimCancelUpPx: 64,
    lookSensitivity: 0.0042,
    aimDragSensitivityX: 0.0032,
    aimDragSensitivityY: 0.0028
  },
  pacing: {
    quickTravelCooldownSec: 45,
    fishingWaitMinSec: 0.9,
    fishingWaitMaxSec: 1.5
  },
  haptics: {
    tap: 8,
    morph: 10,
    slotTick: 6,
    bite: [14, 26, 18],
    success: [12, 22, 24],
    shutter: [10, 18, 10]
  }
};

// Minimalist 1.5px geometric linear SVG icons (stroke-width="1.5", round caps & joins, zero fills)
function svgIcon(paths, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

export const LINE_ICONS = {
  jump: svgIcon('<polyline points="6 14 12 8 18 14" /><line x1="12" y1="9" x2="12" y2="19" />', 24),
  interact: svgIcon('<circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="8" stroke-dasharray="3 3" />', 20),
  ride: svgIcon('<circle cx="6.5" cy="16.5" r="3" /><circle cx="17.5" cy="16.5" r="3" /><polyline points="6.5 16.5 10 9.5 15 9.5 17.5 16.5" /><line x1="10" y1="9.5" x2="8" y2="7" />', 20),
  talk: svgIcon('<path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />', 20),
  lab: svgIcon('<path d="M9 3h6" /><path d="M10 3v5l-5 8.5A2 2 0 0 0 6.7 19.5h10.6a2 2 0 0 0 1.7-3L14 8V3" /><line x1="8" y1="14" x2="16" y2="14" />', 20),
  book: svgIcon('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5z" /><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2V5.5z" />', 20),
  fish: svgIcon('<path d="M3 12c3.5-4.5 9.5-4.5 14 0-4.5 4.5-10.5 4.5-14 0z" /><polyline points="17 12 21 9 21 15 17 12" /><circle cx="7.5" cy="11.5" r="0.8" />', 22),
  camera: svgIcon('<rect x="3" y="7" width="18" height="12" rx="2.5" /><path d="M8 7l1.5-2.5h5L16 7" /><circle cx="12" cy="13" r="3.2" />', 20),
  snowball: svgIcon('<circle cx="12" cy="12" r="7" /><path d="M9.5 9.5a3.5 3.5 0 0 1 4.5 0" />', 20),
  coffee: svgIcon('<path d="M6 8h10v7a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4V8z" /><path d="M16 10h2a2 2 0 0 1 0 4h-2" /><line x1="8" y1="4" x2="8" y2="6" /><line x1="12" y1="4" x2="12" y2="6" />', 20),
  rover: svgIcon('<rect x="5" y="10" width="14" height="6" rx="2" /><circle cx="8" cy="17.5" r="2" /><circle cx="16" cy="17.5" r="2" /><line x1="12" y1="10" x2="12" y2="6" /><circle cx="12" cy="5" r="1.2" />', 20),
  view: svgIcon('<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" /><circle cx="12" cy="12" r="2.5" />', 20),
  sport: svgIcon('<circle cx="12" cy="12" r="8" /><path d="M4.5 9.5c4.5 1.5 10.5 1.5 15 0" /><path d="M12 4v16" />', 20),
  practice: svgIcon('<polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5" /><line x1="12" y1="12" x2="20" y2="7.5" /><line x1="12" y1="12" x2="4" y2="7.5" /><line x1="12" y1="12" x2="12" y2="21" />', 16),
  snowman: svgIcon('<circle cx="12" cy="8" r="3" /><circle cx="12" cy="15.5" r="4.5" />', 20)
};
