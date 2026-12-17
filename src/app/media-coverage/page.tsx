import type { Metadata } from 'next';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { NewsletterBand } from '@/components/shared/NewsletterBand';
import { PageHero } from '@/components/shared/PageHero';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { siteConfig } from '@/config/site';
import { MediaCoverageGrid } from '@/features/media-coverage/MediaCoverageGrid';
import { breadcrumbJsonLd, graph } from '@/lib/seo/jsonld';
import { JsonLdScript } from '@/lib/seo/JsonLdScript';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getMediaCoverageData } from '@/lib/wp/queries';

import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getMediaCoverageData();
  return buildPageMetadata({
    title: 'Media Coverage',
    description: 'Press articles and media coverage of Kalasmruti by SSCC cultural programs.',
    path: '/media-coverage',
    yoast: page?.yoast_head_json,
  });
}

export default async function MediaCoveragePage() {
  const { clips } = await getMediaCoverageData();
  const schema = graph(
    breadcrumbJsonLd(siteConfig.url, [
      { label: 'Home', href: '/' },
      { label: 'Media Coverage', href: '/media-coverage' },
    ]),
  );

  return (
    <div id="top" className={styles.shell}>
      <JsonLdScript data={schema} />
      <SiteHeader currentPath="/media-coverage" />
      <main className={styles.main}>
        <PageHero title="MEDIA COVERAGE" breadcrumbLabel="Media Coverage" />
        <section className={styles.card}>
          <SectionHeading title="Media Coverage Gallery" />
          <MediaCoverageGrid clips={clips} />
        </section>
        <NewsletterBand />
      </main>
      <SiteFooter />
    </div>
  );
}
