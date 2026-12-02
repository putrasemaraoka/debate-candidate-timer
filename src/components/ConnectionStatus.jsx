import React from 'react';

export default function ConnectionStatus({
  broadcastSupported,
  connectedDisplays,
  audioStatus,
  onActivateAudio,
  onOpenDisplay,
}) {
  const isConnected = connectedDisplays.length > 0;
  const isAudioActive = Boolean(audioStatus?.active);

  return (
    <section className="panel-card connection-card">
      <div className="card-header">
        <h2 className="card-title">Status Koneksi Display</h2>
        <span className={`status-pill ${isConnected ? 'pill-success' : 'pill-muted'}`}>
          <span className={`status-dot ${isConnected ? 'dot-online' : 'dot-offline'}`} />
          {isConnected ? `Terhubung (${connectedDisplays.length} tab)` : 'Belum Terhubung'}
        </span>
      </div>

      {!broadcastSupported && (
        <div className="alert alert-error">
          Browser ini tidak mendukung <code>BroadcastChannel API</code>. Sinkronisasi antar-tab tidak
          dapat berjalan otomatis.
        </div>
      )}

      <div className="connection-details">
        <div className="connection-row">
          <span className="connection-label">Channel Sync</span>
          <span className="connection-value">
            <code>debate-timer-channel</code>
          </span>
        </div>
        <div className="connection-row">
          <span className="connection-label">Status Audio</span>
          <span className={`status-pill ${isAudioActive ? 'pill-success' : 'pill-warning'}`}>
            {isAudioActive ? 'Audio Active' : 'Audio Inactive'}
          </span>
        </div>
      </div>

      {!isAudioActive && (
        <div className="alert alert-warning">
          Audio belum diaktifkan. Klik tombol <strong>Aktifkan Audio</strong> di bawah (atau mulai
          timer) agar suara peringatan &amp; waktu habis dapat diputar tanpa diblokir browser.
        </div>
      )}

      {audioStatus?.error && (
        <div className="alert alert-error">
          <strong>Peringatan Audio:</strong> {audioStatus.error}
        </div>
      )}

      <div className="connection-actions">
        {!isAudioActive && (
          <button type="button" className="btn btn-primary btn-full" onClick={onActivateAudio}>
            Aktifkan Audio
          </button>
        )}
        <button type="button" className="btn btn-outline-gold btn-full" onClick={onOpenDisplay}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
          Buka Halaman Display (/display)
        </button>
      </div>
    </section>
  );
}
