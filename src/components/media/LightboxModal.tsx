'use client';

import Image from 'next/image';
import { useEffect } from 'react';

import styles from './LightboxModal.module.css';

export interface LightboxModalProps {
  src: string;
  alt: string;
  caption?: string;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

export function LightboxModal({ src, alt, caption, onClose, onPrev, onNext }: LightboxModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft' && onPrev) onPrev();
      if (event.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, onPrev, onNext]);

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={caption || alt}
      onClick={onClose}
    >
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close lightbox"
          onClick={onClose}
        >
          ×
        </button>

        {onPrev ? (
          <button
            type="button"
            className={`${styles.navBtn} ${styles.prevBtn}`}
            aria-label="Previous image"
            onClick={onPrev}
          >
            ‹
          </button>
        ) : null}

        <div className={styles.mediaWrap}>
          <Image src={src} alt={alt} fill quality={90} sizes="90vw" className={styles.img} />
        </div>

        {onNext ? (
          <button
            type="button"
            className={`${styles.navBtn} ${styles.nextBtn}`}
            aria-label="Next image"
            onClick={onNext}
          >
            ›
          </button>
        ) : null}

        {caption ? <p className={styles.caption}>{caption}</p> : null}
      </div>
    </div>
  );
}
