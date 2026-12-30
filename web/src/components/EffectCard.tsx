import type { EffectDef } from '../lib/types';
import HoverVideo from './HoverVideo';

export default function EffectCard({ effect, onUse }: { effect: EffectDef; onUse: () => void }) {
  return (
    <button
      onClick={onUse}
      className="group relative block w-full overflow-hidden rounded-2xl border border-line bg-panel text-left transition-transform duration-300 hover:-translate-y-0.5"
      aria-label={`Use effect ${effect.name}`}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0d0e12]">
        {effect.hasPreview && effect.preview ? (
          <HoverVideo
            src={effect.preview}
            poster={effect.poster}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 30% 20%, #3a2f6e, transparent 62%), radial-gradient(circle at 75% 85%, #1d5f6e, transparent 55%), #0d0e12',
            }}
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10" />
        <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/85 backdrop-blur">
          {effect.category}
        </span>
        <div className="absolute inset-x-3 bottom-3">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-lime">{effect.likes} recreates</div>
          <div className="display text-[22px] leading-none text-white">{effect.name}</div>
          <div className="mt-1.5 line-clamp-1 text-[11.5px] text-white/55">{effect.prompt}</div>
        </div>
      </div>
    </button>
  );
}
