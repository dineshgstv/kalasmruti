'use client';

import Image from 'next/image';
import { useState } from 'react';

import { LightboxModal } from '@/components/media/LightboxModal';
import type { GalleryPhoto } from '@/lib/wp/types';

import styles from './EventsCarousel.module.css';

export interface EventsCarouselProps {
  photos: GalleryPhoto[];
}

export function EventsCarousel({ photos }: EventsCarouselProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (photos.length === 0) return null;

  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  return (
    <div className={styles.wrap}>
      <div className={styles.grid}>
        {photos.slice(0, 10).map((photo, idx) => (
          <button
            key={`${photo.thumbUrl}-${idx}`}
            type="button"
            className={styles.card}
            onClick={() => setLightboxIndex(idx)}
            aria-label={`Open event photo ${idx + 1}`}
          >
            <Image
              src={photo.thumbUrl}
              alt={photo.alt}
              fill
              sizes="(max-width: 480px) 92vw, (max-width: 768px) 46vw, (max-width: 1024px) 30vw, 240px"
              className={styles.thumb}
            />
          </button>
        ))}
      </div>

      {activePhoto && lightboxIndex !== null ? (
        <LightboxModal
          src={activePhoto.src}
          alt={activePhoto.alt}
          onClose={() => setLightboxIndex(null)}
          onPrev={() => setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length)}
          onNext={() => setLightboxIndex((lightboxIndex + 1) % photos.length)}
        />
      ) : null}
    </div>
  );
}
