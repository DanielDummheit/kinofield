import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Aperture, ArrowRight, Check, Clock, Download, Film, ImagePlus, Layers, Palette, Play, Sparkles, Sun,
} from 'lucide-react';
import PromoBar from '../components/PromoBar';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import HoverVideo from '../components/HoverVideo';
import EffectCard from '../components/EffectCard';
import { fetchMeta } from '../lib/api';
import { useTitle } from '../lib/useTitle';
import type { Meta } from '../lib/types';
import { useNavigate } from 'react-router-dom';

const FEATURES = [
  { icon: Aperture, title: '13 camera moves', desc: 'Crash zoom, orbit, whip pan, bullet time, FPV drone, handheld and more — or let Auto pick the move.' },
  { icon: Film, title: '9 film looks', desc: 'Blockbuster, 35mm film, VHS 1988, noir, anime cel, dream haze, golden hour, cold steel and digital clean.' },
  { icon: Palette, title: '12 color palettes', desc: 'Neon night, golden hour, arctic, ember, cosmic, sakura and more. Or derive the palette from your prompt.' },
  { icon: Sun, title: '8 lighting setups', desc: 'Golden hour, moonlit, neon glow, soft studio, hard sun, overcast, candlelight and street lamps.' },
  { icon: Layers, title: '4 aspect ratios', desc: '16:9 for YouTube, 9:16 for Shorts and Reels, 1:1 for feeds, 4:3 for a classic frame. Up to 10 seconds.' },
  { icon: Clock, title: 'Real MP4, Full HD', desc: 'Every render is a downloadable H.264 file with fast-start playback — no watermark, no credits.' },
];

