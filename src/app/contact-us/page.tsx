import type { Metadata } from 'next';
import Image from 'next/image';
import { Fragment } from 'react';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { NewsletterBand } from '@/components/shared/NewsletterBand';
import { PageHero } from '@/components/shared/PageHero';
import { siteConfig } from '@/config/site';
import { ContactForm } from '@/features/contact/ContactForm';
import { breadcrumbJsonLd, graph } from '@/lib/seo/jsonld';
import { JsonLdScript } from '@/lib/seo/JsonLdScript';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getContactPageData } from '@/lib/wp/queries';

import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getContactPageData();
  return buildPageMetadata({
    title: 'Contact Us',
    description:
      'Contact Smruti Shah Cultural Center — Kalasmruti, GSTV Campus, S.G. Highway, Ahmedabad.',
    path: '/contact-us',
    yoast: page?.yoast_head_json,
  });
}

export default async function ContactUsPage() {
  const { content, form } = await getContactPageData();

  const bannerImageUrl =
    content.bannerImageUrl ??
    'https://kalasmruti.com/wp-content/uploads/2024/09/contact_banner.png';
  const heroSubtitle = content.heroSubtitle ?? 'Contact Smruti Shah Cultural Center';
  const organization = content.organization ?? siteConfig.contact.organization;
  const addressLines = content.addressLines ?? [
    siteConfig.contact.addressLine1,
    siteConfig.contact.addressLine2,
  ];
  const phone = content.phone ?? siteConfig.contact.phone;
  const email = content.email ?? siteConfig.contact.email;
  const mapEmbedUrl = content.mapEmbedUrl ?? siteConfig.contact.mapEmbedUrl;
  const formHeading = content.formHeading ?? 'We Would Love to Hear From You.';
  const formLead =
    content.formLead ??
    'If you have a query or would like to collaborate with us, share your details in the form below.';
  const socialLinks = content.socialLinks ?? [
    { label: 'Facebook', href: siteConfig.socials.facebook },
    { label: 'Instagram', href: siteConfig.socials.instagram },
    { label: 'YouTube', href: siteConfig.socials.youtube },
  ];

  const schema = graph(
    breadcrumbJsonLd(siteConfig.url, [
      { label: 'Home', href: '/' },
      { label: 'Contact Us', href: '/contact-us' },
    ]),
  );

  return (
    <div id="top" className={styles.shell}>
      <JsonLdScript data={schema} />
      <SiteHeader currentPath="/contact-us" />
      <main className={styles.main}>
        <PageHero title="CONTACT US" breadcrumbLabel="Contact Us" bannerImageUrl={bannerImageUrl} />

        <section className={styles.card}>
          <header className={styles.introHeader}>
            <p className={styles.eyebrow}>CONTACT US</p>
            <h2 className={styles.subHeading}>{heroSubtitle}</h2>
            <Image
              src={siteConfig.dividerUrl}
              alt=""
              width={130}
              height={7}
              className={styles.divider}
            />
          </header>

          <div className={styles.grid}>
            <div className={styles.infoPanel}>
              <h3 className={styles.orgTitle}>{organization}</h3>
              <p className={styles.address}>
                {addressLines.map((line, index) => (
                  <Fragment key={line}>
                    {index > 0 ? <br /> : null}
                    {line}
                  </Fragment>
                ))}
              </p>
              <p className={styles.contactItem}>
                <a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a>
              </p>
              <p className={styles.contactItem}>
                <a href={`mailto:${email}`}>{email}</a>
              </p>

              <div className={styles.socialRow}>
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialBadge}
                  >
                    {social.label}
                  </a>
                ))}
              </div>

              <div className={styles.mapWrap}>
                <iframe
                  title="Kalasmruti by SSCC Location Map"
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className={styles.mapFrame}
                />
              </div>
            </div>

            <div className={styles.formPanel}>
              <h3 className={styles.formHeading}>{formHeading}</h3>
              <p className={styles.formLead}>{formLead}</p>
              <ContactForm form={form} />
            </div>
          </div>
        </section>

        <NewsletterBand />
      </main>
      <SiteFooter />
    </div>
  );
}
