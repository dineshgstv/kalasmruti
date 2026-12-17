import type { Metadata } from 'next';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { LegalPageView } from '@/components/shared/LegalPageView';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getWpPageBySlug } from '@/lib/wp/queries';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getWpPageBySlug('privacy-policy');
  return buildPageMetadata({
    title: 'Privacy Policy',
    description: 'Privacy Policy for Kalasmruti by SSCC.',
    path: '/privacy-policy',
    yoast: page?.yoast_head_json,
  });
}

export default async function PrivacyPolicyPage() {
  const page = await getWpPageBySlug('privacy-policy');

  return (
    <div id="top">
      <SiteHeader currentPath="/privacy-policy" />
      <main style={{ padding: '0 16px' }}>
        <LegalPageView
          title="Privacy Policy"
          htmlContent={page?.content.rendered}
          fallbackSummary="Privacy Policy for Kalasmruti by SSCC (Shreyans Charitable Foundation, Ahmedabad, Gujarat, India)."
        />
      </main>
      <SiteFooter />
    </div>
  );
}
