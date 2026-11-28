import type { Urgency } from '../../shared/planner.ts';
import { useLang } from '../i18n/LanguageProvider.tsx';

const ICONS: Record<Urgency, string> = {
  urgent: 'M12 2 1 21h22L12 2zm1 15h-2v2h2v-2zm0-7h-2v5h2v-5z', // warning triangle
  soon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5h-2v6l5 3 1-1.7-4-2.3V7z', // clock
  routine: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.5 14.5-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4-7 7z', // check
};

/** Urgency is never shown by colour alone: icon + text label + colour. */
export function UrgencyBadge({ urgency, large = false }: { urgency: Urgency; large?: boolean }) {
  const { t } = useLang();
  return (
    <span className={`badge badge-${urgency}${large ? ' badge-lg' : ''}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d={ICONS[urgency]} />
      </svg>
      {t(`urgency.${urgency}`)}
    </span>
  );
}
