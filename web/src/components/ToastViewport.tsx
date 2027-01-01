import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useApp, type ToastKind } from '../AppContext';
import { useI18n } from '../i18n';

const icons: Record<ToastKind, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: TriangleAlert
};

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  const { t } = useI18n();

  return (
    <div className="toast-viewport" aria-live="polite">
      {toasts.map((item) => {
        const Icon = icons[item.kind];
        return (
          <div key={item.id} className={`toast toast-${item.kind}`}>
            <span className="toast-icon"><Icon size={18} /></span>
            <span className="toast-message">{item.message}</span>
            <button type="button" className="toast-close" onClick={() => dismissToast(item.id)} aria-label={t('common.close')}>
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
