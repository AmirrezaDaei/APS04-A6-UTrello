import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from './api';
import { localToday, weekdayIndex } from './date';
import type { CalendarDay, CalendarYear } from './types';

interface CalendarContextValue {
  today: string;
  todayWeekday: number;
  currentYear: number;
  years: Record<number, CalendarYear>;
  loading: boolean;
  ensureYear: (year: number) => Promise<CalendarYear | null>;
  getYearData: (year: number) => CalendarYear | undefined;
  getDayInfo: (year: number, month: number, day: number) => CalendarDay | undefined;
  isHoliday: (dateKey: string) => boolean;
}

const CalendarContext = createContext<CalendarContextValue | null>(null);

export function CalendarProvider({ children }: { children: ReactNode }) {
  const initialToday = useRef(localToday());
  const [today, setToday] = useState(initialToday.current);
  const [years, setYears] = useState<Record<number, CalendarYear>>({});
  const [loading, setLoading] = useState(true);
  const yearsRef = useRef<Record<number, CalendarYear>>({});
  const inFlight = useRef(new Map<number, Promise<CalendarYear | null>>());

  const storeYear = useCallback((data: CalendarYear) => {
    const next = { ...yearsRef.current, [data.year]: data };
    yearsRef.current = next;
    setYears(next);
    return data;
  }, []);

  const ensureYear = useCallback((year: number): Promise<CalendarYear | null> => {
    const existing = yearsRef.current[year];
    if (existing && existing.source !== 'fallback') return Promise.resolve(existing);
    const pending = inFlight.current.get(year);
    if (pending) return pending;
    const request = api.calendar.get(year)
      .then((data) => {
        const stored = storeYear(data);
        setToday((prev) => (data.today && data.today !== prev ? data.today : prev));
        return stored;
      })
      .catch(() => null)
      .finally(() => {
        inFlight.current.delete(year);
      });
    inFlight.current.set(year, request);
    return request;
  }, [storeYear]);

  useEffect(() => {
    let cancelled = false;
    const year = Number(initialToday.current.split('/')[0]);
    setLoading(true);
    ensureYear(year).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [ensureYear]);

  const holidaySets = useMemo(() => {
    const result: Record<number, Set<string>> = {};
    for (const [key, data] of Object.entries(years)) {
      result[Number(key)] = new Set(data.holidays);
    }
    return result;
  }, [years]);

  const getYearData = useCallback((year: number) => years[year], [years]);

  const getDayInfo = useCallback((year: number, month: number, day: number) => {
    const yearData = years[year];
    if (!yearData) return undefined;
    const monthData = yearData.months.find((item) => item.month === month);
    return monthData?.days.find((item) => item.day === day);
  }, [years]);

  const isHoliday = useCallback((dateKey: string) => {
    const year = Number(dateKey.split('/')[0]);
    return holidaySets[year]?.has(dateKey) ?? false;
  }, [holidaySets]);

  const value = useMemo<CalendarContextValue>(() => ({
    today,
    todayWeekday: weekdayIndex(today),
    currentYear: Number(today.split('/')[0]),
    years,
    loading,
    ensureYear,
    getYearData,
    getDayInfo,
    isHoliday
  }), [today, years, loading, ensureYear, getYearData, getDayInfo, isHoliday]);

  return <CalendarContext.Provider value={value}>{children}</CalendarContext.Provider>;
}

export function useCalendar(): CalendarContextValue {
  const value = useContext(CalendarContext);
  if (!value) throw new Error('useCalendar must be used inside CalendarProvider');
  return value;
}
