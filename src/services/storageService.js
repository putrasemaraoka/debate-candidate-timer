import { DEFAULT_IDENTITY } from '../config/assets.js';
import { TIMER_STATUS } from '../utils/timeFormat.js';

const KEYS = {
  TIMER_STATE: 'debate-timer-state',
  PRESETS: 'debate-timer-presets',
  AUDIO_SETTINGS: 'debate-timer-audio-settings',
  IDENTITY: 'debate-timer-identity',
};

export const DEFAULT_PRESETS = [
  { id: 'preset-pembukaan', name: 'Pembukaan', durationMs: 2 * 60 * 1000 },
  { id: 'preset-visi-misi', name: 'Penyampaian Visi dan Misi', durationMs: 5 * 60 * 1000 },
  { id: 'preset-pertanyaan', name: 'Sesi Pertanyaan', durationMs: 3 * 60 * 1000 },
  { id: 'preset-jawaban', name: 'Sesi Jawaban', durationMs: 3 * 60 * 1000 },
  { id: 'preset-sanggahan', name: 'Sesi Sanggahan', durationMs: 2 * 60 * 1000 },
  { id: 'preset-penutup', name: 'Penutup', durationMs: 2 * 60 * 1000 },
];

export const DEFAULT_AUDIO_SETTINGS = {
  start: {
    enabled: true,
    volume: 0.9,
    fileName: null,
    hasFile: false,
    updatedAt: 0,
  },
  warning: {
    enabled: true,
    volume: 0.85,
    fileName: null,
    hasFile: false,
    updatedAt: 0,
  },
  finish: {
    enabled: true,
    volume: 0.95,
    fileName: null,
    hasFile: false,
    updatedAt: 0,
  },
};

export function createInitialTimerState() {
  const defaultPreset = DEFAULT_PRESETS[1]; // Penyampaian Visi dan Misi 05:00
  return {
    status: TIMER_STATUS.STANDBY,
    durationMs: defaultPreset.durationMs,
    remainingMs: defaultPreset.durationMs,
    targetTimestamp: null,
    activePresetId: defaultPreset.id,
    sessionName: defaultPreset.name,
    showSessionName: false,
    warningSeconds: 30,
    warningTriggered: false,
    finishTriggered: false,
    sessionRunId: `run-${Date.now()}`,
    updatedAt: Date.now(),
  };
}

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadTimerState() {
  const initial = createInitialTimerState();
  const saved = safeRead(KEYS.TIMER_STATE, null);
  if (!saved || typeof saved !== 'object') return initial;

  const merged = { ...initial, ...saved };

  // Settle elapsed RUNNING state immediately if time has already expired while closed
  if (merged.status === TIMER_STATUS.RUNNING && typeof merged.targetTimestamp === 'number') {
    if (Date.now() >= merged.targetTimestamp) {
      merged.status = TIMER_STATUS.FINISHED;
      merged.remainingMs = 0;
      merged.targetTimestamp = null;
      merged.finishTriggered = true;
    }
  }

  return merged;
}

export function saveTimerState(state) {
  safeWrite(KEYS.TIMER_STATE, state);
}

export function loadPresets() {
  const saved = safeRead(KEYS.PRESETS, null);
  if (Array.isArray(saved) && saved.length > 0) {
    return saved;
  }
  return DEFAULT_PRESETS;
}

export function savePresets(presets) {
  safeWrite(KEYS.PRESETS, presets);
}

export function loadAudioSettings() {
  const saved = safeRead(KEYS.AUDIO_SETTINGS, null);
  if (!saved || typeof saved !== 'object') return DEFAULT_AUDIO_SETTINGS;
  return {
    start: { ...DEFAULT_AUDIO_SETTINGS.start, ...(saved.start || {}) },
    warning: { ...DEFAULT_AUDIO_SETTINGS.warning, ...(saved.warning || {}) },
    finish: { ...DEFAULT_AUDIO_SETTINGS.finish, ...(saved.finish || {}) },
  };
}

export function saveAudioSettings(settings) {
  safeWrite(KEYS.AUDIO_SETTINGS, settings);
}

export function loadIdentitySettings() {
  const saved = safeRead(KEYS.IDENTITY, null);
  if (!saved || typeof saved !== 'object') return DEFAULT_IDENTITY;
  return { ...DEFAULT_IDENTITY, ...saved };
}

export function saveIdentitySettings(identity) {
  safeWrite(KEYS.IDENTITY, identity);
}
