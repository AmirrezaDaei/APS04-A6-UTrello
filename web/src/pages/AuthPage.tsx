import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Database,
  Languages,
  Moon,
  Sparkles,
  Sun,
  Users
} from 'lucide-react';
import { api, ApiError } from '../api';
import { useApp } from '../AppContext';
import { localToday } from '../date';
import { useI18n } from '../i18n';

export function AuthPage() {
  const { loginWith, theme, toggleTheme } = useApp();
  const { t, lang, setLang, localizeError } = useI18n();
  const today = localToday();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError(localizeError('Bad Request'));
      return;
    }
    setLoading(true);
    try {
      const result = mode === 'login'
        ? await api.auth.login(username.trim(), password)
        : await api.auth.signup(username.trim(), password);
      loginWith(result.token, result.user);
    } catch (err) {
      if (err instanceof ApiError) setError(localizeError(err.code));
      else setError(localizeError('Unknown'));
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode((current) => (current === 'login' ? 'signup' : 'login'));
    setError('');
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="auth-hero-glow auth-glow-one" />
        <div className="auth-hero-glow auth-glow-two" />
        <div className="auth-hero-content">
          <div className="brand brand-light">
            <span className="brand-mark"><Sparkles size={20} /></span>
            <div>
              <strong>{t('app.name')}</strong>
              <span>{t('app.tagline')}</span>
            </div>
          </div>

          <div className="auth-hero-copy">
            <span className="pill pill-light"><CalendarDays size={14} /> {t('auth.brandBadge')}</span>
            <h1>{t('auth.heroTitle')}</h1>
            <p>{t('auth.heroBody')}</p>
          </div>

          <div className="auth-features">
            <div className="auth-feature">
              <span className="auth-feature-icon"><CalendarDays size={19} /></span>
              <div>
                <strong>{t('auth.feature1Title')}</strong>
                <p>{t('auth.feature1Body')}</p>
              </div>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon"><Users size={19} /></span>
              <div>
                <strong>{t('auth.feature2Title')}</strong>
                <p>{t('auth.feature2Body')}</p>
              </div>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon"><Database size={19} /></span>
              <div>
                <strong>{t('auth.feature3Title')}</strong>
                <p>{t('auth.feature3Body')}</p>
              </div>
            </div>
          </div>

          <div className="auth-preview-card">
            <div className="preview-card-header">
              <span><CheckCircle2 size={16} /> {t('dashboard.todaySchedule')}</span>
              <span dir="ltr">{today}</span>
            </div>
            <div className="preview-row preview-row-task">
              <span className="preview-dot" />
              <div><strong>{t('type.task')}</strong><small>09:00</small></div>
            </div>
            <div className="preview-row preview-row-event">
              <span className="preview-dot" />
              <div><strong>{t('type.event')}</strong><small>11:00 — 13:00</small></div>
            </div>
            <div className="preview-row preview-row-join">
              <span className="preview-dot" />
              <div><strong>{t('type.join_event')}</strong><small>16:00 — 17:00</small></div>
            </div>
          </div>

          <span className="auth-heritage">{t('auth.heritage')}</span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-panel-controls">
          <button type="button" className="topbar-button" onClick={() => setLang(lang === 'en' ? 'fa' : 'en')}>
            <Languages size={17} />
            <span>{lang === 'en' ? 'فا' : 'EN'}</span>
          </button>
          <button type="button" className="icon-button" onClick={toggleTheme}>
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>

        <div className="auth-card">
          <div className="auth-card-heading">
            <span className="auth-mobile-brand"><Sparkles size={18} /> {t('app.name')}</span>
            <h2>{mode === 'login' ? t('auth.welcomeBack') : t('auth.createAccount')}</h2>
            <p>{mode === 'login' ? t('auth.signInSubtitle') : t('auth.signUpSubtitle')}</p>
          </div>

          <form className="form-stack" onSubmit={submit}>
            <label className="field">
              <span>{t('auth.username')}</span>
              <input
                className="input"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder={t('auth.usernamePlaceholder')}
                autoComplete="username"
                autoFocus
              />
            </label>
            <label className="field">
              <span>{t('auth.password')}</span>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>

            {error ? <div className="form-error">{error}</div> : null}

            <button type="submit" className="button button-primary button-block" disabled={loading}>
              {loading ? t('common.loading') : mode === 'login' ? t('auth.login') : t('auth.signup')}
              {!loading ? <ArrowRight size={17} /> : null}
            </button>
          </form>

          <div className="auth-switch">
            <span>{mode === 'login' ? t('auth.noAccount') : t('auth.haveAccount')}</span>
            <button type="button" className="link-button" onClick={switchMode}>
              {mode === 'login' ? t('auth.signup') : t('auth.login')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