export default function VideoLanding() {
  useTitle('AI Video Generator — Text & Image to Video | Kinofield');
  const [meta, setMeta] = useState<Meta | null>(null);
  const nav = useNavigate();

  useEffect(() => {
    fetchMeta().then(setMeta).catch(() => {});
  }, []);

  const effect = (id: string) => meta?.effects.find((e) => e.id === id);
  const s1 = effect('neon-rain');
  const s2 = effect('anime-dawn');
  const s3 = effect('crash-in');
  const gallery = (meta?.effects || []).filter((e) => e.hasPreview).slice(0, 8);

  return (
    <div className="min-h-screen bg-ink text-white">
      <PromoBar />
      <Nav />

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-[1240px] px-5 pt-12">
          <div className="relative overflow-hidden rounded-[30px] border border-line bg-panel px-6 py-14 text-center sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute inset-0 noise-bg opacity-40" />
            <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-lime/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-pink/10 blur-3xl" />
            <div className="relative">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">AI video generator</div>
              <h1 className="display mx-auto mt-3 max-w-[900px] text-[40px] sm:text-[68px]">
                MAKE YOUR AI VIDEO <span className="text-grad-lime">IN THREE STEPS</span>
              </h1>
              <p className="mx-auto mt-4 max-w-[560px] text-[14.5px] leading-relaxed text-mut">
                From a sentence or a photo to a finished clip. Text to video, image to video, real camera direction —
                free, unlimited, without an account.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link to="/studio" className="btn-lime px-6 py-3.5 text-[14.5px]">
                  Create a video free <ArrowRight size={17} />
                </Link>
                <Link
                  to="/studio?ref=1"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-line2 bg-panel2 px-5 py-3.5 text-[14px] font-semibold text-white transition-colors hover:border-white/30"
                >
                  <ImagePlus size={16} /> Animate an image
                </Link>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-mut">
                {['No subscription', 'No credits', 'No watermark', 'Full HD MP4'].map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5">
                    <Check size={13} className="text-lime" /> {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Three steps */}
        <section className="mx-auto max-w-[1160px] px-5 pt-20">
          <div className="space-y-5">
            {/* Step 1 */}
            <div className="card grid items-center gap-6 p-5 sm:p-6 md:grid-cols-[0.9fr_1.1fr]">
              <div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line2 text-[13px] font-bold text-lime">
                  1
                </span>
                <h2 className="mt-3 text-[24px] font-semibold tracking-tight text-white">Add references — or skip</h2>
                <p className="mt-2 max-w-[420px] text-[14px] leading-relaxed text-mut">
                  Drop an image and it becomes the animated first frame of your clip (image-to-video). Or start from
                  nothing and let the prompt paint the scene.
                </p>
                <button
                  onClick={() => nav('/studio?ref=1')}
                  className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-lime hover:underline"
                >
                  <ImagePlus size={15} /> Try image-to-video
                </button>
              </div>
              <div className="relative h-[240px] overflow-hidden rounded-2xl border border-line bg-[#0b0c10]">
                {s1?.hasPreview ? (
                  <HoverVideo src={s1.preview} poster={s1.poster} className="absolute inset-0 h-full w-full object-cover opacity-70" />
                ) : (
                  <div className="shimmer absolute inset-0" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-dashed border-white/30 bg-black/50 text-white/80">
                      <ImagePlus size={17} />
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/40 text-white/50">
                      <Film size={16} />
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/40 text-white/40">
                      <Play size={15} />
                    </span>
                  </div>
                  <span className="rounded-full bg-black/60 px-3 py-1.5 text-[11.5px] font-semibold text-white backdrop-blur">
                    References · Image
                  </span>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="card grid items-center gap-6 p-5 sm:p-6 md:grid-cols-[1.1fr_0.9fr]">
              <div className="relative order-2 h-[240px] overflow-hidden rounded-2xl border border-line bg-[#0b0c10] md:order-1">
                {s2?.hasPreview ? (
                  <HoverVideo src={s2.preview} poster={s2.poster} className="absolute inset-0 h-full w-full object-cover opacity-70" />
                ) : (
                  <div className="shimmer absolute inset-0" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent" />
                <div className="absolute inset-x-4 bottom-4">
                  <div className="rounded-xl border border-white/10 bg-black/60 p-2.5 backdrop-blur">
                    <div className="text-[12px] leading-snug text-white/85">
                      “A schoolgirl on a rooftop at dawn, ribbons and hair in the wind…”
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold text-white">Camera: Dolly in</span>
                      <span className="rounded-full bg-lime px-2.5 py-1 text-[10.5px] font-bold text-black">Anime 3</span>
                      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold text-white">Film: Anime cel</span>
                      <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold text-white">16:9 · 5s</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="order-1 md:order-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line2 text-[13px] font-bold text-lime">
                  2
                </span>
                <h2 className="mt-3 text-[24px] font-semibold tracking-tight text-white">Prompt and adjust</h2>
                <p className="mt-2 max-w-[420px] text-[14px] leading-relaxed text-mut">
                  Describe the scene in English or German, then dial in the model, camera move, film look, palette,
                  lighting, resolution and length. Start from an effect if you want a shortcut.
                </p>
                <button
                  onClick={() => nav('/explore')}
                  className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-lime hover:underline"
                >
                  <Sparkles size={15} /> Browse ready-made effects
                </button>
              </div>
            </div>

            {/* Step 3 */}
            <div className="card grid items-center gap-6 p-5 sm:p-6 md:grid-cols-[0.9fr_1.1fr]">
              <div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line2 text-[13px] font-bold text-lime">
                  3
                </span>
                <h2 className="mt-3 text-[24px] font-semibold tracking-tight text-white">Generate and export</h2>
                <p className="mt-2 max-w-[420px] text-[14px] leading-relaxed text-mut">
                  Watch the stages live: the first frame is painted, the camera move is directed, the clip is encoded.
                  Download the MP4 in Full HD — or reuse the settings for a fresh take.
                </p>
                <button
                  onClick={() => nav('/studio')}
                  className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-lime hover:underline"
                >
                  <Play size={15} /> Open the studio
                </button>
              </div>
              <div className="relative h-[240px] overflow-hidden rounded-2xl border border-line bg-[#0b0c10]">
                {s3?.hasPreview ? (
                  <HoverVideo src={s3.preview} poster={s3.poster} className="absolute inset-0 h-full w-full object-cover opacity-75" />
                ) : (
                  <div className="shimmer absolute inset-0" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-lime px-3.5 py-2 text-[12.5px] font-extrabold text-black">
                    <Download size={14} /> Full HD · MP4 · Download ready
                  </span>
                  <span className="rounded-full bg-black/60 px-3 py-1.5 text-[11.5px] font-semibold text-white/85 backdrop-blur">
                    0 € · no watermark
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-[1240px] px-5 pt-20">
          <div className="text-center">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">In the box</div>
            <h2 className="display mt-2 text-[32px] sm:text-[48px]">EVERYTHING A DIRECTOR NEEDS</h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime/10 text-lime">
                  <f.icon size={18} />
                </span>
                <h3 className="mt-4 text-[16.5px] font-semibold text-white">{f.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-mut">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Gallery */}
        <section className="mx-auto max-w-[1240px] px-5 pt-20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">Made in the studio</div>
              <h2 className="display mt-2 text-[32px] sm:text-[48px]">RENDERED ON THIS MACHINE</h2>
            </div>
            <Link to="/explore" className="flex items-center gap-1 text-[13px] font-semibold text-mut transition-colors hover:text-lime">
              All effects <ArrowRight size={14} />
            </Link>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {gallery.map((e) => (
              <EffectCard key={e.id} effect={e} onUse={() => nav(`/studio?preset=${e.id}`)} />
            ))}
            {!meta &&
              Array.from({ length: 4 }).map((_, i) => <div key={i} className="shimmer aspect-[3/4] rounded-2xl border border-line bg-panel" />)}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-[1240px] px-5 py-24">
          <div className="relative overflow-hidden rounded-[30px] border border-line bg-panel px-6 py-14 text-center sm:px-12">
            <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-lime/10 blur-3xl" />
            <h2 className="display text-[34px] sm:text-[58px]">
              READY TO ROLL? <span className="text-lime">IT IS FREE.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-[14px] leading-relaxed text-mut">
              No subscription, no credits, no watermark. Write your first scene and watch it move.
            </p>
            <Link to="/studio" className="btn-lime mt-7 px-7 py-4 text-[15px]">
              Create a video free <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
