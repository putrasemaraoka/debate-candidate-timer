import React, { useState } from 'react';
import { durationToMs, formatCountdown, msToMinutesSeconds } from '../utils/timeFormat';

export default function PresetSelector({
  presets,
  activePresetId,
  sessionName,
  showSessionName,
  identity,
  onSelectPreset,
  onAddPreset,
  onUpdatePreset,
  onDeletePreset,
  onResetDefaultPresets,
  onToggleShowSessionName,
  onUpdateSessionName,
  onUpdateIdentity,
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formName, setFormName] = useState('');
  const [formMin, setFormMin] = useState('2');
  const [formSec, setFormSec] = useState('00');
  const [formError, setFormError] = useState('');

  const openAddForm = () => {
    setEditingId(null);
    setFormName('');
    setFormMin('3');
    setFormSec('00');
    setFormError('');
    setIsAdding(true);
  };

  const openEditForm = (preset) => {
    const { minutes, seconds } = msToMinutesSeconds(preset.durationMs);
    setIsAdding(false);
    setEditingId(preset.id);
    setFormName(preset.name);
    setFormMin(String(minutes));
    setFormSec(String(seconds).padStart(2, '0'));
    setFormError('');
  };

  const cancelForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormError('');
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    const trimmed = formName.trim();
    if (!trimmed) {
      setFormError('Nama sesi tidak boleh kosong.');
      return;
    }
    const ms = durationToMs(formMin, formSec);
    if (ms <= 0) {
      setFormError('Durasi minimal 1 detik.');
      return;
    }

    if (editingId) {
      onUpdatePreset(editingId, trimmed, ms);
    } else {
      onAddPreset(trimmed, ms);
    }
    cancelForm();
  };

  return (
    <section className="panel-card preset-card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Preset Sesi Debat</h2>
          <span className="card-subtitle">Pilih, tambah, ubah, atau hapus sesi acara</span>
        </div>
        <div className="header-btn-group">
          <button type="button" className="btn btn-primary btn-sm" onClick={openAddForm}>
            + Tambah Preset
          </button>
        </div>
      </div>

      {/* Add / Edit Preset Form */}
      {(isAdding || editingId) && (
        <form className="preset-form" onSubmit={handleSaveForm}>
          <div className="preset-form-grid">
            <div className="field-group preset-name-field">
              <label className="field-label" htmlFor="preset-name-input">
                {editingId ? 'Ubah Nama Sesi' : 'Nama Sesi Baru'}
              </label>
              <input
                id="preset-name-input"
                type="text"
                className="input-text"
                placeholder="Contoh: Sesi Debat Terbuka"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="preset-min-input">
                Menit
              </label>
              <input
                id="preset-min-input"
                type="number"
                min="0"
                max="999"
                className="input-number input-number-sm"
                value={formMin}
                onChange={(e) => setFormMin(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="preset-sec-input">
                Detik
              </label>
              <input
                id="preset-sec-input"
                type="number"
                min="0"
                max="59"
                className="input-number input-number-sm"
                value={formSec}
                onChange={(e) => setFormSec(e.target.value)}
              />
            </div>
          </div>

          {formError && <p className="field-error">{formError}</p>}

          <div className="preset-form-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={cancelForm}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              {editingId ? 'Simpan Perubahan' : 'Simpan Preset'}
            </button>
          </div>
        </form>
      )}

      {/* Preset List */}
      <div className="preset-list">
        {presets.map((preset) => {
          const isActive = preset.id === activePresetId;
          return (
            <div
              key={preset.id}
              className={`preset-item ${isActive ? 'preset-active' : ''}`}
            >
              <button
                type="button"
                className="preset-select-btn"
                onClick={() => onSelectPreset(preset)}
              >
                <span className="preset-item-name">{preset.name}</span>
                <span className="preset-item-duration">
                  {formatCountdown(preset.durationMs)}
                </span>
              </button>

              <div className="preset-item-actions">
                <button
                  type="button"
                  className="btn-icon"
                  title="Edit preset"
                  aria-label={`Edit ${preset.name}`}
                  onClick={() => openEditForm(preset)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="btn-icon btn-icon-danger"
                  title="Hapus preset"
                  aria-label={`Hapus ${preset.name}`}
                  onClick={() => onDeletePreset(preset)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </button>
              </div>
            </div>
          );
        })}

        {presets.length === 0 && (
          <div className="empty-state">
            <p>Belum ada preset sesi.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onResetDefaultPresets}>
              Pulihkan Preset Bawaan
            </button>
          </div>
        )}
      </div>

      {/* Active Session Name & Display Identity Settings */}
      <div className="display-label-settings">
        <div className="toggle-row">
          <label className="toggle-label" htmlFor="toggle-show-session">
            <input
              id="toggle-show-session"
              type="checkbox"
              checked={showSessionName}
              onChange={(e) => onToggleShowSessionName(e.target.checked)}
            />
            <span>Tampilkan Nama Sesi di Halaman Display</span>
          </label>
        </div>

        <div className="identity-grid">
          <div className="field-group">
            <label className="field-label" htmlFor="active-session-name">
              Nama Sesi Aktif
            </label>
            <input
              id="active-session-name"
              type="text"
              className="input-text"
              value={sessionName}
              onChange={(e) => onUpdateSessionName(e.target.value)}
              placeholder="Nama sesi yang tampil di proyektor"
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="org-name-input">
              Identitas Organisasi
            </label>
            <input
              id="org-name-input"
              type="text"
              className="input-text"
              value={identity.organizationName}
              onChange={(e) =>
                onUpdateIdentity({ ...identity, organizationName: e.target.value })
              }
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="event-title-input">
              Judul Acara
            </label>
            <input
              id="event-title-input"
              type="text"
              className="input-text"
              value={identity.eventTitle}
              onChange={(e) =>
                onUpdateIdentity({ ...identity, eventTitle: e.target.value })
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}
