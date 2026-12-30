import { Link } from 'react-router-dom';

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <rect width="40" height="40" rx="11" fill="#d8ff3c" />
      <path d="M11 9h6v8.6L25 9h7.2L22.6 20.2 32.6 31h-7.4l-8.2-8.8V31h-6z" fill="#0a0a0c" />
    </svg>
  );
}

export default function Logo({ to = '/', withText = true }: { to?: string; withText?: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 shrink-0" aria-label="Kinofield home">
      <LogoMark />
      {withText && <span className="font-grotesk text-[19px] font-bold tracking-tight text-white">kinofield</span>}
    </Link>
  );
}
