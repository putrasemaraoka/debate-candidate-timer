/**
 * Centralized Asset Mapping for Debate Candidate Timer Display.
 *
 * Place original asset files inside `public/assets/` subfolders:
 * - public/assets/background/
 * - public/assets/ornaments/
 * - public/assets/logos/
 * - public/assets/fonts/
 * - public/assets/sounds/
 *
 * Update the paths below (e.g., '/assets/background/wallpaper.png') once
 * the original files are placed in `public/assets/`.
 * While a value is `null`, the Display renders a faithful temporary placeholder.
 */
export const ASSET_MAP = {
  background: {
    /** Classic cream motif wallpaper (recommended 1920x1080) */
    main: '/assets/background/wallpaper.png',
  },
  ornaments: {
    /** Brownish-gold decorative corner, top & bottom ornaments */
    topLeft: null,
    topRight: null,
    topCenter: '/assets/ornaments/top-ornament.png',
    bottomLeft: null,
    bottomRight: null,
    bottomCenter: '/assets/ornaments/bottom-ornament.png',
  },
  logos: {
    /** Organization emblem/logo (PNG/SVG with transparency preferred) */
    organization: null,
  },
  fonts: {
    /** Local countdown font file config: { family, src, format } or null */
    countdown: {
      family: 'Poppins',
      src: '/assets/fonts/Poppins-Black.ttf',
      format: 'truetype',
    },
  },
  sounds: {
    /** Optional default audio file paths inside public/assets/sounds/ */
    startDefault: null,
    warningDefault: null,
    finishDefault: null,
  },
};

export const DEFAULT_IDENTITY = {
  organizationName: 'ORGANISASI MAHASISWA',
  eventTitle: 'DEBAT KANDIDAT',
};

/**
 * Registers local `@font-face` when a font asset is configured in ASSET_MAP.fonts.countdown.
 */
export function registerLocalCountdownFont() {
  const fontCfg = ASSET_MAP.fonts.countdown;
  if (!fontCfg?.family || !fontCfg?.src || typeof document === 'undefined') {
    return;
  }

  const styleId = 'local-countdown-font-face';
  if (document.getElementById(styleId)) return;

  const formatClause = fontCfg.format ? ` format('${fontCfg.format}')` : '';
  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    @font-face {
      font-family: '${fontCfg.family}';
      src: url('${fontCfg.src}')${formatClause};
      font-weight: 400 900;
      font-style: normal;
      font-display: swap;
    }
  `;
  document.head.appendChild(style);
}

export function getMissingAssetsSummary() {
  const missing = [];
  if (!ASSET_MAP.background.main) missing.push('public/assets/background/ (wallpaper klasik krem)');
  const hasTopOrnaments =
    Boolean(ASSET_MAP.ornaments.topCenter) ||
    (Boolean(ASSET_MAP.ornaments.topLeft) && Boolean(ASSET_MAP.ornaments.topRight));
  const hasBottomOrnaments =
    Boolean(ASSET_MAP.ornaments.bottomCenter) ||
    (Boolean(ASSET_MAP.ornaments.bottomLeft) && Boolean(ASSET_MAP.ornaments.bottomRight));

  if (!hasTopOrnaments || !hasBottomOrnaments) {
    missing.push('public/assets/ornaments/ (ornamen atas & bawah emas kecokelatan)');
  }
  if (!ASSET_MAP.logos.organization) missing.push('public/assets/logos/ (logo organisasi)');
  if (!ASSET_MAP.fonts.countdown) missing.push('public/assets/fonts/ (font lokal countdown)');
  if (!ASSET_MAP.sounds.startDefault && !ASSET_MAP.sounds.warningDefault && !ASSET_MAP.sounds.finishDefault) {
    missing.push('public/assets/sounds/ (audio bawaan opsional — audio upload via IndexedDB tetap aktif)');
  }
  return missing;
}
