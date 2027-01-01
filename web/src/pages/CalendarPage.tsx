import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Download, LoaderCircle, Plus, Sparkles, Upload } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../AppContext';
import { useCalendar } from '../CalendarContext';
import { makeDate, monthLength, monthRange, parseDate, shiftMonth, weekdayIndex } from '../date';
import { useI18n } from '../i18n';
import type { Activity, BackupImportResult } from '../types';
import { ActivityItem } from '../components/ActivityItem';
import { EmptyState } from '../components/EmptyState';
import { EventModal } from '../components/EventModal';
import { Modal } from '../components/Modal';
import { TaskModal } from '../components/TaskModal';

export function CalendarPage() {
  const { dataVersion, refresh, toast, notifyError } = useApp();
  const { today, ensureYear, getYearData, getDayInfo, isHoliday, loading: calendarLoading } = useCalendar();
  const { t, monthName, weekdayName, localizeError } = useI18n();
  const todayParsed = parseDate(today);
  const [year, setYear] = useState(todayParsed.year);
  const [month, setMonth] = useState(todayParsed.month);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [taskDate, setTaskDate] = useState<string | null>(null);
  const [eventDate, setEventDate] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState<'import' | 'export' | null>(null);
  const [importReport, setImportReport] = useState<BackupImportResult | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void ensureYear(year);
  }, [year, ensureYear]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const range = monthRange(year, month);
        const result = await api.activities.list({ from: range.from, to: range.to });
        if (!cancelled) setActivities(result.activities);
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
  }, [year, month, dataVersion, notifyError]);

  const byDay = useMemo(() => {
    const map = new Map<string, Activity[]>();
    for (const activity of activities) {
      const list = map.get(activity.date) ?? [];
      list.push(activity);
      map.set(activity.date, list);
    }
    return map;
  }, [activities]);

  const yearData = getYearData(year);
  const monthData = yearData?.months.find((item) => item.month === month);
  const source = yearData?.source;
  const sourceKey = source === 'time.ir'
    ? 'calendar.sourceTimeir'
    : source === 'cache'
      ? 'calendar.sourceCache'
      : source === 'fallback'
        ? 'calendar.sourceFallback'
        : calendarLoading
          ? 'calendar.sourceLoading'
          : 'calendar.sourceFallback';

  const firstDay = makeDate(year, month, 1);
  const offset = weekdayIndex(firstDay);
  const cells: Array<number | null> = Array.from({ length: offset }, () => null);
  const totalDays = monthLength(year, month);
  for (let day = 1; day <= totalDays; day++) cells.push(day);

  const monthHolidays = useMemo(() => {
    if (!monthData) return [];
    return monthData.days
      .filter((dayInfo) => dayInfo.isHoliday)
      .map((dayInfo) => ({
        key: `holiday-${dayInfo.day}`,
        day: dayInfo.day,
        title: dayInfo.occasions.map((item) => item.title).join(' · ') || t('calendar.holiday')
      }));
  }, [monthData, t]);

  const selectedParsed = selectedDay ? parseDate(selectedDay) : null;
  const selectedInfo = selectedParsed ? getDayInfo(selectedParsed.year, selectedParsed.month, selectedParsed.day) : undefined;
  const selectedIsHoliday = selectedDay ? (selectedInfo?.isHoliday ?? isHoliday(selectedDay)) : false;
  const selectedOccasions = selectedInfo?.occasions ?? [];
  const selectedActivities = selectedDay ? (byDay.get(selectedDay) ?? []) : [];

  const moveMonth = (delta: number) => {
    const next = shiftMonth(year, month, delta);
    setYear(next.year);
    setMonth(next.month);
  };

  const goToday = () => {
    setYear(todayParsed.year);
    setMonth(todayParsed.month);
  };

  const handleExport = async () => {
    if (backupBusy) return;
    setBackupBusy('export');
    try {
      const { blob, filename } = await api.backup.exportIcs();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast(t('backup.exported'), 'success');
    } catch (error) {
      notifyError(error);
    } finally {
      setBackupBusy(null);
    }
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || backupBusy) return;
    if (!/\.ics$/i.test(file.name) && !file.type.includes('calendar') && file.type !== 'text/plain') {
      toast(t('backup.unsupportedFile'), 'error');
      return;
    }
    setBackupBusy('import');
    try {
      const text = await file.text();
      const result = await api.backup.importIcs(text);
      refresh();
      if (result.imported.total > 0) toast(t('backup.imported', { count: result.imported.total }), 'success');
      else toast(t('backup.nothingImported'), 'info');
      if (result.skipped.length > 0) setImportReport(result);
    } catch (error) {
      notifyError(error);
    } finally {
      setBackupBusy(null);
    }
  };

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <h1>{t('calendar.title')}</h1>
          <p>{t('calendar.subtitle')}</p>
        </div>
        <div className="page-heading-actions">
          <input
            ref={importInputRef}
            type="file"
            accept=".ics,text/calendar"
            className="file-input-hidden"
            onChange={(event) => void handleImportFile(event)}
          />
          <button
            type="button"
            className="button button-secondary"
            onClick={() => importInputRef.current?.click()}
            disabled={backupBusy !== null}
            title={t('backup.icsHint')}
          >
            {backupBusy === 'import' ? <LoaderCircle size={17} className="spin" /> : <Upload size={17} />}
            {backupBusy === 'import' ? t('backup.importing') : t('backup.import')}
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => void handleExport()}
            disabled={backupBusy !== null}
            title={t('backup.icsHint')}
          >
            {backupBusy === 'export' ? <LoaderCircle size={17} className="spin" /> : <Download size={17} />}
            {backupBusy === 'export' ? t('backup.exporting') : t('backup.export')}
          </button>
          <button type="button" className="button button-secondary" onClick={goToday}>
            <CalendarDays size={17} /> {t('calendar.goToday')}
          </button>
        </div>
      </section>

      <section className="card calendar-card">
        <div className="calendar-toolbar">
          <button type="button" className="icon-button" onClick={() => moveMonth(-1)} aria-label={t('calendar.prevMonth')}>
            <ChevronLeft size={20} />
          </button>
          <div className="calendar-month-title">
            <h2>{monthName(month)}</h2>
            <span>{year}</span>
          </div>
          <button type="button" className="icon-button" onClick={() => moveMonth(1)} aria-label={t('calendar.nextMonth')}>
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="calendar-meta-row">
          <span className={`calendar-source source-${source ?? 'loading'}`}>
            <span className="source-dot" />
            {t(sourceKey)}
          </span>
          {yearData?.updatedAt ? (
            <span className="calendar-updated">
              {t('calendar.updatedAt', { time: new Date(yearData.updatedAt).toLocaleString() })}
            </span>
          ) : null}
        </div>

        <div className="calendar-legend">
          <span><i className="legend-dot legend-task" /> {t('calendar.legendTask')}</span>
          <span><i className="legend-dot legend-event" /> {t('calendar.legendEvent')}</span>
          <span><i className="legend-dot legend-periodic" /> {t('calendar.legendPeriodic')}</span>
          <span><i className="legend-dot legend-join" /> {t('calendar.legendJoin')}</span>
          <span><i className="legend-dot legend-holiday" /> {t('calendar.legendHoliday')}</span>
        </div>

        <div className="calendar-layout">
          <div className="calendar-main">
            <div className="calendar-grid">
              {Array.from({ length: 7 }, (_, index) => (
                <div key={index} className={`calendar-weekday ${index === 6 ? 'calendar-weekday-weekend' : ''}`}>{weekdayName(index)}</div>
              ))}
              {cells.map((day, index) => {
                if (day === null) return <div key={`blank-${index}`} className="calendar-cell calendar-blank" />;
                const key = makeDate(year, month, day);
                const dayActivities = byDay.get(key) ?? [];
                const info = getDayInfo(year, month, day);
                const isToday = key === today;
                const dayIsHoliday = info?.isHoliday ?? isHoliday(key);
                const occasions = info?.occasions ?? [];
                const occasionPreview = occasions.slice(0, 1);
                const activityLimit = occasionPreview.length > 0 ? 1 : 2;
                const visible = dayActivities.slice(0, activityLimit);
                const moreCount = dayActivities.length - visible.length;
                const isWeekend = info?.weekday === 6;
                return (
                  <button
                    key={key}
                    type="button"
                    title={occasions.map((item) => item.title).join(' · ') || (dayIsHoliday ? t('calendar.holiday') : undefined)}
                    className={`calendar-cell ${isToday ? 'calendar-today' : ''} ${dayIsHoliday ? 'calendar-holiday' : ''} ${isWeekend ? 'calendar-weekend' : ''}`}
                    onClick={() => setSelectedDay(key)}
                  >
                    <div className="calendar-cell-head">
                      <span className="calendar-day-number">{day}</span>
                      {dayIsHoliday ? <span className="holiday-pill">{t('calendar.holiday')}</span> : null}
                    </div>
                    <div className="calendar-cell-items">
                      {occasionPreview.map((occasion, itemIndex) => (
                        <span key={`occasion-${itemIndex}`} className={`calendar-occasion ${occasion.isHoliday ? 'is-holiday' : ''}`}>
                          {occasion.title}
                        </span>
                      ))}
                      {loading ? <span className="calendar-loading" /> : visible.map((activity, itemIndex) => (
                        <span key={`${activity.type}-${activity.id}-${itemIndex}`} className={`calendar-chip chip-${activity.type}`}>
                          {activity.title || t(`type.${activity.type}`)}
                        </span>
                      ))}
                      {!loading && moreCount > 0 ? <span className="calendar-more">{t('calendar.more', { count: moreCount })}</span> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="calendar-occasions-panel">
            <div className="occasions-panel-head">
              <div>
                <span className="section-icon"><Sparkles size={16} /></span>
                <h3>{t('calendar.monthOccasions', { month: monthName(month) })}</h3>
              </div>
              <span className="occasions-count">{monthHolidays.length}</span>
            </div>
            {monthHolidays.length === 0 ? (
              <p className="occasions-empty">{!yearData ? t('common.loading') : t('calendar.noOccasions')}</p>
            ) : (
              <div className="occasion-list">
                {monthHolidays.map((holiday) => (
                  <button
                    key={holiday.key}
                    type="button"
                    className="occasion-row occasion-row-holiday"
                    onClick={() => setSelectedDay(makeDate(year, month, holiday.day))}
                  >
                    <span className="occasion-day">
                      <strong>{holiday.day}</strong>
                      <small>{weekdayName(weekdayIndex(makeDate(year, month, holiday.day)))}</small>
                    </span>
                    <span className="occasion-title">{holiday.title}</span>
                    <span className="occasion-holiday-pill">{t('calendar.holiday')}</span>
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>

      <Modal
        open={selectedDay !== null}
        onClose={() => setSelectedDay(null)}
        title={selectedDay ? t('calendar.activitiesOn', { date: selectedDay }) : ''}
        subtitle={selectedParsed
          ? `${weekdayName(weekdayIndex(selectedDay!))} · ${monthName(selectedParsed.month)} ${selectedParsed.day}, ${selectedParsed.year}`
          : ''}
        size="md"
      >
        {selectedOccasions.length > 0 || selectedIsHoliday ? (
          <div className="day-occasions day-occasions-holiday">
            <div className="day-occasions-head">
              <Sparkles size={15} />
              <strong>{t('calendar.holidayOccasions')}</strong>
            </div>
            {selectedOccasions.length > 0 ? (
              <ul>
                {selectedOccasions.map((occasion, index) => (
                  <li key={`${occasion.id ?? 'occasion'}-${index}`} className="is-holiday">
                    {occasion.title}
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="day-holiday-note">{t('calendar.holidayEventNote')}</p>
          </div>
        ) : null}
        {selectedActivities.length === 0 ? (
          <EmptyState compact icon={<CalendarDays size={24} />} title={t('calendar.noActivitiesDay')} body={t('dashboard.noTodayHint')} />
        ) : (
          <div className="activity-list">
            {selectedActivities.map((activity, index) => (
              <ActivityItem key={`${activity.type}-${activity.id}-${index}`} activity={activity} />
            ))}
          </div>
        )}
        <div className="day-modal-actions">
          <button type="button" className="button button-primary button-sm" onClick={() => {
            const date = selectedDay;
            setSelectedDay(null);
            setTaskDate(date);
          }}>
            <Plus size={15} /> {t('calendar.addTask')}
          </button>
          <button type="button" className="button button-secondary button-sm" onClick={() => {
            const date = selectedDay;
            setSelectedDay(null);
            setEventDate(date);
          }}>
            <Plus size={15} /> {t('calendar.addEvent')}
          </button>
        </div>
      </Modal>

      <TaskModal open={taskDate !== null} onClose={() => setTaskDate(null)} initialDate={taskDate ?? undefined} />
      <EventModal open={eventDate !== null} onClose={() => setEventDate(null)} initialDate={eventDate ?? undefined} />

      <Modal
        open={importReport !== null}
        onClose={() => setImportReport(null)}
        title={t('backup.importTitle')}
        subtitle={t('backup.importSubtitle')}
        size="md"
        footer={
          <button type="button" className="button button-primary button-sm" onClick={() => setImportReport(null)}>
            {t('common.close')}
          </button>
        }
      >
        {importReport ? (
          <div className="import-report">
            <div className="import-summary-grid">
              <div><strong>{importReport.imported.total}</strong><span>{t('backup.importedLabel')}</span></div>
              <div><strong>{importReport.imported.tasks}</strong><span>{t('type.task')}</span></div>
              <div><strong>{importReport.imported.events}</strong><span>{t('type.event')}</span></div>
            </div>
            {importReport.skipped.length > 0 ? (
              <div className="day-occasions day-occasions-holiday">
                <div className="day-occasions-head">
                  <Sparkles size={15} />
                  <strong>{t('backup.skippedTitle', { count: importReport.skipped.length })}</strong>
                </div>
                <ul>
                  {importReport.skipped.map((item, index) => (
                    <li key={`${item.title}-${index}`} className="is-holiday">
                      <strong>{item.title}</strong> — {localizeError(item.reason)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
