import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { BC_EVENTS } from '../src/services/broadcastService.js';
import { AUDIO_CATEGORIES } from '../src/services/indexedDbService.js';
import { DEFAULT_AUDIO_SETTINGS } from '../src/services/storageService.js';
import { getAudioFallbackUrl, shouldTriggerStartSound } from '../src/utils/audioTrigger.js';
import { TIMER_STATUS } from '../src/utils/timeFormat.js';

test('shouldTriggerStartSound fires once on START and blocks duplicate sessionRunId', () => {
  const runningState = {
    status: TIMER_STATUS.RUNNING,
    sessionRunId: 'run-100',
  };

  assert.equal(
    shouldTriggerStartSound({
      eventType: BC_EVENTS.START,
      timerState: runningState,
      playedStartRunId: null,
    }),
    true
  );

  // Repeating same sessionRunId (e.g., re-render / duplicate message) must not replay
  assert.equal(
    shouldTriggerStartSound({
      eventType: BC_EVENTS.START,
      timerState: runningState,
      playedStartRunId: 'run-100',
    }),
    false
  );

  // New session after Finish or Reset gets a new sessionRunId and triggers once
  assert.equal(
    shouldTriggerStartSound({
      eventType: BC_EVENTS.START,
      timerState: { status: TIMER_STATUS.RUNNING, sessionRunId: 'run-200' },
      playedStartRunId: 'run-100',
    }),
    true
  );
});

test('shouldTriggerStartSound does not fire on STATE_RESPONSE, PAUSE, RESUME, or RESET', () => {
  const base = { sessionRunId: 'run-100' };

  assert.equal(
    shouldTriggerStartSound({
      eventType: BC_EVENTS.STATE_RESPONSE,
      timerState: { ...base, status: TIMER_STATUS.RUNNING },
      playedStartRunId: null,
    }),
    false
  );

  assert.equal(
    shouldTriggerStartSound({
      eventType: BC_EVENTS.PAUSE,
      timerState: { ...base, status: TIMER_STATUS.PAUSED },
      playedStartRunId: null,
    }),
    false
  );

  assert.equal(
    shouldTriggerStartSound({
      eventType: BC_EVENTS.RESUME,
      timerState: { ...base, status: TIMER_STATUS.RUNNING },
      playedStartRunId: 'run-100',
    }),
    false
  );

  assert.equal(
    shouldTriggerStartSound({
      eventType: BC_EVENTS.RESET,
      timerState: { ...base, status: TIMER_STATUS.STANDBY },
      playedStartRunId: null,
    }),
    false
  );
});

test('audio categories and default settings support start, warning, and finish independently', () => {
  assert.equal(AUDIO_CATEGORIES.START, 'start');
  assert.equal(AUDIO_CATEGORIES.WARNING, 'warning');
  assert.equal(AUDIO_CATEGORIES.FINISH, 'finish');
  assert.equal(typeof DEFAULT_AUDIO_SETTINGS.start.enabled, 'boolean');
  assert.equal(typeof DEFAULT_AUDIO_SETTINGS.start.volume, 'number');
  assert.equal(getAudioFallbackUrl(AUDIO_CATEGORIES.START), null);
});

test('Display countdown digits keep consistent golden gradient across warning and finished states', () => {
  const cssPath = path.resolve(process.cwd(), 'src/index.css');
  const css = fs.readFileSync(cssPath, 'utf8');

  assert.match(css, /\.display-countdown-digits\s*\{[\s\S]*font-family:\s*'Poppins',\s*sans-serif/);
  assert.match(css, /\.display-countdown-digits\s*\{[\s\S]*background-clip:\s*text/);
  assert.equal(css.includes('.display-stage.is-warning .display-countdown-digits'), false);
  assert.equal(css.includes('.display-stage.is-finished .display-countdown-digits'), false);

  // Operator preview status indicators remain intact
  assert.equal(css.includes('.preview-digits.is-warning'), true);
  assert.equal(css.includes('.preview-digits.is-finished'), true);
});
