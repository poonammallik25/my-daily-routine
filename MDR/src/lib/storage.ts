import type { Category, DaysMap, Profile, Task } from './types';
import { CATEGORIES } from './types';

const PROFILE_KEY = 'mdr.profile.v1';
const DAYS_KEY = 'mdr.days.v1';
const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked. The app keeps working in memory.
  }
}

export function loadProfile(): Profile | null {
  const p = read<Profile>(PROFILE_KEY);
  if (!p || typeof p.name !== 'string' || typeof p.pinHash !== 'string' || typeof p.pinSalt !== 'string') {
    return null;
  }
  return p;
}

export function saveProfile(profile: Profile): void {
  write(PROFILE_KEY, profile);
}

export function loadDays(): DaysMap {
  return sanitizeDays(read<unknown>(DAYS_KEY));
}

export function saveDays(days: DaysMap): void {
  write(DAYS_KEY, days);
}

export function clearAllLocal(): void {
  try {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(DAYS_KEY);
  } catch {
    // ignore
  }
}

export function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function randomSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPin(pin: string, salt: string): Promise<string> {
  return sha256Hex(`${salt}:${pin}`);
}

export async function createProfile(name: string, age: number, pin: string): Promise<Profile> {
  const pinSalt = randomSalt();
  const pinHash = await hashPin(pin, pinSalt);
  const profile: Profile = {
    name: name.trim(),
    age,
    pinSalt,
    pinHash,
    createdAt: new Date().toISOString(),
  };
  saveProfile(profile);
  return profile;
}

export async function verifyPin(profile: Profile, pin: string): Promise<boolean> {
  const hash = await hashPin(pin, profile.pinSalt);
  return hash === profile.pinHash;
}

export async function changePin(profile: Profile, nextPin: string): Promise<Profile> {
  const pinSalt = randomSalt();
  const pinHash = await hashPin(nextPin, pinSalt);
  const next: Profile = { ...profile, pinSalt, pinHash };
  saveProfile(next);
  return next;
}

/** Clean and validate any imported or stored days object. Bad entries are dropped. */
export function sanitizeDays(input: unknown): DaysMap {
  const out: DaysMap = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return out;

  for (const [key, rawDay] of Object.entries(input as Record<string, unknown>)) {
    if (!KEY_RE.test(key)) continue;
    if (!rawDay || typeof rawDay !== 'object') continue;
    const rawTasks = (rawDay as { tasks?: unknown }).tasks;
    if (!Array.isArray(rawTasks)) continue;

    const tasks: Task[] = [];
    for (const raw of rawTasks) {
      if (!raw || typeof raw !== 'object') continue;
      const t = raw as Record<string, unknown>;
      if (typeof t.title !== 'string' || t.title.trim() === '') continue;
      const category = CATEGORIES.some((c) => c.id === t.category) ? (t.category as Category) : 'other';
      const time = typeof t.time === 'string' && /^\d{2}:\d{2}$/.test(t.time) ? t.time : '';
      const done = t.done === true;
      tasks.push({
        id: typeof t.id === 'string' && t.id ? t.id : makeId(),
        title: t.title.trim().slice(0, 120),
        time,
        category,
        note: typeof t.note === 'string' ? t.note.slice(0, 500) : '',
        done,
        doneAt: done && typeof t.doneAt === 'string' ? t.doneAt : null,
        createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
      });
    }
    if (tasks.length > 0) out[key] = { tasks };
  }
  return out;
}

export interface BackupFile {
  app: 'MDR';
  version: 1;
  exportedAt: string;
  profile: { name: string; age: number };
  days: DaysMap;
}

export function buildBackup(profile: Profile, days: DaysMap): BackupFile {
  return {
    app: 'MDR',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: { name: profile.name, age: profile.age },
    days,
  };
}
