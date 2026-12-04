import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

const tones = {
  park: {
    icon: 'bg-park-50 text-park-600 ring-park-100',
    accent: 'bg-park-500',
    glow: 'bg-park-400/10',
    trend: 'bg-park-50 text-park-700',
  },
  rose: {
    icon: 'bg-rose-50 text-rose-600 ring-rose-100',
    accent: 'bg-rose-500',
    glow: 'bg-rose-400/10',
    trend: 'bg-rose-50 text-rose-700',
  },
  amber: {
    icon: 'bg-amber-50 text-amber-600 ring-amber-100',
    accent: 'bg-amber-500',
    glow: 'bg-amber-400/10',
    trend: 'bg-amber-50 text-amber-700',
  },
  navy: {
    icon: 'bg-navy-50 text-navy-700 ring-navy-100',
    accent: 'bg-navy-700',
    glow: 'bg-navy-500/10',
    trend: 'bg-navy-50 text-navy-700',
  },
  sky: {
    icon: 'bg-sky-50 text-sky-600 ring-sky-100',
    accent: 'bg-sky-500',
    glow: 'bg-sky-400/10',
    trend: 'bg-sky-50 text-sky-700',
  },
  slate: {
    icon: 'bg-slate-100 text-slate-600 ring-slate-200',
    accent: 'bg-slate-400',
    glow: 'bg-slate-400/10',
    trend: 'bg-slate-100 text-slate-600',
  },
};

function Sparkline({ data, color = '#10b981' }) {
  if (!data || data.length < 2) return null;
  const width = 76;
  const height = 28;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const points = data
    .map((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - 3 - ((value - min) / span) * (height - 8);
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="opacity-80" aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle
        cx={width}
        cy={height - 3 - ((data[data.length - 1] - min) / span) * (height - 8)}
        r="2.4"
        fill={color}
      />
    </svg>
  );
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  tone = 'park',
  trend,
  trendLabel,
  footer,
  to,
  sparkline,
  sparkColor,
  suffix,
  className = '',
  valueClassName = '',
}) {
  const theme = tones[tone] || tones.park;
  const Wrapper = to ? Link : 'div';
  const trendIcon =
    trend > 0 ? <ArrowUpRight size={12} /> : trend < 0 ? <ArrowDownRight size={12} /> : <Minus size={12} />;

  return (
    <Wrapper
      {...(to ? { to } : {})}
      className={`card card-hover group relative block overflow-hidden p-5 ${className}`}
    >
      <span className={`absolute -right-8 -top-10 h-28 w-28 rounded-full blur-2xl ${theme.glow}`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-semibold text-slate-500">{title}</p>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className={`whitespace-nowrap text-[30px] font-extrabold leading-none tracking-[-0.03em] text-navy-950 tabular-nums ${valueClassName}`}>
              {value}
            </span>
            {suffix && <span className="text-xs font-semibold text-slate-400">{suffix}</span>}
          </div>
        </div>
        {Icon && (
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ring-inset ${theme.icon}`}>
            <Icon size={20} strokeWidth={1.9} />
          </span>
        )}
      </div>

      <div className="relative mt-4 flex min-h-[24px] items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {typeof trend === 'number' && (
            <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-[10.5px] font-bold ${theme.trend}`}>
              {trendIcon}
              {Math.abs(trend)}%
            </span>
          )}
          <span className="text-[11px] text-slate-400">{trendLabel || footer}</span>
        </div>
        {sparkline && <Sparkline data={sparkline} color={sparkColor || '#10b981'} />}
      </div>
    </Wrapper>
  );
}
