import { describe, expect, it } from 'vitest';

import { sanitizeWpHtml, stripHtmlTags } from '@/lib/html/sanitize';
import {
  parseContactPageContent,
  parseDramaReelsFromHtml,
  parseGalleryAlbumPhotos,
  parseGalleryAlbums,
  parseHomeEventCarousel,
  parseHomeHeroSlides,
  parseMediaCoverageClips,
} from '@/lib/wp/parsers';

describe('WordPress HTML sanitizer', () => {
  it('strips WPBakery shortcodes, scripts, and unsafe event handlers', () => {
    const raw =
      '[vc_row][vc_column]<h2 onclick="alert(1)">Hello</h2><script>evil()</script><p style="color:red">World</p>[/vc_column][/vc_row]';
    const cleaned = sanitizeWpHtml(raw);
    expect(cleaned).toContain('<h2>Hello</h2>');
    expect(cleaned).toContain('<p>World</p>');
    expect(cleaned).not.toContain('script');
    expect(cleaned).not.toContain('onclick');
    expect(cleaned).not.toContain('[vc_row');
  });

  it('decodes HTML entities in plain text', () => {
    expect(stripHtmlTags('<span>Terms &#038; Conditions &amp; Policy</span>')).toBe(
      'Terms & Conditions & Policy',
    );
  });
});

