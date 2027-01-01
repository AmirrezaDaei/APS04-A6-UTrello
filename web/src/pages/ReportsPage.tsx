import { useEffect, useMemo, useState } from 'react';
import { BarChart3, CalendarRange, Filter } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../AppContext';
import { useCalendar } from '../CalendarContext';
import { compareDates, isValidDate, normalizeDate, yearRange } from '../date';
import { useI18n } from '../i18n';
import type { Activity, ActivityType } from '../types';
import { ActivityItem } from '../components/ActivityItem';
import { DatePicker } from '../components/DatePicker';
import { EmptyState } from '../components/EmptyState';

type FilterType = 'all' | ActivityType;
const FILTERS: FilterType[] = ['all', 'task', 'event', 'periodic_event', 'join_event'];

export function ReportsPage() {
  const { dataVersion, notifyError } = useApp();
  const { today } = useCalendar();
  const { t, monthName } = useI18n();
  const currentYear = Number(today.split('/')[0]);
  const [from, setFrom] = useState(() => yearRange(currentYear).from);
  const [to, setTo] = useState(() => yearRange(currentYear).to);
  const [filter, setFilter] = useState<FilterType>('all');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isValidDate(from) || !isValidDate(to)) {
      setActivities([]);
      setLoading(false);
      return;
    }
    const normalizedFrom = normalizeDate(from);
    const normalizedTo = normalizeDate(to);
    if (compareDates(normalizedFrom, normalizedTo) > 0) {
      setActivities([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const result = await api.report.list({
          from: normalizedFrom,
          to: normalizedTo,
          type: filter === 'all' ? undefined : filter
        });
        if (!cancelled) setActivities(result.activities);
      } catch (error) {
        if (!cancelled) notifyError(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const timer = window.setTimeout(() => void load(), 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [from, to, filter, dataVersion, notifyError]);

  const grouped = useMemo(() => {
    const map = new Map<string, Activity[]>();
    for (const activity of activities) {
      const list = map.get(activity.date) ?? [];
      list.push(activity);
      map.set(activity.date, list);
    }
    return [...map.entries()];
  }, [activities]);

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <h1>{t('reports.title')}</h1>
          <p>{t('reports.subtitle')}</p>
        </div>
      </section>

      <section className="card filter-card">
        <div className="filter-row">
          <label className="field">
            <span><CalendarRange size={14} /> {t('reports.from')}</span>
            <DatePicker value={from} onChange={setFrom} />
          </label>
          <label className="field">
            <span><CalendarRange size={14} /> {t('reports.to')}</span>
            <DatePicker value={to} onChange={setTo} />
          </label>
          <div className="field filter-type-field">
            <span><Filter size={14} /> {t('reports.filterType')}</span>
            <div className="filter-pills">
              {FILTERS.map((item) => (
                <button key={item} type="button" className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>
                  {item === 'all' ? t('reports.allTypes') : t(`type.${item}`)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="report-summary">
        <span><BarChart3 size={16} /> {t('reports.total', { count: activities.length })}</span>
      </section>

      {loading ? (
        <div className="card">
          <div className="skeleton-list">
            <div className="skeleton skeleton-row" />
            <div className="skeleton skeleton-row" />
            <div className="skeleton skeleton-row" />
          </div>
        </div>
      ) : grouped.length === 0 ? (
        <div className="card">
          <EmptyState icon={<BarChart3 size={26} />} title={t('reports.emptyTitle')} body={t('reports.emptyBody')} />
        </div>
      ) : (
        <div className="report-groups">
          {grouped.map(([date, items]) => {
            const [year, month, day] = date.split('/');
            return (
              <section key={date} className="report-group card">
                <div className="report-date-head">
                  <div className="report-date-badge">
                    <strong>{Number(day)}</strong>
                    <span>{monthName(Number(month))}</span>
                  </div>
                  <div>
                    <h3>{monthName(Number(month))} {Number(day)}</h3>
                    <span dir="ltr">{year}/{month}/{day}</span>
                  </div>
                </div>
                <div className="activity-list">
                  {items.map((activity, index) => (
                    <ActivityItem key={`${activity.type}-${activity.id}-${index}`} activity={activity} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
