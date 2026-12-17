import type { NextConfig } from 'next';

const isStagingHost =
  process.env.NEXT_PUBLIC_APP_ENV === 'staging' ||
  (process.env.NEXT_PUBLIC_SITE_URL ?? '').toLowerCase().includes('kalasmruti.gstv.in');
const isProdEnv = process.env.NEXT_PUBLIC_APP_ENV === 'production' && !isStagingHost;

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(!isProdEnv ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }] : []),
  ...(isProdEnv
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
    : []),
];

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  cacheComponents: true,
  typedRoutes: true,
  turbopack: {
    root: import.meta.dirname,
  },
  cacheLife: {
    home: { stale: 60, revalidate: 300, expire: 3600 },
    page: { stale: 60, revalidate: 600, expire: 86400 },
    reels: { stale: 60, revalidate: 300, expire: 3600 },
    gallery: { stale: 60, revalidate: 600, expire: 86400 },
    static: { stale: 300, revalidate: 86400, expire: 604800 },
    sitemap: { stale: 300, revalidate: 1800, expire: 86400 },
    fallback: { stale: 30, revalidate: 30, expire: 300 },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'kalasmruti.com',
        pathname: '/wp-content/uploads/**',
        search: '',
      },
      {
        protocol: 'https',
        hostname: 'kalasmruti.gstv.in',
        pathname: '/wp-content/uploads/**',
        search: '',
      },
    ],
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 80, 85, 90],
    imageSizes: [96, 192, 256, 384, 480],
    deviceSizes: [640, 828, 1080, 1280, 1600, 1920, 2560],
    minimumCacheTTL: 2_592_000,
    maximumDiskCacheSize: 1_000_000_000,
    maximumResponseBody: 15_000_000,
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
