import { useEffect, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  Languages,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Moon,
  Sparkles,
  Sun,
  Users,
  X
} from 'lucide-react';
import { api } from '../api';
import { useApp, type PageKey } from '../AppContext';
import { useCalendar } from '../CalendarContext';
import { useI18n } from '../i18n';

interface NavItem {
  key: PageKey;
  labelKey: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { key: 'calendar', labelKey: 'nav.calendar', icon: CalendarDays },
  { key: 'tasks', labelKey: 'nav.tasks', icon: CheckSquare },
  { key: 'events', labelKey: 'nav.events', icon: CalendarClock },
  { key: 'join-events', labelKey: 'nav.joinEvents', icon: Users },
  { key: 'invitations', labelKey: 'nav.invitations', icon: Mail },
  { key: 'reports', labelKey: 'nav.reports', icon: BarChart3 }
];

const MOBILE_ITEMS: PageKey[] = ['dashboard', 'calendar', 'tasks', 'invitations'];

export function Layout({ children }: { children: ReactNode }) {
  const { user, page, navigate, theme, toggleTheme, logout, dataVersion } = useApp();
  const { currentYear } = useCalendar();
  const { t, lang, setLang } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [invitationCount, setInvitationCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const result = await api.invitations.list();
        if (!cancelled) setInvitationCount(result.invitations.length);
      } catch {
        if (!cancelled) setInvitationCount(0);
      }
    };
    void load();
    const timer = window.setInterval(load, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [dataVersion, page]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [page]);

  const currentItem = NAV_ITEMS.find((item) => item.key === page) ?? NAV_ITEMS[0];
  const initial = (user?.username || '?').slice(0, 1).toUpperCase();

  const renderNav = () => (
    <nav className="nav-list">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = page === item.key;
        return (
          <button
            key={item.key}
            type="button"
            className={`nav-item ${active ? 'active' : ''}`}
            onClick={() => navigate(item.key)}
          >
            <span className="nav-icon"><Icon size={19} /></span>
            <span className="nav-label">{t(item.labelKey)}</span>
            {item.key === 'invitations' && invitationCount > 0 ? (
              <span className="nav-badge">{invitationCount}</span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${drawerOpen ? 'drawer-open' : ''}`}>
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark"><Sparkles size={20} /></span>
            <div>
              <strong>{t('app.name')}</strong>
              <span>{t('app.tagline')}</span>
            </div>
          </div>
          <button type="button" className="icon-button sidebar-close" onClick={() => setDrawerOpen(false)} aria-label={t('common.close')}>
            <X size={19} />
          </button>
        </div>

        {renderNav()}

        <div className="sidebar-bottom">
          <div className="local-note">
            <span className="local-dot" />
            <span>{t('nav.localNote')}</span>
          </div>
          <div className="user-card">
            <div className="avatar">{initial}</div>
            <div className="user-card-info">
              <strong>{user?.username}</strong>
              <span>{t('auth.heritage')}</span>
            </div>
            <button type="button" className="icon-button" onClick={() => void logout()} aria-label={t('nav.logout')} title={t('nav.logout')}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {drawerOpen ? <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} /> : null}

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-button mobile-menu" onClick={() => setDrawerOpen(true)} aria-label={t('nav.menu')}>
              <Menu size={21} />
            </button>
            <div className="topbar-title">
              <strong>{t(currentItem.labelKey)}</strong>
              <span>{t('app.name')} · {currentYear}</span>
            </div>
          </div>
          <div className="topbar-actions">
            <button type="button" className="topbar-button" onClick={() => setLang(lang === 'en' ? 'fa' : 'en')} title={t('nav.language')}>
              <Languages size={17} />
              <span>{lang === 'en' ? 'فا' : 'EN'}</span>
            </button>
            <button type="button" className="icon-button" onClick={toggleTheme} title={theme === 'light' ? t('nav.dark') : t('nav.light')}>
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button type="button" className="icon-button notification-button" onClick={() => navigate('invitations')} title={t('nav.invitations')}>
              <Bell size={18} />
              {invitationCount > 0 ? <span className="notification-dot">{invitationCount}</span> : null}
            </button>
            <button type="button" className="topbar-user" onClick={() => navigate('dashboard')}>
              <span className="avatar avatar-sm">{initial}</span>
              <span className="topbar-username">{user?.username}</span>
            </button>
          </div>
        </header>

        <main className="main-content">{children}</main>
      </div>

      <nav className="mobile-bottom-nav">
        {MOBILE_ITEMS.map((key) => {
          const item = NAV_ITEMS.find((navItem) => navItem.key === key)!;
          const Icon = item.icon;
          return (
            <button key={key} type="button" className={`mobile-nav-item ${page === key ? 'active' : ''}`} onClick={() => navigate(key)}>
              <span className="mobile-nav-icon">
                <Icon size={20} />
                {key === 'invitations' && invitationCount > 0 ? <span className="mobile-badge">{invitationCount}</span> : null}
              </span>
              <span>{t(item.labelKey)}</span>
            </button>
          );
        })}
        <button type="button" className="mobile-nav-item" onClick={() => setDrawerOpen(true)}>
          <span className="mobile-nav-icon"><Menu size={20} /></span>
          <span>{t('nav.more')}</span>
        </button>
      </nav>
    </div>
  );
}
