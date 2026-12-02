const DB_NAME = 'debate-timer-db';
const DB_VERSION = 1;
const STORE_NAME = 'audioFiles';

export const AUDIO_CATEGORIES = {
  START: 'start',
  WARNING: 'warning',
  FINISH: 'finish',
};

const ALLOWED_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
]);

export function validateAudioFile(file) {
  if (!file) {
    return { valid: false, error: 'File tidak ditemukan.' };
  }
  const lowerName = (file.name || '').toLowerCase();
  const hasValidExt = lowerName.endsWith('.mp3') || lowerName.endsWith('.wav');
  const hasValidMime = !file.type || ALLOWED_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: 'Format audio harus MP3 (.mp3) atau WAV (.wav).',
    };
  }
  return { valid: true, error: null };
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak didukung oleh browser ini.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Gagal membuka IndexedDB.'));
  });
}

export async function saveAudioFile(category, file) {
  const validation = validateAudioFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const db = await openDatabase();
  const record = {
    id: category,
    name: file.name,
    type: file.type || (file.name.toLowerCase().endsWith('.wav') ? 'audio/wav' : 'audio/mpeg'),
    size: file.size,
    blob: file,
    updatedAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);

    req.onsuccess = () => resolve(record);
    req.onerror = () => reject(req.error || new Error('Gagal menyimpan file audio ke IndexedDB.'));
    tx.oncomplete = () => db.close();
  });
}

export async function getAudioFile(category) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(category);

    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error('Gagal membaca file audio dari IndexedDB.'));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteAudioFile(category) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(category);

    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error || new Error('Gagal menghapus file audio dari IndexedDB.'));
    tx.oncomplete = () => db.close();
  });
}
