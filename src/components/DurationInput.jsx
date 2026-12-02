import React, { useEffect, useState } from 'react';
import { durationToMs, msToMinutesSeconds, TIMER_STATUS } from '../utils/timeFormat';

const WARNING_OPTIONS = [
  { value: 60, label: '60 detik sebelum habis' },
  { value: 30, label: '30 detik sebelum habis' },
  { value: 10, label: '10 detik sebelum habis' },
  { value: 0, label: 'Tanpa peringatan' },
];

export default function DurationInput({
  durationMs,
  warningSeconds,
  status,
  onUpdateDuration,
  onUpdateWarning,
}) {
  const initial = msToMinutesSeconds(durationMs);
  const [minutes, setMinutes] = useState(String(initial.minutes));
  const [seconds, setSeconds] = useState(String(initial.seconds).padStart(2, '0'));

  useEffect(() => {
    const parsed = msToMinutesSeconds(durationMs);
    setMinutes(String(parsed.minutes));
    setSeconds(String(parsed.seconds).padStart(2, '0'));
  }, [durationMs]);

  const isLocked = status === TIMER_STATUS.RUNNING;

  const applyManualDuration = (nextMin, nextSec) => {
    const clampedMin = Math.max(0, Math.min(999, Math.floor(Number(nextMin) || 0)));
    const clampedSec = Math.max(0, Math.min(59, Math.floor(Number(nextSec) || 0)));
    const nextMs = durationToMs(clampedMin, clampedSec);
    if (nextMs > 0) {
      onUpdateDuration(nextMs);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isLocked) return;
    applyManualDuration(minutes, seconds);
  };

  const handleQuickAdjust = (deltaSeconds) => {
    if (isLocked) return;
    const nextMs = Math.max(1000, durationMs + deltaSeconds * 1000);
    onUpdateDuration(nextMs);
  };

  return (
    <section className="panel-card duration-card">
      <div className="card-header">
        <h2 className="card-title">Pengaturan Durasi &amp; Peringatan</h2>
        {isLocked && (
          <span className="status-pill pill-warning">Jeda/Reset untuk ubah durasi</span>
        )}
      </div>

      <form className="duration-form" onSubmit={handleSubmit}>
        <div className="duration-inputs-row">
          <div className="field-group">
            <label htmlFor="duration-minutes" className="field-label">
              Menit
            </label>
            <input
              id="duration-minutes"
              type="number"
              min="0"
              max="999"
              disabled={isLocked}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="input-number"
            />
          </div>

          <span className="duration-colon" aria-hidden="true">
            :
          </span>

          <div className="field-group">
            <label htmlFor="duration-seconds" className="field-label">
              Detik
            </label>
            <input
              id="duration-seconds"
              type="number"
              min="0"
              max="59"
              disabled={isLocked}
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
              className="input-number"
            />
          </div>

          <button
            type="submit"
            disabled={isLocked || durationToMs(minutes, seconds) <= 0}
            className="btn btn-primary btn-apply-duration"
          >
            Terapkan
          </button>
        </div>

        <div className="quick-adjust-row">
          <button
            type="button"
            disabled={isLocked}
            className="btn btn-chip"
            onClick={() => handleQuickAdjust(-60)}
          >
            -1 Menit
          </button>
          <button
            type="button"
            disabled={isLocked}
            className="btn btn-chip"
            onClick={() => handleQuickAdjust(-30)}
          >
            -30 Detik
          </button>
          <button
            type="button"
            disabled={isLocked}
            className="btn btn-chip"
            onClick={() => handleQuickAdjust(30)}
          >
            +30 Detik
          </button>
          <button
            type="button"
            disabled={isLocked}
            className="btn btn-chip"
            onClick={() => handleQuickAdjust(60)}
          >
            +1 Menit
          </button>
        </div>
      </form>

      <div className="warning-config">
        <label htmlFor="warning-select" className="field-label">
          Waktu Peringatan (Warning Sound)
        </label>
        <select
          id="warning-select"
          value={warningSeconds}
          onChange={(e) => onUpdateWarning(Number(e.target.value))}
          className="input-select"
        >
          {WARNING_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {warningSeconds > 0 && durationMs > 0 && warningSeconds * 1000 >= durationMs && (
          <p className="field-hint field-hint-warn">
            Catatan: Durasi sesi lebih singkat atau sama dengan waktu peringatan ({warningSeconds}s).
          </p>
        )}
      </div>
    </section>
  );
}
