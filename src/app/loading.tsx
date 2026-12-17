export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      style={{
        maxWidth: '1320px',
        margin: '48px auto',
        padding: '0 20px',
      }}
    >
      <div
        style={{
          height: '380px',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--color-bg-warm)',
        }}
      />
    </div>
  );
}
