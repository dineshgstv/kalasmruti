import type { Metadata } from 'next';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { LegalPageView } from '@/components/shared/LegalPageView';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getWpPageBySlug } from '@/lib/wp/queries';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getWpPageBySlug('terms-conditions');
  return buildPageMetadata({
    title: 'Terms & Conditions',
    description: 'Terms and Conditions for Kalasmruti by SSCC.',
    path: '/terms-conditions',
    yoast: page?.yoast_head_json,
  });
}

export default async function TermsConditionsPage() {
  const page = await getWpPageBySlug('terms-conditions');

  return (
    <div id="top">
      <SiteHeader currentPath="/terms-conditions" />
      <main style={{ padding: '0 16px' }}>
        <LegalPageView
          title="Terms & Conditions"
          htmlContent={page?.content.rendered}
          fallbackSummary="Terms and Conditions for Kalasmruti by SSCC (Shreyans Charitable Foundation, Ahmedabad, Gujarat, India)."
        />
      </main>
      <SiteFooter />
    </div>
  );
}
