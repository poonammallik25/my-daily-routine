import type { DayStatus, DaysMap, Task } from './types';

export const WEEKDAY_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Local date key: YYYY-MM-DD */
export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function todayKey(): string {
  return toKey(new Date());
}

export function addDaysKey(key: string, delta: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + delta);
  return toKey(d);
}

export function monthLabel(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/** "Tuesday, 29 December" */
export function formatFull(key: string): string {
  const d = fromKey(key);
  const weekday = d.toLocaleDateString('en-GB', { weekday: 'long' });
  const month = d.toLocaleDateString('en-GB', { month: 'long' });
  return `${weekday}, ${d.getDate()} ${month}`;
}

/** "Tue, 29 Dec" */
export function formatShort(key: string): string {
  const d = fromKey(key);
  const weekday = d.toLocaleDateString('en-GB', { weekday: 'short' });
  const month = d.toLocaleDateString('en-GB', { month: 'short' });
  return `${weekday}, ${d.getDate()} ${month}`;
}

/** 42 cells (6 weeks) starting on Sunday. */
export function getMonthCells(year: number, month: number): Date[] {
  const first = new Date(year, month, 1, 12);
  const start = first.getDay();
  const cells: Date[] = [];
  for (let i = 0; i < 42; i++) {
    cells.push(new Date(year, month, 1 - start + i, 12));
  }
  return cells;
}

export function dayStatus(tasks: Task[] | undefined): DayStatus {
  if (!tasks || tasks.length === 0) return 'empty';
  const done = tasks.filter((t) => t.done).length;
  if (done === 0) return 'planned';
  if (done === tasks.length) return 'done';
  return 'partial';
}

/** "07:30" -> "7:30 AM" */
export function formatTime(value: string): string {
  const [hStr, mStr] = value.split(':');
  const h = Number(hStr);
  if (!Number.isFinite(h) || mStr === undefined) return value;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = ((h + 11) % 12) + 1;
  return `${hour12}:${mStr} ${suffix}`;
}

/** Consecutive fully-done days. Today counts only when all tasks are done. */
export function computeStreak(days: DaysMap, today: string): number {
  let cursor = today;
  const todayTasks = days[today]?.tasks ?? [];
  if (todayTasks.length === 0 || todayTasks.some((t) => !t.done)) {
    cursor = addDaysKey(today, -1);
  }
  let streak = 0;
  for (let i = 0; i < 3650; i++) {
    const tasks = days[cursor]?.tasks;
    if (tasks && tasks.length > 0 && tasks.every((t) => t.done)) {
      streak += 1;
      cursor = addDaysKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

/** Nearest earlier day that has at least one task. */
export function findPreviousRoutine(days: DaysMap, beforeKey: string, maxLookback = 90): string | null {
  for (let i = 1; i <= maxLookback; i++) {
    const key = addDaysKey(beforeKey, -i);
    if ((days[key]?.tasks.length ?? 0) > 0) return key;
  }
  return null;
}

/** Shortest readable relative name for a date. */
export function relativeLabel(key: string, today: string): string | null {
  if (key === today) return 'Today';
  if (key === addDaysKey(today, 1)) return 'Tomorrow';
  if (key === addDaysKey(today, -1)) return 'Yesterday';
  return null;
}
