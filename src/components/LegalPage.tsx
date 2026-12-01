import { useLang } from '../i18n/LanguageProvider.tsx';
import type { DictKey } from '../i18n/en.ts';
import { CONTACT_EMAIL, LEGAL_UPDATED } from '../config.ts';
import { Header } from './Header.tsx';
import { Footer } from './Footer.tsx';

/** Privacy Policy or Terms of Service: public pages (Google requires public links to both). */
export function LegalPage({ kind, sections }: { kind: 'privacy' | 'terms'; sections: number }) {
  const { t, date } = useLang();
  const email = CONTACT_EMAIL;
  return (
    <>
      <Header />
      <main id="main" className="container legal">
        <h1>{t(`${kind}.title`)}</h1>
        <p className="muted">{t('legal.updated', { date: date(LEGAL_UPDATED) })}</p>
        <p className="lead">{t(`${kind}.intro`, { email })}</p>
        {Array.from({ length: sections }, (_, i) => i + 1).map((n) => (
          <section key={n} className="legal-section">
            <h2>{t(`${kind}.s${n}.title` as DictKey)}</h2>
            <p>{t(`${kind}.s${n}.body` as DictKey, { email })}</p>
          </section>
        ))}
        <p>
          <a href="/">{t('legal.back')}</a>
        </p>
      </main>
      <Footer />
    </>
  );
}
