import type { Activity, BackupImportResult, CalendarYear, Invitation, JoinEvent, NormalEvent, PeriodicEvent, Task, User } from './types';

export const TOKEN_KEY = 'utrello.session';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });
  } catch {
    throw new ApiError(0, 'Network Error');
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const code = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : 'Unknown';
    throw new ApiError(response.status, code);
  }

  return data as T;
}

function tokenOrNull() {
  return localStorage.getItem(TOKEN_KEY);
}

function authRequest<T>(path: string, options: Omit<RequestOptions, 'token'> = {}) {
  return request<T>(path, { ...options, token: tokenOrNull() });
}

export const api = {
  auth: {
    signup: (username: string, password: string) =>
      request<{ token: string; user: User }>('/api/auth/signup', { method: 'POST', body: { username, password } }),
    login: (username: string, password: string) =>
      request<{ token: string; user: User }>('/api/auth/login', { method: 'POST', body: { username, password } }),
    logout: () => authRequest<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
    me: () => authRequest<{ user: User }>('/api/auth/me')
  },
  calendar: {
    get: (year?: number) => request<CalendarYear>(`/api/calendar${year ? `?year=${year}` : ''}`)
  },
  holidays: {
    list: () => request<{ holidays: string[] }>('/api/holidays')
  },
  users: {
    list: () => authRequest<{ users: string[] }>('/api/users')
  },
  tasks: {
    list: () => authRequest<{ tasks: Task[] }>('/api/tasks'),
    create: (body: { date: string; time: number; title: string; description: string }) =>
      authRequest<{ ok: true; task: Task }>('/api/tasks', { method: 'POST', body }),
    update: (id: number, body: Partial<{ date: string; time: number; title: string; description: string }>) =>
      authRequest<{ ok: true; task: Task }>(`/api/tasks/${id}`, { method: 'PUT', body }),
    remove: (id: number) => authRequest<{ ok: true }>(`/api/tasks/${id}`, { method: 'DELETE' })
  },
  events: {
    list: () => authRequest<{ events: NormalEvent[] }>('/api/events'),
    create: (body: { date: string; start_time: number; duration: number; title: string; description: string }) =>
      authRequest<{ ok: true; event: NormalEvent }>('/api/events', { method: 'POST', body })
  },
  periodic: {
    list: () => authRequest<{ periodicEvents: PeriodicEvent[] }>('/api/periodic-events'),
    create: (body: {
      type: 'Daily' | 'Weekly' | 'Monthly';
      start_date: string;
      end_date: string;
      start_time: number;
      duration: number;
      title: string;
      description: string;
      week_days?: string[];
      day?: number;
    }) => authRequest<{ ok: true; warning?: string; periodicEvent: PeriodicEvent }>('/api/periodic-events', { method: 'POST', body })
  },
  joinEvents: {
    list: () => authRequest<{ joinEvents: JoinEvent[] }>('/api/join-events'),
    create: (body: { guests: string; date: string; start_time: number; end_time: number; title: string; description: string }) =>
      authRequest<{ ok: true; joinEvent: JoinEvent }>('/api/join-events', { method: 'POST', body })
  },
  invitations: {
    list: () => authRequest<{ invitations: Invitation[] }>('/api/invitations'),
    confirm: (id: number) => authRequest<{ ok: true }>(`/api/invitations/${id}/confirm`, { method: 'POST' }),
    reject: (id: number) => authRequest<{ ok: true }>(`/api/invitations/${id}/reject`, { method: 'POST' })
  },
  activities: {
    list: (params: { from?: string; to?: string; type?: string }) => {
      const query = new URLSearchParams();
      if (params.from) query.set('from', params.from);
      if (params.to) query.set('to', params.to);
      if (params.type) query.set('type', params.type);
      return authRequest<{ activities: Activity[] }>(`/api/activities?${query.toString()}`)
    }
  },
  report: {
    list: (params: { from?: string; to: string; type?: string }) => {
      const query = new URLSearchParams();
      if (params.from) query.set('from', params.from);
      query.set('to', params.to);
      if (params.type) query.set('type', params.type);
      return authRequest<{ activities: Activity[]; empty: boolean }>(`/api/report?${query.toString()}`)
    }
  },
  backup: {
    exportIcs: async (): Promise<{ blob: Blob; filename: string }> => {
      const headers: Record<string, string> = {};
      const token = tokenOrNull();
      if (token) headers.Authorization = `Bearer ${token}`;
      let response: Response;
      try {
        response = await fetch('/api/backup/export', { headers });
      } catch {
        throw new ApiError(0, 'Network Error');
      }
      if (!response.ok) {
        let code = 'Unknown';
        try {
          const data: unknown = await response.json();
          if (data && typeof data === 'object' && 'error' in data) code = String((data as { error: unknown }).error);
        } catch {
          // Keep the fallback error code.
        }
        throw new ApiError(response.status, code);
      }
      const disposition = response.headers.get('Content-Disposition') || '';
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      const filename = match?.[1]?.trim() || 'utrello-calendar.ics';
      const blob = await response.blob();
      return { blob, filename };
    },
    importIcs: (ics: string) =>
      authRequest<BackupImportResult>('/api/backup/import', { method: 'POST', body: { ics } })
  }
};
