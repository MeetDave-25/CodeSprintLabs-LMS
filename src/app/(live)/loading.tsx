export default function Loading() {
  return (
    <div className="grid flex-1 place-items-center p-10">
      <p className="font-mono text-xs tracking-[0.16em] text-muted uppercase">
        <span className="mr-2 inline-block size-1.5 animate-pulse rounded-full bg-[#65a30d] align-middle" />Loading
      </p>
    </div>
  );
}
