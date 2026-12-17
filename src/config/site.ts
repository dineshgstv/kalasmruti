export interface NavItem {
  label: string;
  href: string;
  isCta?: boolean;
}

const appEnv = process.env.NEXT_PUBLIC_APP_ENV ?? 'local';
const defaultSiteUrl =
  appEnv === 'staging' ? 'https://kalasmruti.gstv.in' : 'http://localhost:3000';
const resolvedSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || defaultSiteUrl;

export const isStagingHost =
  appEnv === 'staging' || resolvedSiteUrl.toLowerCase().includes('kalasmruti.gstv.in');

export const isProductionEnv = appEnv === 'production' && !isStagingHost;

export const siteConfig = {
  name: 'Kalasmruti by SSCC',
  shortName: 'Kalasmruti',
  tagline: 'Nurturing Arts and Culture',
  description:
    'Promoting creative expression and preserving cultural heritage through workshops, performances, and educational programs.',
  url: resolvedSiteUrl,
  wpOrigin: 'https://kalasmruti.com',
  locale: 'en_US',
  language: 'en',
  themeColor: '#b10304',
  logoUrl: '/images/logo.png',
  mobileLogoUrl: '/images/ks-logo.png',
  dividerUrl: 'https://kalasmruti.com/wp-content/uploads/2024/09/heading_line_orange.png',
  signupLogoUrl: '/images/signup-logo.png',
  contact: {
    organization: 'Kalasmruti',
    addressLine1: 'GSTV Campus, Beside Iscon Temple,',
    addressLine2: 'S.G. Highway, Ahmedabad, Gujarat 380015',
    phone: '+91 6357936893',
    email: 'kalasmrutisscc@gmail.com',
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3671.8601835795685!2d72.5044005760082!3d23.028905316090576!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x395e9b0059f4acbb%3A0xfe898756c27e341b!2sKalasmruti%20by%20sscc!5e0!3m2!1sen!2sin!4v1736495059466!5m2!1sen!2sin',
  },
  socials: {
    instagram: 'https://www.instagram.com/kala.smruti/',
    facebook: 'https://www.facebook.com/people/kalasmruti/61562416552249',
    youtube: 'https://www.youtube.com/@Kala.smruti',
  },
  nav: [
    { label: 'Home', href: '/' },
    { label: 'FOUNDER’S VISION', href: '/founders-vision' },
    { label: 'Drama Shorts', href: '/drama-shorts' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Media Coverage', href: '/media-coverage' },
    { label: 'Contact Us', href: '/contact-us' },
    { label: 'Book Now', href: '/booking', isCta: true },
  ] satisfies readonly NavItem[],
  legalNav: [
    { label: 'Terms & Conditions', href: '/terms-conditions' },
    { label: 'Privacy Policy', href: '/privacy-policy' },
  ] as const,
  analytics: {
    gtmId: process.env.NEXT_PUBLIC_GTM_ID ?? 'GTM-KBNFGX8T',
    gaMeasurementId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? 'G-V5E1JG8HN7',
    googleSiteVerification:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ??
      '6TtNWdxnkOI3NkzGVA8vsvhiQjbwumaxrghfo-5jfco',
  },
} as const;
