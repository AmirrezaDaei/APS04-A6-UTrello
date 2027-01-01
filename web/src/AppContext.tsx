import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, ApiError, TOKEN_KEY } from './api';
import { useI18n } from './i18n';
import type { User } from './types';

export type PageKey = 'dashboard' | 'calendar' | 'tasks' | 'events' | 'join-events' | 'invitations' | 'reports';
export type Theme = 'light' | 'dark';
export type ToastKind = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface AppContextValue {
  token: string | null;
  user: User | null;
  booting: boolean;
  page: PageKey;
  navigate: (page: PageKey) => void;
  theme: Theme;
  toggleTheme: () => void;
  dataVersion: number;
  refresh: () => void;
  loginWith: (token: string, user: User) => void;
  logout: () => Promise<void>;
  toast: (message: string, kind?: ToastKind) => void;
  notifyError: (error: unknown) => void;
  toasts: ToastItem[];
  dismissToast: (id: number) => void;
}

const PAGE_KEYS: PageKey[] = ['dashboard', 'calendar', 'tasks', 'events', 'join-events', 'invitations', 'reports'];
const THEME_KEY = 'utrello.theme';

function initialPage(): PageKey {
  const hash = window.location.hash.replace('#/', '').replace('#', '') as PageKey;
  return PAGE_KEYS.includes(hash) ? hash : 'dashboard';
}

function initialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { localizeError } = useI18n();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [page, setPage] = useState<PageKey>(() => initialPage());
  const [theme, setTheme] = useState<Theme>(() => initialTheme());
  const [dataVersion, setDataVersion] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextToastId = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = nextToastId.current++;
    setToasts((current) => [...current, { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const loginWith = useCallback((nextToken: string, nextUser: User) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem(TOKEN_KEY)) await api.auth.logout();
    } catch {
      // Ignore logout failures and clear the local session.
    }
    clearSession();
    setPage('dashboard');
    window.location.hash = '#/dashboard';
  }, [clearSession]);

  const notifyError = useCallback((error: unknown) => {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        clearSession();
        toast(localizeError('Permission Denied'), 'error');
        return;
      }
      toast(localizeError(error.code), 'error');
      return;
    }
    toast(localizeError('Unknown'), 'error');
  }, [clearSession, localizeError, toast]);

  const refresh = useCallback(() => setDataVersion((value) => value + 1), []);

  const navigate = useCallback((nextPage: PageKey) => {
    setPage(nextPage);
    const hash = `#/${nextPage}`;
    if (window.location.hash !== hash) window.location.hash = hash;
  }, []);

  useEffect(() => {
    const onHashChange = () => setPage(initialPage());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    const boot = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (!storedToken) {
        setBooting(false);
        return;
      }
      try {
        const result = await api.auth.me();
        if (!cancelled) {
          setToken(storedToken);
          setUser(result.user);
        }
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setBooting(false);
      }
    };
    void boot();
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const toggleTheme = useCallback(() => setTheme((value) => (value === 'light' ? 'dark' : 'light')), []);

  return (
    <AppContext.Provider
      value={{
        token,
        user,
        booting,
        page,
        navigate,
        theme,
        toggleTheme,
        dataVersion,
        refresh,
        loginWith,
        logout,
        toast,
        notifyError,
        toasts,
        dismissToast
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
