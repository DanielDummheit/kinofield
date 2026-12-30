import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, Download, Eye, Heart, Sparkles } from 'lucide-react';
import PromoBar from '../components/PromoBar';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import HoverVideo from '../components/HoverVideo';
import EffectCard from '../components/EffectCard';
import Modal from '../components/Modal';
import { fetchMeta, MODEL_PREVIEW, aspectStyle } from '../lib/api';
import { useTitle } from '../lib/useTitle';
import type { CommunityItem, Meta } from '../lib/types';

const PROMPT_IDEAS = ['Neon alley in the rain', 'Anime rooftop at dawn', 'Bullet-time skateboarder', 'Astronaut over a blue planet'];

const STEPS = [
  {
    n: '01',
    title: 'Describe the scene',
    desc: 'Type the shot you imagine — English or German. Add a reference image if you want it as your first frame.',
    effectId: 'neon-rain',
    mock: 'prompt',
  },
  {
    n: '02',
    title: 'Direct the camera',
    desc: 'Pick from 13 camera moves, 9 film looks, 12 palettes and 8 lighting setups. Or leave it on Auto.',
    effectId: 'anime-dawn',
    mock: 'chips',
  },
  {
    n: '03',
    title: 'Generate and download',
    desc: 'Get a real MP4 in Full HD. Free, unlimited, no watermark — press Generate again for a new take.',
    effectId: 'crash-in',
    mock: 'download',
  },
];

