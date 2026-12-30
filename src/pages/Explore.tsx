import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, Heart, Search, X } from 'lucide-react';
import PromoBar from '../components/PromoBar';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import HoverVideo from '../components/HoverVideo';
import EffectCard from '../components/EffectCard';
import Modal from '../components/Modal';
import { aspectStyle, fetchMeta } from '../lib/api';
import { useTitle } from '../lib/useTitle';
import type { CommunityItem, Meta } from '../lib/types';

const POPULAR_IDS = new Set([
  'crash-in', 'neon-rain', 'bullet-time', 'anime-dawn', 'golden-portrait', 'cyber-samurai', 'lunar-orbit', 'vhs-summer',
]);

export default function Explore() {
  useTitle('Effects & presets — Kinofield');
  const [meta, setMeta] = useState<Meta | null>(null);
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [lightbox, setLightbox] = useState<CommunityItem | null>(null);
  const nav = useNavigate();
  const { hash } = useLocation();

  useEffect(() => {
    fetchMeta().then(setMeta).catch(() => {});
  }, []);

  useEffect(() => {
    if (hash === '#community' && meta) {
      const t = window.setTimeout(() => document.getElementById('community')?.scrollIntoView({ behavior: 'smooth' }), 120);
      return () => window.clearTimeout(t);
    }
  }, [hash, meta]);

  const cats = ['All', ...(meta?.categories || ['Popular', 'Camera', 'Anime', 'Retro', 'Cinematic', 'Sci-Fi'])];

  const effects = useMemo(() => {
    if (!meta) return [];
    const query = q.trim().toLowerCase();
    return meta.effects.filter((e) => {
      const catOk = cat === 'All' || (cat === 'Popular' ? POPULAR_IDS.has(e.id) : e.category === cat);
      const qOk =
        !query ||
        e.name.toLowerCase().includes(query) ||
        e.prompt.toLowerCase().includes(query) ||
        e.category.toLowerCase().includes(query);
      return catOk && qOk;
    });
  }, [meta, cat, q]);

  const lightboxEffect = lightbox ? meta?.effects.find((e) => e.id === lightbox.effect) : null;

  return (
    <div className="min-h-screen bg-ink text-white">
      <PromoBar />
      <Nav />

      <main className="mx-auto max-w-[1240px] px-5 pb-10 pt-12">
        <div className="relative overflow-hidden rounded-[28px] border border-line bg-panel p-7 sm:p-12">
          <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-lime/10 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 noise-bg opacity-40" />
          <div className="relative">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">Effect library</div>
            <h1 className="display mt-3 max-w-[820px] text-[38px] sm:text-[62px]">
              RECREATE A LOOK <span className="text-grad-lime">IN ONE CLICK</span>
            </h1>
            <p className="mt-4 max-w-[560px] text-[14.5px] leading-relaxed text-mut">
              Every effect loads its prompt, camera move, film look, palette and lighting straight into the studio. No
              subscription, no credits — press Generate and make it yours.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-12 flex-1 items-center gap-2.5 rounded-2xl border border-line2 bg-ink2 px-4 sm:max-w-[420px]">
                <Search size={17} className="text-mut2" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search effects, moods, scenes…"
                  className="min-w-0 flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-white/30"
                  aria-label="Search effects"
                />
                {q && (
                  <button onClick={() => setQ('')} aria-label="Clear search" className="text-mut2 hover:text-white">
                    <X size={15} />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {cats.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCat(c)}
                    className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                      cat === c
                        ? 'border-lime bg-lime text-black'
                        : 'border-line bg-ink2 text-white/65 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between text-[12.5px] text-mut2">
          <span>
            {effects.length} effect{effects.length === 1 ? '' : 's'}
            {cat !== 'All' ? ` in ${cat}` : ''}
          </span>
          <Link to="/studio" className="flex items-center gap-1 font-semibold text-mut transition-colors hover:text-lime">
            Open an empty studio <ArrowRight size={13} />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {effects.map((e) => (
            <EffectCard key={e.id} effect={e} onUse={() => nav(`/studio?preset=${e.id}`)} />
          ))}
          {meta && effects.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed border-line2 py-16 text-center text-[14px] text-mut">
              No effect matches “{q}”. Try another word, or open the studio and write your own scene.
            </div>
          )}
          {!meta && Array.from({ length: 8 }).map((_, i) => <div key={i} className="shimmer aspect-[3/4] rounded-2xl border border-line bg-panel" />)}
        </div>

        {/* Community */}
        <section id="community" className="scroll-mt-24 pt-20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">Made with Kinofield</div>
              <h2 className="display mt-2 text-[32px] sm:text-[48px]">COMMUNITY HIGHLIGHTS</h2>
            </div>
            <Link to="/studio" className="hidden items-center gap-1 text-[13px] font-semibold text-mut transition-colors hover:text-lime sm:flex">
              Make your own <ArrowRight size={14} />
            </Link>
          </div>
          <div className="mt-7 columns-2 gap-4 md:columns-3 xl:columns-4 [&>*]:mb-4">
            {(meta?.community || []).map((c) => (
              <button
                key={c.id}
                onClick={() => setLightbox(c)}
                className="group relative block w-full break-inside-avoid overflow-hidden rounded-2xl border border-line bg-panel text-left"
              >
                <div className="relative w-full overflow-hidden bg-black" style={aspectStyle(c.aspect)}>
                  <HoverVideo
                    src={c.video}
                    poster={c.poster}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
                    <Heart size={11} className="text-pink" /> {c.likes}
                  </span>
                  <div className="absolute inset-x-3 bottom-3">
                    <div className="text-[14px] font-bold leading-tight text-white">{c.title}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-white/60">
                      <span>@{c.author}</span>
                      <span className="inline-flex items-center gap-1">
                        <Eye size={10} /> {c.views}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* CTA */}
        <div className="mt-20 flex flex-col items-center gap-4 rounded-[28px] border border-line bg-panel px-6 py-12 text-center">
          <h2 className="display text-[30px] sm:text-[46px]">
            YOUR SCENE. <span className="text-lime">YOUR MOVE.</span>
          </h2>
          <p className="max-w-lg text-[14px] leading-relaxed text-mut">
            Load any effect, change the prompt, and render your own take in Full HD — free and unlimited.
          </p>
          <Link to="/studio" className="btn-lime mt-2 px-6 py-3.5 text-[14.5px]">
            Open the studio <ArrowRight size={16} />
          </Link>
        </div>
      </main>

      <Footer />

      <Modal open={!!lightbox} onClose={() => setLightbox(null)} wide>
        {lightbox && (
          <div>
            <div className="bg-black">
              <video
                key={lightbox.id}
                src={lightbox.video}
                poster={lightbox.poster}
                controls
                autoPlay
                loop
                playsInline
                className="max-h-[62vh] w-full bg-black object-contain"
              />
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-mut">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 font-semibold text-white">
                  <Heart size={11} className="text-pink" /> {lightbox.likes}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1">
                  <Eye size={11} /> {lightbox.views} views
                </span>
                <span>by @{lightbox.author}</span>
              </div>
              <h3 className="display mt-3 text-[26px]">{lightbox.title}</h3>
              {lightboxEffect && <p className="mt-2 text-[13.5px] leading-relaxed text-mut">{lightboxEffect.prompt}</p>}
              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  to={`/studio?preset=${lightbox.effect}`}
                  onClick={() => setLightbox(null)}
                  className="btn-lime px-4 py-2.5 text-[13px]"
                >
                  Recreate this look <ArrowRight size={15} />
                </Link>
                <button
                  onClick={() => setLightbox(null)}
                  className="rounded-xl border border-line2 bg-panel2 px-4 py-2.5 text-[13px] font-semibold text-white/80 transition-colors hover:border-white/30 hover:text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
