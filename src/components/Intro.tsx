import { useLang } from '../i18n/LanguageProvider.tsx';
import { modelData } from '../data.ts';

export function Intro() {
  const { t } = useLang();
  return (
    <section className="intro" aria-labelledby="intro-title">
      <div className="container">
        <h1 id="intro-title">{t('intro.title')}</h1>
        <p className="lead">{t('intro.lead')}</p>
        <p className="measure">{t('intro.measure', { n: modelData.test.n })}</p>
        <div className="notice" role="note">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="notice-icon">
            <path fill="currentColor" d="M12 2 1 21h22L12 2zm1 15h-2v2h2v-2zm0-7h-2v5h2v-5z" />
          </svg>
          <div>
            <strong>{t('notice.title')}</strong>
            <p>{t('notice.body')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
