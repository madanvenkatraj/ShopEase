import { useLayoutEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import Icon from './Icon';

// Keeps the toast stack just below the sticky header (or near the top of the
// screen when the header has scrolled away) so it is never hidden behind it.
function useToastTop(active) {
  const [top, setTop] = useState(null);

  useLayoutEffect(() => {
    if (!active) return undefined;
    const place = () => {
      const header = document.querySelector('.site-header');
      const bottom = header ? header.getBoundingClientRect().bottom : 0;
      setTop(Math.max(12, Math.round(bottom + 12)));
    };
    place();
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  }, [active]);

  return top;
}

export default function Toasts() {
  const { toasts, dismissToast } = useStore();
  const top = useToastTop(toasts.length > 0);

  return (
    <div className="toast-stack" role="status" aria-live="polite" style={top != null ? { top } : undefined}>
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.type}`}>
          <Icon name={t.type === 'error' ? 'alert' : t.type === 'info' ? 'info' : 'check'} size={18} />
          <span>{t.message}</span>
          <button type="button" className="toast__close" onClick={() => dismissToast(t.id)} aria-label="Dismiss notification">
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
