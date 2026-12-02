import { ASSET_MAP } from '../config/assets.js';
import { BC_EVENTS } from '../services/broadcastService.js';
import { AUDIO_CATEGORIES } from '../services/indexedDbService.js';
import { TIMER_STATUS } from './timeFormat.js';

const FALLBACK_SOUNDS = {
  [AUDIO_CATEGORIES.START]: ASSET_MAP.sounds.startDefault,
  [AUDIO_CATEGORIES.WARNING]: ASSET_MAP.sounds.warningDefault,
  [AUDIO_CATEGORIES.FINISH]: ASSET_MAP.sounds.finishDefault,
};

/**
 * Returns the static fallback URL configured in ASSET_MAP.sounds for a category.
 */
export function getAudioFallbackUrl(category) {
  return FALLBACK_SOUNDS[category] || null;
}

/**
 * Determines whether the Start sound should fire once for a new Start session.
 * Rejects initial state hydration, ticks, pause, resume, and reset events.
 */
export function shouldTriggerStartSound({ eventType, timerState, playedStartRunId }) {
  if (eventType !== BC_EVENTS.START) return false;
  if (!timerState || timerState.status !== TIMER_STATUS.RUNNING) return false;
  if (!timerState.sessionRunId) return false;
  return playedStartRunId !== timerState.sessionRunId;
}
