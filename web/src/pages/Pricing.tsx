import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Check, Infinity as InfinityIcon, Lock, Sparkles, UserX, X } from 'lucide-react';
import PromoBar from '../components/PromoBar';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { useTitle } from '../lib/useTitle';

const INCLUDED = [
  'Unlimited video renders — no daily cap, no credits',
  'AI Image mode with Full HD stills',
  'All 4 models: Cine 2.5, Anime 3, Dream 1 and Motion 2',
  '13 camera moves, 9 film looks, 12 palettes, 8 lighting setups',
  'Image-to-video: upload a photo as your first frame',
  'Aspect ratios 16:9, 9:16, 1:1 and 4:3 up to 10 seconds',
  'Full HD downloads without any watermark',
  'No account, no email, no login screen',
];

const COMPARE = [
  { row: 'Monthly fee', them: '€9 – €95 per month', us: '€0 — always' },
  { row: 'Credits that run out', them: 'Yes, every plan has a cap', us: 'None — render as often as you like' },
  { row: 'Watermark', them: 'On free tiers', us: 'Never' },
  { row: 'Account required', them: 'Email, login, billing details', us: 'No account at all' },
  { row: 'Download quality', them: 'Often paywalled to 1080p+', us: 'Full HD on every render' },
  { row: 'Cancel subscription', them: 'Needed before you are charged', us: 'There is nothing to cancel' },
];

const FAQ = [
  {
    q: 'Is it really free?',
    a: 'Yes. There is no subscription, no credit system and no paywall. The studio runs fully in your browser: first frames come from free AI image services or a local painter at full resolution, and ffmpeg (WebAssembly) renders the clip on your device. If the free AI slot is busy, the local painter fills in so your render never fails.',
  },
  {
    q: 'Do I need an account?',
    a: 'No. Open the studio, write a prompt and press Generate. There is no sign-up, no email and no login. Your renders are stored in this browser on your device and listed under “My generations”.',
  },
  {
    q: 'What do I get for €0?',
    a: 'Real MP4 clips and JPG images in up to Full HD, with camera moves, film looks, color palettes and lighting. Downloads carry no watermark and no usage limits.',
  },
  {
    q: 'How long can a clip be, and where can I use it?',
    a: 'Pick 3, 5, 8 or 10 seconds and 16:9, 9:16, 1:1 or 4:3 — so clips fit YouTube, Shorts, Reels and feed posts. You can add your own photo as a first frame for image-to-video.',
  },
];

