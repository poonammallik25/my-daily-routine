import type { DaysMap } from '../lib/types';
import { dayStatus, formatShort, getMonthCells, monthLabel, toKey, WEEKDAY_SHORT } from '../lib/dates';
import { IconChevronLeft, IconChevronRight } from './Icons';

interface CalendarProps {
  year: number;
  month: number; // 0-11
  selectedKey: string;
  todayK: string;
  days: DaysMap;
  onSelect: (key: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

export function Calendar({
  year,
  month,
  selectedKey,
  todayK,
  days,
  onSelect,
  onPrev,
  onNext,
  onToday,
}: CalendarProps) {
  const cells = getMonthCells(year, month);

  return (
    <section className="calendar card" aria-label="Routine calendar">
      <div className="cal-head">
        <div className="cal-month-wrap">
          <h2 className="cal-month">{monthLabel(year, month)}</h2>
          <button type="button" className="cal-today-btn" onClick={onToday}>
            Today
          </button>
        </div>
        <div className="cal-nav">
          <button type="button" onClick={onPrev} aria-label="Previous month">
            <IconChevronLeft size={18} />
          </button>
          <button type="button" onClick={onNext} aria-label="Next month">
            <IconChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="cal-weekdays" aria-hidden="true">
        {WEEKDAY_SHORT.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>

      <div className="cal-grid" role="grid" aria-label={monthLabel(year, month)}>
        {cells.map((cell) => {
          const key = toKey(cell);
          const outside = cell.getMonth() !== month;
          const isToday = key === todayK;
          const isSelected = key === selectedKey;
          const status = dayStatus(days[key]?.tasks);
          const classes = ['cal-day', outside ? 'outside' : '', isToday ? 'today' : '', isSelected ? 'selected' : '']
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={key}
              type="button"
              className={classes}
              role="gridcell"
              aria-selected={isSelected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${formatShort(key)}${status === 'done' ? ', all tasks done' : status === 'partial' ? ', some tasks done' : status === 'planned' ? ', tasks planned' : ''}`}
              onClick={() => onSelect(key)}
            >
              <span className="cal-num">{cell.getDate()}</span>
              <span className={`cal-dot ${status === 'empty' ? '' : status}`} />
            </button>
          );
        })}
      </div>

      <div className="cal-legend" aria-hidden="true">
        <span>
          <i className="lg planned" /> Planned
        </span>
        <span>
          <i className="lg partial" /> Some done
        </span>
        <span>
          <i className="lg done" /> All done
        </span>
      </div>
    </section>
  );
}
