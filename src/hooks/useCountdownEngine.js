import { useEffect, useState } from 'react';
import { computeRemainingMs, formatCountdown, getDisplaySeconds, TIMER_STATUS } from '../utils/timeFormat';

/**
 * Shared visual ticker hook powered by timestamp/deadline truth (`targetTimestamp`).
 * Ensures accuracy even across browser lag, background throttling, or refresh.
 */
export function useCountdownEngine(timerState, onTick) {
  const [remainingMs, setRemainingMs] = useState(() => computeRemainingMs(timerState));

  useEffect(() => {
    const syncTick = () => {
      const next = computeRemainingMs(timerState);
      setRemainingMs(next);
      if (typeof onTick === 'function') {
        onTick(next);
      }
    };

    syncTick();

    if (timerState?.status !== TIMER_STATUS.RUNNING) {
      return undefined;
    }

    const intervalId = window.setInterval(syncTick, 100);

    const handleVisibility = () => {
      if (!document.hidden) {
        syncTick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    timerState?.status,
    timerState?.targetTimestamp,
    timerState?.remainingMs,
    timerState?.durationMs,
    timerState?.sessionRunId,
    onTick,
  ]);

  const displaySeconds = getDisplaySeconds(remainingMs);
  const formattedTime = formatCountdown(remainingMs);
  const isWarningZone =
    timerState?.status === TIMER_STATUS.RUNNING &&
    timerState?.warningSeconds > 0 &&
    displaySeconds > 0 &&
    displaySeconds <= timerState.warningSeconds;

  return {
    remainingMs,
    displaySeconds,
    formattedTime,
    isWarningZone,
  };
}
