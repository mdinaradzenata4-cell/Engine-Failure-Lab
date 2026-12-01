// Entry point of /privacy (public).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageProvider } from './i18n/LanguageProvider.tsx';
import { AuthProvider } from './auth.tsx';
import { LegalPage } from './components/LegalPage.tsx';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider titleKey="privacy.title">
      <AuthProvider required={false}>
        <LegalPage kind="privacy" sections={8} />
      </AuthProvider>
    </LanguageProvider>
  </StrictMode>,
);
