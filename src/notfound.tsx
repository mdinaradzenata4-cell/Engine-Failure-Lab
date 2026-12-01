// Entry point of 404.html (Vercel shows this page for unknown addresses).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageProvider, useLang } from './i18n/LanguageProvider.tsx';
import { AuthProvider } from './auth.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import './styles.css';

function NotFound() {
  const { t } = useLang();
  return (
    <>
      <Header />
      <main id="main" className="container notfound">
        <p className="eyebrow">404</p>
        <h1>{t('notfound.title')}</h1>
        <p className="lead">{t('notfound.body')}</p>
        <a className="btn btn-primary" href="/">
          {t('notfound.home')}
        </a>
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider titleKey="meta.notFoundTitle">
      <AuthProvider required>
        <NotFound />
      </AuthProvider>
    </LanguageProvider>
  </StrictMode>,
);
