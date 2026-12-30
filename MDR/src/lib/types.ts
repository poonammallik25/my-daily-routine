export type Category = 'health' | 'study' | 'work' | 'personal' | 'chores' | 'other';

export interface Task {
  id: string;
  title: string;
  time: string; // "HH:MM" or ""
  category: Category;
  note: string;
  done: boolean;
  doneAt: string | null;
  createdAt: string;
}

export interface DayData {
  tasks: Task[];
}

export type DaysMap = Record<string, DayData>;

export interface Profile {
  name: string;
  age: number;
  pinSalt: string;
  pinHash: string;
  createdAt: string;
}

export type DayStatus = 'empty' | 'planned' | 'partial' | 'done';

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'health', label: 'Health' },
  { id: 'study', label: 'Study' },
  { id: 'work', label: 'Work' },
  { id: 'personal', label: 'Personal' },
  { id: 'chores', label: 'Chores' },
  { id: 'other', label: 'Other' },
];

export function categoryLabel(id: Category): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? 'Other';
}
