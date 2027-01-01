import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, Crown, Hourglass, Plus, Users, XCircle } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../AppContext';
import { useI18n } from '../i18n';
import type { JoinEvent } from '../types';
import { EmptyState } from '../components/EmptyState';
import { JoinEventModal } from '../components/JoinEventModal';
import { formatHour } from '../components/ActivityItem';

export function JoinEventsPage() {
  const { dataVersion, notifyError } = useApp();
  const { t } = useI18n();
  const [joinEvents, setJoinEvents] = useState<JoinEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const result = await api.joinEvents.list();
        if (!cancelled) setJoinEvents(result.joinEvents);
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

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <h1>{t('join.title')}</h1>
          <p>{t('join.subtitle')}</p>
        </div>
        <button type="button" className="button button-primary" onClick={() => setModalOpen(true)}>
          <Plus size={17} /> {t('join.new')}
        </button>
      </section>

      <section className="card">
        {loading ? (
          <div className="skeleton-list">
            <div className="skeleton skeleton-row" />
            <div className="skeleton skeleton-row" />
          </div>
        ) : joinEvents.length === 0 ? (
          <EmptyState
            icon={<Users size={26} />}
            title={t('join.emptyTitle')}
            body={t('join.emptyBody')}
            action={<button type="button" className="button button-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> {t('join.new')}</button>}
          />
        ) : (
          <div className="join-grid">
            {joinEvents.map((event) => {
              const confirmedCount = Object.values(event.responses || {}).filter((value) => value === 'confirmed').length;
              const active = event.host_accepted || event.my_response === 'confirmed';
              return (
                <article key={event.id} className={`join-card ${active ? 'join-card-active' : ''}`}>
                  <div className="join-card-top">
                    <span className="join-icon"><Users size={19} /></span>
                    <div className="join-badges">
                      <span className="pill pill-indigo">{event.role === 'host' ? t('join.youAreHost') : t('join.youAreGuest')}</span>
                      <span className={`pill ${active ? 'pill-success' : 'pill-warning'}`}>
                        {active ? <CheckCircle2 size={12} /> : <Hourglass size={12} />}
                        {active ? t('join.scheduled') : t('join.waiting')}
                      </span>
                    </div>
                  </div>
                  <div className="join-title-row">
                    <h3>{event.title || '—'}</h3>
                    <span className="id-chip">#{event.id}</span>
                  </div>
                  {event.description ? <p className="join-description">{event.description}</p> : null}
                  <div className="join-meta">
                    <span><CalendarDays size={14} /> <span dir="ltr">{event.date}</span></span>
                    <span><Clock3 size={14} /> <span dir="ltr">{formatHour(event.start_time)} — {formatHour(event.end_time)}</span></span>
                    <span><Crown size={14} /> {event.host}</span>
                  </div>
                  <div className="guest-section">
                    <div className="guest-section-head">
                      <span>{t('join.guestsLabel')}</span>
                      <span>{t('join.confirmedGuests', { count: confirmedCount })}</span>
                    </div>
                    <div className="guest-list">
                      {event.guests.map((guest) => {
                        const response = event.responses?.[guest];
                        return (
                          <span key={guest} className={`guest-chip ${response === 'confirmed' ? 'guest-confirmed' : response === 'rejected' ? 'guest-rejected' : ''}`}>
                            {response === 'confirmed' ? <CheckCircle2 size={12} /> : response === 'rejected' ? <XCircle size={12} /> : <Hourglass size={12} />}
                            {guest}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  {event.role === 'guest' && event.my_response ? (
                    <div className="my-response">
                      <span>{t('join.myStatus')}:</span>
                      <strong className={`status-${event.my_response}`}>
                        {event.my_response === 'pending' ? t('join.pendingResponse') : event.my_response === 'confirmed' ? t('join.confirmedResponse') : t('join.rejectedResponse')}
                      </strong>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <JoinEventModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
