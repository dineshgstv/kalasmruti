import type { MetadataRoute } from 'next';

import { siteConfig } from '@/config/site';
import { getAllWpPageSlugs } from '@/lib/wp/queries';

const STATIC_ROUTES = [
  '/',
  '/founders-vision',
  '/drama-shorts',
  '/gallery',
  '/media-coverage',
  '/contact-us',
  '/booking',
  '/terms-conditions',
  '/privacy-policy',
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url.replace(/\/+$/, '');
  const wpPages = await getAllWpPageSlugs();
  const modifiedBySlug = new Map(wpPages.map((p) => [p.slug, p.modified]));

  return STATIC_ROUTES.map((route) => {
    const slug = route === '/' ? 'home' : route.slice(1);
    const modified = modifiedBySlug.get(slug);
    return {
      url: `${base}${route}`,
      lastModified: modified ? new Date(modified) : new Date(),
      changeFrequency: route === '/' || route === '/drama-shorts' ? 'daily' : 'weekly',
      priority: route === '/' ? 1 : 0.8,
    };
  });
}
