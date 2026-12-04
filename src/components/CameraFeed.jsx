import React, { useId, useMemo } from 'react';
import { Camera, Circle, VideoOff, ScanLine } from 'lucide-react';
import { formatTime } from '../utils/formatters';

const scenePalettes = [
  ['#0f1d30', '#17283e', '#1f3450'],
  ['#101c2b', '#182b3f', '#22364d'],
  ['#0c1926', '#142738', '#1d3044'],
];

function paletteFor(plate) {
  const sum = String(plate)
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return scenePalettes[sum % scenePalettes.length];
}

export default function CameraFeed({
  plate = 'BP 1234 AB',
  cameraId = 'CAM-ENTRY-01',
  cameraName = 'Gate Masuk A',
  status = 'online',
  timestamp = new Date(),
  detecting = false,
  confidence,
  compact = false,
  className = '',
  aspect = 'aspect-video',
  direction = 'entry',
}) {
  const uid = useId().replace(/:/g, '');
  const palette = useMemo(() => paletteFor(plate), [plate]);
  const offline = status === 'offline';
  const color = '#10b981';

  const plateText = plate || '— — — —';

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-navy-950 ${aspect} ${className}`}
      aria-label={`Simulated camera feed for ${cameraId}`}
    >
      <svg viewBox="0 0 640 360" className="absolute inset-0 h-full w-full" role="img" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette[0]} />
            <stop offset="100%" stopColor={palette[1]} />
          </linearGradient>
          <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#23364b" />
            <stop offset="100%" stopColor="#0a101a" />
          </linearGradient>
          <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5a687a" />
            <stop offset="34%" stopColor="#2e3c4e" />
            <stop offset="78%" stopColor="#182431" />
            <stop offset="100%" stopColor="#0d151e" />
          </linearGradient>
          <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9ec5d8" stopOpacity=".5" />
            <stop offset="55%" stopColor="#35546b" stopOpacity=".55" />
            <stop offset="100%" stopColor="#0c1722" stopOpacity=".8" />
          </linearGradient>
          <linearGradient id={`${uid}-taillight`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <radialGradient id={`${uid}-light`} cx="50%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#fef3c7" stopOpacity=".28" />
            <stop offset="100%" stopColor="#fef3c7" stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}-blur`}>
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>

        <rect width="640" height="360" fill={`url(#${uid}-wall)`} />
        <rect y="238" width="640" height="122" fill={`url(#${uid}-floor)`} />

        {/* Ceiling / ambient lighting */}
        <rect x="0" y="0" width="640" height="44" fill="#08111d" opacity=".7" />
        <g opacity=".85">
          <rect x="88" y="12" width="112" height="7" rx="3.5" fill="#fef9c3" opacity=".75" />
          <rect x="88" y="12" width="112" height="18" rx="9" fill="#fef9c3" opacity=".12" filter={`url(#${uid}-blur)`} />
          <rect x="432" y="12" width="112" height="7" rx="3.5" fill="#fef9c3" opacity=".6" />
          <rect x="432" y="12" width="112" height="18" rx="9" fill="#fef9c3" opacity=".1" filter={`url(#${uid}-blur)`} />
        </g>
        <rect width="640" height="360" fill={`url(#${uid}-light)`} />

        {/* Back wall structure */}
        <g stroke="#94a3b8" strokeOpacity=".08" strokeWidth="1.4">
          <path d="M0 74h640M0 120h640M0 166h640M0 212h640" />
          <path d="M78 0v238M188 0v238M452 0v238M562 0v238" />
        </g>

        {/* Garage pillars */}
        <g>
          <rect x="42" y="66" width="46" height="178" fill="#0b1522" opacity=".85" />
          <rect x="42" y="66" width="46" height="10" fill="#334155" opacity=".5" />
          <rect x="552" y="66" width="46" height="178" fill="#0b1522" opacity=".7" />
          <rect x="552" y="66" width="46" height="10" fill="#334155" opacity=".4" />
          <path d="M50 78h30v8H50zM560 78h30v8h-30z" fill="#f59e0b" opacity=".25" />
        </g>

        {/* Signage */}
        <g opacity=".65">
          <rect x="276" y="72" width="88" height="42" rx="6" fill="#0b1522" stroke="#334155" strokeWidth="1.2" />
          <text x="320" y="92" fontSize="20" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif" fill="#34d399" textAnchor="middle">
            P
          </text>
          <text x="320" y="104" fontSize="6.5" letterSpacing="1.2" fontFamily="JetBrains Mono, monospace" fill="#94a3b8" textAnchor="middle">
            PARKIX · LANE {direction === 'exit' ? 'OUT' : 'IN'}
          </text>
        </g>

        {/* Floor markings */}
        <g stroke="#e2e8f0" strokeOpacity=".13" strokeWidth="2">
          <path d="M270 352 296 238M370 352 344 238M180 330 232 238M460 330 408 238" />
          <path d="M110 252h48M482 252h48" strokeOpacity=".09" strokeWidth="4" />
        </g>
        <ellipse cx="330" cy="326" rx="178" ry="25" fill="#000" opacity=".45" filter={`url(#${uid}-blur)`} />

        {/* Vehicle rear */}
        <g opacity={offline ? '.4' : '1'}>
          <path
            d="M204 286c0-14 4-26 9-38l8-25c4-12 14-20 27-22l19-3 9-23c3-8 11-13 20-13h50c9 0 17 5 20 13l9 23 19 3c13 2 23 10 27 22l8 25c5 12 9 24 9 38v14c0 9-7 16-16 16H220c-9 0-16-7-16-16v-14Z"
            fill={`url(#${uid}-body)`}
            stroke="#94a3b8"
            strokeOpacity=".22"
            strokeWidth="1.5"
          />
          <path
            d="M283 175l10-30c2-6 8-10 15-10h47c7 0 13 4 15 10l10 30H283Z"
            fill={`url(#${uid}-body)`}
            stroke="#94a3b8"
            strokeOpacity=".14"
          />
          <path
            d="M291 170l8-24c1-4 5-7 10-7h43c5 0 9 3 10 7l8 24H291Z"
            fill={`url(#${uid}-glass)`}
            stroke="#e2e8f0"
            strokeOpacity=".12"
          />
          <path d="M300 147h67" stroke="#e2e8f0" strokeOpacity=".25" strokeWidth="1" />
          <path d="M262 194h141" stroke="#e2e8f0" strokeOpacity=".08" />
          <path d="M242 232h186" stroke="#e2e8f0" strokeOpacity=".12" />

          {/* Roof highlight */}
          <path d="M281 173c26-6 70-6 98 0" stroke="#f8fafc" strokeOpacity=".16" strokeWidth="2" fill="none" />

          {/* Tail lights */}
          <g>
            <rect x="216" y="226" width="48" height="22" rx="6" fill={`url(#${uid}-taillight)`} opacity=".95" />
            <rect x="216" y="226" width="48" height="22" rx="6" fill="#ef4444" opacity=".2" filter={`url(#${uid}-blur)`} />
            <rect x="403" y="226" width="48" height="22" rx="6" fill={`url(#${uid}-taillight)`} opacity=".95" />
            <rect x="403" y="226" width="48" height="22" rx="6" fill="#ef4444" opacity=".2" filter={`url(#${uid}-blur)`} />
            <path d="M222 233h34M410 233h34" stroke="#fecaca" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Bumper & reflectors */}
          <path d="M214 268c38 10 194 10 232 0l4 22c0 8-7 14-15 14H225c-8 0-15-6-15-14l4-22Z" fill="#0c1520" opacity=".75" />
          <rect x="232" y="282" width="22" height="4" rx="2" fill="#fecaca" opacity=".4" />
          <rect x="420" y="282" width="22" height="4" rx="2" fill="#fecaca" opacity=".4" />

          {/* License plate */}
          <g>
            <rect x="292" y="243" width="96" height="35" rx="4" fill="#f8fafc" opacity=".12" filter={`url(#${uid}-blur)`} />
            <rect x="277" y="245" width="126" height="31" rx="3" fill="#060a10" stroke="#cbd5e1" strokeWidth="1.4" strokeOpacity=".75" />
            <text
              x="340"
              y="265.5"
              fontSize="14.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              letterSpacing="0.6"
              fill="#f8fafc"
              textAnchor="middle"
            >
              {plateText}
            </text>
            <circle cx="283" cy="250.5" r="1" fill="#64748b" />
            <circle cx="397" cy="250.5" r="1" fill="#64748b" />
          </g>

          {/* Brand emblem */}
          <circle cx="340" cy="226" r="9" fill="#0b1522" stroke="#94a3b8" strokeOpacity=".25" />
          <path d="M336 231v-9h4.4c2.1 0 3.4 1.2 3.4 3 0 1.8-1.3 3-3.4 3h-1.8v3H336Z" fill="#94a3b8" opacity=".55" />
        </g>

        {/* Camera sensor overlay grid */}
        <g stroke="#e2e8f0" strokeOpacity=".05">
          <path d="M0 180h640M320 0v360" />
        </g>
        <rect width="640" height="360" fill="url(#grid)" opacity="0" />
      </svg>

      {/* Film grain / vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(2,6,23,0.42)_100%)]" />

      {/* Top bar */}
      {!compact && (
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-navy-950/85 to-transparent px-3 pb-6 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-navy-950/70 px-2 py-1 font-mono text-[9px] font-semibold tracking-wide text-slate-200 ring-1 ring-white/10">
              <Camera size={10} />
              {cameraId}
            </span>
            <span className="rounded-md bg-amber-400/15 px-1.5 py-1 text-[8px] font-bold uppercase tracking-[0.1em] text-amber-300 ring-1 ring-amber-400/25">
              Simulated feed
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-navy-950/70 px-2 py-1 font-mono text-[9px] font-semibold text-rose-300 ring-1 ring-white/10">
            <Circle size={7} className="animate-pulse fill-rose-400 text-rose-400" />
            REC
          </span>
        </div>
      )}

      {/* Live detection overlay */}
      {detecting && !offline && (
        <>
          <div className="pointer-events-none absolute left-[38%] top-[62%] h-[20%] w-[24%] animate-pulse-soft">
            <span className="absolute -left-1 -top-1 h-4 w-4 border-l-2 border-t-2 border-park-400" />
            <span className="absolute -right-1 -top-1 h-4 w-4 border-r-2 border-t-2 border-park-400" />
            <span className="absolute -bottom-1 -left-1 h-4 w-4 border-b-2 border-l-2 border-park-400" />
            <span className="absolute -bottom-1 -right-1 h-4 w-4 border-b-2 border-r-2 border-park-400" />
            <span className="absolute inset-x-0 top-1/2 h-px bg-park-400/80 shadow-[0_0_8px_2px_rgba(52,211,153,0.5)]" />
            <span className="absolute -top-6 left-0 whitespace-nowrap rounded bg-park-500 px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider text-white">
              PLATE {confidence ? `${confidence.toFixed(1)}%` : 'DETECTED'}
            </span>
          </div>
          <div className="absolute inset-x-0 top-0 h-full animate-scan bg-gradient-to-b from-transparent via-park-400/10 to-transparent" />
        </>
      )}

      {/* Offline overlay */}
      {offline && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-950/65 backdrop-blur-[2px]">
          <VideoOff size={22} className="text-slate-400" />
          <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-slate-300">Camera offline</p>
          <p className="mt-0.5 font-mono text-[9px] text-slate-500">{cameraId}</p>
        </div>
      )}

      {/* Bottom monitor bar */}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-navy-950/90 via-navy-950/55 to-transparent px-3 pb-2.5 pt-8">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold text-slate-200">{cameraName}</p>
          <p className="mt-0.5 flex items-center gap-1 font-mono text-[8.5px] text-slate-400">
            <ScanLine size={9} className="text-park-400" />
            ALPR ENGINE · {detecting ? 'PROCESSING' : 'STANDBY'}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[10px] font-semibold tabular-nums text-slate-200">{formatTime(timestamp)} WIB</p>
          <p className="font-mono text-[8px] text-slate-500">{new Date(timestamp).toLocaleDateString('id-ID')}</p>
        </div>
      </div>
    </div>
  );
}
