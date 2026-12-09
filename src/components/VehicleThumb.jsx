import React, { useId, useMemo } from 'react';

const palettes = [
  { body: ['#e2e8f0', '#94a3b8', '#64748b'], accent: 'Red' },
  { body: ['#f8fafc', '#cbd5e1', '#94a3b8'], accent: 'Silver' },
  { body: ['#475569', '#1e293b', '#0f172a'], accent: 'Graphite' },
  { body: ['#1d4ed8', '#1e40af', '#172554'], accent: 'Blue' },
  { body: ['#0f766e', '#115e59', '#042f2e'], accent: 'Teal' },
  { body: ['#b91c1c', '#991b1b', '#450a0a'], accent: 'Red' },
  { body: ['#334155', '#0f172a', '#020617'], accent: 'Black' },
];

function paletteFor(value = '') {
  const sum = String(value)
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return palettes[sum % palettes.length];
}

export default function VehicleThumb({ plate = 'BK 1234 AB', type = 'Car', className = '', showLabel = false }) {
  const uid = useId().replace(/:/g, '');
  const palette = useMemo(() => paletteFor(plate), [plate]);

  return (
    <div className={`relative overflow-hidden rounded-xl bg-slate-100 ring-1 ring-inset ring-slate-900/5 ${className}`}>
      <svg viewBox="0 0 160 100" className="h-full w-full" aria-label={`${type} ${plate}`} role="img">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
          <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.body[0]} />
            <stop offset="55%" stopColor={palette.body[1]} />
            <stop offset="100%" stopColor={palette.body[2]} />
          </linearGradient>
          <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity=".9" />
            <stop offset="100%" stopColor="#64748b" stopOpacity=".8" />
          </linearGradient>
        </defs>
        <rect width="160" height="100" fill={`url(#${uid}-bg)`} />
        <circle cx="135" cy="18" r="30" fill="#10b981" opacity=".08" />
        <path d="M0 77h160" stroke="#cbd5e1" strokeWidth="1" />
        <path d="M8 92h144" stroke="#cbd5e1" strokeDasharray="4 6" strokeWidth="1.4" opacity=".7" />
        <path
          d="M25 68 27 58q2-8 12-10l17-3 16-16q4-5 14-5h22q8 0 13 5l14 16 12 2q7 2 8 10l1 12q0 4-5 4H30q-5 0-5-5Z"
          fill={`url(#${uid}-body)`}
          stroke="#0f172a"
          strokeOpacity=".18"
        />
        <path d="M77 32 88 29h18l10 15H75l2-12Z" fill={`url(#${uid}-glass)`} opacity=".85" />
        <path d="M119 30l7 2 10 12h-18l1-14Z" fill={`url(#${uid}-glass)`} opacity=".7" />
        <path d="M31 59q62-8 122 0" stroke="#fff" strokeOpacity=".25" strokeWidth="1.5" fill="none" />
        <path d="M74 47v23M107 46v25" stroke="#0f172a" strokeOpacity=".18" strokeWidth="1" />
        <rect x="141" y="54" width="8" height="5" rx="2" fill="#fef3c7" stroke="#d97706" strokeWidth=".6" />
        <rect x="25" y="54" width="7" height="5" rx="2" fill="#fecaca" stroke="#dc2626" strokeWidth=".6" />
        <circle cx="54" cy="77" r="11" fill="#0f172a" />
        <circle cx="54" cy="77" r="5.2" fill="#94a3b8" />
        <circle cx="54" cy="77" r="2" fill="#e2e8f0" />
        <circle cx="124" cy="77" r="11" fill="#0f172a" />
        <circle cx="124" cy="77" r="5.2" fill="#94a3b8" />
        <circle cx="124" cy="77" r="2" fill="#e2e8f0" />
        <g opacity=".9">
          <rect x="31" y="62" width="31" height="10" rx="1.5" fill="#0b1220" />
          <text x="46.5" y="69.3" fontSize="4.6" fontFamily="JetBrains Mono, monospace" fontWeight="700" fill="#e2e8f0" textAnchor="middle">
            ID ····
          </text>
        </g>
        <g stroke="#f8fafc" strokeOpacity=".35" strokeWidth=".8">
          <path d="M96 58h30" />
        </g>
      </svg>
      {showLabel && (
        <span className="absolute bottom-1.5 left-1.5 rounded-md bg-white/85 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-slate-600 backdrop-blur">
          {type}
        </span>
      )}
    </div>
  );
}
