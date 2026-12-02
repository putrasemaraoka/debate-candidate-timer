import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeRemainingMs,
  durationToMs,
  formatCountdown,
  getDisplaySeconds,
  msToMinutesSeconds,
  TIMER_STATUS,
} from '../src/utils/timeFormat.js';
import { validateAudioFile } from '../src/services/indexedDbService.js';

test('formatCountdown formats MM:SS for durations under 1 hour', () => {
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(1), '00:01');
  assert.equal(formatCountdown(1000), '00:01');
  assert.equal(formatCountdown(120000), '02:00');
  assert.equal(formatCountdown(300000), '05:00');
  assert.equal(formatCountdown(299500), '05:00');
  assert.equal(formatCountdown(299000), '04:59');
  assert.equal(formatCountdown(3599000), '59:59');
});

test('formatCountdown formats HH:MM:SS for 1 hour or more', () => {
  assert.equal(formatCountdown(3600000), '01:00:00');
  assert.equal(formatCountdown(3661000), '01:01:01');
});

test('computeRemainingMs relies on targetTimestamp when RUNNING and clamps at 0', () => {
  const now = 1_700_000_000_000;
  const runningState = {
    status: TIMER_STATUS.RUNNING,
    durationMs: 300_000,
    remainingMs: 300_000,
    targetTimestamp: now + 125_400,
  };

  assert.equal(computeRemainingMs(runningState, now), 125_400);
  assert.equal(computeRemainingMs(runningState, now + 125_400), 0);
  assert.equal(computeRemainingMs(runningState, now + 200_000), 0);
});

test('computeRemainingMs uses remainingMs on PAUSED and 0 on FINISHED', () => {
  const now = 1_700_000_000_000;
  assert.equal(
    computeRemainingMs({ status: TIMER_STATUS.PAUSED, remainingMs: 45_000, targetTimestamp: null }, now),
    45_000
  );
  assert.equal(
    computeRemainingMs({ status: TIMER_STATUS.FINISHED, remainingMs: 45_000 }, now),
    0
  );
  assert.equal(getDisplaySeconds(-500), 0);
});

test('durationToMs and msToMinutesSeconds round-trip cleanly', () => {
  const ms = durationToMs(5, 30);
  assert.equal(ms, 330_000);
  assert.deepEqual(msToMinutesSeconds(ms), { minutes: 5, seconds: 30 });
});

test('validateAudioFile accepts MP3 and WAV and rejects unsupported types', () => {
  assert.equal(validateAudioFile({ name: 'bell.mp3', type: 'audio/mpeg' }).valid, true);
  assert.equal(validateAudioFile({ name: 'chime.wav', type: 'audio/wav' }).valid, true);
  assert.equal(validateAudioFile({ name: 'image.png', type: 'image/png' }).valid, false);
  assert.equal(validateAudioFile({ name: 'audio.ogg', type: 'audio/ogg' }).valid, false);
  assert.equal(validateAudioFile(null).valid, false);
});
