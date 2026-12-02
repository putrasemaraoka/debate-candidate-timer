import React from 'react';
import { ASSET_MAP } from '../config/assets';
import { TIMER_STATUS } from '../utils/timeFormat';
import {
  BottomOrnamentPlaceholder,
  ClassicCreamBackground,
  CornerOrnamentPlaceholder,
} from './PlaceholderOrnaments';

export default function TimerDisplay({
  formattedTime,
  status,
  identity,
  isWarningZone,
}) {
  const isFinished = status === TIMER_STATUS.FINISHED;
  const isLongFormat = formattedTime.length > 5; // HH:MM:SS

  const customFontFamily = ASSET_MAP.fonts.countdown?.family
    ? `'${ASSET_MAP.fonts.countdown.family}', sans-serif`
    : `'Poppins', sans-serif`;

  const hasFullTopOrnament = Boolean(ASSET_MAP.ornaments.topCenter);
  const hasFullBottomOrnament = Boolean(ASSET_MAP.ornaments.bottomCenter);

  const renderCorner = (key, position) => {
    const assetSrc = ASSET_MAP.ornaments[key];
    if (assetSrc) {
      return (
        <img
          src={assetSrc}
          alt=""
          aria-hidden="true"
          className={`display-ornament-img display-ornament-${position}`}
        />
      );
    }
    if ((key === 'topLeft' || key === 'topRight') && hasFullTopOrnament) {
      return null;
    }
    if ((key === 'bottomLeft' || key === 'bottomRight') && hasFullBottomOrnament) {
      return null;
    }
    return <CornerOrnamentPlaceholder position={position} />;
  };

  return (
    <div
      className={`display-stage ${isFinished ? 'is-finished' : ''} ${
        isWarningZone ? 'is-warning' : ''
      }`}
    >
      {/* Background Layer */}
      {ASSET_MAP.background.main ? (
        <img
          src={ASSET_MAP.background.main}
          alt=""
          aria-hidden="true"
          className="display-bg-img"
        />
      ) : (
        <ClassicCreamBackground />
      )}

      {/* Corner Ornaments */}
      {renderCorner('topLeft', 'top-left')}
      {renderCorner('topRight', 'top-right')}
      {renderCorner('bottomLeft', 'bottom-left')}
      {renderCorner('bottomRight', 'bottom-right')}

      {/* Full-width Top Ornament */}
      {hasFullTopOrnament && (
        <img
          src={ASSET_MAP.ornaments.topCenter}
          alt=""
          aria-hidden="true"
          className="display-top-ornament-full"
        />
      )}

      {/* Full-width Bottom Ornament */}
      {hasFullBottomOrnament && (
        <img
          src={ASSET_MAP.ornaments.bottomCenter}
          alt=""
          aria-hidden="true"
          className="display-bottom-ornament-full"
        />
      )}

      {/* Main Centered Content */}
      <div className="display-content">
        {/* Top Organization Logo (shown only if a real logo asset is configured) */}
        {ASSET_MAP.logos.organization && (
          <header className="display-header">
            <div className="display-logo-wrap">
              <img
                src={ASSET_MAP.logos.organization}
                alt={identity?.organizationName || 'Logo Organisasi'}
                className="display-logo-img"
              />
            </div>
          </header>
        )}

        {/* Center Countdown Block */}
        <main className="display-timer-center">
          <div
            className={`display-countdown-digits ${isLongFormat ? 'digits-long' : ''}`}
            style={{ fontFamily: customFontFamily }}
            aria-live="polite"
          >
            {isFinished ? '00:00' : formattedTime}
          </div>
        </main>

        {/* Bottom Ornament Spacer / Placeholder */}
        <footer className="display-footer-ornament">
          {!hasFullBottomOrnament && <BottomOrnamentPlaceholder />}
        </footer>
      </div>
    </div>
  );
}
