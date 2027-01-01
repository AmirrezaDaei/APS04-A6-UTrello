import { useEffect, useState } from 'react';
import { CalendarClock, Clock3, Plus, Repeat2 } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../AppContext';
import { useI18n } from '../i18n';
import type { NormalEvent, PeriodicEvent } from '../types';
import { EmptyState } from '../components/EmptyState';
import { EventModal } from '../components/EventModal';
import { PeriodicEventModal } from '../components/PeriodicEventModal';
import { formatHour } from '../components/ActivityItem';
import { WEEKDAYS_EN } from '../date';

export function EventsPage() {
  const { dataVersion, notifyError } = useApp();
  const { t, weekdayName } = useI18n();
  const [tab, setTab] = useState<'events' | 'periodic'>('events');
  const [events, setEvents] = useState<NormalEvent[]>([]);
  const [periodicEvents, setPeriodicEvents] = useState<PeriodicEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventOpen, setEventOpen] = useState(false);
  const [periodicOpen, setPeriodicOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [eventResult, periodicResult] = await Promise.all([api.events.list(), api.periodic.list()]);
        if (!cancelled) {
          setEvents(eventResult.events);
          setPeriodicEvents(periodicResult.periodicEvents);
        }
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
          <h1>{t('events.title')}</h1>
          <p>{t('events.subtitle')}</p>
        </div>
        <button type="button" className="button button-primary" onClick={() => tab === 'events' ? setEventOpen(true) : setPeriodicOpen(true)}>
          <Plus size={17} /> {tab === 'events' ? t('events.new') : t('events.newPeriodic')}
        </button>
      </section>

      <div className="tabs">
        <button type="button" className={tab === 'events' ? 'active' : ''} onClick={() => setTab('events')}>
          <CalendarClock size={16} /> {t('events.tabOneTime')} <span className="tab-count">{events.length}</span>
        </button>
        <button type="button" className={tab === 'periodic' ? 'active' : ''} onClick={() => setTab('periodic')}>
          <Repeat2 size={16} /> {t('events.tabPeriodic')} <span className="tab-count">{periodicEvents.length}</span>
        </button>
      </div>

      <section className="card">
        {loading ? (
          <div className="skeleton-list">
            <div className="skeleton skeleton-row" />
            <div className="skeleton skeleton-row" />
          </div>
        ) : tab === 'events' ? (
          events.length === 0 ? (
            <EmptyState
              icon={<CalendarClock size={26} />}
              title={t('events.emptyTitle')}
              body={t('events.emptyBody')}
              action={<button type="button" className="button button-primary" onClick={() => setEventOpen(true)}><Plus size={16} /> {t('events.new')}</button>}
            />
          ) : (
            <div className="task-list">
              {events.map((event) => (
                <article key={event.id} className="task-row event-row">
                  <span className="task-check event-check"><CalendarClock size={18} /></span>
                  <div className="task-main">
                    <div className="task-title-line">
                      <h3>{event.title || '—'}</h3>
                      <span className="id-chip">#{event.id}</span>
                    </div>
                    {event.description ? <p>{event.description}</p> : null}
                    <div className="task-meta">
                      <span dir="ltr">{event.date}</span>
                      <span><Clock3 size={13} /> <span dir="ltr">{formatHour(event.start_time)}</span></span>
                      <span>{t('common.hours', { count: event.duration })}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : (
          periodicEvents.length === 0 ? (
            <EmptyState
              icon={<Repeat2 size={26} />}
              title={t('events.emptyPeriodicTitle')}
              body={t('events.emptyPeriodicBody')}
              action={<button type="button" className="button button-primary" onClick={() => setPeriodicOpen(true)}><Plus size={16} /> {t('events.newPeriodic')}</button>}
            />
          ) : (
            <div className="periodic-grid">
              {periodicEvents.map((event) => (
                <article key={event.id} className="periodic-card">
                  <div className="periodic-card-top">
                    <span className="periodic-icon"><Repeat2 size={19} /></span>
                    <span className="pill pill-violet">{t(`period.${event.type}`)}</span>
                  </div>
                  <h3>{event.title || '—'}</h3>
                  {event.description ? <p>{event.description}</p> : null}
                  <div className="periodic-meta">
                    <span dir="ltr">{event.start_date} — {event.end_date}</span>
                    <span><Clock3 size={13} /> <span dir="ltr">{formatHour(event.start_time)}</span> · {t('common.hours', { count: event.duration })}</span>
                    {event.type === 'Weekly' && event.week_days ? (
                      <span>{t('events.weeklyOn', { days: event.week_days.map((name) => weekdayName(WEEKDAYS_EN.indexOf(name))).join(' · ') })}</span>
                    ) : null}
                    {event.type === 'Monthly' && event.day ? (
                      <span>{t('events.monthlyOn', { day: event.day })}</span>
                    ) : null}
                    {event.type === 'Daily' ? <span>{t('events.dailyRange')}</span> : null}
                    <span className="periodic-occurrences">{t('events.occurrences', { count: event.dates.length })}</span>
                  </div>
                </article>
              ))}
            </div>
          )
        )}
      </section>

      <EventModal open={eventOpen} onClose={() => setEventOpen(false)} />
      <PeriodicEventModal open={periodicOpen} onClose={() => setPeriodicOpen(false)} />
    </div>
  );
}
