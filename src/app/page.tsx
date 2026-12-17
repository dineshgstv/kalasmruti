import type { Metadata } from 'next';
import Link from 'next/link';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { siteConfig } from '@/config/site';
import { EventsCarousel } from '@/features/home/EventsCarousel';
import { HeroSlider } from '@/features/home/HeroSlider';
import { UpcomingEventPoster } from '@/features/home/UpcomingEventPoster';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getHomePageData } from '@/lib/wp/queries';

import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const data = await getHomePageData();
  return buildPageMetadata({
    title: `Home - ${siteConfig.name}`,
    description: siteConfig.description,
    path: '/',
    yoast: data.yoast,
  });
}

export default async function HomePage() {
  const data = await getHomePageData();

  return (
    <div id="top" className={styles.shell}>
      <SiteHeader currentPath="/" />
      <main>
        <HeroSlider slides={data.heroSlides} />

        {data.upcomingPoster ? (
          <section className={styles.section}>
            <SectionHeading title="Upcoming Events" as="h1" />
            <UpcomingEventPoster poster={data.upcomingPoster} />
          </section>
        ) : null}

        {data.eventPhotos.length > 0 ? (
          <section className={styles.section}>
            <SectionHeading title="Events" as={data.upcomingPoster ? 'h2' : 'h1'} />
            <EventsCarousel photos={data.eventPhotos} />
            <div className={styles.moreWrap}>
              <Link href="/gallery" className={styles.moreBtn}>
                View Full Gallery
              </Link>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
