import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageProvider } from './i18n/LanguageProvider.tsx';
import { AuthProvider } from './auth.tsx';
import { App } from './App.tsx';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <AuthProvider required>
        <App />
      </AuthProvider>
    </LanguageProvider>
  </StrictMode>,
);
