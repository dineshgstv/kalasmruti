'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { siteConfig } from '@/config/site';
import type { DramaReelItem } from '@/lib/wp/types';

import styles from './DramaReelsPlayer.module.css';

export interface DramaReelsPlayerProps {
  reels: DramaReelItem[];
}

export function DramaReelsPlayer({ reels }: DramaReelsPlayerProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [likedIds, setLikedIds] = useState<Record<number, boolean>>({});
  const [shareNote, setShareNote] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mutedRef = useRef(muted);
  const touchStartYRef = useRef<number | null>(null);

  const current = reels[activeIdx] ?? reels[0];
  const activeVideoUrl = current?.videoUrl ?? '';

  useEffect(() => {
    mutedRef.current = muted;
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeVideoUrl) return;

    let cancelled = false;
    video.muted = mutedRef.current;

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (cancelled) return;
        if (!video.muted) {
          video.muted = true;
          mutedRef.current = true;
          setMuted(true);
          const fallbackPromise = video.play();
          if (fallbackPromise && typeof fallbackPromise.catch === 'function') {
            fallbackPromise.catch(() => {});
          }
        }
      });
    }

    return () => {
      cancelled = true;
      video.pause();
    };
  }, [activeVideoUrl]);

  if (reels.length === 0 || !current) {
    return (
      <div className={styles.empty}>
        <p>No drama shorts available right now.</p>
        <Link href="/" className={styles.backHome}>
          Return Home
        </Link>
      </div>
    );
  }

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

  function handleToggleMute() {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (videoRef.current) {
        videoRef.current.muted = next;
      }
      return next;
    });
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

      <div
        className={styles.playerFrame}
        onTouchStart={(e) => {
          touchStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(e) => {
          const startY = touchStartYRef.current;
          touchStartYRef.current = null;
          const endY = e.changedTouches[0]?.clientY;
          if (startY === null || endY === undefined) return;
          const deltaY = startY - endY;
          if (deltaY > 48) {
            setActiveIdx((prev) => (prev + 1) % reels.length);
          } else if (deltaY < -48) {
            setActiveIdx((prev) => (prev - 1 + reels.length) % reels.length);
          }
        }}
      >
        <Image
          src={siteConfig.signupLogoUrl}
          alt=""
          width={48}
          height={56}
          unoptimized
          className={styles.watermark}
        />

        <video
          ref={videoRef}
          key={current.videoUrl}
          src={current.videoUrl}
          controls
          autoPlay
          muted={muted}
          playsInline
          preload="metadata"
          className={styles.video}
          onVolumeChange={(e) => {
            const videoMuted = e.currentTarget.muted || e.currentTarget.volume === 0;
            if (videoMuted !== mutedRef.current) {
              mutedRef.current = videoMuted;
              setMuted(videoMuted);
            }
          }}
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
            onClick={handleToggleMute}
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
