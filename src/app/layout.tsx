import type { Metadata, Viewport } from 'next';
import { Dosis, Poppins } from 'next/font/google';
import Script from 'next/script';
import type { ReactNode } from 'react';

import { isProductionEnv, siteConfig } from '@/config/site';
import { graph, organizationJsonLd, webSiteJsonLd } from '@/lib/seo/jsonld';
import { JsonLdScript } from '@/lib/seo/JsonLdScript';
import '@/styles/globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const dosis = Dosis({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-dosis',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `Home - ${siteConfig.name}`,
    template: `%s - ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  ...(siteConfig.analytics.googleSiteVerification
    ? { verification: { google: siteConfig.analytics.googleSiteVerification } }
    : {}),
  robots: isProductionEnv
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
        },
      }
    : { index: false, follow: false },
  openGraph: {
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: 'website',
    title: siteConfig.name,
    description: siteConfig.description,
    images: [{ url: siteConfig.logoUrl }],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
    images: [siteConfig.logoUrl],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: siteConfig.themeColor,
};

function sanitizeTrackingId(raw: string): string {
  const trimmed = raw.trim();
  return /^[A-Z0-9-]+$/i.test(trimmed) ? trimmed : '';
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const schema = graph(
    organizationJsonLd(siteConfig.url, siteConfig.name, siteConfig.logoUrl, [
      siteConfig.socials.instagram,
      siteConfig.socials.facebook,
      siteConfig.socials.youtube,
    ]),
    webSiteJsonLd(siteConfig.url, siteConfig.name, siteConfig.description),
  );

  const gtmId = sanitizeTrackingId(siteConfig.analytics.gtmId);
  const gaId = sanitizeTrackingId(siteConfig.analytics.gaMeasurementId);

  return (
    <html lang="en" className={`${poppins.variable} ${dosis.variable}`}>
      <body>
        {gtmId ? (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
              title="Google Tag Manager"
            />
          </noscript>
        ) : null}
        <JsonLdScript data={schema} />
        {children}
        {gtmId ? (
          <Script id="google-tag-manager" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
          </Script>
        ) : null}
        {gaId ? (
          <>
            <Script
              id="google-analytics-src"
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
