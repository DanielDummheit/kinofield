import { hueFor, initialsFor } from '../lib/format';

const SIZES = {
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-14 w-14 text-base',
};

export function VoiceAvatar({ name, size = 'md' }: { name: string; size?: keyof typeof SIZES }) {
  const h = hueFor(name);
  return (
    <span
      className={`${SIZES[size]} inline-flex shrink-0 items-center justify-center rounded-full font-grotesk font-bold tracking-wide text-black/80 ring-1 ring-white/15`}
      style={{
        background: `linear-gradient(135deg, hsl(${h} 78% 66%), hsl(${(h + 42) % 360} 82% 46%))`,
      }}
      aria-hidden="true"
    >
      {initialsFor(name)}
    </span>
  );
}
