import React from 'react';

/**
 * Temporary classical cream damask wallpaper placeholder used until
 * an original background asset is configured in `public/assets/background/`.
 */
export function ClassicCreamBackground() {
  return (
    <div className="display-bg-placeholder" aria-hidden="true">
      <svg className="display-bg-pattern" width="100%" height="100%">
        <defs>
          <pattern id="classic-damask" width="140" height="140" patternUnits="userSpaceOnUse">
            <rect width="140" height="140" fill="#F6EEDB" />
            <path
              d="M70 12 C82 28, 96 34, 70 54 C44 34, 58 28, 70 12 Z
                 M70 86 C82 102, 96 108, 70 128 C44 108, 58 102, 70 86 Z
                 M12 70 C28 58, 34 44, 54 70 C34 96, 28 82, 12 70 Z
                 M86 70 C102 58, 108 44, 128 70 C108 96, 102 82, 86 70 Z"
              fill="none"
              stroke="#C9A86A"
              strokeOpacity="0.16"
              strokeWidth="1.4"
            />
            <circle cx="70" cy="70" r="10" fill="none" stroke="#B68E4C" strokeOpacity="0.14" strokeWidth="1.2" />
            <circle cx="0" cy="0" r="14" fill="none" stroke="#C9A86A" strokeOpacity="0.12" strokeWidth="1" />
            <circle cx="140" cy="0" r="14" fill="none" stroke="#C9A86A" strokeOpacity="0.12" strokeWidth="1" />
            <circle cx="0" cy="140" r="14" fill="none" stroke="#C9A86A" strokeOpacity="0.12" strokeWidth="1" />
            <circle cx="140" cy="140" r="14" fill="none" stroke="#C9A86A" strokeOpacity="0.12" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#classic-damask)" />
      </svg>
      <div className="display-bg-vignette" />
    </div>
  );
}

/**
 * Temporary brownish-gold corner ornament SVG placeholder.
 */
export function CornerOrnamentPlaceholder({ position }) {
  return (
    <svg
      className={`display-ornament-svg display-ornament-${position}`}
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`gold-grad-${position}`} x1="0" y1="0" x2="180" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9C7133" />
          <stop offset="50%" stopColor="#C49A52" />
          <stop offset="100%" stopColor="#7C5321" />
        </linearGradient>
      </defs>
      <path
        d="M12 160 V28 C12 18, 18 12, 28 12 H160"
        stroke={`url(#gold-grad-${position})`}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M24 142 V36 C24 28, 28 24, 36 24 H142"
        stroke={`url(#gold-grad-${position})`}
        strokeWidth="1.8"
        strokeOpacity="0.75"
      />
      <path
        d="M24 24 C48 24, 62 42, 46 62 C36 74, 24 62, 34 48 C40 40, 56 44, 68 32 C80 20, 98 22, 108 32"
        stroke={`url(#gold-grad-${position})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M24 24 C24 48, 42 62, 62 46 C74 36, 62 24, 48 34 C40 40, 44 56, 32 68 C20 80, 22 98, 32 108"
        stroke={`url(#gold-grad-${position})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24" r="6" fill={`url(#gold-grad-${position})`} />
      <circle cx="152" cy="12" r="3.5" fill={`url(#gold-grad-${position})`} />
      <circle cx="12" cy="152" r="3.5" fill={`url(#gold-grad-${position})`} />
    </svg>
  );
}

/**
 * Temporary brownish-gold bottom ornament flourish SVG placeholder.
 */
export function BottomOrnamentPlaceholder() {
  return (
    <svg className="display-bottom-ornament-svg" viewBox="0 0 640 72" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="bottom-gold-grad" x1="0" y1="0" x2="640" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9C7133" stopOpacity="0.25" />
          <stop offset="25%" stopColor="#B88B44" />
          <stop offset="50%" stopColor="#7C5321" />
          <stop offset="75%" stopColor="#B88B44" />
          <stop offset="100%" stopColor="#9C7133" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <path d="M24 36 H250" stroke="url(#bottom-gold-grad)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M390 36 H616" stroke="url(#bottom-gold-grad)" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M250 36 C272 16, 294 14, 320 36 C346 58, 368 56, 390 36"
        stroke="url(#bottom-gold-grad)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M250 36 C272 56, 294 58, 320 36 C346 14, 368 16, 390 36"
        stroke="url(#bottom-gold-grad)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M320 12 L334 36 L320 60 L306 36 Z"
        fill="#C49A52"
        fillOpacity="0.28"
        stroke="#7C5321"
        strokeWidth="2.2"
      />
      <circle cx="320" cy="36" r="5" fill="#7C5321" />
      <circle cx="210" cy="36" r="3.5" fill="#9C7133" />
      <circle cx="430" cy="36" r="3.5" fill="#9C7133" />
    </svg>
  );
}

/**
 * Temporary organization crest placeholder until real logo is placed in `public/assets/logos/`.
 */
export function OrganizationLogoPlaceholder() {
  return (
    <svg className="display-logo-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true">
      <circle cx="44" cy="44" r="40" fill="#FDF8EC" stroke="#8C6229" strokeWidth="3.5" />
      <circle cx="44" cy="44" r="33" stroke="#C49A52" strokeWidth="1.5" strokeDasharray="4 3" />
      <path
        d="M44 19 L62 28 V45 C62 56.5 54.2 65.8 44 69 C33.8 65.8 26 56.5 26 45 V28 L44 19 Z"
        fill="#EFE2C4"
        stroke="#7C5321"
        strokeWidth="2.5"
      />
      <path d="M44 29 V57 M34 40 H54" stroke="#8C6229" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
