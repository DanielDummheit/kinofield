import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import Logo from './Logo';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/ai/video', label: 'Video' },
  { to: '/explore', label: 'Effects' },
  { to: '/studio', label: 'Studio', badge: 'New' },
  { to: '/generations', label: 'My generations' },
  { to: '/pricing', label: 'Pricing' },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] glass">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav className="ml-2 hidden flex-1 items-center gap-1 lg:flex" aria-label="Main">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
                  isActive ? 'text-white' : 'text-white/60 hover:text-white'
                }`
              }
            >
              {l.label}
              {l.badge && (
                <span className="rounded-full bg-lime px-1.5 py-[1px] text-[9.5px] font-extrabold uppercase tracking-wide text-black">
                  {l.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/explore"
            aria-label="Search effects"
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <Search size={18} />
          </Link>
          <Link
            to="/pricing"
            className="relative hidden sm:inline-flex items-center gap-1.5 rounded-full border border-line2 bg-panel px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:border-white/30"
          >
            <span className="text-pink">◆</span> Pricing
            <span className="absolute -right-1 -top-2 rounded-full bg-lime px-1.5 py-[1px] text-[9px] font-extrabold uppercase tracking-wide text-black rotate-3">
              Free
            </span>
          </Link>
          <Link to="/studio" className="btn-lime h-10 px-4 text-[13.5px]">
            Get started
          </Link>
          <button
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/75 hover:bg-white/[0.06] lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/[0.06] bg-ink px-4 py-3 lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-[14px] font-medium ${
                  loc.pathname === l.to ? 'bg-white/[0.06] text-white' : 'text-white/70'
                }`}
              >
                {l.label}
                {l.badge && (
                  <span className="rounded-full bg-lime px-1.5 py-[1px] text-[9.5px] font-extrabold uppercase text-black">
                    {l.badge}
                  </span>
                )}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
