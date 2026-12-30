export function LogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#15170f" stroke="#2c3320" />
      <g stroke="#d8ff3c" strokeWidth="3.2" strokeLinecap="round">
        <line x1="10" y1="20" x2="10" y2="20" />
        <line x1="15.5" y1="15" x2="15.5" y2="25" />
        <line x1="21" y1="10.5" x2="21" y2="29.5" />
        <line x1="26.5" y1="14" x2="26.5" y2="26" />
        <line x1="31" y1="18" x2="31" y2="22" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark className="h-8 w-8" />
      <span className="font-display text-[22px] font-extrabold tracking-tight text-white">
        Kino<span className="text-lime">voice</span>
      </span>
    </div>
  );
}
