import { useRef } from 'react';

export default function HoverVideo({
  src,
  poster,
  className = '',
  autoPlay = false,
  muted = true,
}: {
  src?: string | null;
  poster?: string | null;
  className?: string;
  autoPlay?: boolean;
  muted?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  return (
    <video
      ref={ref}
      src={src || undefined}
      poster={poster || undefined}
      muted={muted}
      loop
      playsInline
      preload="metadata"
      autoPlay={autoPlay}
      onMouseEnter={(e) => {
        const v = e.currentTarget;
        v.play().catch(() => {});
      }}
      onMouseLeave={(e) => {
        const v = e.currentTarget;
        v.pause();
      }}
      className={className}
    />
  );
}
