import { useEffect, useState } from 'react';
import { CalendarDays, Check, Clock3, MailCheck, Users, X } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../AppContext';
import { useI18n } from '../i18n';
import type { Invitation } from '../types';
import { EmptyState } from '../components/EmptyState';
import { formatHour } from '../components/ActivityItem';

export function InvitationsPage() {
  const { dataVersion, refresh, toast, notifyError } = useApp();
  const { t } = useI18n();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const result = await api.invitations.list();
        if (!cancelled) setInvitations(result.invitations);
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

  const respond = async (invitation: Invitation, action: 'confirm' | 'reject') => {
    setBusyId(invitation.id);
    try {
      if (action === 'confirm') await api.invitations.confirm(invitation.id);
      else await api.invitations.reject(invitation.id);
      toast(t(action === 'confirm' ? 'invitations.confirmed' : 'invitations.rejected'), 'success');
    } catch (error) {
      notifyError(error);
    } finally {
      setBusyId(null);
      refresh();
    }
  };

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <h1>{t('invitations.title')}</h1>
          <p>{t('invitations.subtitle')}</p>
        </div>
      </section>

      <section className="card">
        {loading ? (
          <div className="skeleton-list">
            <div className="skeleton skeleton-row" />
            <div className="skeleton skeleton-row" />
          </div>
        ) : invitations.length === 0 ? (
          <EmptyState icon={<MailCheck size={26} />} title={t('invitations.emptyTitle')} body={t('invitations.emptyBody')} />
        ) : (
          <div className="invitation-list">
            {invitations.map((invitation) => (
              <article key={invitation.id} className="invitation-card">
                <div className="invitation-top">
                  <div className="invitation-title-block">
                    <span className="invitation-icon"><Users size={19} /></span>
                    <div>
                      <div className="task-title-line">
                        <h3>{invitation.title || '—'}</h3>
                        <span className="id-chip">#{invitation.id}</span>
                      </div>
                      <span className="invitation-host">{t('invitations.hostedBy', { host: invitation.host })}</span>
                    </div>
                  </div>
                  <div className="invitation-when">
                    <span><CalendarDays size={14} /> <span dir="ltr">{invitation.date}</span></span>
                    <span><Clock3 size={14} /> <span dir="ltr">{formatHour(invitation.start_time)} — {formatHour(invitation.end_time)}</span></span>
                  </div>
                </div>
                {invitation.description ? <p className="invitation-description">{invitation.description}</p> : null}
                <div className="invitation-actions">
                  <button type="button" className="button button-secondary" onClick={() => void respond(invitation, 'reject')} disabled={busyId === invitation.id}>
                    <X size={16} /> {t('invitations.reject')}
                  </button>
                  <button type="button" className="button button-primary" onClick={() => void respond(invitation, 'confirm')} disabled={busyId === invitation.id}>
                    <Check size={16} /> {busyId === invitation.id ? t('common.loading') : t('invitations.confirm')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
