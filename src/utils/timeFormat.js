/**
 * Pure time formatting and countdown calculation utilities.
 */

export const TIMER_STATUS = {
  STANDBY: 'STANDBY',
  RUNNING: 'RUNNING',
  PAUSED: 'PAUSED',
  FINISHED: 'FINISHED',
};

/**
 * Computes accurate remaining milliseconds from timer state and current timestamp.
 * Never returns negative values.
 */
export function computeRemainingMs(timerState, now = Date.now()) {
  if (!timerState) return 0;

  if (timerState.status === TIMER_STATUS.FINISHED) {
    return 0;
  }

  if (timerState.status === TIMER_STATUS.RUNNING && typeof timerState.targetTimestamp === 'number') {
    return Math.max(0, timerState.targetTimestamp - now);
  }

  return Math.max(0, Number(timerState.remainingMs ?? timerState.durationMs ?? 0));
}

/**
 * Computes remaining whole seconds (ceil) for countdown display and warning thresholds.
 */
export function getDisplaySeconds(ms) {
  const safeMs = Math.max(0, Number(ms) || 0);
  if (safeMs === 0) return 0;
  return Math.ceil(safeMs / 1000);
}

/**
 * Formats milliseconds into MM:SS or HH:MM:SS (for >= 1 hour).
 */
export function formatCountdown(ms) {
  const totalSeconds = getDisplaySeconds(ms);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n) => String(n).padStart(2, '0');

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Converts minutes & seconds into milliseconds.
 */
export function durationToMs(minutes, seconds) {
  const m = Math.max(0, Math.floor(Number(minutes) || 0));
  const s = Math.max(0, Math.min(59, Math.floor(Number(seconds) || 0)));
  return (m * 60 + s) * 1000;
}

/**
 * Splits milliseconds into total minutes and remaining seconds (0..59).
 */
export function msToMinutesSeconds(ms) {
  const totalSeconds = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return { minutes, seconds };
}
