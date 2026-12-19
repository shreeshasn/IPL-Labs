import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const NAV_ITEMS = [
  { label: 'Auction', to: '/', match: (p: string) => p === '/' },
  { label: 'Squad Lab', to: '/team/csk', match: (p: string) => p.startsWith('/team/') },
  { label: 'Saved XIs', to: '/presets', match: (p: string) => p.startsWith('/presets') },
];

export const TopNav: React.FC = () => {
  const location = useLocation();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-gradient-to-r from-[#122e73] via-[#173b8f] to-[#0f255e]">
      <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6 sm:gap-10">
          <Link to="/" className="flex items-center gap-2.5 group focus:outline-none">
            <svg
              width="34"
              height="34"
              viewBox="0 0 40 40"
              className="shrink-0 transition-transform duration-150 group-hover:scale-105"
              aria-hidden="true"
            >
              <circle cx="20" cy="20" r="18" fill="#ffffff" fillOpacity="0.12" />
              <path
                d="M11 29L25 9l4 2.5L15 31.5z"
                fill="#f5c542"
              />
              <circle cx="29.5" cy="14" r="3.5" fill="#f04e23" />
              <path
                d="M11 19c2-4 6-7 11-7.5"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <div className="flex flex-col leading-none">
              <span className="text-[10px] font-bold tracking-[0.22em] text-white/80 uppercase">
                TATA
              </span>
              <span className="text-[17px] font-black tracking-tight text-white">
                IPL <span className="text-[#f5c542]">2027</span>
              </span>
            </div>
          </Link>

          <nav className="flex items-center h-14 gap-1 sm:gap-2" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = item.match(location.pathname);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`relative flex h-full items-center px-3 sm:px-4 text-sm font-semibold transition-colors ${
                    active ? 'text-white' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[#f04e23]" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-white/75">
          <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
          <span>IPL Labs · 2027 Edition</span>
        </div>
      </div>
    </header>
  );
};
