import React from 'react';
import { TIMER_STATUS } from '../utils/timeFormat';

export default function TimerControls({
  status,
  durationMs,
  onStart,
  onPause,
  onResume,
  onReset,
}) {
  const isStandby = status === TIMER_STATUS.STANDBY;
  const isRunning = status === TIMER_STATUS.RUNNING;
  const isPaused = status === TIMER_STATUS.PAUSED;
  const isFinished = status === TIMER_STATUS.FINISHED;

  const canStart = (isStandby || isFinished) && durationMs > 0;

  return (
    <section className="panel-card controls-card">
      <div className="card-header">
        <h2 className="card-title">Kontrol Timer</h2>
        <span className="card-subtitle">Kendali utama jalannya sesi debat</span>
      </div>

      <div className="controls-grid">
        <button
          type="button"
          className="btn-control btn-start"
          disabled={!canStart}
          onClick={onStart}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="6 3 20 12 6 21 6 3" />
          </svg>
          <span>START</span>
        </button>

        <button
          type="button"
          className="btn-control btn-pause"
          disabled={!isRunning}
          onClick={onPause}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
          <span>PAUSE</span>
        </button>

        <button
          type="button"
          className="btn-control btn-resume"
          disabled={!isPaused}
          onClick={onResume}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          <span>RESUME</span>
        </button>

        <button
          type="button"
          className="btn-control btn-reset"
          onClick={onReset}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
          <span>RESET</span>
        </button>
      </div>
    </section>
  );
}
