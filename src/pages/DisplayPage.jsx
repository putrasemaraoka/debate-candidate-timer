import React, { useCallback, useEffect, useRef, useState } from 'react';
import TimerDisplay from '../components/TimerDisplay';
import { useBroadcastSync } from '../hooks/useBroadcastSync';
import { useCountdownEngine } from '../hooks/useCountdownEngine';
import { playAudioSource, stopAllAudio, unlockDisplayAudio } from '../services/audioService';
import { BC_EVENTS } from '../services/broadcastService';
import { AUDIO_CATEGORIES, getAudioFile } from '../services/indexedDbService';
import {
  loadAudioSettings,
  loadIdentitySettings,
  loadTimerState,
  saveAudioSettings,
  saveIdentitySettings,
  saveTimerState,
} from '../services/storageService';
import { getAudioFallbackUrl, shouldTriggerStartSound } from '../utils/audioTrigger';
import { getDisplaySeconds, TIMER_STATUS } from '../utils/timeFormat';

export default function DisplayPage() {
  const displayIdRef = useRef(`disp-${Math.random().toString(36).slice(2, 8)}`);

  const [timerState, setTimerState] = useState(() => loadTimerState());
  const [audioSettings, setAudioSettings] = useState(() => loadAudioSettings());
  const [identitySettings, setIdentitySettings] = useState(() => loadIdentitySettings());

  const [audioActive, setAudioActive] = useState(false);
  const [audioError, setAudioError] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [controlsIdle, setControlsIdle] = useState(false);

  const audioBlobsRef = useRef({ start: null, warning: null, finish: null });
  const playedStartRunRef = useRef(null);
  const playedWarningRunRef = useRef(null);
  const playedFinishRunRef = useRef(null);

  const timerStateRef = useRef(timerState);
  const audioSettingsRef = useRef(audioSettings);
  const audioActiveRef = useRef(audioActive);
  const audioErrorRef = useRef(audioError);

  useEffect(() => {
    timerStateRef.current = timerState;
  }, [timerState]);

  useEffect(() => {
    audioSettingsRef.current = audioSettings;
  }, [audioSettings]);

  useEffect(() => {
    audioActiveRef.current = audioActive;
  }, [audioActive]);

  useEffect(() => {
    audioErrorRef.current = audioError;
  }, [audioError]);

  const reloadAudioBlobs = useCallback(async () => {
    try {
      const [startRec, warnRec, finRec] = await Promise.all([
        getAudioFile(AUDIO_CATEGORIES.START),
        getAudioFile(AUDIO_CATEGORIES.WARNING),
        getAudioFile(AUDIO_CATEGORIES.FINISH),
      ]);
      audioBlobsRef.current = {
        start: startRec?.blob || null,
        warning: warnRec?.blob || null,
        finish: finRec?.blob || null,
      };
    } catch {
      audioBlobsRef.current = { start: null, warning: null, finish: null };
    }
  }, []);

  useEffect(() => {
    reloadAudioBlobs();
    return () => stopAllAudio();
  }, [reloadAudioBlobs]);

  const triggerDisplaySound = useCallback(async (category) => {
    if (!audioActiveRef.current) return;

    const cfg = audioSettingsRef.current?.[category];
    if (!cfg?.enabled) return;

    const blob = audioBlobsRef.current?.[category];
    const fallbackUrl = getAudioFallbackUrl(category);

    if (!blob && !fallbackUrl) {
      return;
    }

    const result = await playAudioSource({
      key: `display-${category}`,
      blob,
      url: fallbackUrl,
      volume: cfg.volume ?? 1,
    });

    if (!result.success) {
      setAudioActive(false);
      setAudioError(result.error);
      postRef.current(
        BC_EVENTS.AUDIO_STATUS,
        { active: false, error: result.error },
        displayIdRef.current
      );
    } else {
      setAudioError(null);
      postRef.current(
        BC_EVENTS.AUDIO_STATUS,
        { active: true, error: null },
        displayIdRef.current
      );
    }
  }, []);

  const handleBroadcastMessage = useCallback(
    (msg) => {
      if (!msg || msg.senderId === displayIdRef.current) return;
      const { type, payload } = msg;

      if (payload?.audioSettings) {
        audioSettingsRef.current = payload.audioSettings;
        setAudioSettings(payload.audioSettings);
        saveAudioSettings(payload.audioSettings);
      }

      if (payload?.identitySettings) {
        setIdentitySettings(payload.identitySettings);
        saveIdentitySettings(payload.identitySettings);
      }

      if (payload?.timerState) {
        timerStateRef.current = payload.timerState;
        setTimerState(payload.timerState);
        saveTimerState(payload.timerState);

        if (payload.timerState.status === TIMER_STATUS.STANDBY) {
          stopAllAudio();
        }
      }

      if (
        shouldTriggerStartSound({
          eventType: type,
          timerState: payload?.timerState,
          playedStartRunId: playedStartRunRef.current,
        })
      ) {
        playedStartRunRef.current = payload.timerState.sessionRunId;
        triggerDisplaySound(AUDIO_CATEGORIES.START);
      }

      if (type === BC_EVENTS.UPDATE_AUDIO) {
        reloadAudioBlobs();
      }
    },
    [reloadAudioBlobs, triggerDisplaySound]
  );

  const { supported: broadcastSupported, post } = useBroadcastSync(handleBroadcastMessage);
  const postRef = useRef(post);
  useEffect(() => {
    postRef.current = post;
  }, [post]);

  // Announce presence, request state, and keep heartbeat alive
  useEffect(() => {
    const sendHello = () => {
      postRef.current(
        BC_EVENTS.CONNECTION_STATUS,
        {
          kind: 'DISPLAY_HELLO',
          audioActive: audioActiveRef.current,
          audioError: audioErrorRef.current,
        },
        displayIdRef.current
      );
      postRef.current(BC_EVENTS.REQUEST_STATE, {}, displayIdRef.current);
    };

    sendHello();

    const pingId = window.setInterval(() => {
      postRef.current(
        BC_EVENTS.CONNECTION_STATUS,
        {
          kind: 'DISPLAY_PING',
          audioActive: audioActiveRef.current,
          audioError: audioErrorRef.current,
        },
        displayIdRef.current
      );
    }, 2000);

    const handleBye = () => {
      postRef.current(
        BC_EVENTS.CONNECTION_STATUS,
        { kind: 'DISPLAY_BYE' },
        displayIdRef.current
      );
    };

    window.addEventListener('beforeunload', handleBye);
    window.addEventListener('pagehide', handleBye);

    return () => {
      window.clearInterval(pingId);
      window.removeEventListener('beforeunload', handleBye);
      window.removeEventListener('pagehide', handleBye);
      handleBye();
    };
  }, []);

  // Countdown tick handler for single-play Warning & Finish audio triggers
  const handleTick = useCallback(
    (remainingMs) => {
      const current = timerStateRef.current;
      if (!current || current.status !== TIMER_STATUS.RUNNING) return;

      const runId = current.sessionRunId;
      const displaySec = getDisplaySeconds(remainingMs);

      // 1. Check Warning trigger (once per sessionRunId)
      if (
        current.warningSeconds > 0 &&
        remainingMs > 0 &&
        displaySec <= current.warningSeconds &&
        !current.warningTriggered &&
        playedWarningRunRef.current !== runId
      ) {
        playedWarningRunRef.current = runId;
        const nextWarnState = { ...current, warningTriggered: true };
        timerStateRef.current = nextWarnState;
        setTimerState(nextWarnState);
        saveTimerState(nextWarnState);

        postRef.current(BC_EVENTS.WARNING_TRIGGERED, { sessionRunId: runId }, displayIdRef.current);
        triggerDisplaySound(AUDIO_CATEGORIES.WARNING);
      }

      // 2. Check Finish trigger (once per sessionRunId)
      if (
        remainingMs <= 0 &&
        !current.finishTriggered &&
        playedFinishRunRef.current !== runId
      ) {
        playedFinishRunRef.current = runId;
        const nextFinishedState = {
          ...current,
          status: TIMER_STATUS.FINISHED,
          remainingMs: 0,
          targetTimestamp: null,
          finishTriggered: true,
          updatedAt: Date.now(),
        };
        timerStateRef.current = nextFinishedState;
        setTimerState(nextFinishedState);
        saveTimerState(nextFinishedState);

        postRef.current(BC_EVENTS.TIMER_FINISHED, { sessionRunId: runId }, displayIdRef.current);
        triggerDisplaySound(AUDIO_CATEGORIES.FINISH);
      }
    },
    [triggerDisplaySound]
  );

  const { formattedTime, isWarningZone } = useCountdownEngine(timerState, handleTick);

  const handleSilentAudioUnlock = async () => {
    if (audioActiveRef.current) return;
    const res = await unlockDisplayAudio();
    if (res.active) {
      setAudioActive(true);
      setAudioError(null);
      postRef.current(
        BC_EVENTS.AUDIO_STATUS,
        { active: true, error: null },
        displayIdRef.current
      );
    }
  };

  const handleToggleFullscreen = async () => {
    void handleSilentAudioUnlock();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-fade floating corner controls when mouse is idle
  useEffect(() => {
    let idleTimer;
    const wake = () => {
      setControlsIdle(false);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        setControlsIdle(true);
      }, 3000);
    };

    wake();
    window.addEventListener('mousemove', wake);
    window.addEventListener('touchstart', wake);

    return () => {
      window.clearTimeout(idleTimer);
      window.removeEventListener('mousemove', wake);
      window.removeEventListener('touchstart', wake);
    };
  }, []);

  return (
    <div className="display-viewport" onClick={handleSilentAudioUnlock}>
      <TimerDisplay
        formattedTime={formattedTime}
        status={timerState.status}
        identity={identitySettings}
        isWarningZone={isWarningZone}
      />

      {!broadcastSupported && (
        <div className="display-error-toast">
          Browser tidak mendukung BroadcastChannel API. Sinkronisasi dengan Operator tidak tersedia.
        </div>
      )}

      {/* Discreet Floating Utility Bar (Fullscreen only) */}
      <div className={`display-floating-tools ${controlsIdle ? 'is-idle' : ''}`}>
        <button
          type="button"
          className="display-tool-btn"
          onClick={handleToggleFullscreen}
          title={isFullscreen ? 'Keluar Fullscreen' : 'Masuk Fullscreen'}
        >
          {isFullscreen ? 'Keluar Fullscreen' : 'Fullscreen'}
        </button>
      </div>
    </div>
  );
}
