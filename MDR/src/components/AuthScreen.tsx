import { useEffect, useState, type FormEvent } from 'react';
import type { Profile } from '../lib/types';
import { createProfile, verifyPin } from '../lib/storage';
import { Logo, IconArrowRight } from './Icons';
import { Keypad } from './Keypad';

interface AuthScreenProps {
  profile: Profile | null;
  onRegistered: (profile: Profile) => void;
  onUnlocked: () => void;
  onReset: () => void;
}

const onlyDigits = (value: string, max = 4) => value.replace(/\D/g, '').slice(0, max);

export function AuthScreen({ profile, onRegistered, onUnlocked, onReset }: AuthScreenProps) {
  return profile ? (
    <LockView profile={profile} onUnlocked={onUnlocked} onReset={onReset} />
  ) : (
    <RegisterView onRegistered={onRegistered} />
  );
}

/* ------------------------------- Register ------------------------------- */

function RegisterView({ onRegistered }: { onRegistered: (profile: Profile) => void }) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    const cleanName = name.trim().replace(/\s+/g, ' ');
    const ageNumber = Number(age);

    if (cleanName.length < 2) {
      setError('Please enter your name (at least 2 letters).');
      return;
    }
    if (!age.trim() || !Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120) {
      setError('Please enter your age as a whole number between 1 and 120.');
      return;
    }
    if (pin.length !== 4) {
      setError('Your PIN must be exactly 4 digits.');
      return;
    }
    if (pin !== confirmPin) {
      setError('The two PINs do not match. Please type them again.');
      return;
    }

    setBusy(true);
    try {
      const profile = await createProfile(cleanName, ageNumber, pin);
      onRegistered(profile);
    } catch {
      setError('Could not save your profile on this phone. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-glow auth-glow-a" />
      <div className="auth-glow auth-glow-b" />
      <div className="auth-inner">
        <div className="brand-block">
          <Logo size={72} className="brand-logo" />
          <p className="brand-kicker">MDR</p>
          <h1>My Daily Routine</h1>
          <p className="brand-tag">Plan tomorrow. Tick off today. See how far you have come.</p>
        </div>

        <form className="auth-card form" onSubmit={handleSubmit} noValidate>
          <h2>Create your space</h2>
          <p className="lock-sub">Just your basics and a 4-digit PIN. Nothing leaves this phone.</p>

          <div className="field-row name-age">
            <div className="field">
              <label htmlFor="reg-name">Your name</label>
              <input
                id="reg-name"
                name="name"
                type="text"
                placeholder="e.g. Aarav"
                autoComplete="name"
                autoCapitalize="words"
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="reg-age">Age</label>
              <input
                id="reg-age"
                name="age"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 19"
                min={1}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </div>
          </div>

          <div className="field-row two">
            <div className="field">
              <label htmlFor="reg-pin">Set 4-digit PIN</label>
              <input
                id="reg-pin"
                name="pin"
                className="pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                placeholder="••••"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(onlyDigits(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="reg-confirm">Confirm PIN</label>
              <input
                id="reg-confirm"
                name="confirmPin"
                className="pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                placeholder="••••"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => setConfirmPin(onlyDigits(e.target.value))}
              />
            </div>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button className="btn primary full" type="submit" disabled={busy}>
            {busy ? 'Creating...' : 'Create my routine'}
            {!busy && <IconArrowRight size={17} />}
          </button>
          <p className="form-note">You can change your PIN later in Settings. This PIN protects your routines if someone picks up your phone.</p>
        </form>

        <p className="auth-foot">Your routines stay on this phone only.</p>
      </div>
    </div>
  );
}

/* ------------------------------- Lock ------------------------------- */

function LockView({
  profile,
  onUnlocked,
  onReset,
}: {
  profile: Profile;
  onUnlocked: () => void;
  onReset: () => void;
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [checking, setChecking] = useState(false);
  const [askReset, setAskReset] = useState(false);

  const firstName = profile.name.split(' ')[0];
  const initial = firstName.charAt(0).toUpperCase();

  useEffect(() => {
    if (pin.length !== 4) return;
    let cancelled = false;
    setChecking(true);

    verifyPin(profile, pin).then((ok) => {
      if (cancelled) return;
      if (ok) {
        onUnlocked();
        return;
      }
      setChecking(false);
      setError('Wrong PIN. Please try again.');
      setShake(true);
      window.setTimeout(() => {
        if (cancelled) return;
        setPin('');
        setShake(false);
      }, 460);
    });

    return () => {
      cancelled = true;
    };
  }, [pin, profile, onUnlocked]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key >= '0' && event.key <= '9') {
        setError('');
        setPin((prev) => (prev.length < 4 ? prev + event.key : prev));
      } else if (event.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function addDigit(digit: string) {
    if (checking) return;
    setError('');
    setPin((prev) => (prev.length < 4 ? prev + digit : prev));
  }

  return (
    <div className="auth">
      <div className="auth-glow auth-glow-a" />
      <div className="auth-glow auth-glow-b" />
      <div className="auth-inner">
        <div className="brand-block lock-brand">
          <Logo size={64} className="brand-logo" />
          <p className="brand-kicker">My Daily Routine</p>
        </div>

        <div className="auth-card lock-card">
          <div className="lock-avatar" aria-hidden="true">
            {initial}
          </div>
          <h2>Welcome back, {firstName}</h2>
          <p className="lock-sub">Enter your 4-digit PIN to open your routine.</p>

          <div className={`pin-dots ${shake ? 'shake' : ''}`} aria-label={`${pin.length} of 4 digits entered`}>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`dot ${i < pin.length ? 'filled' : ''}`} />
            ))}
          </div>

          {error && (
            <p className="form-error pin-error" role="alert">
              {error}
            </p>
          )}

          <Keypad onDigit={addDigit} onBackspace={() => setPin((prev) => prev.slice(0, -1))} />

          <button type="button" className="link-btn" onClick={() => setAskReset((v) => !v)}>
            Forgot PIN? Reset app
          </button>

          {askReset && (
            <div className="confirm-box">
              <p>
                Reset erases your PIN and all saved routines on this phone. This cannot be undone. If you
                made a backup file, you can import it after you register again.
              </p>
              <div className="confirm-row">
                <button type="button" className="btn ghost light" onClick={() => setAskReset(false)}>
                  Cancel
                </button>
                <button type="button" className="btn danger" onClick={onReset}>
                  Reset app
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="auth-foot">Only you can open your routine. Data stays on this phone.</p>
      </div>
    </div>
  );
}
