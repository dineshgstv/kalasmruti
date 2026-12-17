'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      style={{
        maxWidth: '640px',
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
          marginTop: 0,
        }}
      >
        Something went wrong
      </h1>
      <p>We could not load this page right now. Please try again.</p>
      <button
        type="button"
        onClick={reset}
        style={{
          padding: '10px 24px',
          borderRadius: 'var(--radius-sm)',
          border: 'none',
          backgroundColor: 'var(--color-brand-primary)',
          color: 'var(--color-text-inverse)',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Try again
      </button>
    </main>
  );
}
