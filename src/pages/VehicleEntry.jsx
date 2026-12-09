import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  ScanLine,
  Check,
  Loader2,
  AlertTriangle,
  Info,
  ArrowRightToLine,
  SquareParking,
  ShieldCheck,
  Cpu,
  Clock3,
  UserRound,
  CarFront,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  DoorOpen,
  ChevronDown,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import CameraFeed from '../components/CameraFeed';
import LiveCameraPanel from '../components/LiveCameraPanel';
import CapturedImage from '../components/CapturedImage';
import CameraSourceSwitch from '../components/CameraSourceSwitch';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import PlateInput from '../components/PlateInput';
import StatusBadge from '../components/StatusBadge';
import VehicleThumb from '../components/VehicleThumb';
import { useApp } from '../context/AppContext';
import { simulateAlprCapture } from '../services/api';
import { validatePlate } from '../utils/plateValidator';
import { formatDateTime, formatTime } from '../utils/formatters';
import { cameraSeed } from '../data/mockData';

const SCAN_PRESETS = [
  { value: 'random', label: 'Random scenario' },
  { value: 'registered', label: 'Registered · 1-digit (BK 7 QM)' },
  { value: 'unregistered', label: 'Unregistered · 2-digit (BL 42 QX)' },
  { value: 'duplicate', label: 'Already parked · duplicate' },
  { value: 'low', label: 'Low confidence · 2-digit (AA 52 KR)' },
  { value: 'invalid', label: 'Invalid OCR result' },
];

