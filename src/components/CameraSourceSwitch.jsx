import React from 'react';
import { ScanLine, Camera } from 'lucide-react';

export default function CameraSourceSwitch({ mode, onChange, disabled = false }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
      <button
        type="button"
        onClick={() => onChange('simulation')}
        disabled={disabled}
        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[10px] font-semibold transition disabled:opacity-50 ${
          mode === 'simulation' ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <ScanLine size={12} />
        Simulated feed
      </button>
      <button
        type="button"
        onClick={() => onChange('device')}
        disabled={disabled}
        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[10px] font-semibold transition disabled:opacity-50 ${
          mode === 'device' ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <Camera size={12} />
        Device camera
      </button>
    </div>
  );
}
