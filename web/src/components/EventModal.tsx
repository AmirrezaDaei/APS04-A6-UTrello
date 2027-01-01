import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { api, ApiError } from '../api';
import { useApp } from '../AppContext';
import { useCalendar } from '../CalendarContext';
import { isValidDate, normalizeDate } from '../date';
import { useI18n } from '../i18n';
import { DatePicker } from './DatePicker';
import { Modal } from './Modal';
import { HOURS } from './constants';

interface EventModalProps {
  open: boolean;
  onClose: () => void;
  initialDate?: string;
}

export function EventModal({ open, onClose, initialDate }: EventModalProps) {
  const { refresh, toast, notifyError } = useApp();
  const { today } = useCalendar();
  const { t, localizeError } = useI18n();
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState(9);
  const [duration, setDuration] = useState(1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDate(initialDate ?? today);
    setStartTime(9);
    setDuration(1);
    setTitle('');
    setDescription('');
    setError('');
    setSaving(false);
  }, [open, initialDate, today]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!isValidDate(date) || !title.trim() || !Number.isInteger(duration) || duration < 1) {
      setError(localizeError('Bad Request'));
      return;
    }
    setSaving(true);
    try {
      await api.events.create({ date: normalizeDate(date), start_time: startTime, duration, title: title.trim(), description });
      toast(t('events.created'), 'success');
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
    <Modal open={open} onClose={onClose} title={t('events.new')} size="md">
      <form className="form-stack" onSubmit={submit}>
        <label className="field">
          <span>{t('common.title')}</span>
          <input className="input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t('tasks.titlePlaceholder')} autoFocus />
        </label>
        <div className="form-grid three">
          <label className="field">
            <span>{t('common.date')}</span>
            <DatePicker value={date} onChange={setDate} />
          </label>
          <label className="field">
            <span>{t('events.startTime')}</span>
            <select className="input" value={startTime} onChange={(event) => setStartTime(Number(event.target.value))}>
              {HOURS.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('events.duration')}</span>
            <input className="input" type="number" min={1} max={24} value={duration} onChange={(event) => setDuration(Number(event.target.value))} dir="ltr" />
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
            <Save size={16} /> {saving ? t('common.loading') : t('events.save')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
