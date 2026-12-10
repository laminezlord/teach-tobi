// Tobi: a rounded violet face. His eyes look up while he thinks and his smile grows when he learns.

export type Mood = "curious" | "thinking" | "happy";

export function Tobi({ mood = "curious", className = "size-11" }: { mood?: Mood; className?: string }) {
  const pupilY = mood === "thinking" ? 27 : 30;
  const pupilX = mood === "thinking" ? 2 : 0;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="4" y="8" width="56" height="52" rx="18" fill="#5b3fd9" />
      <rect x="28" y="2" width="8" height="10" rx="4" fill="#7b61ff" />
      <circle cx="23" cy="32" r="8" fill="#fff" />
      <circle cx="41" cy="32" r="8" fill="#fff" />
      <circle cx={25 + pupilX} cy={pupilY} r="3.5" fill="#1b1f3b" />
      <circle cx={43 + pupilX} cy={pupilY} r="3.5" fill="#1b1f3b" />
      {mood === "happy" ? (
        <path d="M24 45c4 5 12 5 16 0" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      ) : mood === "thinking" ? (
        <path d="M28 48h8" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M27 47c3 2 7 2 10 0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
}
