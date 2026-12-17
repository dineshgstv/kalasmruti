import type { Metadata } from 'next';

import { DramaReelsPlayer } from '@/features/reels/DramaReelsPlayer';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getDramaShortsData } from '@/lib/wp/queries';

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getDramaShortsData();
  return buildPageMetadata({
    title: 'Drama Shorts',
    description:
      'Watch short cultural performances, drama highlights, and audience reviews from Kalasmruti by SSCC.',
    path: '/drama-shorts',
    yoast: page?.yoast_head_json,
  });
}

export default async function DramaShortsPage() {
  const { reels } = await getDramaShortsData();
  return <DramaReelsPlayer reels={reels} />;
}
