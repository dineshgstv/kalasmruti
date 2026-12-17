'use client';

import type { Route } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import { siteConfig } from '@/config/site';

import styles from './SiteHeader.module.css';

export interface SiteHeaderProps {
  currentPath: string;
}

export function SiteHeader({ currentPath }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? currentPath === '/' : currentPath.startsWith(href);

  return (
    <header className={styles.header}>
      <div className={styles.desktopBar}>
        <div className={styles.inner}>
          <Link href="/" className={styles.logoCard} aria-label={siteConfig.name}>
            <Image
              src={siteConfig.logoUrl}
              alt={siteConfig.name}
              width={160}
              height={188}
              priority
              unoptimized
              className={styles.logoImg}
            />
          </Link>

          <nav className={styles.desktopNav} aria-label="Main navigation">
            {siteConfig.nav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href as Route}
                  className={
                    item.isCta
                      ? styles.ctaLink
                      : active
                        ? `${styles.navLink} ${styles.navLinkActive}`
                        : styles.navLink
                  }
                  aria-current={active ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className={styles.mobileBar}>
        <Link href="/" className={styles.mobileLogoLink} aria-label={siteConfig.name}>
          <Image
            src={siteConfig.mobileLogoUrl}
            alt={siteConfig.name}
            width={48}
            height={56}
            priority
            unoptimized
            className={styles.mobileLogoImg}
          />
        </Link>

        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={menuOpen}
          aria-controls="mobile-primary-nav"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            {menuOpen ? (
              <path
                d="M6 6L18 18M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M4 6H20M4 12H20M4 18H20"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </div>

      {menuOpen ? (
        <nav id="mobile-primary-nav" className={styles.mobileDrawer} aria-label="Mobile navigation">
          {siteConfig.nav.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href as Route}
                onClick={() => setMenuOpen(false)}
                className={
                  item.isCta
                    ? styles.mobileCtaLink
                    : active
                      ? `${styles.mobileLink} ${styles.mobileLinkActive}`
                      : styles.mobileLink
                }
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </header>
  );
}
