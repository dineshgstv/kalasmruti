export interface WpRenderedField {
  rendered: string;
}

export interface WpYoastHeadJson {
  title?: string;
  description?: string;
  canonical?: string;
  og_title?: string;
  og_description?: string;
  og_type?: string;
  og_url?: string;
  og_image?: Array<{ url: string; width?: number; height?: number }>;
  twitter_card?: string;
  schema?: Record<string, unknown>;
}

export interface WpPage {
  id: number;
  slug: string;
  date: string;
  modified: string;
  link: string;
  title: WpRenderedField;
  content: WpRenderedField;
  excerpt?: WpRenderedField;
  yoast_head_json?: WpYoastHeadJson;
}

export interface WpReel {
  id: number;
  slug: string;
  date: string;
  modified: string;
  link: string;
  title: WpRenderedField;
  content: WpRenderedField;
  yoast_head_json?: WpYoastHeadJson;
}

export interface HeroSlide {
  src: string;
  alt: string;
}

export interface EventPoster {
  src: string;
  alt: string;
  link?: string;
  width: number;
  height: number;
}

export interface GalleryAlbum {
  id: string;
  title: string;
  coverUrl: string;
  photoCountLabel: string;
  href: string;
}

export interface GalleryPhoto {
  src: string;
  thumbUrl: string;
  alt: string;
  caption?: string;
}

export interface MediaClip {
  src: string;
  title: string;
  subtitle?: string;
}

export interface DramaReelItem {
  id: number;
  slug: string;
  title: string;
  videoUrl: string;
  likes: number;
}

export interface HomePageData {
  heroSlides: HeroSlide[];
  upcomingPoster: EventPoster | null;
  eventPhotos: GalleryPhoto[];
  yoast?: WpYoastHeadJson;
}

export type GravityFormFieldType = 'text' | 'email' | 'tel' | 'textarea' | 'honeypot';

export interface GravityFormField {
  fieldId: string;
  inputName: string;
  label: string;
  placeholder: string;
  type: GravityFormFieldType;
  required: boolean;
  width: 'half' | 'full';
  instruction?: string;
}

export interface GravityFormSchema {
  formId: string;
  submitLabel: string;
  hiddenFields: Record<string, string>;
  fields: GravityFormField[];
}

export interface GravityFormSubmissionResult {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface ContactSocialLink {
  label: string;
  href: string;
}

export interface ContactPageContent {
  bannerImageUrl?: string;
  heroSubtitle?: string;
  organization?: string;
  addressLines?: string[];
  phone?: string;
  email?: string;
  socialLinks?: ContactSocialLink[];
  mapEmbedUrl?: string;
  formHeading?: string;
  formLead?: string;
}
