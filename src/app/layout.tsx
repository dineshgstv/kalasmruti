import type { Metadata, Viewport } from 'next';
import { Dosis, Poppins } from 'next/font/google';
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

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const schema = graph(
    organizationJsonLd(siteConfig.url, siteConfig.name, siteConfig.logoUrl),
    webSiteJsonLd(siteConfig.url, siteConfig.name, siteConfig.description),
  );

  return (
    <html lang="en" className={`${poppins.variable} ${dosis.variable}`}>
      <body>
        <JsonLdScript data={schema} />
        {children}
      </body>
    </html>
  );
}
