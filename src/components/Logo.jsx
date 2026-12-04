import React from 'react';

export default function Logo({ size = 40, showWordmark = true, dark = false, subtitle = true }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="relative shrink-0 overflow-hidden rounded-[13px] shadow-lg shadow-park-900/20 ring-1 ring-white/20"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="logo-green" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <rect width="48" height="48" rx="13" fill="url(#logo-green)" />
          <path
            d="M16 34V14h10.5c4.7 0 7.9 2.8 7.9 7.1 0 4.3-3.2 7.2-7.9 7.2h-4.4V34H16Zm6.1-10.7h4c1.8 0 3-1 3-2.2 0-1.4-1.2-2.3-3-2.3h-4v4.5Z"
            fill="#052e22"
          />
          <circle cx="35.5" cy="34.5" r="4.5" fill="#a7f3d0" />
          <path d="m33.6 34.4 1.3 1.3 2.5-2.6" stroke="#047857" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 38.5h12" stroke="#ecfdf5" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <div className={`flex items-center gap-1.5 text-[17px] font-extrabold tracking-tight ${dark ? 'text-navy-950' : 'text-white'}`}>
            Parkix
            <span className="rounded bg-park-500/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-park-500 ring-1 ring-park-500/20">
              ID
            </span>
          </div>
          {subtitle && (
            <div className={`mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.17em] ${dark ? 'text-slate-500' : 'text-slate-400'}`}>
              Smart Parking System
            </div>
          )}
        </div>
      )}
    </div>
  );
}
