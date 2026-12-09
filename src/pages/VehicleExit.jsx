import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ScanLine,
  Loader2,
  AlertTriangle,
  Check,
  CheckCircle2,
  XCircle,
  Clock3,
  Timer,
  SquareParking,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  CarFront,
  RotateCcw,
  ArrowUpRight,
  DoorOpen,
  Camera,
  Radio,
  Search,
  Sparkles,
  Wallet,
  ReceiptText,
  SlidersHorizontal,
  Info,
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
import {
  calculateParkingFee,
  durationMinutes,
  formatCurrency,
  formatDateTime,
  formatDuration,
  formatTime,
} from '../utils/formatters';
import { cameraSeed } from '../data/mockData';

const PRESETS = [
  { value: 'active', label: 'Active parked vehicle' },
  { value: 'unmatched', label: 'Unmatched valid plate' },
  { value: 'low', label: 'Low confidence · active' },
  { value: 'invalid', label: 'Invalid OCR result' },
  { value: 'random', label: 'Random scenario' },
];

const CASES = {
  active: { plate: 'BP 6789 OP', rawText: 'BP6789OP', confidence: 97.6, result: 'valid' },
  unmatched: { plate: 'BL 42 QX', rawText: 'BL42QX', confidence: 95.4, result: 'valid' },
  low: { plate: 'BP 9012 UV', rawText: 'BP 9012 Uv', confidence: 78.8, result: 'low_confidence' },
  invalid: { plate: 'BK 12A4 XZ', rawText: 'BK 12A4 XZ', confidence: 66.9, result: 'invalid_format' },
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function VehicleExit() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    transactions,
    slots,
    vehicles,
    settings,
    completeExit,
    addAlprLog,
    pushToast,
  } = useApp();

  const exitCameras = cameraSeed.filter((camera) => camera.id.startsWith('CAM-EXIT'));
  const [cameraId, setCameraId] = useState(exitCameras[0]?.id || 'CAM-EXIT-01');
  const camera = exitCameras.find((item) => item.id === cameraId) || exitCameras[0];
  const [cameraSource, setCameraSource] = useState('simulation');
  const [capturedFrame, setCapturedFrame] = useState(null);
  const [preset, setPreset] = useState('active');
  const [phase, setPhase] = useState('idle');
  const [scanStep, setScanStep] = useState(0);
  const [result, setResult] = useState(null);
  const [plate, setPlate] = useState('');
  const [selectedTrxId, setSelectedTrxId] = useState(null);
  const [manualOverride, setManualOverride] = useState(false);
  const [reason, setReason] = useState('');
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const [search, setSearch] = useState(searchParams.get('plate') || '');
  const [now, setNow] = useState(new Date());
  const scanToken = useRef(0);

  const activeSessions = useMemo(
    () =>
      transactions
        .filter((trx) => trx.status === 'Active')
        .sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime)),
    [transactions],
  );

  const selectedTransaction = selectedTrxId
    ? activeSessions.find((trx) => trx.id === selectedTrxId)
    : null;

  const validation = validatePlate(plate);
  const normalized = validation.valid ? validation.normalized : '';
  const threshold = settings?.alpr?.confidenceThreshold ?? 85;

  const matchedFromPlate = normalized
    ? activeSessions.find((trx) => trx.plate === normalized)
    : null;
  const selectedSlot = selectedTransaction ? slots.find((slot) => slot.id === selectedTransaction.slotId) : null;
  const elapsed = selectedTransaction ? durationMinutes(selectedTransaction.entryTime, now) : 0;
  const estimatedFee = selectedTransaction ? calculateParkingFee(elapsed) : 0;
  const vehicle = selectedTransaction ? vehicles.find((item) => item.plate === selectedTransaction.plate) : null;
  const needsManualReview = Boolean(result) && (result.confidence < threshold || !result.valid);
  const isManual = manualOverride || (!result && Boolean(selectedTransaction));
  const canConfirm =
    phase === 'review' &&
    Boolean(selectedTransaction) &&
    !submitting &&
    (!needsManualReview || reviewConfirmed) &&
    (!isManual || reason.trim().length >= 5);

  useEffect(() => {
    return () => {
      scanToken.current += 1;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const query = searchParams.get('plate');
    if (!query) return;
    const match = transactions.find((trx) => trx.plate === query && trx.status === 'Active');
    if (match) {
      setPlate(match.plate);
      setSelectedTrxId(match.id);
      setManualOverride(true);
      setPhase('review');
      setSearch(match.plate);
    }
  }, [searchParams, transactions]);

  useEffect(() => {
    if (selectedTrxId && normalized && selectedTransaction && selectedTransaction.plate !== normalized) {
      setSelectedTrxId(null);
      setManualOverride(false);
    }
  }, [normalized, selectedTransaction, selectedTrxId]);

  const filteredSessions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return activeSessions;
    return activeSessions.filter(
      (trx) => trx.plate.toLowerCase().includes(query) || trx.slotId.toLowerCase().includes(query) || trx.owner?.toLowerCase().includes(query),
    );
  }, [activeSessions, search]);

  const runScan = async (frame = null) => {
    if (phase === 'scanning' || phase === 'submitted') return;
    scanToken.current += 1;
    const token = scanToken.current;
    setPhase('scanning');
    setScanStep(0);
    setResult(null);
    setCapturedFrame(frame ? { src: frame, timestamp: new Date().toISOString() } : null);
    setSubmitted(null);
    setSelectedTrxId(null);
    setManualOverride(false);
    setReviewConfirmed(false);
    setReason('');
    setSubmitError('');

    try {
      for (let index = 1; index <= 4; index += 1) {
        await wait(190);
        if (token !== scanToken.current) return;
        setScanStep(index);
      }
      const captured = await simulateAlprCapture({
        cameraId,
        threshold,
        forcedCase: preset === 'random' ? null : CASES[preset],
      });
      if (token !== scanToken.current) return;
      setResult(captured);
      setPlate(captured.plate);
      addAlprLog({
        ...captured,
        note: `${captured.note} · ${frame ? 'device camera frame · ' : ''}exit workflow simulation`,
      });
      const match = activeSessions.find(
        (trx) => trx.plate === validatePlate(captured.plate).normalized,
      );
      if (match) {
        setSelectedTrxId(match.id);
        pushToast(
          `${captured.plate} matched to an active session at slot ${match.slotId}.`,
          'success',
          'Exit match found',
        );
      } else {
        setSelectedTrxId(null);
        pushToast(
          'No active parking session matches this plate. Manual verification is required.',
          'warning',
          'Unverified exit warning',
        );
      }
      setPhase('review');
      setScanStep(5);
    } catch (error) {
      if (token !== scanToken.current) return;
      setPhase('idle');
      pushToast(error.message || 'Exit simulation failed.', 'error');
    }
  };

  const selectSession = (trx) => {
    setSelectedTrxId(trx.id);
    setPlate(trx.plate);
    setManualOverride(true);
    setPhase('review');
    setReason('');
    setSubmitError('');
  };

  const handleConfirm = () => {
    if (!canConfirm || !selectedTransaction) return;
    setSubmitting(true);
    setSubmitError('');
    setTimeout(() => {
      const response = completeExit(selectedTransaction.id, {
        manual: isManual,
        paymentMethod,
        note: isManual
          ? `Manual exit verification · ${reason.trim()}`
          : `Simulated ALPR exit · confidence ${result?.confidence?.toFixed(1) ?? '—'}%`,
      });
      setSubmitting(false);
      if (!response.ok) {
        setSubmitError(response.error);
        return;
      }
      setSubmitted(response);
      setPhase('submitted');
    }, 1400);
  };

  const reset = () => {
    scanToken.current += 1;
    setPhase('idle');
    setScanStep(0);
    setResult(null);
    setCapturedFrame(null);
    setPlate('');
    setSelectedTrxId(null);
    setManualOverride(false);
    setReason('');
    setReviewConfirmed(false);
    setSubmitted(null);
    setSubmitError('');
    setSearch('');
    setPaymentMethod('QRIS');
  };

  const steps = [
    { title: 'Vehicle captured at exit', done: Boolean(result) || isManual, active: phase === 'scanning' && scanStep < 2 },
    { title: 'Plate detected & recognized', done: Boolean(result), active: phase === 'scanning' && scanStep >= 2 },
    {
      title: 'Plate format & transaction matched',
      done: Boolean(selectedTransaction),
      error: phase === 'review' && Boolean(result) && !selectedTransaction,
    },
    { title: 'Duration & fee computed', done: Boolean(selectedTransaction), pendingLabel: 'Pending match' },
    {
      title: 'IR sensor confirms bay empty',
      done: phase === 'submitted',
      active: submitting,
      pendingLabel: selectedSlot ? `Waiting for ${selectedSlot.sensorId}` : 'Awaiting confirmation',
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations · Exit lane A"
        title="Vehicle exit management"
        description="Verify departing vehicles, calculate parking duration and release the slot only after the IR sensor confirms the bay is empty."
        actions={
          <>
            <span className="hidden items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10px] font-semibold text-amber-700 sm:flex">
              <Sparkles size={12} />
              Simulated ALPR pipeline
            </span>
            <Link to="/transactions" className="btn-secondary">
              <ReceiptText size={15} />
              Transactions
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 space-y-5 min-[1000px]:col-span-7">
          <section className="card overflow-hidden">
            <div className="panel-header">
              <div>
                <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                  Exit camera
                  <span className="flex items-center gap-1 rounded-full bg-park-50 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-park-700 ring-1 ring-park-200">
                    <span className="h-1 w-1 rounded-full bg-park-500" /> Online
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">Capture the departing vehicle to search for its active session</p>
              </div>
              <div className="relative">
                <Camera size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={cameraId}
                  onChange={(event) => {
                    setCameraId(event.target.value);
                    reset();
                  }}
                  className="select h-8 w-[210px] pl-7 pr-8 text-[10px] font-semibold"
                  aria-label="Select exit camera"
                  disabled={phase === 'scanning'}
                >
                  {exitCameras.map((item) => (
                    <option key={item.id} value={item.id}>{item.id} · {item.name}</option>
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
                  captureLabel={phase === 'scanning' ? 'Matching…' : 'Capture & recognize'}
                  onCapture={(frame) => runScan(frame)}
                />
              ) : (
                <CameraFeed
                  plate={result?.plate || (isManual ? plate : '')}
                  cameraId={camera.id}
                  cameraName={`${camera.name} · ${camera.location}`}
                  status={camera.status}
                  timestamp={result?.timestamp || new Date()}
                  detecting={phase === 'scanning' || Boolean(result)}
                  confidence={result?.confidence}
                  direction="exit"
                />
              )}
              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-slate-400" htmlFor="exit-preset">
                    <SlidersHorizontal size={10} /> Simulation preset
                  </label>
                  <select
                    id="exit-preset"
                    value={preset}
                    onChange={(event) => setPreset(event.target.value)}
                    className="select h-9 w-full text-[10.5px] sm:w-[210px]"
                    disabled={phase === 'scanning'}
                  >
                    {PRESETS.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                </div>
                {phase === 'submitted' ? (
                  <button type="button" className="btn-secondary" onClick={reset}>
                    <RotateCcw size={14} />
                    Next vehicle
                  </button>
                ) : cameraSource === 'simulation' ? (
                  <button type="button" className="btn-primary" onClick={() => runScan()} disabled={phase === 'scanning'}>
                    {phase === 'scanning' ? <Loader2 size={15} className="animate-spin" /> : <ScanLine size={15} />}
                    {phase === 'scanning' ? 'Matching session…' : 'Capture & recognize'}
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
                <h2 className="text-[15px] font-bold tracking-tight text-navy-950">Active parking sessions</h2>
                <p className="mt-0.5 text-xs text-slate-500">Select a session to verify an unmatched exit manually</p>
              </div>
              <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[9px] font-bold text-slate-500">
                {activeSessions.length} PARKED
              </span>
            </div>
            <div className="border-b border-slate-100 px-4 py-2.5">
              <div className="relative">
                <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search plate, slot or owner…"
                  className="input h-8 pl-8 text-[11px]"
                  aria-label="Search active sessions"
                />
              </div>
            </div>
            <div className="max-h-[286px] divide-y divide-slate-100 overflow-y-auto">
              {filteredSessions.length ? (
                filteredSessions.map((trx) => {
                  const isActive = selectedTrxId === trx.id;
                  return (
                    <button
                      key={trx.id}
                      type="button"
                      onClick={() => selectSession(trx)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition ${
                        isActive ? 'bg-park-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <VehicleThumb plate={trx.plate} type={trx.vehicleType} className="h-8 w-11 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <LicensePlateDisplay plate={trx.plate} size="xs" />
                        <p className="mt-1 text-[9px] text-slate-400">
                          {trx.owner} · {formatTime(trx.entryTime)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[9.5px] font-bold text-slate-600">{trx.slotId}</p>
                        <p className="mt-0.5 font-mono text-[8.5px] text-slate-400">
                          {formatDuration(durationMinutes(trx.entryTime, now))}
                        </p>
                      </div>
                      <span className={`flex h-6 items-center rounded-md px-2 text-[8.5px] font-bold ${isActive ? 'bg-park-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        {isActive ? 'SELECTED' : 'SELECT'}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="px-4 py-8 text-center text-[11px] text-slate-400">No active sessions match your search.</p>
              )}
            </div>
          </section>

          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[12px] font-bold text-navy-950">Exit verification checklist</h3>
              <span className="font-mono text-[8.5px] uppercase tracking-wider text-slate-400">Sensor-gated release</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {steps.map((step, index) => (
                <div key={step.title} className="flex items-center gap-2.5 rounded-lg border border-slate-100 px-2.5 py-2">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[8px] font-bold ${
                      step.done
                        ? 'bg-park-500 text-white'
                        : step.error
                          ? 'bg-rose-100 text-rose-600 ring-1 ring-rose-200'
                          : step.active
                            ? 'bg-sky-100 text-sky-700'
                            : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {step.done ? <Check size={10} strokeWidth={3} /> : step.active ? <Loader2 size={9} className="animate-spin" /> : step.error ? <XCircle size={9} /> : index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className={`truncate text-[9.5px] font-semibold ${step.done ? 'text-slate-700' : step.error ? 'text-rose-600' : 'text-slate-400'}`}>
                      {step.title}
                    </p>
                    <p className="truncate text-[8px] text-slate-400">
                      {step.done ? 'Complete' : step.pendingLabel || (step.active ? 'In progress' : 'Pending')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Exit verification */}
        <div className="col-span-12 min-[1000px]:col-span-5">
          <section className="card overflow-hidden min-[1000px]:sticky min-[1000px]:top-[86px]">
            <div className="panel-header">
              <div>
                <h2 className="text-[15px] font-bold tracking-tight text-navy-950">Exit verification</h2>
                <p className="mt-0.5 text-xs text-slate-500">Match, calculate, confirm and release</p>
              </div>
              <StatusBadge
                status={
                  phase === 'submitted'
                    ? 'Exit complete'
                    : submitting
                      ? 'Awaiting sensor'
                      : phase === 'scanning'
                        ? 'Matching'
                        : phase === 'review'
                          ? selectedTransaction
                            ? isManual
                              ? 'Manual review'
                              : 'Matched'
                            : 'Unmatched'
                          : 'Awaiting capture'
                }
                pulse={phase === 'scanning' || submitting}
                tone={phase === 'review' && !selectedTransaction ? 'amber' : undefined}
              />
            </div>

            {phase === 'submitted' && submitted ? (
              <div className="p-4">
                <div className="relative overflow-hidden rounded-xl border border-park-200 bg-gradient-to-br from-park-50 via-white to-emerald-50/40 p-5 text-center">
                  <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-park-200/40 blur-2xl" />
                  <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-park-500 text-white shadow-lg shadow-park-600/30">
                    <DoorOpen size={26} />
                  </span>
                  <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-park-700">Exit approved</p>
                  <h3 className="mt-1 text-lg font-extrabold tracking-tight text-navy-950">Payment settled · gate opened</h3>
                  <div className="mt-4 flex justify-center">
                    <LicensePlateDisplay plate={submitted.transaction.plate} size="xl" />
                  </div>
                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-navy-950">{formatCurrency(submitted.transaction.fee)}</p>
                  <p className="text-[9.5px] uppercase tracking-wider text-slate-400">Total parking fee · {submitted.transaction.paymentMethod}</p>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-lg border border-park-200 bg-park-50/60 px-3 py-2.5">
                  <Radio size={14} className="text-park-600" />
                  <p className="text-[9.5px] font-medium text-park-800">
                    {submitted.transaction.slotId} sensor confirmed empty — slot released to Available.
                  </p>
                </div>

                <div className="mt-3 space-y-0.5 rounded-xl border border-slate-200 px-4 py-2">
                  {[
                    ['Transaction ID', submitted.transaction.id],
                    ['Parking duration', formatDuration(submitted.transaction.durationMinutes)],
                    ['Entry time', formatDateTime(submitted.transaction.entryTime)],
                    ['Exit time', formatDateTime(submitted.transaction.exitTime)],
                    ['Released slot', submitted.transaction.slotId],
                    ['Payment method', submitted.transaction.paymentMethod],
                    ['Mode', isManual ? 'Manual verification' : 'Simulated ALPR'],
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
                    Next vehicle
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => navigate(`/transactions?search=${encodeURIComponent(submitted.transaction.plate)}`)}
                  >
                    View receipt
                    <ArrowUpRight size={14} />
                  </button>
                </div>
                <p className="mt-3 text-center text-[9px] text-slate-400">Simulated barrier and sensor confirmation.</p>
              </div>
            ) : (
              <div className="space-y-4 p-4 min-[1000px]:max-h-[calc(100vh-180px)] min-[1000px]:overflow-y-auto">
                {result && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="mb-1 text-[8px] font-bold uppercase tracking-wider text-slate-400">
                          {capturedFrame ? 'Device capture' : 'Exit capture'}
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
                        <p className="mb-1 text-[8px] font-bold uppercase tracking-wider text-slate-400">EasyOCR crop</p>
                        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md border border-slate-700 bg-[radial-gradient(ellipse_at_center,#1e293b,#060b13)]">
                          <LicensePlateDisplay plate={result.plate} size="sm" invalid={!validation.valid} />
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="font-mono text-[9px] text-slate-400">
                        CONF <span className={result.confidence >= threshold ? 'text-park-700' : 'text-amber-600'}>{result.confidence.toFixed(1)}%</span>
                      </span>
                      <span className="font-mono text-[8.5px] text-slate-400">{result.processingMs} ms · simulation</span>
                    </div>
                  </div>
                )}

                {!result && !selectedTransaction && (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-6 text-center">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 ring-1 ring-slate-200">
                      <ScanLine size={18} />
                    </span>
                    <p className="mt-2.5 text-[11.5px] font-semibold text-slate-600">Awaiting exit capture</p>
                    <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                      Capture the vehicle or select an active session to begin the exit verification.
                    </p>
                  </div>
                )}

                {result && !selectedTransaction && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700">
                      <ShieldAlert size={14} /> Unverified exit warning
                    </p>
                    <p className="mt-1 text-[10px] leading-relaxed text-rose-600/80">
                      The recognized plate does not match any active parking transaction. The gate must not open
                      automatically. Verify the vehicle and select the correct active session below.
                    </p>
                    <div className="mt-3">
                      <label className="mb-1 block text-[9px] font-semibold text-rose-700" htmlFor="manual-session">Active parking session</label>
                      <select
                        id="manual-session"
                        value=""
                        onChange={(event) => {
                          const trx = activeSessions.find((item) => item.id === event.target.value);
                          if (trx) selectSession(trx);
                        }}
                        className="select h-9 border-rose-200 bg-white text-[10.5px]"
                      >
                        <option value="">Select a parked vehicle…</option>
                        {activeSessions.map((trx) => (
                          <option key={trx.id} value={trx.id}>
                            {trx.plate} · slot {trx.slotId} · {trx.owner}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        pushToast('Exit denied. The vehicle was flagged for manual review.', 'warning', 'Unverified exit blocked');
                        reset();
                      }}
                      className="btn-soft-danger btn-sm mt-2.5 w-full"
                    >
                      <XCircle size={12} />
                      Deny exit &amp; flag vehicle
                    </button>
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
                  label="Exit license plate"
                  helper="Correct if needed, or select an active session from the list."
                />

                {plate && !validation.valid && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold text-rose-700">
                      <XCircle size={12} /> Invalid plate format — automatic exit blocked
                    </p>
                    <p className="mt-0.5 text-[9px] text-rose-600/80">{validation.error}</p>
                  </div>
                )}

                {selectedTransaction && (
                  <>
                    <div className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center gap-2.5">
                        <VehicleThumb plate={selectedTransaction.plate} type={selectedTransaction.vehicleType} className="h-11 w-14 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <LicensePlateDisplay plate={selectedTransaction.plate} size="sm" />
                          <p className="mt-1 truncate text-[10px] font-semibold text-slate-600">
                            {selectedTransaction.owner}
                            <span className="font-normal text-slate-400"> · {selectedTransaction.vehicleType}</span>
                          </p>
                        </div>
                        <StatusBadge status={isManual ? 'Manual match' : 'Matched'} tone={isManual ? 'amber' : 'green'} />
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5">
                        <div>
                          <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
                            <Clock3 size={9} /> Entry
                          </p>
                          <p className="mt-0.5 text-[10px] font-semibold text-slate-700">{formatDateTime(selectedTransaction.entryTime)}</p>
                        </div>
                        <div>
                          <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
                            <SquareParking size={9} /> Slot
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] font-semibold text-slate-700">{selectedTransaction.slotId}</p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                        <Timer size={10} /> Parking duration &amp; fee
                      </p>
                      <div className="mt-2 flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[26px] font-extrabold leading-none tracking-tight text-navy-950">
                            {formatDuration(elapsed)}
                          </p>
                          <p className="mt-1 text-[9px] text-slate-400">
                            {Math.max(1, Math.ceil(elapsed / 60))} billed hour(s) · entry {formatTime(selectedTransaction.entryTime)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-extrabold tracking-tight text-park-700">{formatCurrency(estimatedFee)}</p>
                          <p className="text-[8.5px] uppercase tracking-wider text-slate-400">Estimated total</p>
                        </div>
                      </div>
                      <div className="mt-2.5 flex justify-between border-t border-slate-200/70 pt-2 text-[9px] text-slate-400">
                        <span>First hour {formatCurrency(5000)}</span>
                        <span>Next hour {formatCurrency(3000)}</span>
                      </div>
                    </div>

                    <div>
                      <p className="mb-1.5 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        <Wallet size={10} /> Payment method
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {['QRIS', 'Cash', 'E-Wallet'].map((method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setPaymentMethod(method)}
                            className={`rounded-lg border py-2 text-[10px] font-semibold transition ${
                              paymentMethod === method
                                ? 'border-park-500 bg-park-50 text-park-700 ring-1 ring-park-500/20'
                                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            {method}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                      <Radio size={13} className="text-park-600" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[9.5px] font-semibold text-slate-600">
                          {selectedSlot?.sensorId || 'IR sensor'} · {selectedSlot?.sensorOnline ? 'Online' : 'Offline'}
                        </p>
                        <p className="text-[8.5px] text-slate-400">Empty-bay confirmation is checked on approval.</p>
                      </div>
                      <span className="font-mono text-[8px] text-slate-400">IRS</span>
                    </div>

                    {isManual && (
                      <div>
                        <label className="mb-1 block text-[9px] font-bold uppercase tracking-wider text-slate-400" htmlFor="exit-reason">
                          Manual verification reason <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          id="exit-reason"
                          value={reason}
                          onChange={(event) => setReason(event.target.value)}
                          placeholder="e.g. Plate obscured by dirt, verified against parking receipt and vehicle details…"
                          className="textarea min-h-[68px] text-[10.5px]"
                        />
                        <p className={`mt-1 text-[8.5px] ${reason.trim().length >= 5 ? 'text-slate-400' : 'text-amber-600'}`}>
                          A reason of at least 5 characters is required for manual exits.
                        </p>
                      </div>
                    )}

                    {(needsManualReview || (isManual && result)) && (
                      <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={reviewConfirmed}
                          onChange={(event) => setReviewConfirmed(event.target.checked)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-amber-300 accent-amber-600"
                        />
                        <span className="text-[9.5px] leading-relaxed text-amber-800">
                          I verified the departing vehicle and plate against the captured image and active session.
                        </span>
                      </label>
                    )}

                    {submitting && (
                      <div className="flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2.5">
                        <Loader2 size={14} className="animate-spin text-sky-600" />
                        <p className="text-[9.5px] font-medium text-sky-800">
                          Waiting for {selectedSlot?.sensorId} to confirm the bay is empty…
                        </p>
                      </div>
                    )}

                    <button type="button" className="btn-primary w-full" onClick={handleConfirm} disabled={!canConfirm}>
                      {submitting ? <Loader2 size={15} className="animate-spin" /> : <DoorOpen size={15} />}
                      {submitting ? 'Confirming sensor…' : 'Approve exit & open gate'}
                    </button>
                    <button type="button" className="btn-ghost w-full text-[10.5px]" onClick={reset} disabled={submitting}>
                      <RotateCcw size={12} /> Reset
                    </button>
                  </>
                )}

                {!selectedTransaction && !result && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-[9.5px] leading-relaxed text-slate-400">
                    <Info size={11} className="mr-1 inline" />
                    You can also pick a parked vehicle from the active sessions list on the left to start a manual exit.
                  </div>
                )}

                <p className="text-center text-[8.5px] leading-relaxed text-slate-400">
                  Exit verification is simulated. Production exits require a valid MySQL transaction match and an IR
                  sensor vacancy confirmation before the slot is released.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
