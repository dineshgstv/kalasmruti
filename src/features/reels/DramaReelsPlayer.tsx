'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import { siteConfig } from '@/config/site';
import type { DramaReelItem } from '@/lib/wp/types';

import styles from './DramaReelsPlayer.module.css';

export interface DramaReelsPlayerProps {
  reels: DramaReelItem[];
}

export function DramaReelsPlayer({ reels }: DramaReelsPlayerProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [likedIds, setLikedIds] = useState<Record<number, boolean>>({});
  const [shareNote, setShareNote] = useState('');

  if (reels.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No drama shorts available right now.</p>
        <Link href="/" className={styles.backHome}>
          Return Home
        </Link>
      </div>
    );
  }

  const current = reels[activeIdx] ?? reels[0];
  if (!current) return null;

  const isLiked = Boolean(likedIds[current.id]);
  const displayLikes = current.likes + (isLiked ? 1 : 0);

  async function handleShare(reel: DramaReelItem) {
    const shareUrl = `${window.location.origin}/drama-shorts#${reel.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: reel.title, url: shareUrl });
        return;
      } catch {
        // Ignore user cancel
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareNote('Link copied!');
      setTimeout(() => setShareNote(''), 2000);
    } catch {
      setShareNote('');
    }
  }

  return (
    <div className={styles.stage}>
      <div className={styles.topControls}>
        <Link href="/" className={styles.backBtn} aria-label="Back to Home">
          ← Home
        </Link>
        <span className={styles.counter}>
          {activeIdx + 1} / {reels.length}
        </span>
      </div>

      <div className={styles.playerFrame}>
        <Image
          src={siteConfig.signupLogoUrl}
          alt=""
          width={48}
          height={56}
          unoptimized
          className={styles.watermark}
        />

        <video
          key={current.videoUrl}
          src={current.videoUrl}
          controls
          autoPlay
          muted={muted}
          playsInline
          preload="metadata"
          className={styles.video}
          onEnded={() => setActiveIdx((prev) => (prev + 1) % reels.length)}
        />

        <div className={styles.captionBar}>
          <h1 className={styles.reelTitle}>{current.title}</h1>
        </div>

        <div className={styles.actionRail}>
          <button
            type="button"
            className={isLiked ? `${styles.actionBtn} ${styles.likedBtn}` : styles.actionBtn}
            aria-label={isLiked ? 'Unlike short' : 'Like short'}
            onClick={() => setLikedIds((prev) => ({ ...prev, [current.id]: !prev[current.id] }))}
          >
            ♥<span className={styles.actionCount}>{displayLikes}</span>
          </button>

          <button
            type="button"
            className={styles.actionBtn}
            aria-label={muted ? 'Unmute video' : 'Mute video'}
            onClick={() => setMuted((m) => !m)}
          >
            {muted ? '🔇' : '🔊'}
          </button>

          <button
            type="button"
            className={styles.actionBtn}
            aria-label="Share short"
            onClick={() => handleShare(current)}
          >
            ↗
          </button>

          <button
            type="button"
            className={styles.actionBtn}
            aria-label="Previous short"
            onClick={() => setActiveIdx((prev) => (prev - 1 + reels.length) % reels.length)}
          >
            ↑
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            aria-label="Next short"
            onClick={() => setActiveIdx((prev) => (prev + 1) % reels.length)}
          >
            ↓
          </button>
        </div>

        {shareNote ? (
          <p role="status" className={styles.toast}>
            {shareNote}
          </p>
        ) : null}
      </div>
    </div>
  );
}
