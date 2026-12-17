'use client';

import Image from 'next/image';
import { useState } from 'react';

import { LightboxModal } from '@/components/media/LightboxModal';
import type { EventPoster } from '@/lib/wp/types';

import styles from './UpcomingEventPoster.module.css';

export interface UpcomingEventPosterProps {
  poster: EventPoster;
}

export function UpcomingEventPoster({ poster }: UpcomingEventPosterProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={styles.posterBtn}
        onClick={() => setOpen(true)}
        aria-label={`View full size poster: ${poster.alt}`}
      >
        <Image
          src={poster.src}
          alt={poster.alt}
          width={poster.width}
          height={poster.height}
          quality={90}
          sizes="(max-width: 768px) 94vw, 740px"
          className={styles.posterImg}
        />
        <span className={styles.hoverBadge}>Click to enlarge</span>
      </button>

      {open ? (
        <LightboxModal
          src={poster.src}
          alt={poster.alt}
          caption="Upcoming Event — Kalasmruti by SSCC"
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}
