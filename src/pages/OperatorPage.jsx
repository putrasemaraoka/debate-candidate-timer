import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AudioUploader from '../components/AudioUploader';
import ConfirmModal from '../components/ConfirmModal';
import ConnectionStatus from '../components/ConnectionStatus';
import DurationInput from '../components/DurationInput';
import PresetSelector from '../components/PresetSelector';
import TimerControls from '../components/TimerControls';
import { getMissingAssetsSummary } from '../config/assets';
import { useBroadcastSync } from '../hooks/useBroadcastSync';
import { useCountdownEngine } from '../hooks/useCountdownEngine';
import { playAudioSource, stopAllAudio, stopAudio, unlockDisplayAudio } from '../services/audioService';
import { BC_EVENTS } from '../services/broadcastService';
import {
  AUDIO_CATEGORIES,
  deleteAudioFile,
  getAudioFile,
  saveAudioFile,
} from '../services/indexedDbService';
import {
  DEFAULT_PRESETS,
  loadAudioSettings,
  loadIdentitySettings,
  loadPresets,
  loadTimerState,
  saveAudioSettings,
  saveIdentitySettings,
  savePresets,
  saveTimerState,
} from '../services/storageService';
import { getAudioFallbackUrl, shouldTriggerStartSound } from '../utils/audioTrigger';
import { formatCountdown, getDisplaySeconds, TIMER_STATUS } from '../utils/timeFormat';

const STATUS_BADGE = {
  [TIMER_STATUS.STANDBY]: { label: 'STANDBY', cls: 'pill-muted' },
  [TIMER_STATUS.RUNNING]: { label: 'BERJALAN', cls: 'pill-success' },
  [TIMER_STATUS.PAUSED]: { label: 'JEDA', cls: 'pill-warning' },
  [TIMER_STATUS.FINISHED]: { label: 'WAKTU HABIS', cls: 'pill-danger' },
};

