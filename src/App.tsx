import { useState } from 'react';
import { useLang } from './i18n/LanguageProvider.tsx';
import { Header } from './components/Header.tsx';
import { Intro } from './components/Intro.tsx';
import { EngineSection } from './components/EngineSection.tsx';
import { Accuracy } from './components/Accuracy.tsx';
import { Chat } from './components/Chat.tsx';
import { SurveyResults } from './components/SurveyResults.tsx';
import { About } from './components/About.tsx';
import { Footer } from './components/Footer.tsx';

export function App() {
  const { t } = useLang();
  const [engineId, setEngineId] = useState(1);
  return (
    <>
      <a className="skip-link" href="#main">
        {t('nav.skip')}
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Intro />
        <EngineSection engineId={engineId} onChange={setEngineId} />
        <Chat engineId={engineId} />
        <Accuracy engineId={engineId} onSelect={setEngineId} />
        <SurveyResults />
        <About />
      </main>
      <Footer />
    </>
  );
}
