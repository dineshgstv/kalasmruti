import type { Metadata } from 'next';
import { Suspense } from 'react';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { NewsletterBand } from '@/components/shared/NewsletterBand';
import { PageHero } from '@/components/shared/PageHero';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { siteConfig } from '@/config/site';
import { GalleryClient } from '@/features/gallery/GalleryClient';
import { breadcrumbJsonLd, graph } from '@/lib/seo/jsonld';
import { JsonLdScript } from '@/lib/seo/JsonLdScript';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getGalleryData } from '@/lib/wp/queries';

import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getGalleryData();
  return buildPageMetadata({
    title: 'Gallery',
    description: 'Event photo albums and cultural highlights at Kalasmruti by SSCC.',
    path: '/gallery',
    yoast: page?.yoast_head_json,
  });
}

async function GalleryContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ album?: string }>;
}) {
  const params = await searchParamsPromise;
  const albumId = params.album && /^\d+$/.test(params.album) ? params.album : undefined;
  const data = await getGalleryData(albumId);

  return (
    <GalleryClient
      albums={data.albums}
      albumPhotos={data.albumPhotos}
      activeAlbum={data.activeAlbum}
    />
  );
}

export default function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ album?: string }>;
}) {
  const schema = graph(
    breadcrumbJsonLd(siteConfig.url, [
      { label: 'Home', href: '/' },
      { label: 'Gallery', href: '/gallery' },
    ]),
  );

  return (
    <div id="top" className={styles.shell}>
      <JsonLdScript data={schema} />
      <SiteHeader currentPath="/gallery" />
      <main className={styles.main}>
        <PageHero title="GALLERY" breadcrumbLabel="Gallery" />
        <section className={styles.card}>
          <SectionHeading title="Events" />
          <Suspense fallback={<p>Loading gallery albums...</p>}>
            <GalleryContent searchParamsPromise={searchParams} />
          </Suspense>
        </section>
        <NewsletterBand />
      </main>
      <SiteFooter />
    </div>
  );
}
