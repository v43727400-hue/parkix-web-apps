import React, { useState } from 'react';
import {
  Camera,
  VideoOff,
  RefreshCw,
  ShieldCheck,
  Loader2,
  AlertTriangle,
  Radio,
  ScanLine,
} from 'lucide-react';
import useCamera from '../hooks/useCamera';
import { formatTime } from '../utils/formatters';

/**
 * Real device-camera capture panel (webcam or USB camera).
 * Uses the browser MediaDevices API and asks for permission explicitly.
 * This component only captures frames; ALPR inference remains simulated unless
 * the local AI backend is connected.
 */
export default function LiveCameraPanel({
  onCapture,
  captureLabel = 'Capture & recognize',
  disabled = false,
  className = '',
  aspect = 'aspect-video',
}) {
  const camera = useCamera();
  const [capturing, setCapturing] = useState(false);

  const handleCapture = () => {
    if (disabled) return;
    const frame = camera.capture();
    if (!frame) {
      camera.start(camera.activeDeviceId || undefined);
      return;
    }
    setCapturing(true);
    if (onCapture) onCapture(frame);
    setTimeout(() => setCapturing(false), 350);
  };

  const handleDeviceChange = (event) => {
    const deviceId = event.target.value;
    if (deviceId) camera.switchDevice(deviceId);
  };

  return (
    <div className={`overflow-hidden rounded-xl border border-white/10 bg-navy-950 ${className}`}>
      <div className={`relative ${aspect} w-full`}>
        {camera.isActive ? (
          <>
            <video
              ref={camera.videoRef}
              className="absolute inset-0 h-full w-full object-cover"
              autoPlay
              playsInline
              muted
              aria-label="Live device camera preview"
            />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_48%,rgba(2,6,23,0.4)_100%)]" />
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-navy-950/85 to-transparent px-3 pb-6 pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-navy-950/70 px-2 py-1 font-mono text-[9px] font-semibold tracking-wide text-slate-200 ring-1 ring-white/10">
                  <Camera size={10} />
                  DEVICE CAMERA
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-park-500/15 px-1.5 py-1 text-[8px] font-bold uppercase tracking-[0.1em] text-park-300 ring-1 ring-park-400/25">
                  <span className="h-1 w-1 animate-pulse rounded-full bg-park-400" />
                  Live
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-navy-950/70 px-2 py-1 font-mono text-[9px] font-semibold text-rose-300 ring-1 ring-white/10">
                <Radio size={8} className="animate-pulse" />
                {formatTime(new Date())} WIB
              </span>
            </div>

            <div className="pointer-events-none absolute left-[34%] top-[34%] h-[32%] w-[32%]">
              <span className="absolute -left-1 -top-1 h-4 w-4 border-l-2 border-t-2 border-park-400/80" />
              <span className="absolute -right-1 -top-1 h-4 w-4 border-r-2 border-t-2 border-park-400/80" />
              <span className="absolute -bottom-1 -left-1 h-4 w-4 border-b-2 border-l-2 border-park-400/80" />
              <span className="absolute -bottom-1 -right-1 h-4 w-4 border-b-2 border-r-2 border-park-400/80" />
              <span className="absolute inset-x-0 top-1/2 h-px bg-park-400/40" />
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-navy-950/90 via-navy-950/55 to-transparent px-3 pb-2.5 pt-8">
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold text-slate-200">{camera.deviceLabel || 'Device camera'}</p>
                <p className="mt-0.5 flex items-center gap-1 font-mono text-[8px] text-slate-400">
                  <ScanLine size={9} className="text-park-400" /> LOCAL CAPTURE · {camera.resolution || 'Video'}
                </p>
              </div>
              <span className="flex items-center gap-1 rounded bg-white/10 px-1.5 py-1 text-[8px] font-medium text-slate-300">
                <ShieldCheck size={9} /> not uploaded
              </span>
            </div>
            {capturing && <div className="pointer-events-none absolute inset-0 animate-pulse bg-white/20" />}
          </>
        ) : camera.status === 'requesting' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#1e293b,#060b13)] px-6 text-center">
            <Loader2 size={26} className="animate-spin text-park-400" />
            <p className="mt-3 text-[12px] font-semibold text-white">Requesting camera permission…</p>
            <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-slate-400">
              Allow the browser camera prompt to start the live preview.
            </p>
          </div>
        ) : camera.status === 'unsupported' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#1e293b,#060b13)] px-6 text-center">
            <VideoOff size={24} className="text-slate-400" />
            <p className="mt-3 text-[12px] font-semibold text-white">Camera API unavailable</p>
            <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-slate-400">
              Open the dashboard on <span className="font-mono text-slate-300">localhost</span> or HTTPS in Chrome,
              Edge or Firefox to use a device camera.
            </p>
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#1e293b,#060b13)] px-6 text-center">
            <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-park-300">
              <Camera size={25} />
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-navy-950 bg-park-400" />
            </div>
            <p className="mt-3 text-[13px] font-bold text-white">Use this device's camera</p>
            <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-slate-400">
              Grant browser access to the built-in webcam, a USB camera or another video input. Frames stay on this
              laptop and are never uploaded by the dashboard.
            </p>
            {camera.error && (
              <p className="mt-2 flex max-w-xs items-start gap-1.5 rounded-lg border border-rose-400/20 bg-rose-500/10 px-2.5 py-2 text-left text-[9.5px] leading-relaxed text-rose-200">
                <AlertTriangle size={11} className="mt-0.5 shrink-0" />
                {camera.error}
              </p>
            )}
            <button
              type="button"
              onClick={() => camera.start(camera.activeDeviceId || undefined)}
              className="btn-primary btn-sm mt-3"
            >
              <Camera size={13} />
              {camera.status === 'error' ? 'Try camera permission again' : 'Request camera access'}
            </button>
            <span className="mt-2 flex items-center gap-1 text-[8px] font-medium text-slate-500">
              <ShieldCheck size={9} /> You can revoke access from the browser site settings.
            </span>
          </div>
        )}
      </div>

      {camera.isActive && (
        <div className="flex flex-col gap-2 border-t border-white/10 bg-white/[0.045] p-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <label className="mb-1 block text-[8px] font-bold uppercase tracking-[0.1em] text-slate-500" htmlFor="device-camera-select">
              Camera device
            </label>
            <select
              id="device-camera-select"
              value={camera.activeDeviceId}
              onChange={handleDeviceChange}
              className="select h-9 w-full border-white/10 bg-navy-900 text-[10.5px] text-slate-200"
            >
              {camera.devices.length === 0 && <option value={camera.activeDeviceId}>Current camera</option>}
              {camera.devices.map((device, index) => (
                <option key={device.deviceId || index} value={device.deviceId}>
                  {device.label || `Camera ${index + 1}`}
                </option>
              ))}
            </select>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:pt-4">
            <button
              type="button"
              onClick={() => camera.refreshDevices()}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:bg-white/[0.07] hover:text-white"
              title="Refresh camera list"
              aria-label="Refresh camera list"
            >
              <RefreshCw size={13} />
            </button>
            <button
              type="button"
              onClick={camera.stop}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
              title="Stop camera"
              aria-label="Stop camera"
            >
              <VideoOff size={13} />
            </button>
            <button
              type="button"
              onClick={handleCapture}
              disabled={disabled || capturing}
              className="btn-primary btn-sm h-9 flex-1 sm:flex-none"
            >
              {capturing ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
              {disabled ? 'Processing…' : captureLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
