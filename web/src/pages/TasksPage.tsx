import { useEffect, useState } from 'react';
import { CheckSquare, Clock3, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../AppContext';
import { useI18n } from '../i18n';
import type { Task } from '../types';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { TaskModal } from '../components/TaskModal';
import { formatHour } from '../components/ActivityItem';

export function TasksPage() {
  const { dataVersion, refresh, toast, notifyError } = useApp();
  const { t } = useI18n();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const result = await api.tasks.list();
        if (!cancelled) setTasks(result.tasks);
      } catch (error) {
        if (!cancelled) notifyError(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [dataVersion, notifyError]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.tasks.remove(deleting.id);
      toast(t('tasks.deleted'), 'success');
      refresh();
      setDeleting(null);
    } catch (error) {
      notifyError(error);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <h1>{t('tasks.title')}</h1>
          <p>{t('tasks.subtitle')}</p>
        </div>
        <button type="button" className="button button-primary" onClick={openCreate}>
          <Plus size={17} /> {t('tasks.new')}
        </button>
      </section>

      <section className="card">
        {loading ? (
          <div className="skeleton-list">
            <div className="skeleton skeleton-row" />
            <div className="skeleton skeleton-row" />
            <div className="skeleton skeleton-row" />
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={<CheckSquare size={26} />}
            title={t('tasks.emptyTitle')}
            body={t('tasks.emptyBody')}
            action={(
              <button type="button" className="button button-primary" onClick={openCreate}>
                <Plus size={16} /> {t('tasks.new')}
              </button>
            )}
          />
        ) : (
          <div className="task-list">
            {tasks.map((task) => (
              <article key={task.id} className="task-row">
                <span className="task-check"><CheckSquare size={18} /></span>
                <div className="task-main">
                  <div className="task-title-line">
                    <h3>{task.title || '—'}</h3>
                    <span className="id-chip">#{task.id}</span>
                  </div>
                  {task.description ? <p>{task.description}</p> : null}
                  <div className="task-meta">
                    <span dir="ltr">{task.date}</span>
                    <span><Clock3 size={13} /> <span dir="ltr">{formatHour(task.time)}</span></span>
                  </div>
                </div>
                <div className="row-actions">
                  <button type="button" className="icon-button" onClick={() => openEdit(task)} title={t('common.edit')}>
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="icon-button danger" onClick={() => setDeleting(task)} title={t('common.delete')}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <TaskModal open={modalOpen} onClose={() => setModalOpen(false)} task={editing} />

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={deleting ? t('tasks.deleteConfirm', { title: deleting.title }) : ''}
        subtitle={t('tasks.deleteConfirmBody')}
        size="sm"
        footer={(
          <>
            <button type="button" className="button button-secondary" onClick={() => setDeleting(null)}>{t('common.cancel')}</button>
            <button type="button" className="button button-danger" onClick={() => void confirmDelete()} disabled={deleteBusy}>
              <Trash2 size={16} /> {deleteBusy ? t('common.loading') : t('common.delete')}
            </button>
          </>
        )}
      >
        <p className="modal-note">{deleting ? deleting.title : ''}</p>
      </Modal>
    </div>
  );
}
