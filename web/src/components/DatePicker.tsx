import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCalendar } from '../CalendarContext';
import { isValidDate, makeDate, monthLength, parseDate, shiftMonth, weekdayIndex } from '../date';
import { useI18n } from '../i18n';

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  id?: string;
  invalid?: boolean;
}

export function DatePicker({ value, onChange, placeholder, id, invalid }: DatePickerProps) {
  const { t, monthName, weekdayName, dir } = useI18n();
  const { today, ensureYear, getDayInfo, isHoliday } = useCalendar();
  const inputRef = useRef<HTMLInputElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const todayParsed = parseDate(today);
  const initial = isValidDate(value) ? parseDate(value) : todayParsed;
  const [view, setView] = useState({ year: initial.year, month: initial.month });
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 300 });

  useEffect(() => {
    if (!open) return;
    const update = () => {
      const rect = inputRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = 304;
      let left = rect.left;
      if (dir === 'rtl') {
        left = rect.right - width;
      }
      left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
      const estimatedHeight = 380;
      const top = rect.bottom + estimatedHeight > window.innerHeight ? Math.max(12, rect.top - estimatedHeight - 8) : rect.bottom + 8;
      setCoords({ top, left, width });
    };
    update();
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!popoverRef.current?.contains(target) && !inputRef.current?.contains(target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, dir]);

  useEffect(() => {
    if (!open) return;
    void ensureYear(view.year);
  }, [open, view.year, ensureYear]);

  const openPicker = () => {
    if (isValidDate(value)) {
      const parsed = parseDate(value);
      setView({ year: parsed.year, month: parsed.month });
    } else {
      setView({ year: todayParsed.year, month: todayParsed.month });
    }
    setOpen((current) => !current);
  };

  const days = useMemo(() => {
    const firstKey = makeDate(view.year, view.month, 1);
    const offset = weekdayIndex(firstKey);
    const cells: Array<number | null> = Array.from({ length: offset }, () => null);
    for (let day = 1; day <= monthLength(view.year, view.month); day++) cells.push(day);
    return cells;
  }, [view]);

  const selectedKey = isValidDate(value) ? parseDate(value) : null;

  return (
    <div className={`date-field ${invalid ? 'field-invalid' : ''}`}>
      <div className="input-with-icon">
        <CalendarDays size={17} className="input-icon" />
        <input
          ref={inputRef}
          id={id}
          className="input has-icon"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder || today}
          autoComplete="off"
          inputMode="numeric"
          dir="ltr"
        />
        <button type="button" className="date-toggle" onClick={openPicker} aria-label={t('common.date')}>
          <CalendarDays size={16} />
        </button>
      </div>
      {open ? createPortal(
        <div
          ref={popoverRef}
          className="date-popover"
          style={{ top: coords.top, left: coords.left, width: coords.width }}
        >
          <div className="date-popover-header">
            <button type="button" className="icon-button small" onClick={() => setView(shiftMonth(view.year, view.month, -1))} aria-label={t('calendar.prevMonth')}>
              <ChevronLeft size={17} />
            </button>
            <button type="button" className="date-popover-title" onClick={() => setView({ year: todayParsed.year, month: todayParsed.month })}>
              {monthName(view.month)} {view.year}
            </button>
            <button type="button" className="icon-button small" onClick={() => setView(shiftMonth(view.year, view.month, 1))} aria-label={t('calendar.nextMonth')}>
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="date-popover-weekdays">
            {Array.from({ length: 7 }, (_, index) => (
              <span key={index}>{weekdayName(index)}</span>
            ))}
          </div>
          <div className="date-popover-grid">
            {days.map((day, index) => {
              if (day === null) return <span key={`empty-${index}`} className="date-empty" />;
              const key = makeDate(view.year, view.month, day);
              const info = getDayInfo(view.year, view.month, day);
              const holiday = info?.isHoliday ?? isHoliday(key);
              const isSelected = selectedKey && selectedKey.year === view.year && selectedKey.month === view.month && selectedKey.day === day;
              const isToday = todayParsed.year === view.year && todayParsed.month === view.month && todayParsed.day === day;
              const weekday = weekdayIndex(key);
              const occasionTitles = info?.occasions?.map((item) => item.title) ?? [];
              return (
                <button
                  key={key}
                  type="button"
                  title={occasionTitles.length > 0 ? occasionTitles.join(' · ') : holiday ? t('calendar.holiday') : undefined}
                  className={`date-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${holiday ? 'holiday' : ''} ${weekday === 6 ? 'weekend' : ''}`}
                  onClick={() => {
                    onChange(key);
                    setOpen(false);
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <div className="date-popover-footer">
            <button
              type="button"
              className="button button-ghost button-sm"
              onClick={() => {
                onChange(makeDate(todayParsed.year, todayParsed.month, todayParsed.day));
                setView({ year: todayParsed.year, month: todayParsed.month });
                setOpen(false);
              }}
            >
              {t('common.today')}
            </button>
            <span className="date-popover-hint">{t('common.dateFormat')}</span>
          </div>
        </div>,
        document.body
      ) : null}
    </div>
  );
}
