export default function Loading() {
  return (
    <div className="app-page animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-3 w-24 rounded bg-line" />
      <div className="mt-3 h-8 w-64 rounded bg-line" />
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <div className="h-44 rounded-[24px] bg-line/70" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-16 rounded-[var(--radius-card)] bg-line/60" />)}</div>
          {[0, 1].map((i) => <div key={i} className="h-28 rounded-[var(--radius-card)] bg-line/50" />)}
        </div>
        <div className="hidden space-y-4 xl:block">{[0, 1].map((i) => <div key={i} className="h-48 rounded-[var(--radius-card)] bg-line/50" />)}</div>
      </div>
    </div>
  );
}
