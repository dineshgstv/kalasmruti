import { decodeHtmlEntities, stripHtmlTags } from '@/lib/html/sanitize';

import type {
  ContactPageContent,
  ContactSocialLink,
  DramaReelItem,
  EventPoster,
  GalleryAlbum,
  GalleryPhoto,
  HeroSlide,
  MediaClip,
} from './types';

function normalizeWpUrl(raw: string): string {
  const cleaned = decodeHtmlEntities(raw.trim());
  if (cleaned.startsWith('//')) return `https:${cleaned}`;
  return cleaned;
}

export function parseHomeHeroSlides(html: string): HeroSlide[] {
  const slides: HeroSlide[] = [];
  const slideRegex = /<sr7-slide[^>]*>([\s\S]*?)<\/sr7-slide>/gi;
  for (const match of html.matchAll(slideRegex)) {
    const inner = match[1] ?? '';
    const srcMatch = inner.match(/src=["']([^"']+)["']/i);
    if (!srcMatch?.[1]) continue;
    const titleMatch = inner.match(/title=["']([^"']+)["']/i);
    slides.push({
      src: normalizeWpUrl(srcMatch[1]),
      alt: decodeHtmlEntities(titleMatch?.[1] ?? 'Kalasmruti Cultural Event'),
    });
  }
  return slides;
}

