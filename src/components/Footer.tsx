import { useLang } from '../i18n/LanguageProvider.tsx';
import { SOURCE } from '../config.ts';

export function Footer() {
  const { t, date } = useLang();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <dl className="footer-list">
          <div>
            <dt>{t('footer.source')}</dt>
            <dd>
              <a href={SOURCE.datasetUrl} target="_blank" rel="noreferrer">
                {SOURCE.datasetTitle}
              </a>{' '}
              ({SOURCE.subset}), {t('footer.repository')}
            </dd>
            <dd className="footer-citation">
              {t('footer.citation')}: {SOURCE.datasetCitation}
            </dd>
          </div>
          <div>
            <dt>{t('footer.paper')}</dt>
            <dd>{SOURCE.paperCitation}</dd>
          </div>
          <div>
            <dt>{t('footer.downloaded')}</dt>
            <dd>
              <time dateTime={SOURCE.downloadDate}>{date(SOURCE.downloadDate)}</time>
            </dd>
          </div>
        </dl>
        <nav className="footer-links" aria-label={t('footer.linksLabel')}>
          <a href="/survey">{t('footer.survey')}</a>
          <a href="/privacy">{t('footer.privacy')}</a>
          <a href="/terms">{t('footer.terms')}</a>
        </nav>
        <p className="footer-disclaimer">{t('footer.disclaimer')}</p>
        <p className="footer-disclaimer">{t('footer.notAffiliated')}</p>
      </div>
    </footer>
  );
}
