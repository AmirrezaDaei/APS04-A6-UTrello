import { useEffect, useState, type FormEvent } from 'react';
import { Save, UserPlus } from 'lucide-react';
import { api, ApiError } from '../api';
import { useApp } from '../AppContext';
import { useCalendar } from '../CalendarContext';
import { isValidDate, normalizeDate } from '../date';
import { useI18n } from '../i18n';
import { DatePicker } from './DatePicker';
import { Modal } from './Modal';
import { HOURS } from './constants';

interface JoinEventModalProps {
  open: boolean;
  onClose: () => void;
  initialDate?: string;
}

export function JoinEventModal({ open, onClose, initialDate }: JoinEventModalProps) {
  const { user, refresh, toast, notifyError } = useApp();
  const { today } = useCalendar();
  const { t, localizeError } = useI18n();
  const [guests, setGuests] = useState('');
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState(10);
  const [endTime, setEndTime] = useState(11);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [usernames, setUsernames] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setGuests('');
    setDate(initialDate ?? today);
    setStartTime(10);
    setEndTime(11);
    setTitle('');
    setDescription('');
    setError('');
    setSaving(false);
    api.users.list().then((result) => {
      setUsernames(result.users.filter((name) => name !== user?.username));
    }).catch(() => setUsernames([]));
  }, [open, initialDate, user?.username, today]);

  const addGuest = (name: string) => {
    const existing = guests.split(',').map((item) => item.trim()).filter(Boolean);
    if (existing.includes(name)) return;
    setGuests([...existing, name].join(','));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!isValidDate(date) || !title.trim() || !guests.trim() || startTime >= endTime) {
      setError(localizeError('Bad Request'));
      return;
    }
    setSaving(true);
    try {
      await api.joinEvents.create({
        guests: guests.trim(),
        date: normalizeDate(date),
        start_time: startTime,
        end_time: endTime,
        title: title.trim(),
        description
      });
      toast(t('join.created'), 'success');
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
    <Modal open={open} onClose={onClose} title={t('join.new')} size="md">
      <form className="form-stack" onSubmit={submit}>
        <label className="field">
          <span>{t('common.title')}</span>
          <input className="input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t('tasks.titlePlaceholder')} autoFocus />
        </label>
        <label className="field">
          <span>{t('join.guests')}</span>
          <div className="input-with-icon">
            <UserPlus size={17} className="input-icon" />
            <input className="input has-icon" value={guests} onChange={(event) => setGuests(event.target.value)} placeholder={t('join.guestsPlaceholder')} dir="ltr" />
          </div>
          <small className="field-hint">{t('join.guestsHint')}</small>
        </label>
        {usernames.length > 0 ? (
          <div className="suggestion-row">
            {usernames.slice(0, 8).map((name) => (
              <button key={name} type="button" className="chip-button" onClick={() => addGuest(name)}>{name}</button>
            ))}
          </div>
        ) : null}
        <div className="form-grid three">
          <label className="field">
            <span>{t('common.date')}</span>
            <DatePicker value={date} onChange={setDate} />
          </label>
          <label className="field">
            <span>{t('join.startTime')}</span>
            <select className="input" value={startTime} onChange={(event) => setStartTime(Number(event.target.value))}>
              {HOURS.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('join.endTime')}</span>
            <select className="input" value={endTime} onChange={(event) => setEndTime(Number(event.target.value))}>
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
            <Save size={16} /> {saving ? t('common.loading') : t('join.save')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
