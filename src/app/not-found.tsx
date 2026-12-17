import Link from 'next/link';

import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export default function NotFound() {
  return (
    <>
      <SiteHeader currentPath="/" />
      <main
        style={{
          maxWidth: '720px',
          margin: '80px auto',
          padding: '40px 24px',
          textAlign: 'center',
          backgroundColor: 'var(--color-bg-surface)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            color: 'var(--color-brand-primary)',
            fontSize: '42px',
            marginTop: 0,
          }}
        >
          Page Not Found
        </h1>
        <p style={{ marginBottom: '24px' }}>
          The page you are looking for might have been moved or does not exist.
        </p>
        <Link
          href="/"
          style={{
            display: 'inline-block',
            padding: '10px 26px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-brand-primary)',
            color: 'var(--color-text-inverse)',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          Return Home
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
