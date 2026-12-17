import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { wpFetchHtml, wpFetchJson } from './client';
import {
  CONTACT_GRAVITY_FORM_ID,
  DEFAULT_CONTACT_GRAVITY_FORM,
  parseGravityForm,
} from './gravity-forms';
import {
  parseContactPageContent,
  parseDramaReelsFromHtml,
  parseGalleryAlbumPhotos,
  parseGalleryAlbums,
  parseHomeEventCarousel,
  parseHomeHeroSlides,
  parseMediaCoverageClips,
  parseUpcomingEventPoster,
} from './parsers';
import type {
  ContactPageContent,
  DramaReelItem,
  GalleryAlbum,
  GalleryPhoto,
  GravityFormSchema,
  HomePageData,
  MediaClip,
  WpPage,
  WpReel,
} from './types';

export async function getWpPageBySlug(slug: string): Promise<WpPage | null> {
  'use cache';
  cacheLife('page');
  cacheTag(`wp-page:${slug}`);

  const pages = await wpFetchJson<WpPage[]>(
    `/wp/v2/pages?slug=${encodeURIComponent(slug)}&per_page=1`,
  );
  return pages?.[0] ?? null;
}

export async function getAllWpPageSlugs(): Promise<Array<{ slug: string; modified: string }>> {
  'use cache';
  cacheLife('sitemap');
  cacheTag('wp-pages');

  const pages = await wpFetchJson<WpPage[]>('/wp/v2/pages?per_page=50&_fields=slug,modified');
  if (!pages) return [];
  return pages.map((p) => ({ slug: p.slug, modified: p.modified }));
}

export async function getHomePageData(): Promise<HomePageData> {
  'use cache';
  cacheLife('home');
  cacheTag('wp-home');

  const [wpPage, html] = await Promise.all([getWpPageBySlug('home'), wpFetchHtml('/')]);
  if (!html) {
    return {
      heroSlides: [
        {
          src: 'https://kalasmruti.com/wp-content/uploads/2025/01/IMG-20250118-WA0014-scaled.jpg',
          alt: 'Kalasmruti by SSCC Cultural Center',
        },
      ],
      upcomingPoster: null,
      eventPhotos: [],
      yoast: wpPage?.yoast_head_json,
    };
  }

  return {
    heroSlides: parseHomeHeroSlides(html),
    upcomingPoster: parseUpcomingEventPoster(html),
    eventPhotos: parseHomeEventCarousel(html),
    yoast: wpPage?.yoast_head_json,
  };
}

export async function getGalleryData(albumId?: string): Promise<{
  page: WpPage | null;
  albums: GalleryAlbum[];
  albumPhotos: GalleryPhoto[];
  activeAlbum: GalleryAlbum | null;
}> {
  'use cache';
  cacheLife('gallery');
  cacheTag('wp-gallery', albumId ? `wp-gallery:${albumId}` : 'wp-gallery:index');

  const [page, indexHtml, albumHtml] = await Promise.all([
    getWpPageBySlug('gallery'),
    wpFetchHtml('/gallery/'),
    albumId ? wpFetchHtml(`/gallery/?album=${encodeURIComponent(albumId)}&album_ses=1`) : null,
  ]);

  const albums = indexHtml ? parseGalleryAlbums(indexHtml) : [];
  const activeAlbum = albumId ? (albums.find((a) => a.id === albumId) ?? null) : null;
  const albumPhotos = albumHtml ? parseGalleryAlbumPhotos(albumHtml) : [];

  return { page, albums, albumPhotos, activeAlbum };
}

export async function getMediaCoverageData(): Promise<{
  page: WpPage | null;
  clips: MediaClip[];
}> {
  'use cache';
  cacheLife('page');
  cacheTag('wp-media-coverage');

  const [page, html] = await Promise.all([
    getWpPageBySlug('media-coverage'),
    wpFetchHtml('/media-coverage/'),
  ]);
  const clips = html ? parseMediaCoverageClips(html) : [];
  return { page, clips };
}

export async function getDramaShortsData(): Promise<{
  page: WpPage | null;
  reels: DramaReelItem[];
}> {
  'use cache';
  cacheLife('reels');
  cacheTag('wp-reels');

  const [page, wpReels, html] = await Promise.all([
    getWpPageBySlug('drama-shorts'),
    wpFetchJson<WpReel[]>('/wp/v2/reels?per_page=30'),
    wpFetchHtml('/drama-shorts/'),
  ]);

  const htmlReels = html ? parseDramaReelsFromHtml(html) : [];
  if (htmlReels.length > 0 && wpReels?.length) {
    const byId = new Map(wpReels.map((r) => [r.id, r]));
    for (const item of htmlReels) {
      const wpMatch = byId.get(item.id);
      if (wpMatch) {
        item.slug = wpMatch.slug;
      }
    }
  }

  return { page, reels: htmlReels };
}

export async function getContactPageData(): Promise<{
  page: WpPage | null;
  content: ContactPageContent;
  form: GravityFormSchema;
}> {
  'use cache';
  cacheLife('fallback');
  cacheTag('wp-page:contact-us');

  const pages = await wpFetchJson<WpPage[]>('/wp/v2/pages?slug=contact-us&per_page=1');
  const page = pages?.[0] ?? null;
  const rendered = page?.content?.rendered ?? '';
  const content = rendered ? parseContactPageContent(rendered) : {};
  const form =
    (rendered ? parseGravityForm(rendered, CONTACT_GRAVITY_FORM_ID) : null) ??
    DEFAULT_CONTACT_GRAVITY_FORM;

  return { page, content, form };
}

export async function getContactGravityForm(): Promise<GravityFormSchema> {
  const { form } = await getContactPageData();
  return form;
}
