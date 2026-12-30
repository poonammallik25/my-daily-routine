import { useEffect, useState, type FormEvent } from 'react';
import type { Category, Task } from '../lib/types';
import { CATEGORIES } from '../lib/types';
import { formatShort, todayKey } from '../lib/dates';
import { IconX } from './Icons';

export interface TaskInput {
  title: string;
  time: string;
  category: Category;
  note: string;
}

interface TaskSheetProps {
  mode: 'add' | 'edit';
  dateKey: string;
  task?: Task;
  onSave: (data: TaskInput) => void;
  onClose: () => void;
}

const SUGGESTIONS = ['Drink 2L water', 'Exercise 30 min', 'Read 10 pages', 'Sleep by 10:30 PM'];

export function TaskSheet({ mode, dateKey, task, onSave, onClose }: TaskSheetProps) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [time, setTime] = useState(task?.time ?? '');
  const [category, setCategory] = useState<Category>(task?.category ?? 'personal');
  const [note, setNote] = useState(task?.note ?? '');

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

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    onSave({ title: cleanTitle, time, category, note: note.trim() });
  }

  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="sheet task-sheet" role="dialog" aria-modal="true" aria-labelledby="task-sheet-title">
        <div className="sheet-handle" />
        <div className="sheet-head">
          <div>
            <h2 id="task-sheet-title">{mode === 'add' ? 'Add a task' : 'Edit task'}</h2>
            <p className="sheet-sub">
              For {formatShort(dateKey)}
              {dateKey === todayKey() ? ' · today' : ''}
            </p>
          </div>
          <button type="button" className="sheet-close" onClick={onClose} aria-label="Close task form">
            <IconX size={18} />
          </button>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="task-title">What will you do?</label>
            <input
              id="task-title"
              name="title"
              type="text"
              placeholder="e.g. Morning walk"
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              autoFocus
            />
            {mode === 'add' && (
              <div className="suggest-row" aria-label="Task ideas">
                {SUGGESTIONS.map((idea) => (
                  <button key={idea} type="button" className="suggest" onClick={() => setTitle(idea)}>
                    {idea}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="field">
            <label htmlFor="task-time">Time (optional)</label>
            <div className="time-row">
              <input
                id="task-time"
                name="time"
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
              {time && (
                <button type="button" className="clear-time" onClick={() => setTime('')}>
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="field">
            <span className="field-label" id="task-cat-label">
              Category
            </span>
            <div className="cat-picker" role="group" aria-labelledby="task-cat-label">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`cat-opt cat-${cat.id} ${category === cat.id ? 'on' : ''}`}
                  aria-pressed={category === cat.id}
                  onClick={() => setCategory(cat.id)}
                >
                  <i />
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="task-note">Note (optional)</label>
            <textarea
              id="task-note"
              name="note"
              placeholder="Add a small detail or reminder..."
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          <div className="sheet-actions">
            <button type="button" className="btn cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn save" disabled={!title.trim()}>
              {mode === 'add' ? 'Add task' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
