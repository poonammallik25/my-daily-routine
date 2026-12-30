import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { DaysMap, Profile } from '../lib/types';
import type { BeforeInstallPromptEvent } from '../lib/install';
import { buildBackup, sanitizeDays } from '../lib/storage';
import { todayKey } from '../lib/dates';
import {
  IconCheck,
  IconDownload,
  IconLock,
  IconShield,
  IconTrash,
  IconUpload,
  IconUser,
  IconX,
} from './Icons';

interface SettingsSheetProps {
  profile: Profile;
  days: DaysMap;
  installPrompt: BeforeInstallPromptEvent | null;
  isStandalone: boolean;
  onClose: () => void;
  onSaveProfile: (name: string, age: number) => void;
  onChangePin: (current: string, next: string) => Promise<boolean>;
  onLock: () => void;
  onReset: () => void;
  onImport: (days: DaysMap, name?: string, age?: number) => void;
  onInstall: () => void;
  onToast: (message: string) => void;
}

const onlyDigits = (value: string) => value.replace(/\D/g, '').slice(0, 4);

export function SettingsSheet({
  profile,
  days,
  installPrompt,
  isStandalone,
  onClose,
  onSaveProfile,
  onChangePin,
  onLock,
  onReset,
  onImport,
  onInstall,
  onToast,
}: SettingsSheetProps) {
  const initial = profile.name.trim().charAt(0).toUpperCase() || 'M';

  const [editProfile, setEditProfile] = useState(false);
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(String(profile.age));
  const [profileError, setProfileError] = useState('');

  const [pinOpen, setPinOpen] = useState(false);
  const [curPin, setCurPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  const [resetAsk, setResetAsk] = useState(false);
  const [importMsg, setImportMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function toggleProfileEdit() {
    setEditProfile((value) => !value);
    setName(profile.name);
    setAge(String(profile.age));
    setProfileError('');
  }

  function saveProfile() {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const ageNumber = Number(age);
    if (cleanName.length < 2) {
      setProfileError('Please enter your name (at least 2 letters).');
      return;
    }
    if (!age.trim() || !Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120) {
      setProfileError('Please enter your age as a whole number between 1 and 120.');
      return;
    }
    onSaveProfile(cleanName, ageNumber);
    setEditProfile(false);
    setProfileError('');
    onToast('Profile updated');
  }

  function togglePinForm() {
    setPinOpen((value) => !value);
    setCurPin('');
    setNewPin('');
    setConfirmPin('');
    setPinError('');
  }

  async function savePin() {
    setPinError('');
    if (curPin.length !== 4) {
      setPinError('Enter your current 4-digit PIN.');
      return;
    }
    if (newPin.length !== 4) {
      setPinError('Your new PIN must be exactly 4 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('The two new PINs do not match.');
      return;
    }
    if (newPin === curPin) {
      setPinError('Your new PIN must be different from the current PIN.');
      return;
    }
    setPinBusy(true);
    const ok = await onChangePin(curPin, newPin);
    setPinBusy(false);
    if (!ok) {
      setPinError('Current PIN is wrong. Please try again.');
      return;
    }
    setCurPin('');
    setNewPin('');
    setConfirmPin('');
    setPinOpen(false);
    onToast('PIN changed');
  }

  function exportBackup() {
    const backup = buildBackup(profile, days);
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mdr-backup-${todayKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    onToast('Backup file saved');
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        app?: unknown;
        days?: unknown;
        profile?: { name?: unknown; age?: unknown };
      };
      if (parsed.app !== 'MDR' || !parsed.days) throw new Error('bad backup');
      const clean = sanitizeDays(parsed.days);
      const dayCount = Object.keys(clean).length;
      const taskCount = Object.values(clean).reduce((sum, day) => sum + day.tasks.length, 0);
      if (taskCount === 0) throw new Error('empty backup');

      const importedName =
        parsed.profile && typeof parsed.profile.name === 'string' ? parsed.profile.name : undefined;
      const importedAge =
        parsed.profile && typeof parsed.profile.age === 'number' ? parsed.profile.age : undefined;

      onImport(clean, importedName, importedAge);
      setImportMsg({
        text: `Backup restored: ${taskCount} task${taskCount === 1 ? '' : 's'} across ${dayCount} day${dayCount === 1 ? '' : 'days'}.`,
      });
      onToast('Backup restored');
    } catch {
      setImportMsg({ text: 'That file is not a valid MDR backup.', bad: true });
    } finally {
      event.target.value = '';
    }
  }

  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="sheet settings-sheet" role="dialog" aria-modal="true" aria-label="Settings">
        <div className="sheet-handle" />
        <div className="sheet-head">
          <div>
            <h2>Settings</h2>
            <p className="sheet-sub">
              {profile.name} · {profile.age} years
            </p>
          </div>
          <button type="button" className="sheet-close" onClick={onClose} aria-label="Close settings">
            <IconX size={18} />
          </button>
        </div>

        {/* Profile */}
        <div className="set-card">
          <p className="set-title">
            <IconUser size={14} /> Your profile
          </p>
          <div className="set-profile">
            <div className="set-avatar" aria-hidden="true">
              {initial}
            </div>
            <div>
              <p className="set-name">{profile.name}</p>
              <p className="set-meta">{profile.age} years old</p>
            </div>
            <button type="button" className="btn soft" onClick={toggleProfileEdit}>
              {editProfile ? 'Close' : 'Edit'}
            </button>
          </div>
          {editProfile && (
            <div className="set-form">
              <div className="field-row name-age">
                <div className="field">
                  <label htmlFor="set-name">Your name</label>
                  <input
                    id="set-name"
                    type="text"
                    maxLength={40}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="set-age">Age</label>
                  <input
                    id="set-age"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={120}
                    value={age}
                    onChange={(event) => setAge(event.target.value)}
                  />
                </div>
              </div>
              {profileError && (
                <p className="form-error light" role="alert">
                  {profileError}
                </p>
              )}
              <button type="button" className="btn save" onClick={saveProfile}>
                Save profile
              </button>
            </div>
          )}
        </div>

        {/* Security */}
        <div className="set-card">
          <p className="set-title">
            <IconLock size={14} /> Security
          </p>
          <div className="set-row">
            <div className="set-row-text">
              <h4>Lock app now</h4>
              <p>Ask for your PIN again.</p>
            </div>
            <button type="button" className="btn ghost" onClick={onLock}>
              Lock
            </button>
          </div>
          <div className="set-row">
            <div className="set-row-text">
              <h4>Change PIN</h4>
              <p>Use a new 4-digit PIN.</p>
            </div>
            <button type="button" className="btn ghost" onClick={togglePinForm}>
              {pinOpen ? 'Close' : 'Change'}
            </button>
          </div>
          {pinOpen && (
            <div className="set-form">
              <div className="field">
                <label htmlFor="set-cur">Current PIN</label>
                <input
                  id="set-cur"
                  className="pin-input"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={curPin}
                  onChange={(event) => setCurPin(onlyDigits(event.target.value))}
                />
              </div>
              <div className="field-row two">
                <div className="field">
                  <label htmlFor="set-new">New PIN</label>
                  <input
                    id="set-new"
                    className="pin-input"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    value={newPin}
                    onChange={(event) => setNewPin(onlyDigits(event.target.value))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="set-cnf">Confirm new PIN</label>
                  <input
                    id="set-cnf"
                    className="pin-input"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    value={confirmPin}
                    onChange={(event) => setConfirmPin(onlyDigits(event.target.value))}
                  />
                </div>
              </div>
              {pinError && (
                <p className="form-error light" role="alert">
                  {pinError}
                </p>
              )}
              <button type="button" className="btn save" onClick={savePin} disabled={pinBusy}>
                {pinBusy ? 'Saving...' : 'Save new PIN'}
              </button>
            </div>
          )}
        </div>

        {/* Install */}
        <div className="set-card">
          <p className="set-title">
            <IconDownload size={14} /> Install on your phone
          </p>
          {isStandalone ? (
            <span className="installed-badge">
              <IconCheck size={14} /> Installed on this phone
            </span>
          ) : installPrompt ? (
            <button type="button" className="btn primary full" onClick={onInstall}>
              Install app
              <IconDownload size={16} />
            </button>
          ) : null}
          <p className="set-note">
            {isStandalone
              ? 'This app works offline. Open the MDR icon on your home screen any time.'
              : 'Install the app so the MDR icon sits on your home screen. It works offline after the first open.'}
          </p>
          {!isStandalone && (
            <ul className="steps">
              <li>
                <b>Android (Chrome):</b> tap ⋮ at the top, then <b>Install app</b> or <b>Add to Home screen</b>.
              </li>
              <li>
                <b>iPhone (Safari):</b> tap <b>Share</b>, then <b>Add to Home Screen</b>, then <b>Add</b>.
              </li>
            </ul>
          )}
        </div>

        {/* Backup */}
        <div className="set-card">
          <p className="set-title">
            <IconShield size={14} /> Backup and restore
          </p>
          <div className="set-btn-row">
            <button type="button" className="btn soft" onClick={exportBackup}>
              <IconDownload size={16} /> Export backup
            </button>
            <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>
              <IconUpload size={16} /> Import backup
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleImportFile}
          />
          {importMsg ? (
            <p className={`set-note ${importMsg.bad ? 'bad' : 'good'}`}>{importMsg.text}</p>
          ) : (
            <p className="set-note">
              Export saves a small file with all your routines. Import replaces the routines on this phone with
              the file. It is a simple way to move your history to a new phone.
            </p>
          )}
        </div>

        {/* Erase */}
        <div className="set-card">
          <p className="set-title danger-title">
            <IconTrash size={14} /> Erase data
          </p>
          <div className="set-row">
            <div className="set-row-text">
              <h4>Reset this app</h4>
              <p>Erase your profile, PIN and every routine on this phone.</p>
            </div>
            <button
              type="button"
              className="btn ghost danger-text"
              onClick={() => setResetAsk((value) => !value)}
            >
              Reset
            </button>
          </div>
          {resetAsk && (
            <div className="set-form">
              <p className="set-note">
                This cannot be undone. Export a backup first if you want to keep your history.
              </p>
              <div className="confirm-row">
                <button type="button" className="btn ghost" onClick={() => setResetAsk(false)}>
                  Cancel
                </button>
                <button type="button" className="btn danger" onClick={onReset}>
                  Erase everything
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="settings-foot">MDR · My Daily Routine · Works offline</p>
      </section>
    </div>
  );
}