const PRESET_CASES = {
  registered: { plate: 'BK 7 QM', rawText: 'BK7QM', confidence: 97.4, result: 'valid' },
  unregistered: { plate: 'BL 42 QX', rawText: 'BL42QX', confidence: 95.8, result: 'valid' },
  duplicate: { plate: 'BP 1234 AB', rawText: 'BP1234AB', confidence: 98.1, result: 'valid' },
  low: { plate: 'AA 52 KR', rawText: 'AA 52 KR', confidence: 76.2, result: 'low_confidence' },
  invalid: { plate: 'BK 12A4 XZ', rawText: 'BK 12A4 XZ', confidence: 68.4, result: 'invalid_format' },
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function VehicleEntry() {
  const navigate = useNavigate();
  const {
    vehicles,
    slots,
    transactions,
    settings,
    createEntry,
    addAlprLog,
    pushToast,
  } = useApp();

  const entryCameras = cameraSeed.filter((camera) => camera.id.startsWith('CAM-ENTRY'));
  const [cameraId, setCameraId] = useState(entryCameras[0].id);
  const camera = entryCameras.find((item) => item.id === cameraId) || entryCameras[0];
  const [cameraSource, setCameraSource] = useState('simulation');
  const [capturedFrame, setCapturedFrame] = useState(null);
  const [preset, setPreset] = useState('registered');
  const [phase, setPhase] = useState('idle');
  const [scanStep, setScanStep] = useState(0);
  const [result, setResult] = useState(null);
  const [plate, setPlate] = useState('');
  const [owner, setOwner] = useState('');
  const [vehicleType, setVehicleType] = useState('SUV');
  const [slotId, setSlotId] = useState('');
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const scanToken = useRef(0);

  const availableSlots = useMemo(() => slots.filter((slot) => slot.status === 'available'), [slots]);
  const validation = validatePlate(plate);
  const normalized = validation.valid ? validation.normalized : '';
  const matchedVehicle = normalized ? vehicles.find((vehicle) => vehicle.plate === normalized) : null;
  const activeConflict = normalized
    ? transactions.find((trx) => trx.plate === normalized && trx.status === 'Active')
    : null;
  const selectedSlot = slots.find((slot) => slot.id === slotId);
  const slotAvailable = selectedSlot?.status === 'available';
  const threshold = settings?.alpr?.confidenceThreshold ?? 85;
  const needsManualReview = Boolean(result) && (result.confidence < threshold || !result.valid);
  const isInactive = matchedVehicle?.status === 'Inactive';
  const canSubmit =
    phase === 'review' &&
    validation.valid &&
    slotAvailable &&
    !activeConflict &&
    !isInactive &&
    (matchedVehicle || (owner.trim() && vehicleType)) &&
    (!needsManualReview || reviewConfirmed);

  useEffect(() => {
    return () => {
      scanToken.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!availableSlots.some((slot) => slot.id === slotId)) {
      setSlotId(availableSlots[0]?.id || '');
    }
  }, [availableSlots, slotId]);

  useEffect(() => {
    if (matchedVehicle) {
      setOwner(matchedVehicle.owner);
      setVehicleType(matchedVehicle.type);
    }
  }, [matchedVehicle]);

  const statusForStep = (index) => {
    if (phase === 'submitted') return 'done';
    if (phase === 'scanning') {
      if (index < scanStep) return 'done';
      if (index === scanStep) return 'active';
      return 'pending';
    }
    if (phase === 'review' && result) {
      if (index <= 4) return 'done';
      if (index === 5) return validation.valid ? 'done' : 'error';
      if (index === 6) return matchedVehicle ? 'done' : 'warning';
      if (index === 7) return slotAvailable ? 'done' : 'error';
      return 'pending';
    }
    return 'pending';
  };

  const steps = [
    { title: 'Vehicle detected', description: 'Entrance sensor triggered by approaching vehicle' },
    { title: 'Image captured', description: `${camera.id} frame sent to the laptop` },
    { title: 'YOLOv8n plate detection', description: 'Bounding box located around the plate region' },
    { title: 'Plate image cropped', description: 'ROI crop prepared for the OCR engine' },
    { title: 'EasyOCR recognition', description: 'Indonesian characters extracted with confidence' },
    { title: 'Plate format validation', description: '^[A-Z]{2}\\s?\\d{1,4}\\s?[A-Z]{2}$ · 2-letter region + 1–4 digits' },
    {
      title: 'Vehicle registry lookup',
      description: matchedVehicle ? `${matchedVehicle.owner} · registered` : 'No record — new vehicle will be created',
    },
    { title: 'Parking availability', description: `${availableSlots.length} slots available · ${slotId || 'auto-assign'}` },
    {
      title: 'Entry timestamp recorded',
      description: phase === 'submitted' ? formatDateTime(submitted?.transaction.entryTime) : 'Pending confirmation',
    },
    {
      title: 'Slot status updated',
      description: phase === 'submitted' ? `Slot ${submitted?.transaction.slotId} → occupied` : `Slot ${slotId || '—'} awaiting update`,
    },
  ];

  const runScan = async (frame = null) => {
    if (phase === 'scanning' || phase === 'submitted') return;
    scanToken.current += 1;
    const token = scanToken.current;
    setPhase('scanning');
    setScanStep(0);
    setResult(null);
    setCapturedFrame(frame ? { src: frame, timestamp: new Date().toISOString() } : null);
    setSubmitted(null);
    setSubmitError('');
    setReviewConfirmed(false);

    try {
      for (let index = 1; index <= 5; index += 1) {
        await wait(190);
        if (token !== scanToken.current) return;
        setScanStep(index);
      }
      const captured = await simulateAlprCapture({
        cameraId,
        threshold,
        forcedCase: preset === 'random' ? null : PRESET_CASES[preset],
      });
      if (token !== scanToken.current) return;
      setResult(captured);
      setPlate(captured.plate);
      setPhase('review');
      setScanStep(10);
      addAlprLog({
        ...captured,
        note: `${captured.note} · ${frame ? 'device camera frame · ' : ''}entry workflow simulation`,
      });
      const match = vehicles.find((vehicle) => vehicle.plate === captured.plate);
      if (match) {
        setOwner(match.owner);
        setVehicleType(match.type);
      } else {
        setOwner('');
        setVehicleType('SUV');
      }
      const validNow = validatePlate(captured.plate).valid;
      pushToast(
        validNow
          ? `${captured.plate} recognized with ${captured.confidence.toFixed(1)}% confidence${frame ? ' from the device camera' : ''}.`
          : 'Recognition failed format validation. Manual correction is required.',
        validNow ? 'success' : 'warning',
        validNow ? 'ALPR simulation complete' : 'Manual review required',
      );
    } catch (error) {
      if (token !== scanToken.current) return;
      setPhase('idle');
      pushToast(error.message || 'Simulation could not complete.', 'error');
    }
  };

  const handleConfirm = () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError('');
    setTimeout(() => {
      const response = createEntry({
        plate: normalized,
        slotId,
        owner,
        type: vehicleType,
        vehicleId: matchedVehicle?.id,
        method: 'ALPR',
        note: result
          ? `Simulated ALPR · confidence ${result.confidence.toFixed(1)}%${needsManualReview ? ' · manually reviewed' : ''}`
          : 'Manual entry',
      });
      setSubmitting(false);
      if (!response.ok) {
        setSubmitError(response.error);
        return;
      }
      setSubmitted(response);
      setPhase('submitted');
      pushToast(`Barrier opened (simulated) · ${normalized} assigned to slot ${slotId}.`, 'success', 'Vehicle entry approved');
    }, 700);
  };

  const reset = () => {
    scanToken.current += 1;
    setPhase('idle');
    setScanStep(0);
    setResult(null);
    setCapturedFrame(null);
    setPlate('');
    setOwner('');
    setVehicleType('SUV');
    setReviewConfirmed(false);
    setSubmitted(null);
    setSubmitError('');
    setSlotId(availableSlots[0]?.id || '');
  };

  const handleCameraChange = (value) => {
    if (phase === 'scanning') return;
    setCameraId(value);
    reset();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations · Entrance lane A"
        title="Vehicle entry management"
        description="Capture an approaching vehicle, validate the Indonesian plate and assign an available bay — all processed locally on the laptop."
        actions={
          <>
            <span className="hidden items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10px] font-semibold text-amber-700 sm:flex">
              <Sparkles size={12} />
              Simulated ALPR pipeline
            </span>
            <Link to="/slots" className="btn-secondary">
              <SquareParking size={15} />
              Slot map
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-12 gap-5">
        {/* Camera + pipeline */}
        <div className="col-span-12 space-y-5 min-[1000px]:col-span-7">
          <section className="card overflow-hidden">
            <div className="panel-header">
              <div>
                <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                  Entrance camera
                  <span className="flex items-center gap-1 rounded-full bg-park-50 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-park-700 ring-1 ring-park-200">
                    <span className="h-1 w-1 rounded-full bg-park-500" /> Online
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">Capture a frame to start the local recognition pipeline</p>
              </div>
              <div className="relative">
                <Camera size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={cameraId}
                  onChange={(event) => handleCameraChange(event.target.value)}
                  className="select h-8 w-[220px] pl-7 pr-8 text-[10px] font-semibold"
                  aria-label="Select entrance camera"
                  disabled={phase === 'scanning'}
                >
                  {entryCameras.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.id} · {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <CameraSourceSwitch
                  mode={cameraSource}
                  onChange={(mode) => {
                    if (phase === 'scanning') return;
                    setCameraSource(mode);
                    if (mode === 'simulation') setCapturedFrame(null);
                  }}
                  disabled={phase === 'scanning'}
                />
                <span className="flex items-center gap-1 text-[8.5px] font-medium text-slate-400">
                  <ShieldCheck size={10} className="text-park-600" />
                  {cameraSource === 'device' ? 'Browser permission required' : 'No camera permission needed'}
                </span>
              </div>

              {cameraSource === 'device' ? (
                <LiveCameraPanel
                  disabled={phase === 'scanning' || phase === 'submitted'}
                  captureLabel={phase === 'scanning' ? 'Processing…' : 'Capture & recognize'}
                  onCapture={(frame) => runScan(frame)}
                />
              ) : (
                <CameraFeed
                  plate={result?.plate || ''}
                  cameraId={camera.id}
                  cameraName={`${camera.name} · ${camera.location}`}
                  status={camera.status}
                  timestamp={result?.timestamp || new Date()}
                  detecting={phase === 'scanning' || Boolean(result)}
                  confidence={result?.confidence}
                  direction="entry"
                />
              )}
              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-slate-400" htmlFor="scan-preset">
                    <SlidersHorizontal size={10} /> Simulation preset
                  </label>
                  <select
                    id="scan-preset"
                    value={preset}
                    onChange={(event) => setPreset(event.target.value)}
                    className="select h-9 w-full text-[10.5px] sm:w-[220px]"
                    disabled={phase === 'scanning'}
                  >
                    {SCAN_PRESETS.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                </div>
                {phase === 'submitted' ? (
                  <button type="button" className="btn-secondary" onClick={reset}>
                    <RotateCcw size={14} />
                    Start new entry
                  </button>
                ) : cameraSource === 'simulation' ? (
                  <button type="button" className="btn-primary" onClick={() => runScan()} disabled={phase === 'scanning'}>
                    {phase === 'scanning' ? <Loader2 size={15} className="animate-spin" /> : <ScanLine size={15} />}
                    {phase === 'scanning' ? 'Processing local pipeline…' : 'Capture & recognize'}
                  </button>
                ) : (
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[9.5px] font-medium text-slate-500">
                    Use the device camera capture button above
                  </span>
                )}
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="panel-header">
              <div>
                <h2 className="text-[15px] font-bold tracking-tight text-navy-950">Entry processing pipeline</h2>
                <p className="mt-0.5 text-xs text-slate-500">Ten-stage flow executed by the laptop processing unit</p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-1 font-mono text-[8.5px] font-semibold text-slate-500">YOLOv8n</span>
                <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-1 font-mono text-[8.5px] font-semibold text-slate-500">EasyOCR</span>
                <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-1 text-[8px] font-bold uppercase tracking-wider text-amber-700">Mock engine</span>
              </div>
            </div>
            <div className="p-4">
              <ol className="grid grid-cols-1 gap-x-6 gap-y-0 sm:grid-cols-2">
                {steps.map((step, index) => {
                  const status = statusForStep(index);
                  return (
                    <li key={step.title} className="relative flex gap-2.5 py-2">
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ring-1 ${
                          status === 'done'
                            ? 'bg-park-500 text-white ring-park-500'
                            : status === 'active'
                              ? 'bg-sky-100 text-sky-700 ring-sky-300'
                              : status === 'error'
                                ? 'bg-rose-100 text-rose-600 ring-rose-300'
                                : status === 'warning'
                                  ? 'bg-amber-100 text-amber-700 ring-amber-300'
                                  : 'bg-slate-50 text-slate-400 ring-slate-200'
                        }`}
                      >
                        {status === 'done' ? (
                          <Check size={11} strokeWidth={3} />
                        ) : status === 'active' ? (
                          <Loader2 size={11} className="animate-spin" />
                        ) : status === 'error' ? (
                          <AlertTriangle size={10} />
                        ) : status === 'warning' ? (
                          <Info size={10} />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <div className="min-w-0 pb-1">
                        <p className={`text-[10.5px] font-semibold ${status === 'done' ? 'text-slate-700' : status === 'active' ? 'text-sky-800' : 'text-slate-500'}`}>
                          {step.title}
                        </p>
                        <p className={`mt-0.5 text-[9px] leading-relaxed ${status === 'error' ? 'text-rose-500' : status === 'warning' ? 'text-amber-600' : 'text-slate-400'}`}>
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
            <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1.5 text-[9px] text-slate-400">
                <Info size={10} />
                No YOLOv8n or EasyOCR inference runs in this browser prototype.
              </p>
              <span className="font-mono text-[8.5px] text-slate-400">
                {result ? `Pipeline ${result.processingMs} ms · YOLO ${result.yoloMs} ms · OCR ${result.ocrMs} ms` : 'Awaiting capture'}
              </span>
            </div>
          </section>
        </div>

        {/* Verification panel */}
        <div className="col-span-12 min-[1000px]:col-span-5">
          <section className="card overflow-hidden min-[1000px]:sticky min-[1000px]:top-[86px]">
            <div className="panel-header">
              <div>
                <h2 className="text-[15px] font-bold tracking-tight text-navy-950">Entry verification</h2>
                <p className="mt-0.5 text-xs text-slate-500">Review recognition, assign a slot, then open the gate</p>
              </div>
              <StatusBadge
                status={
                  phase === 'submitted'
                    ? 'Approved'
                    : phase === 'scanning'
                      ? 'Processing'
                      : phase === 'review'
                        ? canSubmit
                          ? 'Ready'
                          : 'Needs review'
                        : 'Awaiting capture'
                }
                pulse={phase === 'scanning'}
              />
            </div>

            {phase === 'submitted' && submitted ? (
              <div className="p-4">
                <div className="relative overflow-hidden rounded-xl border border-park-200 bg-gradient-to-br from-park-50 via-white to-emerald-50/40 p-5 text-center">
                  <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-park-200/40 blur-2xl" />
                  <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-park-500 text-white shadow-lg shadow-park-600/30">
                    <DoorOpen size={26} />
                  </span>
                  <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-park-700">Entry approved</p>
                  <h3 className="mt-1 text-lg font-extrabold tracking-tight text-navy-950">Barrier opened (simulated)</h3>
                  <p className="mt-1 text-[11px] text-slate-500">The vehicle may proceed to the assigned bay.</p>
                  <div className="mt-4 flex justify-center">
                    <LicensePlateDisplay plate={submitted.transaction.plate} size="xl" />
                  </div>
                  <div className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full border border-park-200 bg-white px-3 py-1.5 text-[10px] font-bold text-park-700">
                    <SquareParking size={12} /> Slot {submitted.transaction.slotId}
                  </div>
                </div>

                <div className="mt-4 space-y-0.5 rounded-xl border border-slate-200 px-4 py-2">
                  {[
                    ['Transaction ID', submitted.transaction.id],
                    ['Vehicle owner', submitted.transaction.owner],
                    ['Vehicle type', submitted.transaction.vehicleType],
                    ['Entry time', formatDateTime(submitted.transaction.entryTime)],
                    ['Entry method', 'Simulated ALPR'],
                    ['OCR confidence', result ? `${result.confidence.toFixed(1)}%` : 'Manual'],
                    ['Payment status', 'Pending at exit'],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-4 border-b border-slate-100 py-2 last:border-0">
                      <span className="text-[10px] text-slate-400">{label}</span>
                      <span className={`text-right text-[10.5px] font-semibold text-slate-700 ${label === 'Transaction ID' ? 'font-mono text-[9.5px]' : ''}`}>
                        {value}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button type="button" className="btn-secondary" onClick={reset}>
                    <RotateCcw size={14} />
                    New entry
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => navigate(`/transactions?search=${encodeURIComponent(submitted.transaction.plate)}`)}
                  >
                    View transaction
                    <ArrowUpRight size={14} />
                  </button>
                </div>
                <p className="mt-3 text-center text-[9px] leading-relaxed text-slate-400">
                  Gateway hardware is not connected in this prototype. No real barrier was opened.
                </p>
              </div>
            ) : (
              <div className="space-y-4 p-4 min-[1000px]:max-h-[calc(100vh-180px)] min-[1000px]:overflow-y-auto">
                {result ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="mb-1 text-[8px] font-bold uppercase tracking-wider text-slate-400">
                          {capturedFrame ? 'Device capture' : 'Original capture'}
                        </p>
                        {capturedFrame ? (
                          <CapturedImage
                            src={capturedFrame.src}
                            timestamp={capturedFrame.timestamp}
                            cameraName="Device camera frame"
                            compact
                            aspect="aspect-[4/3]"
                            className="rounded-md"
                          />
                        ) : (
                          <CameraFeed
                            plate={result.plate}
                            cameraId={camera.id}
                            cameraName={camera.name}
                            timestamp={result.timestamp}
                            compact
                            aspect="aspect-[4/3]"
                            className="rounded-md"
                          />
                        )}
                      </div>
                      <div>
                        <p className="mb-1 text-[8px] font-bold uppercase tracking-wider text-slate-400">YOLOv8n crop</p>
                        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md border border-slate-700 bg-[radial-gradient(ellipse_at_center,#1e293b,#060b13)]">
                          <span className="absolute left-1.5 top-1.5 text-[7px] font-mono text-park-400/70">ROI</span>
                          <LicensePlateDisplay plate={result.plate} size="sm" invalid={!validation.valid} />
                          <span className="absolute -bottom-0 left-0 right-0 h-3 bg-gradient-to-t from-park-500/30 to-transparent" />
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[9px] text-slate-400">Confidence</span>
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${result.confidence >= threshold ? 'bg-park-500' : 'bg-amber-500'}`}
                            style={{ width: `${result.confidence}%` }}
                          />
                        </div>
                        <span className="font-mono text-[9.5px] font-bold text-slate-600">{result.confidence.toFixed(1)}%</span>
                      </div>
                      <span className="font-mono text-[8.5px] text-slate-400">{result.processingMs} ms · simulation</span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-6 text-center">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 ring-1 ring-slate-200">
                      <ScanLine size={18} />
                    </span>
                    <p className="mt-2.5 text-[11.5px] font-semibold text-slate-600">No recognition result yet</p>
                    <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                      Use “Capture &amp; recognize” on the entrance camera to run the simulated ALPR pipeline.
                    </p>
                  </div>
                )}

                {submitError && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[10.5px] font-medium text-rose-700">
                    <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                    {submitError}
                  </div>
                )}

                <PlateInput
                  value={plate}
                  onChange={(value) => {
                    setPlate(value);
                    setReviewConfirmed(false);
                  }}
                  raw
                  label="Recognized license plate"
                  helper="Correct the OCR result if needed. Spaces are ignored during validation."
                  required
                />

                {validation.valid && (
                  <div className="rounded-lg border border-park-200 bg-park-50/60 px-3 py-2.5">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold text-park-800">
                      <CheckCircle2 size={12} /> Valid format · {normalized}
                    </p>
                    <p className="mt-0.5 font-mono text-[8.5px] text-park-700/70">INDONESIA · XX XXXX XX · REGEX PASSED</p>
                  </div>
                )}
                {plate && !validation.valid && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold text-rose-700">
                      <XCircle size={12} /> Invalid format — entry blocked
                    </p>
                    <p className="mt-0.5 text-[9.5px] leading-relaxed text-rose-600/80">{validation.error}</p>
                  </div>
                )}

                {activeConflict && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold text-rose-700">
                      <AlertTriangle size={12} /> Vehicle already parked
                    </p>
                    <p className="mt-0.5 text-[9.5px] text-rose-600/80">
                      Active session at slot {activeConflict.slotId}.{' '}
                      <Link to={`/exit?plate=${encodeURIComponent(normalized)}`} className="font-semibold underline">
                        Process exit
                      </Link>
                    </p>
                  </div>
                )}

                {validation.valid && matchedVehicle ? (
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center gap-2.5">
                      <VehicleThumb plate={matchedVehicle.plate} type={matchedVehicle.type} className="h-11 w-14 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] font-bold text-navy-950">{matchedVehicle.owner}</p>
                        <p className="mt-0.5 text-[9.5px] text-slate-400">
                          {matchedVehicle.brand} {matchedVehicle.model} · {matchedVehicle.type} · {matchedVehicle.color}
                        </p>
                      </div>
                      <StatusBadge status={matchedVehicle.status} />
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                      <span className="flex items-center gap-1 text-[9px] text-park-700">
                        <ShieldCheck size={10} /> Registered in vehicle database
                      </span>
                      <span className="font-mono text-[8.5px] text-slate-400">{matchedVehicle.id}</span>
                    </div>
                    {isInactive && (
                      <p className="mt-2 flex items-center gap-1 text-[9.5px] font-medium text-rose-600">
                        <XCircle size={11} /> Registry status is inactive — entry blocked.
                      </p>
                    )}
                  </div>
                ) : validation.valid ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-800">
                      <Info size={12} /> Unregistered vehicle
                    </p>
                    <p className="mt-0.5 text-[9.5px] leading-relaxed text-amber-700/80">
                      This plate is valid but not in the registry. Provide an owner and type — a new vehicle record will be
                      created automatically.
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-[9px] font-semibold text-amber-800" htmlFor="owner-input">Owner name</label>
                        <input
                          id="owner-input"
                          value={owner}
                          onChange={(event) => setOwner(event.target.value)}
                          placeholder="Driver name"
                          className="input h-9 text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[9px] font-semibold text-amber-800" htmlFor="type-input">Vehicle type</label>
                        <select
                          id="type-input"
                          value={vehicleType}
                          onChange={(event) => setVehicleType(event.target.value)}
                          className="select h-9 text-[11px]"
                        >
                          {['SUV', 'MPV', 'Sedan', 'Hatchback', 'EV', 'Pickup', 'Motorcycle'].map((type) => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ) : null}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-[12px] font-semibold text-slate-700" htmlFor="slot-select">Assigned parking slot</label>
                    <span className="font-mono text-[9px] text-park-600">{availableSlots.length} available</span>
                  </div>
                  <select
                    id="slot-select"
                    value={slotId}
                    onChange={(event) => setSlotId(event.target.value)}
                    className="select h-10 text-[11px]"
                    disabled={!availableSlots.length}
                  >
                    {!availableSlots.length && <option value="">No available slots</option>}
                    {availableSlots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        Slot {slot.id} · Zone {slot.zone} · {slot.floor}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 flex items-center gap-1 text-[9px] text-slate-400">
                    <Cpu size={9} /> Auto-assigned by availability; you may choose another bay.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
                      <Clock3 size={9} /> Entry timestamp
                    </p>
                    <p className="mt-1 font-mono text-[9.5px] font-semibold text-slate-600">
                      {formatDateTime(result?.timestamp || new Date())}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
                      <UserRound size={9} /> Operator
                    </p>
                    <p className="mt-1 text-[9.5px] font-semibold text-slate-600">Administrator</p>
                  </div>
                </div>

                {needsManualReview && validation.valid && (
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={reviewConfirmed}
                      onChange={(event) => setReviewConfirmed(event.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-amber-300 accent-amber-600"
                    />
                    <span className="text-[9.5px] leading-relaxed text-amber-800">
                      I manually verified this plate against the captured image. Required because confidence is below{' '}
                      {threshold}% or the OCR result needed correction.
                    </span>
                  </label>
                )}

                <div className="space-y-1 rounded-lg border border-slate-200 p-2.5">
                  {[
                    { label: 'Plate format valid', ok: validation.valid },
                    { label: matchedVehicle ? 'Vehicle registered' : 'New vehicle record', ok: Boolean(validation.valid) },
                    { label: 'No active session', ok: !activeConflict },
                    { label: 'Slot available', ok: slotAvailable },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <span className="text-[9.5px] text-slate-500">{item.label}</span>
                      {item.ok ? (
                        <CheckCircle2 size={12} className="text-park-600" />
                      ) : (
                        <XCircle size={12} className="text-rose-500" />
                      )}
                    </div>
                  ))}
                </div>

                <button type="button" className="btn-primary w-full" disabled={!canSubmit || submitting} onClick={handleConfirm}>
                  {submitting ? <Loader2 size={15} className="animate-spin" /> : <ArrowRightToLine size={15} />}
                  {submitting ? 'Recording entry…' : 'Confirm entry & open gate'}
                </button>
                <button type="button" className="btn-ghost w-full text-[10.5px]" onClick={reset}>
                  <RotateCcw size={12} />
                  Reset form
                </button>
                <p className="text-center text-[8.5px] leading-relaxed text-slate-400">
                  Recognition output is simulated. Production entry records are created through the local Node.js API and
                  confirmed by the IR slot sensor.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