export default function Home() {
  useTitle('Kinofield — AI-native creative suite');
  const [meta, setMeta] = useState<Meta | null>(null);
  const [tab, setTab] = useState('Popular');
  const [prompt, setPrompt] = useState('');
  const [lightbox, setLightbox] = useState<CommunityItem | null>(null);
  const nav = useNavigate();

  useEffect(() => {
    fetchMeta().then(setMeta).catch(() => {});
  }, []);

  const effectsWithPreview = useMemo(() => (meta ? meta.effects.filter((e) => e.hasPreview) : []), [meta]);

  const marqueeItems = effectsWithPreview.slice(0, 8);

  const featured = useMemo(() => {
    if (!meta) return [];
    const list = meta.effects.filter((e) => e.hasPreview);
    if (tab === 'Popular') {
      return [...list]
        .sort((a, b) => parseFloat(b.likes) - parseFloat(a.likes))
        .slice(0, 8);
    }
    return list.filter((e) => e.category === tab).slice(0, 8);
  }, [meta, tab]);

  const hero = meta?.community.find((c) => c.effect === 'lunar-orbit') || meta?.community[0] || null;
  const effectFor = (id?: string) => meta?.effects.find((e) => e.id === id);
  const lightboxEffect = lightbox ? effectFor(lightbox.effect) : null;

  const go = (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = prompt.trim();
    nav(q ? `/studio?prompt=${encodeURIComponent(q)}` : '/studio');
  };

  return (
    <div className="min-h-screen bg-ink text-white">
      <PromoBar />
      <Nav />

      {/* Launch marquee */}
      <section className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6" aria-label="New on Kinofield">
        <div className="edge-fade-x overflow-hidden">
          <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex gap-4 pr-4" aria-hidden={copy === 1}>
                {(marqueeItems.length ? marqueeItems : Array.from({ length: 8 })).map((e: any, i: number) =>
                  e ? (
                    <Link
                      key={`${copy}-${e.id}`}
                      to={`/studio?preset=${e.id}`}
                      className="group block w-[280px] shrink-0 sm:w-[320px]"
                    >
                      <div className="relative h-[168px] overflow-hidden rounded-2xl border border-line bg-panel">
                        <HoverVideo src={e.preview} poster={e.poster} className="h-full w-full object-cover" />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                        <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-lime backdrop-blur">
                          {e.category}
                        </span>
                      </div>
                      <div className="display mt-2.5 text-[13.5px] tracking-wide text-white/90 transition-colors group-hover:text-lime">
                        {e.name} — {e.category}
                      </div>
                    </Link>
                  ) : (
                    <div key={`${copy}-${i}`} className="shimmer h-[168px] w-[280px] shrink-0 rounded-2xl border border-line bg-panel sm:w-[320px]" />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Banner strip */}
      <section className="mx-auto max-w-[1240px] px-5 pt-8">
        <div className="relative flex flex-col gap-5 overflow-hidden rounded-3xl border border-line bg-panel p-6 sm:p-8 md:flex-row md:items-center">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime/10 blur-3xl" />
          <div className="relative flex-1">
            <h2 className="display text-[25px] leading-[0.95] text-white sm:text-[34px]">
              THE STUDIO IS OPEN. <span className="text-lime">EVERY RENDER IS FREE.</span>
            </h2>
            <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-mut">
              No subscription. No credits. No watermark. Type a scene, pick a camera move, and download your clip in
              Full HD.
            </p>
          </div>
          <Link to="/studio" className="btn-lime relative shrink-0 px-6 py-3.5 text-[15px]">
            Open the studio <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Hero */}
      <section className="mx-auto max-w-[1240px] px-5 pt-6">
        <div className="relative flex min-h-[520px] items-end overflow-hidden rounded-[30px] border border-line bg-panel sm:min-h-[570px]">
          {hero ? (
            <video
              key={hero.video}
              src={hero.video}
              poster={hero.poster}
              muted
              loop
              autoPlay
              playsInline
              preload="metadata"
              className="absolute inset-0 h-full w-full object-cover opacity-70"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 75% 25%, #3b1e7a 0%, transparent 55%), radial-gradient(circle at 20% 80%, #0b3147 0%, transparent 55%), #070709',
              }}
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/20" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/35 to-transparent" />

          <div className="relative z-10 w-full p-6 sm:p-10 lg:p-14">
            <div className="flex flex-wrap gap-2">
              {['Full HD', '13 camera moves', '0 € forever'].map((b) => (
                <span
                  key={b}
                  className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11.5px] font-semibold text-white/85 backdrop-blur"
                >
                  {b}
                </span>
              ))}
            </div>
            <h1 className="display mt-5 max-w-[760px] text-[44px] text-white sm:text-[66px] lg:text-[84px]">
              YOUR IDEA.
              <br />
              <span className="text-lime">FULL CINEMA.</span>
            </h1>
            <p className="mt-4 max-w-[540px] text-[15px] leading-relaxed text-white/70">
              Turn a sentence or a photo into a finished video clip. Real AI first frames, real camera direction —
              free, unlimited, without an account.
            </p>

            <form
              onSubmit={go}
              className="mt-6 flex max-w-[660px] flex-col gap-2 rounded-2xl border border-white/10 bg-black/55 p-2 backdrop-blur-md sm:flex-row"
            >
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe your scene — e.g. a runner in neon rain…"
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-[15px] text-white outline-none placeholder:text-white/35"
                aria-label="Describe your scene"
              />
              <button type="submit" className="btn-lime px-5 py-3 text-[14px]">
                Generate free <Sparkles size={16} />
              </button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              {PROMPT_IDEAS.map((idea) => (
                <button
                  key={idea}
                  onClick={() => nav(`/studio?prompt=${encodeURIComponent(idea)}`)}
                  className="rounded-full border border-white/10 bg-black/35 px-3 py-1.5 text-[12px] text-white/70 backdrop-blur transition-colors hover:border-lime/50 hover:text-white"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Models */}
      <section className="mx-auto max-w-[1240px] px-5 pt-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">The models</div>
            <h2 className="display mt-2 text-[32px] sm:text-[46px]">PICK YOUR ENGINE</h2>
          </div>
          <Link to="/studio" className="flex items-center gap-1 text-[13px] font-semibold text-mut transition-colors hover:text-lime">
            Open the studio <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {(meta?.models || []).map((m) => {
            const prev = effectFor(MODEL_PREVIEW[m.id]);
            return (
              <Link
                key={m.id}
                to={`/studio?model=${m.id}`}
                className="group relative block h-[224px] overflow-hidden rounded-2xl border border-line bg-panel"
              >
                {prev?.poster ? (
                  <img
                    src={prev.poster}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#2b2158,transparent_60%),radial-gradient(circle_at_80%_80%,#124a5b,transparent_55%)]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/10" />
                {m.badge && (
                  <span className="absolute right-3 top-3 rounded-full bg-lime px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-black">
                    {m.badge}
                  </span>
                )}
                <div className="absolute inset-x-4 bottom-4">
                  <div className="display text-[24px] leading-none text-white">{m.name}</div>
                  <div className="mt-1.5 text-[12px] font-medium text-white/70">{m.tagline}</div>
                  <div className="mt-1 text-[11px] text-white/40 transition-colors group-hover:text-lime">{m.hint}</div>
                </div>
              </Link>
            );
          })}
          {!meta &&
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="shimmer h-[224px] rounded-2xl border border-line bg-panel" />
            ))}
        </div>
      </section>

      {/* Recreate */}
      <section className="mx-auto max-w-[1240px] px-5 pt-20">
        <div className="flex items-end justify-between gap-4">
          <h2 className="display text-[38px] sm:text-[58px]">RECREATE</h2>
          <Link to="/explore" className="flex items-center gap-1 text-[13px] font-semibold text-mut transition-colors hover:text-lime">
            See all effects <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {(meta?.categories || ['Popular', 'Camera', 'Anime', 'Retro', 'Cinematic', 'Sci-Fi']).map((c) => (
            <button
              key={c}
              onClick={() => setTab(c)}
              className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                tab === c
                  ? 'border-lime bg-lime text-black'
                  : 'border-line bg-panel text-white/65 hover:border-white/25 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {featured.map((e) => (
            <EffectCard key={e.id} effect={e} onUse={() => nav(`/studio?preset=${e.id}`)} />
          ))}
          {!meta &&
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="shimmer aspect-[3/4] rounded-2xl border border-line bg-panel" />
            ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-[1240px] px-5 pt-24">
        <div className="text-center">
          <h2 className="display text-[32px] sm:text-[52px]">MAKE A FILM IN THREE STEPS</h2>
          <p className="mt-3 text-[14.5px] text-mut">From a sentence to a finished clip.</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => {
            const e = effectFor(s.effectId);
            return (
              <div key={s.n} className="card overflow-hidden p-3">
                <div className="relative h-[190px] overflow-hidden rounded-2xl bg-[#0b0c10]">
                  {e?.hasPreview ? (
                    <HoverVideo src={e.preview} poster={e.poster} className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <div className="shimmer absolute inset-0" />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 bottom-3">
                    {s.mock === 'prompt' && (
                      <div className="rounded-xl border border-white/10 bg-black/60 px-3 py-2 text-[12px] text-white/85 backdrop-blur">
                        “A lone figure under a clear umbrella in a rainy neon alley…”
                      </div>
                    )}
                    {s.mock === 'chips' && (
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">Camera: Orbit</span>
                        <span className="rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-lime backdrop-blur">Film: Anime cel</span>
                      </div>
                    )}
                    {s.mock === 'download' && (
                      <div className="inline-flex items-center gap-2 rounded-full bg-lime px-3 py-1.5 text-[12px] font-bold text-black">
                        <Download size={13} /> Full HD · Download ready
                      </div>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line2 text-[12px] font-bold text-lime">
                    {s.n}
                  </span>
                  <h3 className="mt-3 text-[19px] font-semibold tracking-tight text-white">{s.title}</h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-mut">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Community highlights */}
      <section id="community" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 pt-24">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">Fresh renders</div>
            <h2 className="display mt-2 text-[32px] sm:text-[48px]">COMMUNITY HIGHLIGHTS</h2>
          </div>
          <Link to="/explore#community" className="flex items-center gap-1 text-[13px] font-semibold text-mut transition-colors hover:text-lime">
            Explore all <ArrowUpRight size={15} />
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

      {/* Free CTA */}
      <section className="mx-auto max-w-[1240px] px-5 py-24">
        <div className="relative overflow-hidden rounded-[30px] border border-line bg-panel px-6 py-14 text-center sm:px-14">
          <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-lime/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-pink/10 blur-3xl" />
          <h2 className="display relative text-[36px] sm:text-[62px]">
            NO SUBSCRIPTION.
            <br />
            <span className="text-lime">NO CREDITS.</span>
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-[14.5px] leading-relaxed text-mut">
            Keep every frame you make. Full HD downloads, no watermark, no account — just open the studio and type.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/studio" className="btn-lime px-7 py-4 text-[15px]">
              Start creating free <ArrowRight size={17} />
            </Link>
            <Link
              to="/explore"
              className="inline-flex items-center justify-center rounded-xl border border-line2 bg-panel2 px-6 py-4 text-[15px] font-semibold text-white transition-colors hover:border-white/30"
            >
              Browse effects
            </Link>
          </div>
          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] text-mut">
            {['Unlimited videos', 'Full HD downloads', 'No watermark', 'No account needed'].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <Check size={14} className="text-lime" /> {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      <Footer />

      {/* Community lightbox */}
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
