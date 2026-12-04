import React from 'react';

const sizes = {
  xs: 'text-[9.5px] px-1.5 py-0.5 rounded-[4px] tracking-[0.1em]',
  sm: 'text-[10.5px] px-2 py-[3px] rounded-[5px] tracking-[0.12em]',
  md: 'text-xs px-2.5 py-1 rounded-[6px] tracking-[0.14em]',
  lg: 'text-lg sm:text-xl px-4 py-2 rounded-lg tracking-[0.16em]',
  xl: 'text-2xl sm:text-3xl px-6 py-3.5 rounded-xl tracking-[0.18em]',
};

export default function LicensePlateDisplay({
  plate,
  size = 'md',
  className = '',
  invalid = false,
  muted = false,
  showScrews = true,
}) {
  if (!plate) {
    return <span className={`text-slate-400 ${className}`}>—</span>;
  }
  return (
    <span
      className={`relative inline-flex select-none items-center justify-center overflow-hidden border font-mono font-bold uppercase leading-none shadow-sm ${
        invalid
          ? 'border-rose-500/70 bg-gradient-to-b from-[#261114] via-[#120a0c] to-[#080506] text-rose-100 ring-2 ring-rose-400/25'
          : 'border-slate-600/60 bg-gradient-to-b from-[#26303d] via-[#0d1520] to-[#05080e] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
      } ${muted ? 'opacity-60' : ''} ${sizes[size]} ${className}`}
      title={plate}
    >
      {showScrews && (size === 'lg' || size === 'xl') && (
        <>
          <span className="absolute left-1.5 top-1.5 h-1 w-1 rounded-full bg-slate-400/50" />
          <span className="absolute right-1.5 top-1.5 h-1 w-1 rounded-full bg-slate-400/50" />
        </>
      )}
      <span className="relative z-10 whitespace-nowrap">{plate}</span>
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.08] to-transparent" />
    </span>
  );
}
