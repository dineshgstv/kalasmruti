import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SiteFooter } from '@/components/layout/SiteFooter';

describe('SiteFooter floating BackToTopButton', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    Object.defineProperty(window, 'scrollY', { writable: true, value: 0 });
  });

  it('stays hidden at top of page and appears after scrolling down', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(() => ({ matches: false })),
    });
    Object.defineProperty(window, 'scrollY', { writable: true, value: 0 });

    render(<SiteFooter />);
    expect(screen.queryByRole('button', { name: 'Back to top' })).not.toBeInTheDocument();

    Object.defineProperty(window, 'scrollY', { writable: true, value: 320 });
    fireEvent.scroll(window);

    const btn = screen.getByRole('button', { name: 'Back to top' });
    expect(btn.querySelector('svg')).not.toBeNull();

    fireEvent.click(btn);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
});
