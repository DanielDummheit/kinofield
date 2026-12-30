import {
  Cpu, Download, Image as ImageIcon, Loader2, Maximize2, RotateCcw, Sparkles, Trash2, TriangleAlert,
} from 'lucide-react';
import type { Generation, Meta } from '../lib/types';
import { downloadName, engineLabel, isActive } from '../lib/api';

export default function GenerationCard({
  gen,
  meta,
  onOpen,
  onDelete,
  onReuse,
}: {
  gen: Generation;
  meta: Meta | null;
  onOpen: (g: Generation) => void;
  onDelete: (g: Generation) => void;
  onReuse: (g: Generation) => void;
}) {
  const modelName = meta?.models.find((m) => m.id === gen.model)?.name || gen.model;
  const camName = meta?.cameras.find((c) => c.id === (gen.cameraUsed || gen.camera))?.name || gen.camera;
  const filmName = meta?.films.find((f) => f.id === (gen.filmUsed || gen.film))?.name || gen.film;
  const eng = engineLabel(gen);
  const media = gen.mode === 'image' ? gen.imageUrl : gen.videoUrl;
  const active = isActive(gen);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-panel animate-fadeup">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0a0b0e]">
        {gen.status === 'done' && gen.mode === 'video' && gen.videoUrl && (
          <video
            src={gen.videoUrl}
            poster={gen.posterUrl}
            muted
            loop
            playsInline
            preload="metadata"
            className="h-full w-full cursor-pointer object-cover"
            onClick={() => onOpen(gen)}
            onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
            onMouseLeave={(e) => {
              const v = e.currentTarget;
              v.pause();
              v.currentTime = 0;
            }}
          />
        )}
        {gen.status === 'done' && gen.mode === 'image' && gen.imageUrl && (
          <img
            src={gen.imageUrl}
            alt={gen.prompt}
            className="h-full w-full cursor-pointer object-cover"
            onClick={() => onOpen(gen)}
          />
        )}

        {active && (
          <div className="shimmer absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <Loader2 size={26} className="animate-spin text-lime" />
            <div>
              <div className="text-[14px] font-semibold text-white">{gen.stage}…</div>
              <div className="mt-0.5 text-[12px] text-mut">{Math.max(0, Math.min(100, gen.progress || 0))}%</div>
            </div>
            <div className="h-1.5 w-44 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-lime transition-all duration-500"
                style={{ width: `${Math.max(4, gen.progress || 0)}%` }}
              />
            </div>
            <div className="line-clamp-2 max-w-[300px] text-[11.5px] text-white/50">{gen.prompt}</div>
          </div>
        )}

        {gen.status === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
            <TriangleAlert size={22} className="text-red-400" />
            <div className="text-[13px] font-semibold text-white">Render failed</div>
            <div className="line-clamp-3 max-w-[300px] text-[11.5px] leading-snug text-mut">
              {gen.error || 'Something went wrong.'}
            </div>
          </div>
        )}

        {gen.status === 'done' && (
          <>
            <span
              className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide backdrop-blur ${
                eng.tone === 'ai'
                  ? 'bg-lime text-black'
                  : eng.tone === 'ref'
                    ? 'bg-sky-400/90 text-black'
                    : 'bg-black/60 text-white'
              }`}
            >
              {eng.tone === 'ai' ? <Sparkles size={10} /> : eng.tone === 'ref' ? <ImageIcon size={10} /> : <Cpu size={10} />}
              {eng.label}
            </span>
            <span className="absolute right-2.5 top-2.5 rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white/85 backdrop-blur">
              {gen.mode === 'image' ? 'Still' : `${gen.duration}s`} · {gen.aspect}
            </span>
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <p className="line-clamp-2 text-[13px] font-medium leading-snug text-white/90" title={gen.prompt}>
          {gen.prompt}
        </p>
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-mut2">
          <span className="font-semibold text-mut">{modelName}</span>
          {gen.mode === 'video' && (
            <>
              <span>·</span>
              <span>{camName}</span>
              <span>·</span>
              <span>{filmName}</span>
            </>
          )}
          <span>·</span>
          <span>{gen.resolution}</span>
        </div>

        <div className="mt-auto flex items-center gap-1.5 pt-1.5">
          {gen.status === 'done' && media && (
            <a
              href={media}
              download={downloadName(gen)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-lime hover:text-black"
            >
              <Download size={13} /> Download
            </a>
          )}
          {(gen.status === 'done' || gen.status === 'error') && (
            <button
              onClick={() => onReuse(gen)}
              title="Load these settings"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[12px] font-semibold text-white/85 transition-colors hover:bg-white/15 hover:text-white"
            >
              <RotateCcw size={13} /> Reuse
            </button>
          )}
          {gen.status === 'done' && (
            <button
              onClick={() => onOpen(gen)}
              title="Open"
              aria-label="Open"
              className="rounded-lg bg-white/[0.06] p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            >
              <Maximize2 size={14} />
            </button>
          )}
          {!active && (
            <button
              onClick={() => onDelete(gen)}
              title="Delete"
              aria-label="Delete"
              className="rounded-lg bg-white/[0.06] p-1.5 text-white/60 transition-colors hover:bg-red-500/20 hover:text-red-300"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
