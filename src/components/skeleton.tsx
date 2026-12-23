export function PageSkeleton() {
  return (
    <div className="container-x animate-pulse py-10" aria-busy="true" aria-label="Loading">
      <div className="h-3 w-24 rounded bg-line" />
      <div className="mt-3 h-8 w-72 rounded bg-line" />
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-[var(--radius-card)] bg-line/70" />)}
      </div>
      <div className="mt-6 h-64 rounded-[var(--radius-card)] bg-line/50" />
    </div>
  );
}
