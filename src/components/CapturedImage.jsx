import React from 'react';
import { Camera, ShieldCheck } from 'lucide-react';
import { formatTime } from '../utils/formatters';

/** Displays a still captured from the browser device camera. */
export default function CapturedImage({
  src,
  timestamp = new Date(),
  cameraName = 'Device camera',
  compact = false,
  aspect = 'aspect-video',
  className = '',
}) {
  if (!src) return null;
  return (
    <div className={`relative overflow-hidden rounded-xl border border-white/10 bg-navy-950 ${aspect} ${className}`}>
      <img src={src} alt="Captured from device camera" className="h-full w-full object-cover" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(2,6,23,0.35)_100%)]" />

      {!compact && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-navy-950/85 to-transparent px-3 pb-6 pt-3">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-navy-950/70 px-2 py-1 font-mono text-[9px] font-semibold text-slate-200 ring-1 ring-white/10">
            <Camera size={10} /> DEVICE FRAME
          </span>
          <span className="rounded-md bg-park-500/15 px-1.5 py-1 text-[8px] font-bold uppercase tracking-[0.1em] text-park-300 ring-1 ring-park-400/25">
            Captured
          </span>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-navy-950/90 to-transparent px-3 pb-2.5 pt-8">
        <p className="truncate text-[9.5px] font-medium text-slate-200">{cameraName}</p>
        <div className="text-right">
          <p className="font-mono text-[9px] text-slate-300">{formatTime(timestamp)} WIB</p>
          <p className="flex items-center justify-end gap-1 font-mono text-[7px] text-slate-500">
            <ShieldCheck size={7} /> LOCAL FRAME
          </p>
        </div>
      </div>
    </div>
  );
}