export default function Pricing() {
  useTitle('Pricing — Kinofield is free forever');
  return (
    <div className="min-h-screen bg-ink text-white">
      <PromoBar />
      <Nav />

      <main className="mx-auto max-w-[1160px] px-5 pb-10 pt-12">
        <div className="text-center">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">Pricing</div>
          <h1 className="display mx-auto mt-3 max-w-[880px] text-[40px] sm:text-[68px]">
            ONE PLAN. <span className="text-grad-lime">ZERO EUROS.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-[560px] text-[14.5px] leading-relaxed text-mut">
            Kinofield has no subscription. You never enter a card, never buy credits and never see a paywall. Open the
            studio and create.
          </p>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Free card */}
          <div className="relative overflow-hidden rounded-[28px] border border-lime/25 bg-panel p-7 sm:p-9">
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime/10 blur-3xl" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-black">
                  <Sparkles size={11} /> The only plan
                </div>
                <h2 className="display mt-4 text-[34px] sm:text-[42px]">FREE FOREVER</h2>
                <p className="mt-2 max-w-[380px] text-[13.5px] leading-relaxed text-mut">
                  Everything the studio can do, for everyone, all the time.
                </p>
              </div>
              <div className="text-right">
                <div className="display text-[54px] leading-none text-lime sm:text-[72px]">€0</div>
                <div className="mt-1 text-[12px] text-mut2">per month, billed never</div>
              </div>
            </div>

            <ul className="relative mt-7 grid gap-2.5 sm:grid-cols-2">
              {INCLUDED.map((t) => (
                <li key={t} className="flex items-start gap-2 text-[13px] leading-snug text-white/85">
                  <Check size={15} className="mt-0.5 shrink-0 text-lime" /> {t}
                </li>
              ))}
            </ul>

            <div className="relative mt-8 flex flex-wrap items-center gap-3">
              <Link to="/studio" className="btn-lime px-6 py-3.5 text-[14.5px]">
                Start creating free <ArrowRight size={17} />
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center justify-center rounded-xl border border-line2 bg-panel2 px-5 py-3.5 text-[14px] font-semibold text-white transition-colors hover:border-white/30"
              >
                Browse effects
              </Link>
            </div>
          </div>

          {/* Why free */}
          <div className="card flex flex-col p-7 sm:p-8">
            <h2 className="display text-[24px]">WHY IS IT FREE?</h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-mut">
              Higgsfield-style AI studios charge a monthly subscription and meter every render in credits. This clean
              room rebuild removes that layer completely:
            </p>
            <ul className="mt-5 space-y-4">
              <li className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-lime">
                  <InfinityIcon size={16} />
                </span>
                <div>
                  <div className="text-[13.5px] font-semibold text-white">No billing layer</div>
                  <div className="text-[12.5px] leading-relaxed text-mut">No credits, no plans, no checkout — nothing to upgrade to.</div>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-lime">
                  <BadgeCheck size={16} />
                </span>
                <div>
                  <div className="text-[13.5px] font-semibold text-white">AI first frames from a free service</div>
                  <div className="text-[12.5px] leading-relaxed text-mut">Keyframes come from free, keyless image services. When they are busy, our local engine paints the scene instead.</div>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-lime">
                  <Lock size={16} />
                </span>
                <div>
                  <div className="text-[13.5px] font-semibold text-white">Rendering on this machine</div>
                  <div className="text-[12.5px] leading-relaxed text-mut">Camera moves, film looks and encoding run locally with ffmpeg — no per-render cost.</div>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-lime">
                  <UserX size={16} />
                </span>
                <div>
                  <div className="text-[13.5px] font-semibold text-white">No accounts</div>
                  <div className="text-[12.5px] leading-relaxed text-mut">Nothing to log in to means nothing to charge. Your gallery lives in this browser — nothing is uploaded.</div>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Compare */}
        <div className="mt-16">
          <h2 className="display text-center text-[28px] sm:text-[42px]">
            TYPICAL PLANS vs. <span className="text-lime">KINOFIELD</span>
          </h2>
          <div className="mt-6 overflow-hidden rounded-3xl border border-line">
            <div className="grid grid-cols-[1.1fr_1fr_1fr] bg-panel2 text-[11px] font-bold uppercase tracking-wider text-mut2 sm:text-[11.5px]">
              <div className="px-4 py-3.5 sm:px-6" />
              <div className="border-l border-line px-4 py-3.5 sm:px-6">Typical AI video plans</div>
              <div className="border-l border-line bg-lime/[0.06] px-4 py-3.5 text-lime sm:px-6">Kinofield</div>
            </div>
            {COMPARE.map((c, i) => (
              <div
                key={c.row}
                className={`grid grid-cols-[1.1fr_1fr_1fr] border-t border-line text-[12.5px] sm:text-[13.5px] ${
                  i % 2 ? 'bg-panel/60' : 'bg-panel'
                }`}
              >
                <div className="px-4 py-4 font-semibold text-white sm:px-6">{c.row}</div>
                <div className="flex items-start gap-2 border-l border-line px-4 py-4 text-mut sm:px-6">
                  <X size={15} className="mt-0.5 shrink-0 text-red-400/80" /> {c.them}
                </div>
                <div className="flex items-start gap-2 border-l border-line bg-lime/[0.04] px-4 py-4 text-white/90 sm:px-6">
                  <Check size={15} className="mt-0.5 shrink-0 text-lime" /> {c.us}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="mx-auto mt-16 max-w-[820px]">
          <h2 className="display text-center text-[28px] sm:text-[40px]">QUESTIONS, ANSWERED</h2>
          <div className="mt-6 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-line bg-panel px-5 py-4 open:bg-panel2">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-white">
                  {f.q}
                  <span className="text-mut2 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[13.5px] leading-relaxed text-mut">{f.a}</p>
              </details>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="relative mt-16 overflow-hidden rounded-[28px] border border-line bg-panel px-6 py-12 text-center">
          <div className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-lime/10 blur-3xl" />
          <h2 className="display text-[30px] sm:text-[48px]">
            NO SUBSCRIPTION. <span className="text-lime">JUST CREATE.</span>
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[14px] leading-relaxed text-mut">
            The studio is ready. Type a scene and download your first Full HD clip in under a minute.
          </p>
          <Link to="/studio" className="btn-lime mt-6 px-7 py-4 text-[15px]">
            Open the studio <ArrowRight size={17} />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