export default function OperatorPage() {
  const operatorIdRef = useRef(`op-${Math.random().toString(36).slice(2, 8)}`);

  const [timerState, setTimerState] = useState(() => loadTimerState());
  const [presets, setPresets] = useState(() => loadPresets());
  const [audioSettings, setAudioSettings] = useState(() => loadAudioSettings());
  const [identitySettings, setIdentitySettings] = useState(() => loadIdentitySettings());

  const [audioFileMeta, setAudioFileMeta] = useState({ start: null, warning: null, finish: null });
  const [previewingCategory, setPreviewingCategory] = useState(null);
  const [operatorAudioActive, setOperatorAudioActive] = useState(false);
  const [operatorAudioError, setOperatorAudioError] = useState(null);

  const [displaysMap, setDisplaysMap] = useState({});
  const [pendingPreset, setPendingPreset] = useState(null);
  const [presetToDelete, setPresetToDelete] = useState(null);

  const missingAssets = useMemo(() => getMissingAssetsSummary(), []);

  // Refs for latest state inside BroadcastChannel callback
  const stateRef = useRef(timerState);
  const audioRef = useRef(audioSettings);
  const identityRef = useRef(identitySettings);
  const audioBlobsRef = useRef({ start: null, warning: null, finish: null });
  const playedStartRunRef = useRef(null);
  const playedWarningRunRef = useRef(null);
  const playedFinishRunRef = useRef(null);
  const displayAudioActiveRef = useRef(false);

  useEffect(() => {
    stateRef.current = timerState;
  }, [timerState]);

  useEffect(() => {
    audioRef.current = audioSettings;
  }, [audioSettings]);

  useEffect(() => {
    identityRef.current = identitySettings;
  }, [identitySettings]);

  // Load audio metadata from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    async function hydrateAudioMeta() {
      try {
        const [startRec, warnRec, finRec] = await Promise.all([
          getAudioFile(AUDIO_CATEGORIES.START),
          getAudioFile(AUDIO_CATEGORIES.WARNING),
          getAudioFile(AUDIO_CATEGORIES.FINISH),
        ]);
        if (!mounted) return;

        audioBlobsRef.current = {
          start: startRec?.blob || null,
          warning: warnRec?.blob || null,
          finish: finRec?.blob || null,
        };

        setAudioFileMeta({
          start: startRec ? { name: startRec.name, size: startRec.size, updatedAt: startRec.updatedAt } : null,
          warning: warnRec ? { name: warnRec.name, size: warnRec.size, updatedAt: warnRec.updatedAt } : null,
          finish: finRec ? { name: finRec.name, size: finRec.size, updatedAt: finRec.updatedAt } : null,
        });

        setAudioSettings((prev) => {
          const next = {
            start: {
              ...prev.start,
              hasFile: Boolean(startRec),
              fileName: startRec?.name || null,
            },
            warning: {
              ...prev.warning,
              hasFile: Boolean(warnRec),
              fileName: warnRec?.name || null,
            },
            finish: {
              ...prev.finish,
              hasFile: Boolean(finRec),
              fileName: finRec?.name || null,
            },
          };
          saveAudioSettings(next);
          return next;
        });
      } catch {
        // IndexedDB unavailable
      }
    }
    hydrateAudioMeta();
    return () => {
      mounted = false;
      stopAllAudio();
    };
  }, []);

  const commitTimerState = useCallback((nextState, eventType, postFn) => {
    setTimerState(nextState);
    saveTimerState(nextState);
    if (postFn && eventType) {
      postFn(
        eventType,
        {
          timerState: nextState,
          audioSettings: audioRef.current,
          identitySettings: identityRef.current,
        },
        operatorIdRef.current
      );
    }
  }, []);

  const handleBroadcastMessage = useCallback((msg) => {
    if (!msg || msg.senderId === operatorIdRef.current) return;
    const { type, payload, senderId } = msg;

    if (type === BC_EVENTS.REQUEST_STATE) {
      if (senderId) {
        setDisplaysMap((prev) => ({
          ...prev,
          [senderId]: {
            ...(prev[senderId] || {}),
            lastSeen: Date.now(),
          },
        }));
      }
      post(
        BC_EVENTS.STATE_RESPONSE,
        {
          timerState: stateRef.current,
          audioSettings: audioRef.current,
          identitySettings: identityRef.current,
        },
        operatorIdRef.current
      );
      return;
    }

    if (type === BC_EVENTS.CONNECTION_STATUS) {
      if (payload?.kind === 'DISPLAY_BYE' && senderId) {
        setDisplaysMap((prev) => {
          const copy = { ...prev };
          delete copy[senderId];
          return copy;
        });
      } else if ((payload?.kind === 'DISPLAY_HELLO' || payload?.kind === 'DISPLAY_PING') && senderId) {
        setDisplaysMap((prev) => ({
          ...prev,
          [senderId]: {
            lastSeen: Date.now(),
            audioActive: Boolean(payload.audioActive),
            audioError: payload.audioError || null,
          },
        }));
      }
      return;
    }

    if (type === BC_EVENTS.AUDIO_STATUS && senderId) {
      setDisplaysMap((prev) => ({
        ...prev,
        [senderId]: {
          ...(prev[senderId] || {}),
          lastSeen: Date.now(),
          audioActive: Boolean(payload?.active),
          audioError: payload?.error || null,
        },
      }));
      return;
    }

    if (type === BC_EVENTS.WARNING_TRIGGERED) {
      const current = stateRef.current;
      if (payload?.sessionRunId) {
        playedWarningRunRef.current = payload.sessionRunId;
      }
      if (payload?.sessionRunId === current.sessionRunId && !current.warningTriggered) {
        const next = { ...current, warningTriggered: true, updatedAt: Date.now() };
        setTimerState(next);
        saveTimerState(next);
      }
      return;
    }

    if (type === BC_EVENTS.TIMER_FINISHED) {
      const current = stateRef.current;
      if (payload?.sessionRunId) {
        playedFinishRunRef.current = payload.sessionRunId;
      }
      if (
        payload?.sessionRunId === current.sessionRunId &&
        current.status !== TIMER_STATUS.FINISHED
      ) {
        const next = {
          ...current,
          status: TIMER_STATUS.FINISHED,
          remainingMs: 0,
          targetTimestamp: null,
          finishTriggered: true,
          updatedAt: Date.now(),
        };
        setTimerState(next);
        saveTimerState(next);
      }
    }
  }, []); // `post` is stabilized via ref below

  const { supported: broadcastSupported, post: rawPost } = useBroadcastSync(handleBroadcastMessage);
  const postRef = useRef(rawPost);
  useEffect(() => {
    postRef.current = rawPost;
  }, [rawPost]);

  function post(type, payload, senderId) {
    return postRef.current(type, payload, senderId);
  }

  // Send initial STATE_RESPONSE so any already-open Display tab syncs immediately
  useEffect(() => {
    post(
      BC_EVENTS.STATE_RESPONSE,
      {
        timerState: stateRef.current,
        audioSettings: audioRef.current,
        identitySettings: identityRef.current,
      },
      operatorIdRef.current
    );

    const pruneInterval = window.setInterval(() => {
      const now = Date.now();
      setDisplaysMap((prev) => {
        let changed = false;
        const next = {};
        for (const [id, info] of Object.entries(prev)) {
          if (now - info.lastSeen <= 5000) {
            next[id] = info;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1500);

    return () => window.clearInterval(pruneInterval);
  }, []);

  const ensureOperatorAudioUnlocked = useCallback(async () => {
    const res = await unlockDisplayAudio();
    setOperatorAudioActive(res.active);
    setOperatorAudioError(res.error);
    return res;
  }, []);

  const triggerOperatorSound = useCallback(async (category) => {
    // If Display tab already has unlocked audio, let Display play it to avoid duplicate sound
    if (displayAudioActiveRef.current) return;

    const cfg = audioRef.current?.[category];
    if (!cfg?.enabled) return;

    const blob = audioBlobsRef.current?.[category];
    const fallbackUrl = getAudioFallbackUrl(category);

    if (!blob && !fallbackUrl) {
      return;
    }

    const result = await playAudioSource({
      key: `operator-${category}`,
      blob,
      url: fallbackUrl,
      volume: cfg.volume ?? 1,
    });

    if (!result.success) {
      setOperatorAudioActive(false);
      setOperatorAudioError(result.error);
    } else {
      setOperatorAudioError(null);
    }
  }, []);

  // Countdown tick handler for Operator preview, fallback completion, and audio playback
  const handleTick = useCallback(
    (remainingMs) => {
      const current = stateRef.current;
      if (!current || current.status !== TIMER_STATUS.RUNNING) return;

      const runId = current.sessionRunId;
      const displaySec = getDisplaySeconds(remainingMs);

      if (
        current.warningSeconds > 0 &&
        remainingMs > 0 &&
        displaySec <= current.warningSeconds &&
        !current.warningTriggered &&
        playedWarningRunRef.current !== runId
      ) {
        playedWarningRunRef.current = runId;
        const nextWarnState = { ...current, warningTriggered: true, updatedAt: Date.now() };
        stateRef.current = nextWarnState;
        commitTimerState(nextWarnState, BC_EVENTS.WARNING_TRIGGERED, postRef.current);
        triggerOperatorSound(AUDIO_CATEGORIES.WARNING);
      }

      if (remainingMs <= 0 && !current.finishTriggered && playedFinishRunRef.current !== runId) {
        playedFinishRunRef.current = runId;
        const next = {
          ...current,
          status: TIMER_STATUS.FINISHED,
          remainingMs: 0,
          targetTimestamp: null,
          finishTriggered: true,
          updatedAt: Date.now(),
        };
        stateRef.current = next;
        commitTimerState(next, BC_EVENTS.TIMER_FINISHED, postRef.current);
        triggerOperatorSound(AUDIO_CATEGORIES.FINISH);
      }
    },
    [commitTimerState, triggerOperatorSound]
  );

  const { formattedTime, isWarningZone } = useCountdownEngine(timerState, handleTick);

  // Timer control actions
  const handleStart = () => {
    const current = stateRef.current;
    if (
      current.durationMs <= 0 ||
      current.status === TIMER_STATUS.RUNNING ||
      current.status === TIMER_STATUS.PAUSED
    ) {
      return;
    }
    ensureOperatorAudioUnlocked();

    const baseRemaining =
      current.status === TIMER_STATUS.FINISHED ? current.durationMs : current.remainingMs || current.durationMs;

    const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const next = {
      ...current,
      status: TIMER_STATUS.RUNNING,
      remainingMs: baseRemaining,
      targetTimestamp: Date.now() + baseRemaining,
      warningTriggered: false,
      finishTriggered: false,
      sessionRunId: runId,
      updatedAt: Date.now(),
    };
    stateRef.current = next;
    commitTimerState(next, BC_EVENTS.START, rawPost);

    if (
      shouldTriggerStartSound({
        eventType: BC_EVENTS.START,
        timerState: next,
        playedStartRunId: playedStartRunRef.current,
      })
    ) {
      playedStartRunRef.current = runId;
      triggerOperatorSound(AUDIO_CATEGORIES.START);
    }
  };

  const handlePause = () => {
    const current = stateRef.current;
    if (current.status !== TIMER_STATUS.RUNNING) return;
    const remaining = Math.max(0, (current.targetTimestamp || Date.now()) - Date.now());
    const next = {
      ...current,
      status: TIMER_STATUS.PAUSED,
      remainingMs: remaining,
      targetTimestamp: null,
      updatedAt: Date.now(),
    };
    commitTimerState(next, BC_EVENTS.PAUSE, rawPost);
  };

  const handleResume = () => {
    const current = stateRef.current;
    if (current.status !== TIMER_STATUS.PAUSED) return;
    ensureOperatorAudioUnlocked();
    const remaining = Math.max(0, current.remainingMs);
    if (remaining <= 0) {
      const finished = {
        ...current,
        status: TIMER_STATUS.FINISHED,
        remainingMs: 0,
        targetTimestamp: null,
        updatedAt: Date.now(),
      };
      commitTimerState(finished, BC_EVENTS.TIMER_FINISHED, rawPost);
      return;
    }
    const next = {
      ...current,
      status: TIMER_STATUS.RUNNING,
      targetTimestamp: Date.now() + remaining,
      updatedAt: Date.now(),
    };
    commitTimerState(next, BC_EVENTS.RESUME, rawPost);
  };

  const handleReset = () => {
    stopAllAudio();
    const current = stateRef.current;
    const next = {
      ...current,
      status: TIMER_STATUS.STANDBY,
      remainingMs: current.durationMs,
      targetTimestamp: null,
      warningTriggered: false,
      finishTriggered: false,
      sessionRunId: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: Date.now(),
    };
    commitTimerState(next, BC_EVENTS.RESET, rawPost);
  };

  const handleUpdateDuration = (nextDurationMs) => {
    const current = stateRef.current;
    if (current.status === TIMER_STATUS.RUNNING) return;
    const next = {
      ...current,
      status: TIMER_STATUS.STANDBY,
      durationMs: nextDurationMs,
      remainingMs: nextDurationMs,
      targetTimestamp: null,
      warningTriggered: false,
      finishTriggered: false,
      sessionRunId: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: Date.now(),
    };
    commitTimerState(next, BC_EVENTS.UPDATE_DURATION, rawPost);
  };

  const handleUpdateWarning = (warningSeconds) => {
    const current = stateRef.current;
    const next = {
      ...current,
      warningSeconds,
      warningTriggered: false,
      updatedAt: Date.now(),
    };
    commitTimerState(next, BC_EVENTS.UPDATE_WARNING, rawPost);
  };

  // Preset actions
  const applyPresetSelection = (preset) => {
    const current = stateRef.current;
    const next = {
      ...current,
      status: TIMER_STATUS.STANDBY,
      durationMs: preset.durationMs,
      remainingMs: preset.durationMs,
      targetTimestamp: null,
      activePresetId: preset.id,
      sessionName: preset.name,
      warningTriggered: false,
      finishTriggered: false,
      sessionRunId: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: Date.now(),
    };
    commitTimerState(next, BC_EVENTS.UPDATE_PRESET, rawPost);
  };

  const handleSelectPreset = (preset) => {
    if (stateRef.current.status === TIMER_STATUS.RUNNING) {
      setPendingPreset(preset);
      return;
    }
    applyPresetSelection(preset);
  };

  const handleAddPreset = (name, durationMs) => {
    const newPreset = {
      id: `preset-${Date.now()}`,
      name,
      durationMs,
    };
    const nextPresets = [...presets, newPreset];
    setPresets(nextPresets);
    savePresets(nextPresets);
  };

  const handleUpdatePreset = (id, name, durationMs) => {
    const nextPresets = presets.map((p) => (p.id === id ? { ...p, name, durationMs } : p));
    setPresets(nextPresets);
    savePresets(nextPresets);

    if (stateRef.current.activePresetId === id && stateRef.current.status !== TIMER_STATUS.RUNNING) {
      applyPresetSelection({ id, name, durationMs });
    }
  };

  const handleDeletePreset = (preset) => {
    setPresetToDelete(preset);
  };

  const confirmDeletePreset = () => {
    if (!presetToDelete) return;
    const nextPresets = presets.filter((p) => p.id !== presetToDelete.id);
    setPresets(nextPresets);
    savePresets(nextPresets);
    setPresetToDelete(null);
  };

  const handleResetDefaultPresets = () => {
    setPresets(DEFAULT_PRESETS);
    savePresets(DEFAULT_PRESETS);
  };

  const handleToggleShowSessionName = (show) => {
    const next = { ...stateRef.current, showSessionName: show, updatedAt: Date.now() };
    commitTimerState(next, BC_EVENTS.UPDATE_PRESET, rawPost);
  };

  const handleUpdateSessionName = (name) => {
    const next = { ...stateRef.current, sessionName: name, updatedAt: Date.now() };
    commitTimerState(next, BC_EVENTS.UPDATE_PRESET, rawPost);
  };

  const handleUpdateIdentity = (nextIdentity) => {
    setIdentitySettings(nextIdentity);
    saveIdentitySettings(nextIdentity);
    rawPost(
      BC_EVENTS.UPDATE_IDENTITY,
      { identitySettings: nextIdentity },
      operatorIdRef.current
    );
  };

  // Audio actions
  const broadcastAudioUpdate = (nextSettings) => {
    setAudioSettings(nextSettings);
    saveAudioSettings(nextSettings);
    rawPost(
      BC_EVENTS.UPDATE_AUDIO,
      { audioSettings: nextSettings },
      operatorIdRef.current
    );
  };

  const handleUploadAudio = async (category, file) => {
    const record = await saveAudioFile(category, file);
    audioBlobsRef.current = {
      ...audioBlobsRef.current,
      [category]: record.blob,
    };
    setAudioFileMeta((prev) => ({
      ...prev,
      [category]: { name: record.name, size: record.size, updatedAt: record.updatedAt },
    }));
    const nextSettings = {
      ...audioRef.current,
      [category]: {
        ...audioRef.current[category],
        hasFile: true,
        fileName: record.name,
        updatedAt: record.updatedAt,
      },
    };
    broadcastAudioUpdate(nextSettings);
  };

  const handleDeleteAudio = async (category) => {
    if (previewingCategory === category) {
      stopAudio(`preview-${category}`);
      setPreviewingCategory(null);
    }
    await deleteAudioFile(category);
    audioBlobsRef.current = {
      ...audioBlobsRef.current,
      [category]: null,
    };
    setAudioFileMeta((prev) => ({ ...prev, [category]: null }));
    const nextSettings = {
      ...audioRef.current,
      [category]: {
        ...audioRef.current[category],
        hasFile: false,
        fileName: null,
        updatedAt: Date.now(),
      },
    };
    broadcastAudioUpdate(nextSettings);
  };

  const handleToggleAudioEnabled = (category, enabled) => {
    const nextSettings = {
      ...audioRef.current,
      [category]: {
        ...audioRef.current[category],
        enabled,
      },
    };
    broadcastAudioUpdate(nextSettings);
  };

  const handleVolumeChange = (category, volume) => {
    const nextSettings = {
      ...audioRef.current,
      [category]: {
        ...audioRef.current[category],
        volume,
      },
    };
    broadcastAudioUpdate(nextSettings);
  };

  const handleTogglePreview = async (category) => {
    const key = `preview-${category}`;
    if (previewingCategory === category) {
      stopAudio(key);
      setPreviewingCategory(null);
      return;
    }

    ensureOperatorAudioUnlocked();
    stopAllAudio();
    const record = await getAudioFile(category);
    if (!record?.blob) return;

    setPreviewingCategory(category);
    const result = await playAudioSource({
      key,
      blob: record.blob,
      volume: audioRef.current[category]?.volume ?? 1,
      onEnded: () => setPreviewingCategory((curr) => (curr === category ? null : curr)),
    });

    if (!result.success) {
      setPreviewingCategory(null);
    }
  };

  const connectedDisplays = Object.entries(displaysMap).map(([id, info]) => ({ id, ...info }));
  const displayAudioStatus = useMemo(() => {
    if (connectedDisplays.length === 0) return { active: false, error: null };
    const anyActive = connectedDisplays.some((d) => d.audioActive);
    const firstError = connectedDisplays.find((d) => d.audioError)?.audioError || null;
    return { active: anyActive, error: firstError };
  }, [connectedDisplays]);

  useEffect(() => {
    displayAudioActiveRef.current = displayAudioStatus.active;
  }, [displayAudioStatus.active]);

  const combinedAudioStatus = {
    active: operatorAudioActive || displayAudioStatus.active,
    error: operatorAudioError || displayAudioStatus.error,
  };

  const badge = STATUS_BADGE[timerState.status] || STATUS_BADGE.STANDBY;

  return (
    <div className="operator-shell">
      <header className="operator-topbar">
        <div className="operator-brand">
          <div className="operator-brand-badge">DT</div>
          <div>
            <h1 className="operator-title">Debate Candidate Timer</h1>
            <p className="operator-subtitle">Operator Control Panel &bull; Sinkronisasi Real-Time</p>
          </div>
        </div>

        <div className="operator-topbar-right">
          <span className={`status-pill ${badge.cls}`}>{badge.label}</span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => window.open('/display', '_blank', 'noopener')}
          >
            Buka Display Proyektor
          </button>
        </div>
      </header>

      <main className="operator-grid">
        {/* Left Column: Live Timer Preview, Controls, Duration, Connection */}
        <div className="operator-col">
          {/* Timer Preview Card */}
          <section className="panel-card preview-card">
            <div className="preview-meta">
              <span className="preview-session-label">
                {timerState.sessionName || 'Sesi Tanpa Nama'}
              </span>
              <span className={`status-pill ${badge.cls}`}>{badge.label}</span>
            </div>

            <div
              className={`preview-digits ${
                timerState.status === TIMER_STATUS.FINISHED ? 'is-finished' : ''
              } ${isWarningZone ? 'is-warning' : ''}`}
            >
              {timerState.status === TIMER_STATUS.FINISHED ? '00:00' : formattedTime}
            </div>

            <div className="preview-footer">
              <span>Durasi Awal: {formatCountdown(timerState.durationMs)}</span>
              <span>
                Peringatan:{' '}
                {timerState.warningSeconds > 0 ? `${timerState.warningSeconds} detik` : 'Nonaktif'}
              </span>
            </div>
          </section>

          <TimerControls
            status={timerState.status}
            durationMs={timerState.durationMs}
            onStart={handleStart}
            onPause={handlePause}
            onResume={handleResume}
            onReset={handleReset}
          />

          <DurationInput
            durationMs={timerState.durationMs}
            warningSeconds={timerState.warningSeconds}
            status={timerState.status}
            onUpdateDuration={handleUpdateDuration}
            onUpdateWarning={handleUpdateWarning}
          />

          <ConnectionStatus
            broadcastSupported={broadcastSupported}
            connectedDisplays={connectedDisplays}
            audioStatus={combinedAudioStatus}
            onActivateAudio={ensureOperatorAudioUnlocked}
            onOpenDisplay={() => window.open('/display', '_blank', 'noopener')}
          />
        </div>

        {/* Right Column: Session Presets & Audio Settings */}
        <div className="operator-col">
          <PresetSelector
            presets={presets}
            activePresetId={timerState.activePresetId}
            sessionName={timerState.sessionName}
            showSessionName={timerState.showSessionName}
            identity={identitySettings}
            onSelectPreset={handleSelectPreset}
            onAddPreset={handleAddPreset}
            onUpdatePreset={handleUpdatePreset}
            onDeletePreset={handleDeletePreset}
            onResetDefaultPresets={handleResetDefaultPresets}
            onToggleShowSessionName={handleToggleShowSessionName}
            onUpdateSessionName={handleUpdateSessionName}
            onUpdateIdentity={handleUpdateIdentity}
          />

          <section className="panel-card audio-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Pengaturan Audio</h2>
                <span className="card-subtitle">
                  Disimpan permanen di IndexedDB &bull; Divalidasi &amp; diputar melalui panel Operator
                </span>
              </div>
            </div>

            <div className="audio-channels-stack">
              <AudioUploader
                category={AUDIO_CATEGORIES.START}
                title="A. Start Sound (Mulai Timer)"
                description="Diputar otomatis satu kali ketika timer mulai berjalan (Start)."
                config={audioSettings.start}
                fileMeta={audioFileMeta.start}
                isPreviewing={previewingCategory === AUDIO_CATEGORIES.START}
                onUpload={handleUploadAudio}
                onDelete={handleDeleteAudio}
                onToggleEnabled={handleToggleAudioEnabled}
                onVolumeChange={handleVolumeChange}
                onTogglePreview={handleTogglePreview}
              />

              <AudioUploader
                category={AUDIO_CATEGORIES.WARNING}
                title="B. Warning Sound (Peringatan)"
                description="Diputar otomatis satu kali ketika sisa waktu mencapai batas peringatan."
                config={audioSettings.warning}
                fileMeta={audioFileMeta.warning}
                isPreviewing={previewingCategory === AUDIO_CATEGORIES.WARNING}
                onUpload={handleUploadAudio}
                onDelete={handleDeleteAudio}
                onToggleEnabled={handleToggleAudioEnabled}
                onVolumeChange={handleVolumeChange}
                onTogglePreview={handleTogglePreview}
              />

              <AudioUploader
                category={AUDIO_CATEGORIES.FINISH}
                title="C. Finish Sound (Waktu Habis)"
                description="Diputar otomatis satu kali ketika countdown mencapai 00:00."
                config={audioSettings.finish}
                fileMeta={audioFileMeta.finish}
                isPreviewing={previewingCategory === AUDIO_CATEGORIES.FINISH}
                onUpload={handleUploadAudio}
                onDelete={handleDeleteAudio}
                onToggleEnabled={handleToggleAudioEnabled}
                onVolumeChange={handleVolumeChange}
                onTogglePreview={handleTogglePreview}
              />
            </div>
          </section>

          {missingAssets.length > 0 && (
            <section className="panel-card assets-notice-card">
              <h3 className="assets-notice-title">Status Aset Visual Display</h3>
              <p className="assets-notice-desc">
                Placeholder sementara aktif untuk aset berikut karena belum ditemukan file di{' '}
                <code>public/assets/</code> (mapping terpusat di <code>src/config/assets.js</code>):
              </p>
              <ul className="assets-notice-list">
                {missingAssets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>

      <ConfirmModal
        open={Boolean(pendingPreset)}
        title="Ganti Sesi Saat Timer Berjalan?"
        message={
          pendingPreset
            ? `Timer sedang berjalan. Mengganti ke preset "${pendingPreset.name}" (${formatCountdown(
                pendingPreset.durationMs
              )}) akan menghentikan timer saat ini dan mengatur ulang durasi.`
            : ''
        }
        confirmLabel="Ya, Ganti Sesi"
        danger
        onConfirm={() => {
          const target = pendingPreset;
          setPendingPreset(null);
          if (target) applyPresetSelection(target);
        }}
        onCancel={() => setPendingPreset(null)}
      />

      <ConfirmModal
        open={Boolean(presetToDelete)}
        title="Hapus Preset Sesi?"
        message={
          presetToDelete
            ? `Apakah Anda yakin ingin menghapus preset "${presetToDelete.name}"?`
            : ''
        }
        confirmLabel="Hapus Preset"
        danger
        onConfirm={confirmDeletePreset}
        onCancel={() => setPresetToDelete(null)}
      />
    </div>
  );
}
