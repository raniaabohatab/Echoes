export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-semibold lowercase tracking-[-0.03em] text-fg ${className}`}>
      echoes
      <span className="text-amber" style={{ textShadow: "0 0 10px rgba(213,174,120,0.8)" }}>
        .
      </span>
    </span>
  );
}
