import crypto from 'node:crypto';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { verifyRevalidation } from '@/lib/revalidate/verify';
import { breadcrumbJsonLd, organizationJsonLd, serializeJsonLd } from '@/lib/seo/jsonld';
import { buildPageMetadata } from '@/lib/seo/metadata';

describe('SEO helpers', () => {
  it('escapes HTML-sensitive characters in serialized JSON-LD', () => {
    const json = serializeJsonLd(
      breadcrumbJsonLd('https://kalasmruti.com', [
        { label: '<script>alert(1)</script>', href: '/' },
      ]),
    );
    expect(json).not.toContain('<script>');
    expect(json).toContain('\\u003cscript\\u003e');
  });

  it('builds metadata preferring Yoast fields when provided', () => {
    const meta = buildPageMetadata({
      title: 'Fallback Title',
      description: 'Fallback Desc',
      path: '/gallery',
      yoast: {
        title: 'Gallery - Kalasmruti by SSCC',
        description: 'Custom Yoast Description',
      },
    });
    expect(meta.title).toBe('Gallery - Kalasmruti by SSCC');
    expect(meta.description).toBe('Custom Yoast Description');
  });
});

describe('HMAC revalidation verifier', () => {
  it('accepts valid signed payloads and rejects tampered signatures', () => {
    const secret = 'test-secret-key';
    const timestamp = '1700000000';
    const body = JSON.stringify({ eventId: 'evt-1', tags: ['wp-home'] });
    const sig = crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');

    const ok = verifyRevalidation({
      secret,
      timestamp,
      signature: sig,
      body,
      nowSeconds: 1700000010,
    });
    expect(ok.ok).toBe(true);

    const bad = verifyRevalidation({
      secret,
      timestamp,
      signature: '0'.repeat(sig.length),
      body,
      nowSeconds: 1700000010,
    });
    expect(bad.ok).toBe(false);
  });
});

describe('Staging robots.txt and sitemap.xml', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('disallows Googlebot and all crawlers on staging kalasmruti.gstv.in even if APP_ENV is misconfigured', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://kalasmruti.gstv.in');
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production');

    const { default: robots } = await import('@/app/robots');
    expect(robots()).toEqual({
      rules: [
        { userAgent: 'Googlebot', disallow: '/' },
        { userAgent: '*', disallow: '/' },
      ],
      sitemap: 'https://kalasmruti.gstv.in/sitemap.xml',
    });
  });

  it('generates staging sitemap URLs under https://kalasmruti.gstv.in', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://kalasmruti.gstv.in');
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'staging');
    vi.doMock('@/lib/wp/queries', () => ({
      getAllWpPageSlugs: vi
        .fn()
        .mockResolvedValue([{ slug: 'home', modified: '2026-12-14T10:00:00' }]),
    }));

    const { default: sitemap } = await import('@/app/sitemap');
    const entries = await sitemap();
    expect(entries.length).toBe(9);
    expect(entries[0]?.url).toBe('https://kalasmruti.gstv.in/');
    expect(entries.some((e) => e.url === 'https://kalasmruti.gstv.in/booking')).toBe(true);
    expect(entries.some((e) => e.url === 'https://kalasmruti.gstv.in/contact-us')).toBe(true);
  });

  it('includes sameAs social profiles in organization JSON-LD and configures GTM/GA4/GSC defaults', async () => {
    const org = organizationJsonLd('https://kalasmruti.com', 'Kalasmruti by SSCC', '/logo.png', [
      'https://www.instagram.com/kala.smruti/',
      'https://www.youtube.com/@Kala.smruti',
    ]);
    expect(org.sameAs).toEqual([
      'https://www.instagram.com/kala.smruti/',
      'https://www.youtube.com/@Kala.smruti',
    ]);

    const { siteConfig } = await import('@/config/site');
    expect(siteConfig.analytics.gtmId).toBe('GTM-KBNFGX8T');
    expect(siteConfig.analytics.gaMeasurementId).toBe('G-V5E1JG8HN7');
    expect(siteConfig.analytics.googleSiteVerification).toBe(
      '6TtNWdxnkOI3NkzGVA8vsvhiQjbwumaxrghfo-5jfco',
    );
  });
});
