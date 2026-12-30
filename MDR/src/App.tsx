import { useEffect, useMemo, useRef, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { Calendar } from './components/Calendar';
import { DayPanel } from './components/DayPanel';
import { TaskSheet, type TaskInput } from './components/TaskSheet';
import { SettingsSheet } from './components/SettingsSheet';
import { Logo, IconCheck, IconDownload, IconFlame, IconShield, IconSliders } from './components/Icons';
import type { BeforeInstallPromptEvent } from './lib/install';
import type { DaysMap, Profile, Task } from './lib/types';
import {
  addDaysKey,
  computeStreak,
  findPreviousRoutine,
  formatFull,
  formatShort,
  fromKey,
  todayKey,
} from './lib/dates';
import {
  changePin,
  clearAllLocal,
  loadDays,
  loadProfile,
  makeId,
  saveDays,
  saveProfile,
  verifyPin,
} from './lib/storage';

interface ToastState {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
}

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(() => loadProfile());
  const [unlocked, setUnlocked] = useState(false);
  const [days, setDays] = useState<DaysMap>(() => loadDays());
  const [todayK, setTodayK] = useState<string>(() => todayKey());
  const [selectedKey, setSelectedKey] = useState<string>(() => todayKey());
  const [view, setView] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const [sheet, setSheet] = useState<{ mode: 'add' | 'edit'; task?: Task } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);

  /* ------------------------------ Effects ------------------------------ */

  // Save every change to localStorage (this phone only).
  useEffect(() => {
    saveDays(days);
  }, [days]);

  // Update "today" when the clock passes midnight or the app returns to the screen.
  useEffect(() => {
    function refresh() {
      const key = todayKey();
      setTodayK((prev) => (prev === key ? prev : key));
    }
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  // Install prompt (Android Chrome and other Chromium browsers).
  useEffect(() => {
    function onPrompt(event: Event) {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    }
    function onInstalled() {
      setInstallPrompt(null);
    }
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsStandalone(media.matches || iosStandalone);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  /* ------------------------------ Toast ------------------------------ */

  function showToast(message: string, action?: ToastState['action']) {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now() + Math.random(), message, action });
    toastTimer.current = window.setTimeout(
      () => {
        setToast(null);
        toastTimer.current = null;
      },
      action ? 5200 : 2600
    );
  }

  /* ------------------------------ Auth ------------------------------ */

  function goToToday() {
    const key = todayKey();
    const date = fromKey(key);
    setTodayK(key);
    setSelectedKey(key);
    setView({ year: date.getFullYear(), month: date.getMonth() });
  }

  function handleRegistered(newProfile: Profile) {
    setProfile(newProfile);
    setUnlocked(true);
    setDays(loadDays());
    goToToday();
  }

  function handleUnlocked() {
    setUnlocked(true);
    setDays(loadDays());
    goToToday();
  }

  function handleResetApp() {
    clearAllLocal();
    setProfile(null);
    setDays({});
    setUnlocked(false);
    setSettingsOpen(false);
    setSheet(null);
    setToast(null);
    goToToday();
  }

  /* ------------------------------ Calendar ------------------------------ */

  function selectDate(key: string) {
    setSelectedKey(key);
    const date = fromKey(key);
    setView((prev) =>
      prev.year === date.getFullYear() && prev.month === date.getMonth()
        ? prev
        : { year: date.getFullYear(), month: date.getMonth() }
    );
  }

  function shiftMonth(delta: number) {
    setView((prev) => {
      const date = new Date(prev.year, prev.month + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  }

  /* ------------------------------ Tasks ------------------------------ */

  const selectedTasks = days[selectedKey]?.tasks ?? [];
  const isToday = selectedKey === todayK;
  const isPast = selectedKey < todayK;
  const editable = !isPast;

  function toggleTask(taskId: string) {
    if (!isToday) return;
    const day = days[todayK];
    if (!day) return;

    const willBeAllDone =
      day.tasks.length > 0 && day.tasks.every((task) => (task.id === taskId ? !task.done : task.done));
    const wasAllDone = day.tasks.length > 0 && day.tasks.every((task) => task.done);

    const stamp = new Date().toISOString();
    setDays((prev) => {
      const current = prev[todayK];
      if (!current) return prev;
      return {
        ...prev,
        [todayK]: {
          tasks: current.tasks.map((task) =>
            task.id === taskId
              ? { ...task, done: !task.done, doneAt: !task.done ? stamp : null }
              : task
          ),
        },
      };
    });

    if (willBeAllDone && !wasAllDone) showToast('All tasks done for today. Great job!');
  }

  function handleSaveTask(data: TaskInput) {
    if (!sheet) return;

    if (sheet.mode === 'add') {
      const task: Task = {
        id: makeId(),
        title: data.title,
        time: data.time,
        category: data.category,
        note: data.note,
        done: false,
        doneAt: null,
        createdAt: new Date().toISOString(),
      };
      setDays((prev) => ({
        ...prev,
        [selectedKey]: { tasks: [...(prev[selectedKey]?.tasks ?? []), task] },
      }));
      showToast(isToday ? 'Task added for today' : `Task added for ${formatShort(selectedKey)}`);
    } else if (sheet.task) {
      const id = sheet.task.id;
      setDays((prev) => {
        const day = prev[selectedKey];
        if (!day) return prev;
        return {
          ...prev,
          [selectedKey]: {
            tasks: day.tasks.map((task) => (task.id === id ? { ...task, ...data } : task)),
          },
        };
      });
      showToast('Task updated');
    }

    setSheet(null);
  }

  function handleDelete(task: Task) {
    const index = (days[selectedKey]?.tasks ?? []).findIndex((item) => item.id === task.id);

    setDays((prev) => {
      const day = prev[selectedKey];
      if (!day) return prev;
      const tasks = day.tasks.filter((item) => item.id !== task.id);
      const next = { ...prev };
      if (tasks.length === 0) delete next[selectedKey];
      else next[selectedKey] = { tasks };
      return next;
    });

    showToast('Task deleted', {
      label: 'Undo',
      run: () => {
        setDays((prev) => {
          const tasks = [...(prev[selectedKey]?.tasks ?? [])];
          const at = Math.min(Math.max(index, 0), tasks.length);
          tasks.splice(at, 0, task);
          return { ...prev, [selectedKey]: { tasks } };
        });
        showToast('Task restored');
      },
    });
  }

  function handleCopyRoutine() {
    const sourceKey = findPreviousRoutine(days, selectedKey);
    if (!sourceKey) {
      showToast('No earlier routine to copy yet');
      return;
    }
    const stamp = new Date().toISOString();
    const copied: Task[] = days[sourceKey].tasks.map((task) => ({
      id: makeId(),
      title: task.title,
      time: task.time,
      category: task.category,
      note: task.note,
      done: false,
      doneAt: null,
      createdAt: stamp,
    }));
    setDays((prev) => ({ ...prev, [selectedKey]: { tasks: copied } }));
    showToast(`Copied routine from ${formatShort(sourceKey)}`);
  }

  /* ------------------------------ Settings ------------------------------ */

  function handleSaveProfile(name: string, age: number) {
    if (!profile) return;
    const next: Profile = { ...profile, name, age };
    setProfile(next);
    saveProfile(next);
  }

  async function handleChangePin(current: string, next: string): Promise<boolean> {
    if (!profile) return false;
    const ok = await verifyPin(profile, current);
    if (!ok) return false;
    const updated = await changePin(profile, next);
    setProfile(updated);
    return true;
  }

  function handleImportBackup(importedDays: DaysMap, name?: string, age?: number) {
    setDays(importedDays);
    if (
      profile &&
      typeof name === 'string' &&
      name.trim().length >= 2 &&
      typeof age === 'number' &&
      Number.isFinite(age) &&
      age >= 1 &&
      age <= 120
    ) {
      const next: Profile = { ...profile, name: name.trim().slice(0, 40), age: Math.round(age) };
      setProfile(next);
      saveProfile(next);
    }
  }

  function handleLock() {
    setSettingsOpen(false);
    setSheet(null);
    setToast(null);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
      toastTimer.current = null;
    }
    setUnlocked(false);
  }

  async function handleInstall() {
    const prompt = installPrompt;
    if (!prompt) return;
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      // The browser may refuse if the prompt was already used. The manual steps still work.
    }
    setInstallPrompt(null);
  }

  /* ------------------------------ Derived ------------------------------ */

  const streak = useMemo(() => computeStreak(days, todayK), [days, todayK]);
  const todayTasks = days[todayK]?.tasks ?? [];
  const doneToday = todayTasks.filter((task) => task.done).length;
  const totalToday = todayTasks.length;
  const copySourceKey = selectedTasks.length === 0 ? findPreviousRoutine(days, selectedKey) : null;
  const showPlanTomorrow = isToday && (days[addDaysKey(todayK, 1)]?.tasks.length ?? 0) === 0;

  /* ------------------------------ Render ------------------------------ */

  if (!profile || !unlocked) {
    return (
      <div className="phone">
        <AuthScreen
          profile={profile}
          onRegistered={handleRegistered}
          onUnlocked={handleUnlocked}
          onReset={handleResetApp}
        />
      </div>
    );
  }

  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = profile.name.split(' ')[0] || profile.name;

  return (
    <div className="phone">
      <div className="app">
        <header className="hero">
          <div className="hero-top">
            <div className="hero-brand">
              <Logo size={40} className="hero-logo" />
              <div>
                <span className="hero-name">My Daily Routine</span>
                <span className="hero-sub">MDR</span>
              </div>
            </div>
            <div className="hero-actions">
              {installPrompt && !isStandalone && (
                <button type="button" className="glass-btn" onClick={handleInstall} aria-label="Install app">
                  <IconDownload size={18} />
                </button>
              )}
              <button
                type="button"
                className="glass-btn"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
              >
                <IconSliders size={18} />
              </button>
            </div>
          </div>

          <div className="hero-greet">
            <p className="hero-kicker">{greeting},</p>
            <h1 className="hero-title">{firstName}</h1>
            <p className="hero-date">{formatFull(todayK)}</p>
          </div>

          <div className="hero-chips">
            <span className="chip glass">
              <IconFlame size={14} />
              {streak > 0 ? `${streak} day${streak === 1 ? '' : 's'} streak` : 'Start a streak today'}
            </span>
            <span className="chip glass chip-done">
              <IconCheck size={13} />
              {totalToday > 0 ? `${doneToday} of ${totalToday} done today` : 'No tasks for today yet'}
            </span>
          </div>
        </header>

        <main className="main">
          <Calendar
            year={view.year}
            month={view.month}
            selectedKey={selectedKey}
            todayK={todayK}
            days={days}
            onSelect={selectDate}
            onPrev={() => shiftMonth(-1)}
            onNext={() => shiftMonth(1)}
            onToday={goToToday}
          />

          <DayPanel
            dateKey={selectedKey}
            todayK={todayK}
            tasks={selectedTasks}
            copySourceKey={copySourceKey}
            showPlanTomorrow={showPlanTomorrow}
            onToggle={toggleTask}
            onAdd={() => setSheet({ mode: 'add' })}
            onEdit={(task) => setSheet({ mode: 'edit', task })}
            onDelete={handleDelete}
            onCopy={handleCopyRoutine}
            onPlanTomorrow={() => selectDate(addDaysKey(todayK, 1))}
          />

          <p className="privacy-note">
            <IconShield size={14} /> Saved only on this phone. No account, no cloud.
          </p>
        </main>

        {sheet && (
          <TaskSheet
            key={`${sheet.mode}-${sheet.task?.id ?? 'new'}-${selectedKey}`}
            mode={sheet.mode}
            dateKey={selectedKey}
            task={sheet.task}
            onSave={handleSaveTask}
            onClose={() => setSheet(null)}
          />
        )}

        {settingsOpen && (
          <SettingsSheet
            profile={profile}
            days={days}
            installPrompt={installPrompt}
            isStandalone={isStandalone}
            onClose={() => setSettingsOpen(false)}
            onSaveProfile={handleSaveProfile}
            onChangePin={handleChangePin}
            onLock={handleLock}
            onReset={handleResetApp}
            onImport={handleImportBackup}
            onInstall={handleInstall}
            onToast={showToast}
          />
        )}

        {toast && (
          <div className="toast" key={toast.id} role="status">
            <span>{toast.message}</span>
            {toast.action && (
              <button type="button" onClick={toast.action.run}>
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
