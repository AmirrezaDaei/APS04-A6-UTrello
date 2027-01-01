import { useEffect, useState, type FormEvent } from 'react';
import { Repeat2, Save } from 'lucide-react';
import { api, ApiError } from '../api';
import { useApp } from '../AppContext';
import { useCalendar } from '../CalendarContext';
import { addDays, compareDates, isValidDate, normalizeDate } from '../date';
import { useI18n } from '../i18n';
import { DatePicker } from './DatePicker';
import { Modal } from './Modal';
import { HOURS } from './constants';
import { WEEKDAYS_EN } from '../date';

interface PeriodicEventModalProps {
  open: boolean;
  onClose: () => void;
}

export function PeriodicEventModal({ open, onClose }: PeriodicEventModalProps) {
  const { refresh, toast, notifyError } = useApp();
  const { today } = useCalendar();
  const { t, localizeError, weekdayName } = useI18n();
  const [type, setType] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDays(today, 29));
  const [startTime, setStartTime] = useState(9);
  const [duration, setDuration] = useState(1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [weekDays, setWeekDays] = useState<string[]>([]);
  const [day, setDay] = useState(1);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType('Daily');
    setStartDate(today);
    setEndDate(addDays(today, 29));
    setStartTime(9);
    setDuration(1);
    setTitle('');
    setDescription('');
    setWeekDays([]);
    setDay(1);
    setError('');
    setSaving(false);
  }, [open, today]);

  const toggleWeekDay = (name: string) => {
    setWeekDays((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const invalid = !isValidDate(startDate) || !isValidDate(endDate) || compareDates(normalizeDate(startDate), normalizeDate(endDate)) > 0 || !title.trim() || !Number.isInteger(duration) || duration < 1 || (type === 'Weekly' && weekDays.length === 0) || (type === 'Monthly' && (day < 1 || day > 31));
    if (invalid) {
      setError(localizeError('Bad Request'));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        type,
        start_date: normalizeDate(startDate),
        end_date: normalizeDate(endDate),
        start_time: startTime,
        duration,
        title: title.trim(),
        description,
        ...(type === 'Weekly' ? { week_days: weekDays } : {}),
        ...(type === 'Monthly' ? { day } : {})
      };
      const result = await api.periodic.create(payload);
      if (result.warning) {
        toast(`${localizeError(result.warning)} — ${t('events.periodicWarning')}`, 'warning');
      } else {
        toast(t('events.periodicCreated'), 'success');
      }
      refresh();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) setError(localizeError(err.code));
      else notifyError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={t('events.newPeriodic')} size="lg">
      <form className="form-stack" onSubmit={submit}>
        <label className="field">
          <span>{t('common.title')}</span>
          <input className="input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t('tasks.titlePlaceholder')} autoFocus />
        </label>
        <div className="form-grid two">
          <label className="field">
            <span>{t('events.type')}</span>
            <div className="segmented">
              {(['Daily', 'Weekly', 'Monthly'] as const).map((option) => (
                <button key={option} type="button" className={type === option ? 'active' : ''} onClick={() => setType(option)}>
                  {t(`period.${option}`)}
                </button>
              ))}
            </div>
          </label>
          <label className="field">
            <span>{t('events.duration')}</span>
            <input className="input" type="number" min={1} max={24} value={duration} onChange={(event) => setDuration(Number(event.target.value))} dir="ltr" />
          </label>
        </div>
        {type === 'Weekly' ? (
          <div className="field">
            <span>{t('events.weekDays')}</span>
            <div className="weekday-picker">
              {WEEKDAYS_EN.map((name, index) => (
                <button key={name} type="button" className={`weekday-chip ${weekDays.includes(name) ? 'active' : ''}`} onClick={() => toggleWeekDay(name)}>
                  {weekdayName(index)}
                </button>
              ))}
            </div>
            <small className="field-hint">{t('events.weekDaysHint')}</small>
          </div>
        ) : null}
        {type === 'Monthly' ? (
          <label className="field">
            <span>{t('events.dayOfMonth')}</span>
            <input className="input narrow" type="number" min={1} max={31} value={day} onChange={(event) => setDay(Number(event.target.value))} dir="ltr" />
            <small className="field-hint">{t('events.dayOfMonthHint')}</small>
          </label>
        ) : null}
        <div className="form-grid three">
          <label className="field">
            <span>{t('events.startDate')}</span>
            <DatePicker value={startDate} onChange={setStartDate} />
          </label>
          <label className="field">
            <span>{t('events.endDate')}</span>
            <DatePicker value={endDate} onChange={setEndDate} />
          </label>
          <label className="field">
            <span>{t('events.startTime')}</span>
            <select className="input" value={startTime} onChange={(event) => setStartTime(Number(event.target.value))}>
              {HOURS.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
            </select>
          </label>
        </div>
        <label className="field">
          <span>{t('common.description')} <small>{t('common.optional')}</small></span>
          <textarea className="input textarea" value={description} onChange={(event) => setDescription(event.target.value)} placeholder={t('tasks.descriptionPlaceholder')} rows={3} />
        </label>
        {error ? <div className="form-error">{error}</div> : null}
        <div className="form-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" className="button button-primary" disabled={saving}>
            <Repeat2 size={16} /> {saving ? t('common.loading') : t('events.savePeriodic')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
