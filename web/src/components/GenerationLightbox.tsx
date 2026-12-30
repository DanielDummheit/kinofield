import { Download, RotateCcw, Trash2 } from 'lucide-react';
import Modal from './Modal';
import type { Generation, Meta } from '../lib/types';
import { downloadName, engineLabel } from '../lib/api';

export default function GenerationLightbox({
  gen,
  meta,
  onClose,
  onReuse,
  onDelete,
}: {
  gen: Generation;
  meta: Meta | null;
  onClose: () => void;
  onReuse: (g: Generation) => void;
  onDelete: (g: Generation) => void;
}) {
  const eng = engineLabel(gen);
  const name = (list: { id: string; name: string }[] | undefined, id?: string) =>
    list?.find((x) => x.id === id)?.name || id || '—';
  const media = gen.mode === 'image' ? gen.imageUrl : gen.videoUrl;

  return (
    <Modal open onClose={onClose} wide>
      <div className="bg-black">
        {gen.mode === 'video' && gen.videoUrl ? (
          <video
            key={gen.id}
            src={gen.videoUrl}
            poster={gen.posterUrl}
            controls
            autoPlay
            loop
            playsInline
            className="max-h-[62vh] w-full bg-black object-contain"
          />
        ) : gen.imageUrl ? (
          <img src={gen.imageUrl} alt={gen.prompt} className="max-h-[62vh] w-full bg-black object-contain" />
        ) : null}
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide ${
              eng.tone === 'ai' ? 'bg-lime text-black' : eng.tone === 'ref' ? 'bg-sky-400 text-black' : 'bg-white/10 text-white'
            }`}
          >
            {eng.label}
          </span>
          <span className="rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-mut">
            {name(meta?.models, gen.model)}
          </span>
          <span className="rounded-full border border-line px-2.5 py-1 text-[11px] text-mut">
            {gen.resolution} · {gen.aspect}
            {gen.mode === 'video' ? ` · ${gen.duration}s` : ''}
          </span>
          <span className="rounded-full border border-line px-2.5 py-1 text-[11px] text-mut">Seed {gen.seed}</span>
        </div>

        <p className="mt-3.5 text-[15px] leading-relaxed text-white">{gen.prompt}</p>

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-mut">
          {gen.mode === 'video' && (
            <span>
              Camera: <b className="font-semibold text-white/85">{name(meta?.cameras, gen.cameraUsed || gen.camera)}</b>
            </span>
          )}
          <span>
            Film: <b className="font-semibold text-white/85">{name(meta?.films, gen.filmUsed || gen.film)}</b>
          </span>
          <span>
            Palette: <b className="font-semibold text-white/85">{name(meta?.palettes, gen.palette)}</b>
          </span>
          <span>
            Lighting: <b className="font-semibold text-white/85">{name(meta?.lighting, gen.lighting)}</b>
          </span>
          {gen.width && (
            <span>
              Output: <b className="font-semibold text-white/85">{gen.width}×{gen.height}</b>
            </span>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {media && (
            <a href={media} download={downloadName(gen)} className="btn-lime px-4 py-2.5 text-[13px]">
              <Download size={15} /> Download {gen.mode === 'image' ? 'image' : 'clip'}
            </a>
          )}
          <button
            onClick={() => {
              onReuse(gen);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line2 bg-panel2 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:border-white/30"
          >
            <RotateCcw size={14} /> Load settings
          </button>
          <button
            onClick={() => onDelete(gen)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line2 bg-panel2 px-4 py-2.5 text-[13px] font-semibold text-white/70 transition-colors hover:border-red-400/40 hover:text-red-300"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>
    </Modal>
  );
}
