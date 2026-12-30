import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

export default function PromoBar() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div
      className="relative z-50 overflow-hidden text-white"
      style={{ background: 'linear-gradient(100deg,#ff2d7a 0%,#d81b60 48%,#a8134a 100%)' }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{ background: 'repeating-linear-gradient(115deg, rgba(255,255,255,.4) 0 2px, transparent 2px 26px)' }}
      />
      <div className="relative mx-auto flex h-10 max-w-[1400px] items-center justify-center gap-3 px-8 text-[12.5px] sm:text-[13px]">
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide">
          <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse-soft" />
          Free forever
        </span>
        <p className="truncate">
          <b className="font-extrabold tracking-wide">NO SUBSCRIPTION</b>
          <span className="hidden md:inline"> — every model, every camera move, every render is free</span>
        </p>
        <Link
          to="/studio"
          className="hidden sm:inline-flex shrink-0 items-center rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[#1a0310] transition-colors hover:bg-lime"
        >
          Start creating
        </Link>
        <button
          onClick={() => setOpen(false)}
          aria-label="Close promotion"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/80 hover:bg-white/15 hover:text-white"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
