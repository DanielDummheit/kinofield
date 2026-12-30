import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clapperboard, Image as ImageIcon, Sparkles, Video as VideoIcon } from 'lucide-react';
import PromoBar from '../components/PromoBar';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import GenerationCard from '../components/GenerationCard';
import GenerationLightbox from '../components/GenerationLightbox';
import { deleteGeneration, fetchGenerations, fetchMeta, isActive, storeReuse } from '../lib/api';
import { useTitle } from '../lib/useTitle';
import type { Generation, Meta } from '../lib/types';

type Filter = 'all' | 'video' | 'image';

export default function Generations() {
  useTitle('My generations — Kinofield');
  const [meta, setMeta] = useState<Meta | null>(null);
  const [gens, setGens] = useState<Generation[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    try {
      const r = await fetchGenerations(200);
      setGens(r.generations);
      setError(null);
    } catch {
      setError('Could not load your generations from this browser.');
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchMeta().then(setMeta).catch(() => {});
    refresh();
  }, [refresh]);

  const hasActive = useMemo(() => gens.some(isActive), [gens]);
  useEffect(() => {
    if (!hasActive) return;
    const t = window.setInterval(refresh, 1000);
    return () => window.clearInterval(t);
  }, [hasActive, refresh]);

  const shown = gens.filter((g) => (filter === 'all' ? true : g.mode === filter));
  const counts = {
    all: gens.length,
    video: gens.filter((g) => g.mode === 'video').length,
    image: gens.filter((g) => g.mode === 'image').length,
  };

  const handleDelete = async (g: Generation) => {
    try {
      await deleteGeneration(g.id);
      setGens((prev) => prev.filter((x) => x.id !== g.id));
      if (lightboxId === g.id) setLightboxId(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not delete this render.');
    }
  };

  const handleReuse = (g: Generation) => {
    storeReuse(g);
    navigate('/studio');
  };

  const lightboxGen = gens.find((g) => g.id === lightboxId) || null;

  return (
    <div className="min-h-screen bg-ink text-white">
      <PromoBar />
      <Nav />

      <main className="mx-auto max-w-[1240px] px-5 pb-10 pt-12">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">Your gallery</div>
            <h1 className="display mt-2 text-[38px] sm:text-[58px]">MY GENERATIONS</h1>
            <p className="mt-3 max-w-[560px] text-[14px] leading-relaxed text-mut">
              Every clip and still you render lives here — free to download, free to reuse, free to delete. No account
              needed.
            </p>
          </div>
          <Link to="/studio" className="btn-lime shrink-0 px-5 py-3.5 text-[14px]">
            <Sparkles size={16} /> New render
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All', icon: Clapperboard, n: counts.all },
              { id: 'video', label: 'Videos', icon: VideoIcon, n: counts.video },
              { id: 'image', label: 'Images', icon: ImageIcon, n: counts.image },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                filter === t.id
                  ? 'border-lime bg-lime text-black'
                  : 'border-line bg-panel text-white/65 hover:border-white/25 hover:text-white'
              }`}
            >
              <t.icon size={13} /> {t.label}
              <span className={filter === t.id ? 'text-black/60' : 'text-mut2'}>{t.n}</span>
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200">
            {error}
          </div>
        )}

        {!loaded ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="shimmer aspect-[4/3] rounded-2xl border border-line bg-panel" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-dashed border-line2 bg-panel/50 px-6 py-20 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime/10 text-lime">
              <Sparkles size={22} />
            </div>
            <h2 className="mt-4 text-[18px] font-semibold text-white">
              {gens.length === 0 ? 'Nothing rendered yet' : `No ${filter === 'image' ? 'images' : 'videos'} yet`}
            </h2>
            <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-mut">
              Open the studio, describe a scene and press Generate. The first clip shows up here when the render finishes.
            </p>
            <Link to="/studio" className="btn-lime mt-5 px-5 py-3 text-[13.5px]">
              Open the studio <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((g) => (
              <GenerationCard
                key={g.id}
                gen={g}
                meta={meta}
                onOpen={(x) => setLightboxId(x.id)}
                onDelete={handleDelete}
                onReuse={handleReuse}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />

      {lightboxGen && (
        <GenerationLightbox
          gen={lightboxGen}
          meta={meta}
          onClose={() => setLightboxId(null)}
          onReuse={handleReuse}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
