import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DramaReelsPlayer } from '@/features/reels/DramaReelsPlayer';
import type { DramaReelItem } from '@/lib/wp/types';

const SAMPLE_REELS: DramaReelItem[] = [
  {
    id: 1,
    slug: 'reel-1',
    title: 'First Drama Short',
    videoUrl: 'https://kalasmruti.com/wp-content/uploads/reel-1.mp4',
    likes: 10,
  },
  {
    id: 2,
    slug: 'reel-2',
    title: 'Second Drama Short',
    videoUrl: 'https://kalasmruti.com/wp-content/uploads/reel-2.mp4',
    likes: 5,
  },
];

describe('DramaReelsPlayer', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('starts unmuted when browser allows playback and pauses on unmount', async () => {
    const playSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockImplementation(() => Promise.resolve());
    const pauseSpy = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});

    const { container, unmount } = render(<DramaReelsPlayer reels={SAMPLE_REELS} />);
    const video = container.querySelector('video') as HTMLVideoElement;

    expect(video.muted).toBe(false);
    expect(screen.getByRole('button', { name: 'Mute video' })).toBeInTheDocument();
    expect(playSpy).toHaveBeenCalled();

    unmount();
    expect(pauseSpy).toHaveBeenCalled();
  });

  it('falls back to muted autoplay if browser blocks unmuted autoplay, and preserves unmute across reels', async () => {
    let attempt = 0;
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => {
      attempt += 1;
      if (attempt === 1) {
        return Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError'));
      }
      return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});

    const { container } = render(<DramaReelsPlayer reels={SAMPLE_REELS} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Unmute video' })).toBeInTheDocument();
    });

    const video1 = container.querySelector('video') as HTMLVideoElement;
    expect(video1.muted).toBe(true);

    // Unmute via native controls volumechange
    video1.muted = false;
    fireEvent(video1, new Event('volumechange'));
    expect(screen.getByRole('button', { name: 'Mute video' })).toBeInTheDocument();

    // Switch to next reel and verify unmuted state stays active
    fireEvent.click(screen.getByRole('button', { name: 'Next short' }));
    const video2 = container.querySelector('video') as HTMLVideoElement;
    expect(video2.muted).toBe(false);
    expect(screen.getByRole('button', { name: 'Mute video' })).toBeInTheDocument();
  });

  it('switches reels on vertical touch swipe for mobile viewports', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});

    const { container } = render(<DramaReelsPlayer reels={SAMPLE_REELS} />);
    const frame = container.querySelector('video')?.parentElement as HTMLElement;

    expect(screen.getByRole('heading', { name: 'First Drama Short' })).toBeInTheDocument();

    fireEvent.touchStart(frame, { touches: [{ clientY: 400 }] });
    fireEvent.touchEnd(frame, { changedTouches: [{ clientY: 280 }] });
    expect(screen.getByRole('heading', { name: 'Second Drama Short' })).toBeInTheDocument();

    fireEvent.touchStart(frame, { touches: [{ clientY: 280 }] });
    fireEvent.touchEnd(frame, { changedTouches: [{ clientY: 400 }] });
    expect(screen.getByRole('heading', { name: 'First Drama Short' })).toBeInTheDocument();
  });
});
