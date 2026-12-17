import type { Metadata } from 'next';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { PageHero } from '@/components/shared/PageHero';
import { siteConfig } from '@/config/site';
import { BookingCalendarForm } from '@/features/booking/BookingCalendarForm';
import { breadcrumbJsonLd, graph } from '@/lib/seo/jsonld';
import { JsonLdScript } from '@/lib/seo/JsonLdScript';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getWpPageBySlug } from '@/lib/wp/queries';

import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getWpPageBySlug('booking');
  return buildPageMetadata({
    title: 'Booking',
    description:
      'Book Smruti Shah Cultural Center (Kalasmruti) auditorium and event slots in Ahmedabad.',
    path: '/booking',
    yoast: page?.yoast_head_json,
  });
}

export default async function BookingPage() {
  const schema = graph(
    breadcrumbJsonLd(siteConfig.url, [
      { label: 'Home', href: '/' },
      { label: 'Booking', href: '/booking' },
    ]),
  );

  return (
    <div id="top" className={styles.shell}>
      <JsonLdScript data={schema} />
      <SiteHeader currentPath="/booking" />
      <main className={styles.main}>
        <PageHero title="BOOKING" breadcrumbLabel="Booking" />
        <section className={styles.container}>
          <h2 className={styles.heading}>Reserve Auditorium Slot</h2>
          <p className={styles.lead}>
            Choose a date and time window at Kalasmruti by SSCC, GSTV Campus, Ahmedabad.
          </p>
          <BookingCalendarForm />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
