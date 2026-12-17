import type { Metadata } from 'next';
import Image from 'next/image';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { NewsletterBand } from '@/components/shared/NewsletterBand';
import { PageHero } from '@/components/shared/PageHero';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { siteConfig } from '@/config/site';
import { breadcrumbJsonLd, graph } from '@/lib/seo/jsonld';
import { JsonLdScript } from '@/lib/seo/JsonLdScript';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getWpPageBySlug } from '@/lib/wp/queries';

import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getWpPageBySlug('founders-vision');
  return buildPageMetadata({
    title: "FOUNDER'S VISION",
    description:
      'About Smruti Shah Cultural Center — Kalasmruti by SSCC, supported by Shreyans Charitable Foundation.',
    path: '/founders-vision',
    yoast: page?.yoast_head_json,
  });
}

const FOUNDERS = [
  {
    name: 'Smrutiben S. Shah',
    role: '(Founder)',
    imageUrl:
      'https://kalasmruti.com/wp-content/uploads/2025/07/WhatsApp-Image-2025-01-13-at-3.48.48-PM-1536x1023-1.jpg',
    vision:
      'To be a vibrant cultural center that supports and showcases artists of all disciplines, fostering creativity and community while celebrating the richness of diverse art forms.',
  },
  {
    name: 'Shreyansbhai S. Shah',
    role: '(Co-Founder)',
    imageUrl: 'https://kalasmruti.com/wp-content/uploads/2025/07/founder_img.png',
    vision:
      'To make art an integral part of daily life — honoring our cultural heritage and empowering emerging artists beyond weekends and holidays.',
  },
] as const;

export default async function FoundersVisionPage() {
  const schema = graph(
    breadcrumbJsonLd(siteConfig.url, [
      { label: 'Home', href: '/' },
      { label: "Founder's Vision", href: '/founders-vision' },
    ]),
  );

  return (
    <div id="top" className={styles.shell}>
      <JsonLdScript data={schema} />
      <SiteHeader currentPath="/founders-vision" />
      <main className={styles.main}>
        <PageHero title="FOUNDER’S VISION" breadcrumbLabel="FOUNDER’S VISION" />

        <article className={styles.card}>
          <header className={styles.introHeader}>
            <p className={styles.eyebrow}>About US</p>
            <h2 className={styles.subHeading}>About Smruti Shah Cultural Center</h2>
            <Image
              src={siteConfig.dividerUrl}
              alt=""
              width={130}
              height={7}
              className={styles.divider}
            />
          </header>

          <div className={styles.aboutGrid}>
            <div className={styles.aboutMedia}>
              <Image
                src="https://kalasmruti.com/wp-content/uploads/2025/01/Untitled-design.jpg"
                alt="Kalasmruti Cultural Center Auditorium"
                width={640}
                height={420}
                sizes="(max-width: 768px) 92vw, 540px"
                className={styles.roundedImg}
              />
            </div>
            <div className={styles.aboutBody}>
              <p>
                Kalasmruti is a part of Shreyans Charitable Foundation. Also, Kalasmruti is
                supported by the Shreyans Charitable Foundation. NGO Darpan Unique Id of Shreyans
                Charitable Foundation is <strong>GJ/2024/0453182</strong>.
              </p>
              <p>
                At Kalasmruti, our mission is to create a vibrant hub for artists across all
                disciplines, fostering an environment where creativity thrives every day. Inspired
                by the legacy of Gujarat Samachar, we aim to make art an integral part of daily
                life, ensuring that it is celebrated, remembered, and respected beyond weekends and
                holidays.
              </p>
              <p>
                Our initiative is dedicated to honoring and preserving the rich cultural heritage of
                our region, motivating the younger generation to connect with their roots while
                exploring diverse artistic expressions. Through performances, workshops, and
                community engagement, we nurture talent and inspire future generations of artists.
              </p>
            </div>
          </div>

          <section className={styles.visionSection} aria-label="Founder and Co-Founder">
            <SectionHeading title="Founder & Co-Founder" />
            <div className={styles.foundersRow}>
              {FOUNDERS.map((founder) => (
                <div key={founder.name} className={styles.founderCard}>
                  <div className={styles.portraitFrame}>
                    <Image
                      src={founder.imageUrl}
                      alt={`${founder.name} ${founder.role}`}
                      width={306}
                      height={368}
                      sizes="(max-width: 768px) 80vw, 306px"
                      className={styles.portraitImg}
                    />
                  </div>
                  <h3 className={styles.founderName}>{founder.name}</h3>
                  <p className={styles.founderRole}>{founder.role}</p>
                  <blockquote className={styles.quote}>“{founder.vision}”</blockquote>
                </div>
              ))}
            </div>
          </section>
        </article>

        <NewsletterBand />
      </main>
      <SiteFooter />
    </div>
  );
}
