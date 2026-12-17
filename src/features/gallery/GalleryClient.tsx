'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import { LightboxModal } from '@/components/media/LightboxModal';
import type { GalleryAlbum, GalleryPhoto } from '@/lib/wp/types';

import styles from './GalleryClient.module.css';

export interface GalleryClientProps {
  albums: GalleryAlbum[];
  albumPhotos: GalleryPhoto[];
  activeAlbum: GalleryAlbum | null;
}

export function GalleryClient({ albums, albumPhotos, activeAlbum }: GalleryClientProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  if (activeAlbum) {
    const activePhoto = lightboxIdx !== null ? albumPhotos[lightboxIdx] : null;
    return (
      <div>
        <div className={styles.albumHeader}>
          <Link href="/gallery" className={styles.backLink}>
            ← Back to All Albums
          </Link>
          <h2 className={styles.albumHeading}>{activeAlbum.title}</h2>
        </div>

        {albumPhotos.length === 0 ? (
          <p className={styles.empty}>No photos found in this album.</p>
        ) : (
          <div className={styles.photoGrid}>
            {albumPhotos.map((photo, idx) => (
              <button
                key={`${photo.src}-${idx}`}
                type="button"
                className={styles.photoCard}
                onClick={() => setLightboxIdx(idx)}
                aria-label={`Open photo ${idx + 1} in ${activeAlbum.title}`}
              >
                <Image
                  src={photo.thumbUrl}
                  alt={photo.alt || activeAlbum.title}
                  fill
                  sizes="(max-width: 768px) 46vw, 380px"
                  className={styles.photoImg}
                />
              </button>
            ))}
          </div>
        )}

        {activePhoto && lightboxIdx !== null ? (
          <LightboxModal
            src={activePhoto.src}
            alt={activePhoto.alt}
            caption={activeAlbum.title}
            onClose={() => setLightboxIdx(null)}
            onPrev={() =>
              setLightboxIdx((lightboxIdx - 1 + albumPhotos.length) % albumPhotos.length)
            }
            onNext={() => setLightboxIdx((lightboxIdx + 1) % albumPhotos.length)}
          />
        ) : null}
      </div>
    );
  }

  if (albums.length === 0) {
    return <p className={styles.empty}>Albums will appear here once published.</p>;
  }

  return (
    <div className={styles.albumGrid}>
      {albums.map((album) => (
        <Link key={album.id} href={`/gallery?album=${album.id}`} className={styles.albumCard}>
          <div className={styles.coverWrap}>
            <Image
              src={album.coverUrl}
              alt={album.title}
              fill
              sizes="(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 380px"
              className={styles.coverImg}
            />
          </div>
          <div className={styles.albumMeta}>
            <h2 className={styles.albumTitle}>{album.title}</h2>
            {album.photoCountLabel ? (
              <p className={styles.albumCount}>{album.photoCountLabel}</p>
            ) : null}
          </div>
        </Link>
      ))}
    </div>
  );
}
