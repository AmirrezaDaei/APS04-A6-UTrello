import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { api, ApiError } from '../api';
import { useApp } from '../AppContext';
import { useCalendar } from '../CalendarContext';
import { isValidDate, normalizeDate } from '../date';
import { useI18n } from '../i18n';
import type { Task } from '../types';
import { DatePicker } from './DatePicker';
import { Modal } from './Modal';
import { HOURS } from './constants';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  task?: Task | null;
  initialDate?: string;
}

export function TaskModal({ open, onClose, task, initialDate }: TaskModalProps) {
  const { refresh, toast, notifyError } = useApp();
  const { today } = useCalendar();
  const { t, localizeError } = useI18n();
  const [date, setDate] = useState(today);
  const [time, setTime] = useState(9);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDate(task?.date ?? initialDate ?? today);
    setTime(task?.time ?? 9);
    setTitle(task?.title ?? '');
    setDescription(task?.description ?? '');
    setError('');
    setSaving(false);
  }, [open, task, initialDate, today]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!isValidDate(date) || !title.trim()) {
      setError(localizeError('Bad Request'));
      return;
    }
    setSaving(true);
    try {
      const payload = { date: normalizeDate(date), time, title: title.trim(), description };
      if (task) {
        await api.tasks.update(task.id, payload);
        toast(t('tasks.updated'), 'success');
      } else {
        await api.tasks.create(payload);
        toast(t('tasks.created'), 'success');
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
    <Modal open={open} onClose={onClose} title={task ? t('tasks.edit') : t('tasks.new')} size="md">
      <form className="form-stack" onSubmit={submit}>
        <label className="field">
          <span>{t('common.title')}</span>
          <input className="input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t('tasks.titlePlaceholder')} autoFocus />
        </label>
        <div className="form-grid">
          <label className="field">
            <span>{t('common.date')}</span>
            <DatePicker value={date} onChange={setDate} />
          </label>
          <label className="field">
            <span>{t('common.time')}</span>
            <select className="input" value={time} onChange={(event) => setTime(Number(event.target.value))}>
              {HOURS.map((hour) => (
                <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>
              ))}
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
            <Save size={16} /> {saving ? t('common.loading') : task ? t('tasks.update') : t('tasks.save')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
