import type { Task } from '../lib/types';
import { categoryLabel } from '../lib/types';
import { addDaysKey, formatFull, formatShort, formatTime, relativeLabel } from '../lib/dates';
import { ProgressRing } from './ProgressRing';
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconClock,
  IconCopy,
  IconPlus,
  IconSparkle,
  IconTrash,
} from './Icons';

interface DayPanelProps {
  dateKey: string;
  todayK: string;
  tasks: Task[];
  copySourceKey: string | null;
  showPlanTomorrow: boolean;
  onToggle: (taskId: string) => void;
  onAdd: () => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onCopy: () => void;
  onPlanTomorrow: () => void;
}

export function DayPanel({
  dateKey,
  todayK,
  tasks,
  copySourceKey,
  showPlanTomorrow,
  onToggle,
  onAdd,
  onEdit,
  onDelete,
  onCopy,
  onPlanTomorrow,
}: DayPanelProps) {
  const tomorrowK = addDaysKey(todayK, 1);
  const isToday = dateKey === todayK;
  const isTomorrow = dateKey === tomorrowK;
  const isPast = dateKey < todayK;
  const editable = !isPast;
  const canCheck = isToday;

  const total = tasks.length;
  const done = tasks.filter((task) => task.done).length;
  const allDone = total > 0 && done === total;
  const relative = relativeLabel(dateKey, todayK);

  const chipClass = isToday ? 'today' : isTomorrow ? 'tomorrow' : isPast ? 'past' : 'planned';
  const chipLabel = isToday ? 'Today' : isTomorrow ? 'Tomorrow' : (relative ?? (isPast ? 'Past day' : 'Planned'));

  let sub = '';
  if (isPast) {
    sub = total > 0 ? `${done} of ${total} done · saved in your history` : 'No routine was saved for this day.';
  } else if (isToday) {
    sub =
      total === 0
        ? 'Nothing planned yet. Add your tasks for today.'
        : allDone
          ? 'All done. Beautiful work today!'
          : `${total - done} left · tick each task when it is done.`;
  } else {
    sub = total === 0 ? 'A blank page. Plan your routine ahead.' : `${total} task${total === 1 ? '' : 's'} planned. Tick them when the day comes.`;
  }

  // Sort by time (untimed tasks keep their order at the end).
  const sorted = [...tasks].sort((a, b) => {
    if (a.time && b.time) return a.time.localeCompare(b.time);
    if (a.time) return -1;
    if (b.time) return 1;
    return 0;
  });

  return (
    <section className="day-panel card" aria-label={`Routine for ${formatFull(dateKey)}`}>
      <div className="day-head">
        <div className="day-head-text">
          <span className={`day-chip ${chipClass}`}>{chipLabel}</span>
          <h2 className="day-title">{formatFull(dateKey)}</h2>
          <p className="day-sub">{sub}</p>
        </div>
        {total > 0 && <ProgressRing done={done} total={total} />}
      </div>

      {!isPast && !isToday && total > 0 && (
        <div className="day-hint">
          <IconCalendar size={15} />
          <span>Planned ahead. You can edit these tasks now and tick them when this day arrives.</span>
        </div>
      )}

      {total === 0 ? (
        <div className="empty">
          <div className="empty-art" aria-hidden="true">
            <IconSparkle size={26} />
          </div>
          <h3>{isPast ? 'No routine was saved for this day' : 'Start a fresh routine'}</h3>
          <p>
            {isPast
              ? 'Only days you planned will show up here.'
              : 'Add your first task. Keep it small and clear so it is easy to finish.'}
          </p>
          {!isPast && copySourceKey && (
            <button type="button" className="btn soft" onClick={onCopy}>
              <IconCopy size={16} />
              Copy routine from {formatShort(copySourceKey)}
            </button>
          )}
        </div>
      ) : (
        <ul className="task-list">
          {sorted.map((task) => (
            <li key={task.id} className={`task ${task.done ? 'done' : ''}`}>
              <button
                type="button"
                role="checkbox"
                aria-checked={task.done}
                aria-label={
                  canCheck
                    ? `Mark ${task.title} as ${task.done ? 'not done' : 'done'}`
                    : `${task.title} is ${task.done ? 'done' : 'not done'}`
                }
                title={canCheck ? (task.done ? 'Mark as not done' : 'Mark as done') : undefined}
                className={`tick ${task.done ? 'on' : ''} ${canCheck ? '' : 'locked'}`}
                disabled={!canCheck}
                onClick={() => onToggle(task.id)}
              >
                <IconCheck size={14} />
              </button>

              <button
                type="button"
                className="task-body"
                disabled={!editable}
                onClick={() => editable && onEdit(task)}
                aria-label={editable ? `Edit ${task.title}` : undefined}
                title={editable ? 'Tap to edit' : undefined}
              >
                <span className="task-title">{task.title}</span>
                <span className="task-meta">
                  {task.time && (
                    <span className="task-time">
                      <IconClock size={12} />
                      {formatTime(task.time)}
                    </span>
                  )}
                  <span className={`task-cat cat-${task.category}`}>
                    <i />
                    {categoryLabel(task.category)}
                  </span>
                </span>
                {task.note && <span className="task-note">{task.note}</span>}
              </button>

              {editable && (
                <button
                  type="button"
                  className="task-del"
                  aria-label={`Delete ${task.title}`}
                  onClick={() => onDelete(task)}
                >
                  <IconTrash size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {editable && (
        <div className="day-actions">
          <button type="button" className="btn add" onClick={onAdd}>
            <IconPlus size={18} />
            Add task
          </button>
          {showPlanTomorrow && (
            <button type="button" className="btn tomorrow-btn" onClick={onPlanTomorrow}>
              Plan tomorrow
              <IconArrowRight size={15} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
