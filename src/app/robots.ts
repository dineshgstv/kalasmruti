import type { MetadataRoute } from 'next';

import { isProductionEnv, siteConfig } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  const base = siteConfig.url.replace(/\/+$/, '');

  if (!isProductionEnv) {
    return {
      rules: [
        { userAgent: 'Googlebot', disallow: '/' },
        { userAgent: '*', disallow: '/' },
      ],
      sitemap: `${base}/sitemap.xml`,
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
