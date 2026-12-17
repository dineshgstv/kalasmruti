import { sanitizeWpHtml } from '@/lib/html/sanitize';

import styles from './LegalPageView.module.css';

export interface LegalPageViewProps {
  title: string;
  htmlContent: string | null | undefined;
  fallbackSummary: string;
}

export function LegalPageView({ title, htmlContent, fallbackSummary }: LegalPageViewProps) {
  const cleanHtml = htmlContent ? sanitizeWpHtml(htmlContent) : '';

  return (
    <article className={styles.card}>
      {cleanHtml ? (
        <div className={styles.prose} dangerouslySetInnerHTML={{ __html: cleanHtml }} />
      ) : (
        <>
          <h1 className={styles.heading}>{title}</h1>
          <p>{fallbackSummary}</p>
        </>
      )}
    </article>
  );
}
