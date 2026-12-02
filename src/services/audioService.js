/**
 * HTML5 Audio playback & browser autoplay unlock service.
 */

let sharedAudioContext = null;
const activePlayers = new Map(); // key -> { audio, objectUrl }

export function stopAudio(key) {
  const entry = activePlayers.get(key);
  if (entry) {
    try {
      entry.audio.pause();
      entry.audio.currentTime = 0;
    } catch {
      // ignore
    }
    if (entry.objectUrl) {
      URL.revokeObjectURL(entry.objectUrl);
    }
    activePlayers.delete(key);
  }
}

export function stopAllAudio() {
  for (const key of Array.from(activePlayers.keys())) {
    stopAudio(key);
  }
}

/**
 * Must be called from a user gesture (click) to unlock browser audio autoplay policy.
 */
export async function unlockDisplayAudio() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      if (!sharedAudioContext) {
        sharedAudioContext = new AudioCtx();
      }
      if (sharedAudioContext.state === 'suspended') {
        await sharedAudioContext.resume();
      }
      // Play a silent 1-sample buffer to ensure audio pipeline is unlocked
      const buffer = sharedAudioContext.createBuffer(1, 1, 22050);
      const source = sharedAudioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(sharedAudioContext.destination);
      source.start(0);
    }
    return { active: true, error: null };
  } catch (err) {
    return {
      active: false,
      error: err?.message || 'Browser menolak aktivasi audio.',
    };
  }
}

/**
 * Plays an audio Blob (from IndexedDB) or URL string (fallback asset).
 * Returns { success: boolean, error?: string, endedPromise?: Promise<void> }.
 */
export async function playAudioSource({ key, blob, url, volume = 1, onEnded }) {
  stopAudio(key);

  let objectUrl = null;
  let src = url || null;

  if (blob instanceof Blob) {
    objectUrl = URL.createObjectURL(blob);
    src = objectUrl;
  }

  if (!src) {
    return {
      success: false,
      error: 'File audio belum tersedia.',
    };
  }

  const audio = new Audio(src);
  audio.volume = Math.max(0, Math.min(1, Number(volume) ?? 1));
  audio.preload = 'auto';

  const cleanup = () => {
    const current = activePlayers.get(key);
    if (current && current.audio === audio) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      activePlayers.delete(key);
    }
    if (typeof onEnded === 'function') onEnded();
  };

  audio.addEventListener('ended', cleanup, { once: true });
  audio.addEventListener('error', cleanup, { once: true });

  activePlayers.set(key, { audio, objectUrl });

  try {
    await audio.play();
    return { success: true, error: null };
  } catch (err) {
    stopAudio(key);
    const isAutoplayBlocked = err?.name === 'NotAllowedError';
    return {
      success: false,
      error: isAutoplayBlocked
        ? 'Pemutaran audio diblokir oleh kebijakan autoplay browser. Klik tombol "Aktifkan Audio" di halaman Display.'
        : err?.message || 'Gagal memutar file audio.',
    };
  }
}
