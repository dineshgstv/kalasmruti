'use client';

import Image from 'next/image';
import { useState } from 'react';

import { LightboxModal } from '@/components/media/LightboxModal';
import type { MediaClip } from '@/lib/wp/types';

import styles from './MediaCoverageGrid.module.css';

export interface MediaCoverageGridProps {
  clips: MediaClip[];
}

export function MediaCoverageGrid({ clips }: MediaCoverageGridProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (clips.length === 0) {
    return <p className={styles.empty}>Press coverage items will appear here.</p>;
  }

  const active = activeIdx !== null ? clips[activeIdx] : null;

  return (
    <div>
      <div className={styles.grid}>
        {clips.map((clip, idx) => (
          <article key={`${clip.src}-${idx}`} className={styles.card}>
            <button
              type="button"
              className={styles.imgBtn}
              onClick={() => setActiveIdx(idx)}
              aria-label={`View press clipping: ${clip.title}`}
            >
              <Image
                src={clip.src}
                alt={clip.title}
                fill
                sizes="(max-width: 768px) 92vw, 320px"
                className={styles.img}
              />
            </button>
            <h2 className={styles.title}>{clip.title}</h2>
          </article>
        ))}
      </div>

      {active && activeIdx !== null ? (
        <LightboxModal
          src={active.src}
          alt={active.title}
          caption={active.title}
          onClose={() => setActiveIdx(null)}
          onPrev={() => setActiveIdx((activeIdx - 1 + clips.length) % clips.length)}
          onNext={() => setActiveIdx((activeIdx + 1) % clips.length)}
        />
      ) : null}
    </div>
  );
}
