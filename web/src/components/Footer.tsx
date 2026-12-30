import { Link } from 'react-router-dom';
import Logo from './Logo';

const COLS: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: 'Create',
    links: [
      { label: 'AI Video Generator', to: '/studio' },
      { label: 'Text to Video', to: '/studio' },
      { label: 'Image to Video', to: '/studio?ref=1' },
      { label: 'AI Image', to: '/studio?mode=image' },
      { label: 'Effects & Presets', to: '/explore' },
    ],
  },
  {
    title: 'Models',
    links: [
      { label: 'Cine 2.5', to: '/studio?model=cine-2-5' },
      { label: 'Anime 3', to: '/studio?model=anime-3' },
      { label: 'Dream 1', to: '/studio?model=dream-1' },
      { label: 'Motion 2', to: '/studio?model=motion-2' },
    ],
  },
  {
    title: 'Studio',
    links: [
      { label: 'Cinema Studio', to: '/studio' },
      { label: 'Shorts Studio (9:16)', to: '/studio?aspect=9:16' },
      { label: 'Square Studio (1:1)', to: '/studio?aspect=1:1' },
      { label: 'My generations', to: '/generations' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'How it works', to: '/ai/video' },
      { label: 'Pricing — it is free', to: '/pricing' },
      { label: 'Community highlights', to: '/explore#community' },
      { label: 'Start creating', to: '/studio' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative mt-10 border-t border-white/[0.06] bg-ink2">
      <div className="mx-auto max-w-[1240px] px-5 pb-10 pt-14">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2.4fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-[300px] text-[13.5px] leading-relaxed text-mut">
              The free AI video studio that runs in your browser. Text or image to video with real camera direction —
              no subscription, no credits, no watermark.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-[12px] font-semibold text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-lime" /> Every render is free
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {COLS.map((c) => (
              <div key={c.title}>
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-mut2">{c.title}</div>
                <ul className="mt-3 space-y-2">
                  {c.links.map((l) => (
                    <li key={l.label}>
                      <Link to={l.to} className="text-[13px] text-white/70 transition-colors hover:text-lime">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div
          className="display mt-14 select-none overflow-hidden whitespace-nowrap text-center text-[12.5vw] leading-none text-white/[0.035]"
          aria-hidden="true"
        >
          KINOFIELD
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] pt-6 text-[12px] text-mut2 sm:flex-row">
          <span>© 2026 Kinofield Studio — free, unlimited AI video.</span>
          <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <span>No subscription</span>
            <span>No credits</span>
            <span>No watermark</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
