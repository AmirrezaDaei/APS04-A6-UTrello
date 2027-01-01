import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Mail,
  Plus,
  Sparkles,
  Users
} from 'lucide-react';
import { api } from '../api';
import { useApp } from '../AppContext';
import { useCalendar } from '../CalendarContext';
import { addDays, compareDates, parseDate, weekdayIndex } from '../date';
import { useI18n } from '../i18n';
import type { Activity, Invitation } from '../types';
import { ActivityItem } from '../components/ActivityItem';
import { EmptyState } from '../components/EmptyState';
import { EventModal } from '../components/EventModal';
import { JoinEventModal } from '../components/JoinEventModal';
import { TaskModal } from '../components/TaskModal';

export function DashboardPage() {
  const { user, dataVersion, navigate, notifyError } = useApp();
  const { today, getDayInfo, isHoliday } = useCalendar();
  const { t, monthName, weekdayName } = useI18n();
  const todayParsed = parseDate(today);
  const todayInfo = getDayInfo(todayParsed.year, todayParsed.month, todayParsed.day);
  const todayIsHoliday = todayInfo?.isHoliday ?? isHoliday(today);
  const todayOccasions = todayInfo?.occasions ?? [];
  const todayWeekday = weekdayIndex(today);
  const [todayActivities, setTodayActivities] = useState<Activity[]>([]);
  const [upcoming, setUpcoming] = useState<Activity[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [taskOpen, setTaskOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [todayResult, upcomingResult, inviteResult] = await Promise.all([
          api.activities.list({ from: today, to: today }),
          api.activities.list({ from: today, to: addDays(today, 30) }),
          api.invitations.list()
        ]);
        if (cancelled) return;
        setTodayActivities(todayResult.activities);
        setUpcoming(upcomingResult.activities.filter((item) => compareDates(item.date, today) > 0).slice(0, 8));
        setInvitations(inviteResult.invitations);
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
  }, [today, dataVersion, notifyError]);

  const todayTasks = todayActivities.filter((item) => item.type === 'task').length;
  const todayEvents = todayActivities.filter((item) => item.type !== 'task').length;
  const upcomingCount = upcoming.length;

  return (
    <div className="page-stack">
      <section className="page-hero dashboard-hero">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> {t('dashboard.today')} · <span dir="ltr">{today}</span></span>
          <h1>{t('dashboard.greeting', { name: user?.username || '' })}</h1>
          <p>{t('dashboard.subtitle')}</p>
          {todayOccasions.length > 0 ? (
            <p className="hero-occasion-line">
              <Sparkles size={14} />
              <span>{todayOccasions.map((item) => item.title).join(' · ')}</span>
            </p>
          ) : todayIsHoliday ? (
            <p className="hero-occasion-line"><Sparkles size={14} /><span>{t('calendar.holiday')}</span></p>
          ) : null}
        </div>
        <div className="hero-date-card">
          <span className="hero-date-day">{String(todayParsed.day).padStart(2, '0')}</span>
          <div>
            <strong>{monthName(todayParsed.month)} {todayParsed.year}</strong>
            <span>{weekdayName(todayWeekday)}</span>
            {todayIsHoliday ? <span className="hero-date-holiday">{t('calendar.holiday')}</span> : null}
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card stat-violet">
          <span className="stat-icon"><CheckCircle2 size={21} /></span>
          <div>
            <strong>{todayTasks}</strong>
            <span>{t('dashboard.statTasks')}</span>
          </div>
        </div>
        <div className="stat-card stat-indigo">
          <span className="stat-icon"><CalendarClock size={21} /></span>
          <div>
            <strong>{todayEvents}</strong>
            <span>{t('dashboard.statEvents')}</span>
          </div>
        </div>
        <div className="stat-card stat-amber">
          <span className="stat-icon"><Mail size={21} /></span>
          <div>
            <strong>{invitations.length}</strong>
            <span>{t('dashboard.statInvites')}</span>
          </div>
        </div>
        <div className="stat-card stat-emerald">
          <span className="stat-icon"><Clock3 size={21} /></span>
          <div>
            <strong>{upcomingCount}</strong>
            <span>{t('dashboard.statUpcoming')}</span>
          </div>
        </div>
      </section>

      {invitations.length > 0 ? (
        <section className="invite-callout">
          <div className="invite-callout-icon"><Mail size={20} /></div>
          <div>
            <strong>{t(invitations.length === 1 ? 'dashboard.invitationsCallout' : 'dashboard.invitationsCalloutPlural', { count: invitations.length })}</strong>
          </div>
          <button type="button" className="button button-secondary button-sm" onClick={() => navigate('invitations')}>
            {t('dashboard.openInvitations')} <ArrowRight size={15} />
          </button>
        </section>
      ) : null}

      <div className="dashboard-grid">
        <div className="dashboard-main">
          <section className="card">
            <div className="section-heading">
              <div>
                <span className="section-icon"><CalendarDays size={18} /></span>
                <h2>{t('dashboard.todaySchedule')}</h2>
              </div>
              <button type="button" className="link-button" onClick={() => navigate('calendar')}>
                {t('common.viewAll')} <ArrowRight size={14} />
              </button>
            </div>
            {loading ? (
              <div className="skeleton-list">
                <div className="skeleton skeleton-row" />
                <div className="skeleton skeleton-row" />
              </div>
            ) : todayActivities.length === 0 ? (
              <EmptyState
                compact
                icon={<CalendarDays size={24} />}
                title={t('dashboard.noToday')}
                body={t('dashboard.noTodayHint')}
              />
            ) : (
              <div className="activity-list">
                {todayActivities.map((activity) => (
                  <ActivityItem key={`${activity.type}-${activity.id}-${activity.date}`} activity={activity} />
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="section-heading">
              <div>
                <span className="section-icon section-icon-emerald"><Clock3 size={18} /></span>
                <h2>{t('dashboard.upcoming')}</h2>
              </div>
            </div>
            {loading ? (
              <div className="skeleton-list">
                <div className="skeleton skeleton-row" />
                <div className="skeleton skeleton-row" />
              </div>
            ) : upcoming.length === 0 ? (
              <EmptyState
                compact
                icon={<Clock3 size={24} />}
                title={t('dashboard.noUpcoming')}
                body={t('dashboard.noUpcomingHint')}
              />
            ) : (
              <div className="activity-list">
                {upcoming.map((activity) => (
                  <ActivityItem key={`${activity.type}-${activity.id}-${activity.date}`} activity={activity} showDate />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="dashboard-side">
          <section className="card quick-card">
            <div className="section-heading">
              <div>
                <span className="section-icon section-icon-violet"><Plus size={18} /></span>
                <h2>{t('dashboard.quickActions')}</h2>
              </div>
            </div>
            <div className="quick-actions">
              <button type="button" className="quick-action quick-task" onClick={() => setTaskOpen(true)}>
                <span><CheckCircle2 size={19} /></span>
                <div><strong>{t('dashboard.newTask')}</strong><small>{t('tasks.subtitle')}</small></div>
                <Plus size={17} />
              </button>
              <button type="button" className="quick-action quick-event" onClick={() => setEventOpen(true)}>
                <span><CalendarClock size={19} /></span>
                <div><strong>{t('dashboard.newEvent')}</strong><small>{t('events.subtitle')}</small></div>
                <Plus size={17} />
              </button>
              <button type="button" className="quick-action quick-join" onClick={() => setJoinOpen(true)}>
                <span><Users size={19} /></span>
                <div><strong>{t('dashboard.newJoin')}</strong><small>{t('join.subtitle')}</small></div>
                <Plus size={17} />
              </button>
            </div>
          </section>
        </aside>
      </div>

      <TaskModal open={taskOpen} onClose={() => setTaskOpen(false)} initialDate={today} />
      <EventModal open={eventOpen} onClose={() => setEventOpen(false)} initialDate={today} />
      <JoinEventModal open={joinOpen} onClose={() => setJoinOpen(false)} initialDate={today} />
    </div>
  );
}
