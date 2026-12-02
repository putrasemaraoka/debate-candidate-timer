import React, { useRef, useState } from 'react';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AudioUploader({
  category,
  title,
  description,
  config,
  fileMeta,
  isPreviewing,
  onUpload,
  onDelete,
  onToggleEnabled,
  onVolumeChange,
  onTogglePreview,
}) {
  const inputRef = useRef(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setBusy(true);
    try {
      await onUpload(category, file);
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal mengunggah file audio.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      await onDelete(category);
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal menghapus file audio.');
    } finally {
      setBusy(false);
    }
  };

  const hasAudio = Boolean(config?.hasFile && fileMeta);

  return (
    <div className={`audio-channel-box ${config?.enabled ? '' : 'is-disabled'}`}>
      <div className="audio-channel-header">
        <div>
          <h3 className="audio-channel-title">{title}</h3>
          <p className="audio-channel-desc">{description}</p>
        </div>

        <label className="switch-control" title="Aktifkan / Nonaktifkan suara">
          <input
            type="checkbox"
            checked={Boolean(config?.enabled)}
            onChange={(e) => onToggleEnabled(category, e.target.checked)}
          />
          <span className="switch-label">{config?.enabled ? 'Aktif' : 'Nonaktif'}</span>
        </label>
      </div>

      <div className="audio-file-status">
        {hasAudio ? (
          <div className="audio-file-info">
            <span className="audio-file-badge">MP3/WAV Tersimpan</span>
            <span className="audio-file-name" title={fileMeta.name}>
              {fileMeta.name}
            </span>
            <span className="audio-file-size">({formatBytes(fileMeta.size)})</span>
          </div>
        ) : (
          <div className="audio-file-empty">
            Belum ada file audio yang diunggah (mendukung MP3 atau WAV).
          </div>
        )}
      </div>

      {errorMsg && <p className="field-error">{errorMsg}</p>}

      <div className="audio-controls-row">
        <input
          ref={inputRef}
          type="file"
          accept=".mp3,.wav,audio/mpeg,audio/wav"
          className="visually-hidden"
          onChange={handleFileChange}
        />

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {hasAudio ? 'Ganti File' : 'Upload MP3/WAV'}
        </button>

        <button
          type="button"
          className={`btn btn-sm ${isPreviewing ? 'btn-warning' : 'btn-outline-gold'}`}
          disabled={!hasAudio || busy}
          onClick={() => onTogglePreview(category)}
        >
          {isPreviewing ? 'Stop Preview' : 'Preview'}
        </button>

        <button
          type="button"
          className="btn btn-danger-ghost btn-sm"
          disabled={!hasAudio || busy}
          onClick={handleDelete}
        >
          Hapus
        </button>
      </div>

      <div className="audio-volume-row">
        <label htmlFor={`volume-${category}`} className="field-label">
          Volume ({Math.round((config?.volume ?? 1) * 100)}%)
        </label>
        <input
          id={`volume-${category}`}
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={config?.volume ?? 1}
          onChange={(e) => onVolumeChange(category, Number(e.target.value))}
          className="volume-slider"
        />
      </div>
    </div>
  );
}
