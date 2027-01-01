import { CalendarClock, CheckSquare, Repeat2, Users } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Activity } from '../types';
import { pad2 } from '../date';

export function formatHour(hour: number): string {
  return `${pad2(hour)}:00`;
}

export function activityTypeKey(type: Activity['type']): string {
  return `type.${type}`;
}

export function ActivityIcon({ type, size = 17 }: { type: Activity['type']; size?: number }) {
  if (type === 'task') return <CheckSquare size={size} />;
  if (type === 'event') return <CalendarClock size={size} />;
  if (type === 'periodic_event') return <Repeat2 size={size} />;
  return <Users size={size} />;
}

export function activityMeta(activity: Activity, t: (key: string, params?: Record<string, string | number>) => string): string {
  if (activity.type === 'task') {
    return `${t('type.task')} · ${t('activity.at', { time: formatHour(activity.time) })}`;
  }
  if (activity.type === 'event') {
    return `${t('type.event')} · ${t('activity.fromFor', { start: formatHour(activity.start_time ?? activity.time), duration: activity.duration ?? 0 })}`;
  }
  if (activity.type === 'periodic_event') {
    return `${t('type.periodic_event')} · ${t('activity.fromFor', { start: formatHour(activity.start_time ?? activity.time), duration: activity.duration ?? 0 })} · ${t(`period.${activity.period_type ?? 'Daily'}`)}`;
  }
  return `${t('type.join_event')} · ${t('activity.fromTo', { start: formatHour(activity.start_time ?? activity.time), end: formatHour(activity.end_time ?? activity.time) })} · ${t('activity.hostedBy', { host: activity.host ?? '' })}`;
}

interface ActivityItemProps {
  activity: Activity;
  showDate?: boolean;
  compact?: boolean;
}

export function ActivityItem({ activity, showDate = false, compact = false }: ActivityItemProps) {
  const { t } = useI18n();
  return (
    <div className={`activity-item activity-${activity.type} ${compact ? 'activity-compact' : ''}`}>
      <div className="activity-icon"><ActivityIcon type={activity.type} /></div>
      <div className="activity-content">
        <div className="activity-title-row">
          <strong>{activity.title || t('common.title')}</strong>
          {showDate ? <span className="activity-date" dir="ltr">{activity.date}</span> : null}
        </div>
        <span className="activity-meta">{activityMeta(activity, t)}</span>
        {activity.description ? <p className="activity-description">{activity.description}</p> : null}
      </div>
    </div>
  );
}
