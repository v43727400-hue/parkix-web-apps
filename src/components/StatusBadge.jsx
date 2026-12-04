import React from 'react';

const tones = {
  green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  rose: 'border-rose-200 bg-rose-50 text-rose-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-700',
  sky: 'border-sky-200 bg-sky-50 text-sky-700',
  slate: 'border-slate-200 bg-slate-100 text-slate-600',
  navy: 'border-navy-200 bg-navy-50 text-navy-700',
  violet: 'border-violet-200 bg-violet-50 text-violet-700',
};

const dots = {
  green: 'bg-emerald-500',
  rose: 'bg-rose-500',
  amber: 'bg-amber-500',
  sky: 'bg-sky-500',
  slate: 'bg-slate-400',
  navy: 'bg-navy-500',
  violet: 'bg-violet-500',
};

const toneFor = (value = '') => {
  const key = String(value).toLowerCase().trim();
  if ([
    'available', 'active', 'online', 'verified', 'completed', 'complete', 'confirmed', 'connected',
    'loaded', 'in sync', 'synced', 'paid', 'ready', 'valid', 'valid format', 'recognized', 'approved',
    'matched', 'exit complete', 'high', 'normal', 'success', 'parked',
  ].includes(key)) return 'green';
  if (['occupied', 'offline', 'invalid', 'invalid format', 'rejected', 'error', 'cancelled', 'failed', 'very low'].includes(key)) return 'rose';
  if ([
    'reserved', 'pending', 'warning', 'low confidence', 'unverified', 'attention', 'maintenance',
    'expired', 'needs review', 'manual review', 'manual match', 'awaiting sensor', 'low', 'mock engine', 'simulation',
  ].includes(key)) return 'amber';
  if (['processing', 'recognizing', 'capturing', 'detecting', 'scanning', 'entry', 'live', 'matching', 'awaiting capture'].includes(key)) return 'sky';
  if (['inactive', 'disabled', 'closed', 'voided', 'no traffic', 'unknown'].includes(key)) return 'slate';
  return 'slate';
};

export default function StatusBadge({ status, label, tone, className = '', dot = true, pulse = false }) {
  const display = label ?? status ?? '—';
  const resolvedTone = tone || toneFor(status ?? display);
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none ${tones[resolvedTone]} ${className}`}
    >
      {dot && (
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dots[resolvedTone]} ${pulse ? 'animate-pulse' : ''}`} />
      )}
      {display}
    </span>
  );
}