export function parseUpcomingEventPoster(html: string): EventPoster | null {
  const upcomingIdx = html.indexOf('Upcoming Events');
  if (upcomingIdx === -1) return null;
  const slice = html.slice(upcomingIdx, upcomingIdx + 8000);
  const figureMatch = slice.match(
    /<figure[^>]*class="[^"]*vcex-image[^"]*"[^>]*>([\s\S]*?)<\/figure>/i,
  );
  // Skip the orange heading line divider and find the poster figure
  const figures = [
    ...slice.matchAll(/<figure[^>]*class="[^"]*vcex-image[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi),
  ];
  const posterFigure =
    figures.find((f) => !(f[1] ?? '').includes('heading_line_orange')) ?? figureMatch;
  if (!posterFigure?.[1]) return null;

  const block = posterFigure[1];
  const src = block.match(/src=["']([^"']+)["']/i)?.[1];
  if (!src) return null;
  const width = Number(block.match(/width=["'](\d+)["']/i)?.[1] ?? '1080');
  const height = Number(block.match(/height=["'](\d+)["']/i)?.[1] ?? '1110');
  const link = block.match(/<a[^>]*href=["']([^"']+)["'][^>]*class="[^"]*view-post/i)?.[1];

  return {
    src: normalizeWpUrl(src),
    alt: 'Kalasmruti Upcoming Event',
    link: link ? normalizeWpUrl(link) : undefined,
    width: Number.isFinite(width) && width > 0 ? width : 1080,
    height: Number.isFinite(height) && height > 0 ? height : 1110,
  };
}

export function parseHomeEventCarousel(html: string): GalleryPhoto[] {
  const photos: GalleryPhoto[] = [];
  const slideRegex = /<div class="wpex-carousel-slide">([\s\S]*?)<\/div>/gi;
  for (const match of html.matchAll(slideRegex)) {
    const block = match[1] ?? '';
    const src = block.match(/src=["']([^"']+)["']/i)?.[1];
    if (!src) continue;
    const cleanThumb = normalizeWpUrl(src);
    // Prefer full-size URL from srcset if present so lightbox opens sharp image
    const srcset = block.match(/srcset=["']([^"']+)["']/i)?.[1] ?? '';
    const fullCandidate = srcset
      .split(',')
      .map((s) => s.trim().split(/\s+/)[0])
      .find((u) => u && !/-\d+x\d+(@2x)?\./.test(u));
    photos.push({
      src: normalizeWpUrl(fullCandidate || cleanThumb),
      thumbUrl: cleanThumb,
      alt: 'Kalasmruti Event Highlight',
    });
  }
  return photos;
}

export function parseGalleryAlbums(html: string): GalleryAlbum[] {
  const albums: GalleryAlbum[] = [];
  const blocks = html.split('<div class="aigpl-cnt-wrp').slice(1);
  for (const block of blocks) {
    const hrefMatch = block.match(/href=["']([^"']*album=(\d+)[^"']*)["']/i);
    const imgMatch = block.match(/<img[^>]*src=["']([^"']+)["'][^>]*>/i);
    const titleMatch = block.match(/class="aigpl-img-title[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const countMatch = block.match(/class="aigpl-img-count[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const id = hrefMatch?.[2];
    const coverUrl = imgMatch?.[1];
    if (!id || !coverUrl) continue;
    albums.push({
      id,
      title: stripHtmlTags(titleMatch?.[1] ?? `Album ${id}`),
      coverUrl: normalizeWpUrl(coverUrl),
      photoCountLabel: stripHtmlTags(countMatch?.[1] ?? ''),
      href: `/gallery?album=${id}`,
    });
  }
  return albums;
}

export function parseGalleryAlbumPhotos(html: string): GalleryPhoto[] {
  const photos: GalleryPhoto[] = [];
  const blocks = html.split('<div class="aigpl-cnt-wrp').slice(1);
  for (const block of blocks) {
    const mfpSrc = block.match(/data-mfp-src=["']([^"']+)["']/i)?.[1];
    const hrefImg = block.match(
      /<a[^>]*href=["']([^"']+\.(?:jpe?g|png|webp)(?:\?[^"']*)?)["']/i,
    )?.[1];
    const imgSrc = block.match(/<img[^>]*src=["']([^"']+)["']/i)?.[1];
    const altMatch = block.match(/<img[^>]*alt=["']([^"']*)["']/i)?.[1];
    const thumb = imgSrc || mfpSrc || hrefImg;
    const full = mfpSrc || hrefImg || imgSrc;
    if (!full || !thumb) continue;
    photos.push({
      src: normalizeWpUrl(full),
      thumbUrl: normalizeWpUrl(thumb),
      alt: decodeHtmlEntities(altMatch || 'Kalasmruti Gallery Photo'),
    });
  }
  return photos;
}

export function parseMediaCoverageClips(html: string): MediaClip[] {
  const clips: MediaClip[] = [];
  const blocks = html.split('vcex-image-grid-entry ').slice(1);
  for (const block of blocks) {
    const link = block.match(/<a[^>]*href=["']([^"']+)["'][^>]*vcex-image-grid-entry-link/i)?.[1];
    const img = block.match(/<img[^>]*src=["']([^"']+)["']/i)?.[1];
    const title = block.match(/<h2[^>]*class="entry-title"[^>]*>([\s\S]*?)<\/h2>/i)?.[1];
    const src = link || img;
    if (!src) continue;
    clips.push({
      src: normalizeWpUrl(src),
      title: stripHtmlTags(title ?? 'Media Coverage'),
    });
  }
  return clips;
}

export function parseDramaReelsFromHtml(html: string): DramaReelItem[] {
  const reels: DramaReelItem[] = [];
  const slides = html.split('<div class="swiper-slide">').slice(1);
  for (const slide of slides) {
    const videoUrl = slide.match(/<video[^>]*src=["']([^"']+\.mp4[^"']*)["']/i)?.[1];
    if (!videoUrl) continue;
    const idStr = slide.match(/getlikeVideo\([^,]+,\s*['"](\d+)['"]\)/)?.[1];
    const titleHtml =
      slide.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i)?.[1] ??
      slide.match(/class="[^"]*title[^"]*"[^>]*>([\s\S]*?)<\/[^>]+>/i)?.[1] ??
      '';
    const likesStr = slide.match(/class="[^"]*likeCount[^"]*"[^>]*>(\d+)</i)?.[1];
    reels.push({
      id: idStr ? Number(idStr) : reels.length + 1,
      slug: `reel-${idStr ?? reels.length + 1}`,
      title: stripHtmlTags(titleHtml) || 'Kalasmruti Drama Short',
      videoUrl: normalizeWpUrl(videoUrl),
      likes: likesStr ? Number(likesStr) : 0,
    });
  }
  return reels;
}

/**
 * Extracts dynamic contact details, headings, map embed, and social links
 * from the WordPress `contact-us` page `content.rendered`.
 */
export function parseContactPageContent(rawHtml: string): ContactPageContent {
  const result: ContactPageContent = {};
  const decoded = decodeHtmlEntities(rawHtml);

  const bannerMatch = decoded.match(/background-image:\s*url\((https?:\/\/[^)?\s]+)/i);
  if (bannerMatch?.[1]) {
    result.bannerImageUrl = normalizeWpUrl(bannerMatch[1]);
  }

  const columnTextMatches = [
    ...decoded.matchAll(/\[vc_column_text[^\]]*\]([\s\S]*?)\[\/vc_column_text\]/gi),
  ];
  const heroSubtitle = columnTextMatches[0]?.[1] ? stripHtmlTags(columnTextMatches[0][1]) : '';
  if (heroSubtitle) {
    result.heroSubtitle = heroSubtitle;
  }

  // First non-hero column_text block holds the street address
  const addressBlock = columnTextMatches.find((m) => {
    const text = stripHtmlTags(m[1] ?? '');
    return text.length > 0 && text !== heroSubtitle && !text.toLowerCase().includes('form below');
  });
  if (addressBlock?.[1]) {
    const lines = addressBlock[1]
      .replace(/<br\s*\/?>/gi, '\n')
      .split('\n')
      .map((line) => stripHtmlTags(line))
      .filter(Boolean);
    if (lines.length > 0) {
      result.addressLines = lines;
    }
  }

  const formLeadBlock = columnTextMatches.find((m) =>
    stripHtmlTags(m[1] ?? '')
      .toLowerCase()
      .includes('form'),
  );
  if (formLeadBlock?.[1]) {
    const lead = stripHtmlTags(formLeadBlock[1]);
    if (lead) result.formLead = lead;
  }

  const headingMatches = [
    ...decoded.matchAll(
      /<div[^>]*class="[^"]*vcex-heading[^"]*"[^>]*>[\s\S]*?<span[^>]*class="[^"]*vcex-heading-inner[^"]*"[^>]*>([\s\S]*?)<\/span>/gi,
    ),
  ];
  const headings = headingMatches.map((m) => stripHtmlTags(m[1] ?? '')).filter(Boolean);
  if (headings[0]) {
    result.organization = headings[0];
  }
  const formHeading = headings.find(
    (h) => h !== headings[0] && !h.toLowerCase().includes('upcoming events'),
  );
  if (formHeading) {
    result.formHeading = formHeading;
  }

  const phoneMatch = decoded.match(
    /ticon-phone-square[\s\S]{0,400}?vcex-list-item-text[^>]*>([\s\S]*?)<\/div>/i,
  );
  if (phoneMatch?.[1]) {
    const phone = stripHtmlTags(phoneMatch[1]);
    if (phone) result.phone = phone;
  }

  const emailMatch = decoded.match(
    /ticon-envelope[\s\S]{0,400}?vcex-list-item-text[^>]*>([\s\S]*?)<\/div>/i,
  );
  if (emailMatch?.[1]) {
    const email = stripHtmlTags(emailMatch[1]);
    if (email) result.email = email;
  }

  const socialWrapMatch = decoded.match(
    /<div[^>]*class="[^"]*vcex-social-links[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
  );
  if (socialWrapMatch?.[1]) {
    const links: ContactSocialLink[] = [];
    for (const aMatch of socialWrapMatch[1].matchAll(
      /<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
    )) {
      const href = normalizeWpUrl(aMatch[1] ?? '');
      const titleMatch = aMatch[0].match(/title=["']([^"']+)["']/i)?.[1];
      const label = stripHtmlTags(titleMatch ?? aMatch[2] ?? '');
      if (href && label) {
        links.push({ label, href });
      }
    }
    if (links.length > 0) {
      result.socialLinks = links;
    }
  }

  const gmapsMatch = decoded.match(/\[vc_gmaps[^\]]*link=["']?#E-8_([A-Za-z0-9+/=]+)/i);
  if (gmapsMatch?.[1]) {
    try {
      const iframeHtml = decodeURIComponent(atob(gmapsMatch[1]));
      const srcMatch = iframeHtml.match(/src=["']([^"']+)["']/i)?.[1];
      if (srcMatch) {
        result.mapEmbedUrl = normalizeWpUrl(srcMatch);
      }
    } catch {
      // Ignore malformed base64 map payload and fall back to default
    }
  }

  return result;
}
