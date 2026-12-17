import type { Metadata } from 'next';

import { isProductionEnv, siteConfig } from '@/config/site';
import { decodeHtmlEntities } from '@/lib/html/sanitize';
import type { WpYoastHeadJson } from '@/lib/wp/types';

export interface PageMetadataInput {
  title: string;
  description?: string;
  path: string;
  yoast?: WpYoastHeadJson | null;
}

export function buildPageMetadata({
  title,
  description,
  path,
  yoast,
}: PageMetadataInput): Metadata {
  const cleanTitle = decodeHtmlEntities(yoast?.title || title);
  const cleanDescription = decodeHtmlEntities(
    yoast?.description || description || siteConfig.description,
  );
  const canonicalUrl = new URL(path, siteConfig.url).toString();
  const ogImage = yoast?.og_image?.[0]?.url ?? siteConfig.logoUrl;

  return {
    title: cleanTitle,
    description: cleanDescription,
    alternates: { canonical: canonicalUrl },
    ...(!isProductionEnv ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title: decodeHtmlEntities(yoast?.og_title || cleanTitle),
      description: decodeHtmlEntities(yoast?.og_description || cleanDescription),
      url: canonicalUrl,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: 'website',
      images: [{ url: ogImage }],
    },
    twitter: {
      card: 'summary_large_image',
      title: cleanTitle,
      description: cleanDescription,
      images: [ogImage],
    },
  };
}