describe('WordPress page parsers', () => {
  it('parses home hero slides from sr7-slide markup', () => {
    const html = `
      <sr7-slide id="1">
        <sr7-bg><noscript><img src="https://kalasmruti.com/wp-content/uploads/2025/01/hero.jpg" title="Hero Banner"></noscript></sr7-bg>
      </sr7-slide>
    `;
    const slides = parseHomeHeroSlides(html);
    expect(slides).toEqual([
      {
        src: 'https://kalasmruti.com/wp-content/uploads/2025/01/hero.jpg',
        alt: 'Hero Banner',
      },
    ]);
  });

  it('parses home event carousel items and prefers full-size image from srcset', () => {
    const html = `
      <div class="wpex-carousel-slide">
        <figure><img src="https://kalasmruti.com/wp-content/uploads/photo-400x400.jpg" srcset="https://kalasmruti.com/wp-content/uploads/photo-400x400.jpg 400w, https://kalasmruti.com/wp-content/uploads/photo.jpg 1200w"></figure>
      </div>
    `;
    const photos = parseHomeEventCarousel(html);
    expect(photos).toHaveLength(1);
    expect(photos[0]?.thumbUrl).toContain('photo-400x400.jpg');
    expect(photos[0]?.src).toContain('photo.jpg');
  });

  it('parses gallery albums and media coverage clips', () => {
    const galleryHtml = `
      <div class="aigpl-cnt-wrp">
        <a href="https://kalasmruti.com/gallery/?album=1485&album_ses=1">
          <img src="https://kalasmruti.com/wp-content/uploads/cover.jpg" />
        </a>
        <div class="aigpl-img-title">Monsoon Festival</div>
        <div class="aigpl-img-count">5 Photos</div>
      </div>
    `;
    expect(parseGalleryAlbums(galleryHtml)).toEqual([
      {
        id: '1485',
        title: 'Monsoon Festival',
        coverUrl: 'https://kalasmruti.com/wp-content/uploads/cover.jpg',
        photoCountLabel: '5 Photos',
        href: '/gallery?album=1485',
      },
    ]);

    const albumDetailHtml = `
      <div class="aigpl-cnt-wrp aigpl-col-3" data-item-index="1">
        <div class="aigpl-img-wrp">
          <a class="aigpl-img-link" data-mfp-src="https://kalasmruti.com/wp-content/uploads/2026/12/photo-1.jpeg" href="javascript:void(0);">
            <img class="aigpl-img" src="https://kalasmruti.com/wp-content/uploads/2026/12/photo-1.jpeg" alt="" />
          </a>
        </div>
      </div>
      <div class="aigpl-cnt-wrp aigpl-col-3" data-item-index="2">
        <div class="aigpl-img-wrp">
          <a class="aigpl-img-link" data-mfp-src="https://kalasmruti.com/wp-content/uploads/2026/12/photo-2.jpeg" href="javascript:void(0);">
            <img class="aigpl-img" src="https://kalasmruti.com/wp-content/uploads/2026/12/photo-2.jpeg" alt="Day 2" />
          </a>
        </div>
      </div>
    `;
    expect(parseGalleryAlbumPhotos(albumDetailHtml)).toEqual([
      {
        src: 'https://kalasmruti.com/wp-content/uploads/2026/12/photo-1.jpeg',
        thumbUrl: 'https://kalasmruti.com/wp-content/uploads/2026/12/photo-1.jpeg',
        alt: 'Kalasmruti Gallery Photo',
      },
      {
        src: 'https://kalasmruti.com/wp-content/uploads/2026/12/photo-2.jpeg',
        thumbUrl: 'https://kalasmruti.com/wp-content/uploads/2026/12/photo-2.jpeg',
        alt: 'Day 2',
      },
    ]);

    const mediaHtml = `
      <div class="vcex-image-grid-entry col">
        <a href="https://kalasmruti.com/wp-content/uploads/press.jpg" class="vcex-image-grid-entry-link"></a>
        <figcaption><h2 class="entry-title">Gujarat Samachar</h2></figcaption>
      </div>
    `;
    expect(parseMediaCoverageClips(mediaHtml)).toEqual([
      { src: 'https://kalasmruti.com/wp-content/uploads/press.jpg', title: 'Gujarat Samachar' },
    ]);
  });

  it('parses drama shorts slides', () => {
    const shortsHtml = `
      <div class="swiper-slide">
        <video src="https://kalasmruti.com/wp-content/uploads/reel.mp4"></video>
        <a onclick="getlikeVideo('0','1470')"></a>
        <span class="likeCount">12</span>
        <h3>Monsoon Drama</h3>
      </div>
    `;
    expect(parseDramaReelsFromHtml(shortsHtml)).toEqual([
      {
        id: 1470,
        slug: 'reel-1470',
        title: 'Monsoon Drama',
        videoUrl: 'https://kalasmruti.com/wp-content/uploads/reel.mp4',
        likes: 12,
      },
    ]);
  });

  it('parses dynamic contact-us page details from WordPress HTML', () => {
    const encodedMap = btoa(
      encodeURIComponent('<iframe src="https://www.google.com/maps/embed?pb=test"></iframe>'),
    );
    const contactHtml = `
      [vc_row css=".vc_custom{background-image: url(https://kalasmruti.com/wp-content/uploads/2024/09/contact_banner.png?id=242);}"][vc_column]
        [vc_column_text]Contact Smruti Shah Cultural Center[/vc_column_text]
      [/vc_column][/vc_row]
      <div class="vcex-heading"><span class="vcex-heading-inner">Kalasmruti</span></div>
      [vc_gmaps link="#E-8_${encodedMap}"]
      [vc_column_text]Kalasmruti GSTV Campus<br />Ahmedabad 380015[/vc_column_text]
      <div class="vcex-list_item"><span class="ticon-phone-square"></span><div class="vcex-list-item-text">+91 6357936893</div></div>
      <div class="vcex-list_item"><span class="ticon-envelope"></span><div class="vcex-list-item-text">kalasmrutisscc@gmail.com</div></div>
      <div class="vcex-social-links">
        <a href="https://www.facebook.com/kalasmruti" title="Facebook"></a>
        <a href="https://www.youtube.com/@Kala.smruti" title="YouTube"></a>
      </div>
      <div class="vcex-heading"><span class="vcex-heading-inner">We Would Love to Hear From You.</span></div>
      [vc_column_text]Share your details in the form below[/vc_column_text]
    `;

    expect(parseContactPageContent(contactHtml)).toEqual({
      bannerImageUrl: 'https://kalasmruti.com/wp-content/uploads/2024/09/contact_banner.png',
      heroSubtitle: 'Contact Smruti Shah Cultural Center',
      organization: 'Kalasmruti',
      addressLines: ['Kalasmruti GSTV Campus', 'Ahmedabad 380015'],
      phone: '+91 6357936893',
      email: 'kalasmrutisscc@gmail.com',
      socialLinks: [
        { label: 'Facebook', href: 'https://www.facebook.com/kalasmruti' },
        { label: 'YouTube', href: 'https://www.youtube.com/@Kala.smruti' },
      ],
      mapEmbedUrl: 'https://www.google.com/maps/embed?pb=test',
      formHeading: 'We Would Love to Hear From You.',
      formLead: 'Share your details in the form below',
    });
  });
});
