'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

import type { HeroSlide } from '@/lib/wp/types';

import styles from './HeroSlider.module.css';

export interface HeroSliderProps {
  slides: HeroSlide[];
}

export function HeroSlider({ slides }: HeroSliderProps) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  useEffect(() => {
    if (count <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 5500);
    return () => clearInterval(timer);
  }, [count]);

  if (count === 0) return null;
  const active = slides[index] ?? slides[0];
  if (!active) return null;

  return (
    <section className={styles.slider} aria-label="Featured cultural highlights">
      <div className={styles.viewport}>
        <Image
          src={active.src}
          alt={active.alt}
          fill
          priority={index === 0}
          quality={90}
          sizes="100vw"
          className={styles.slideImg}
        />

        {count > 1 ? (
          <>
            <button
              type="button"
              className={`${styles.arrow} ${styles.prev}`}
              aria-label="Previous slide"
              onClick={() => setIndex((prev) => (prev - 1 + count) % count)}
            >
              ‹
            </button>
            <button
              type="button"
              className={`${styles.arrow} ${styles.next}`}
              aria-label="Next slide"
              onClick={() => setIndex((prev) => (prev + 1) % count)}
            >
              ›
            </button>

            <div className={styles.dots} role="tablist" aria-label="Choose a slide">
              {slides.map((slide, idx) => (
                <button
                  key={slide.src}
                  type="button"
                  role="tab"
                  aria-selected={idx === index}
                  aria-label={`Slide ${idx + 1}`}
                  className={idx === index ? `${styles.dot} ${styles.dotActive}` : styles.dot}
                  onClick={() => setIndex(idx)}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
