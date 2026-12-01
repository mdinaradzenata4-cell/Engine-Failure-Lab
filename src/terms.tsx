// Entry point of /terms (public).
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageProvider } from './i18n/LanguageProvider.tsx';
import { AuthProvider } from './auth.tsx';
import { LegalPage } from './components/LegalPage.tsx';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider titleKey="terms.title">
      <AuthProvider required={false}>
        <LegalPage kind="terms" sections={6} />
      </AuthProvider>
    </LanguageProvider>
  </StrictMode>,
);
