import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SlidersHorizontal,
  Camera,
  ScanLine,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  Gauge,
  CheckCircle2,
  XCircle,
  Sparkles,
  Download,
  Search,
  X,
  ArrowRightToLine,
  Clock3,
  Settings2,
  Cpu,
  History,
  Image as ImageIcon,
  BrainCircuit,
  Info,
  Check,
  Ban,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import ChartCard from '../components/ChartCard';
import CameraFeed from '../components/CameraFeed';
import LiveCameraPanel from '../components/LiveCameraPanel';
import CapturedImage from '../components/CapturedImage';
import CameraSourceSwitch from '../components/CameraSourceSwitch';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import PlateInput from '../components/PlateInput';
import StatusBadge from '../components/StatusBadge';
import VehicleThumb from '../components/VehicleThumb';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useApp } from '../context/AppContext';
import { simulateAlprCapture } from '../services/api';
import { validatePlate } from '../utils/plateValidator';
import { cameraSeed } from '../data/mockData';
import { downloadCSV } from '../utils/csv';
import { formatDateTime, formatTime, isToday, toDateInput } from '../utils/formatters';

const PRESETS = [
  { value: 'random', label: 'Random recognition' },
  { value: 'valid', label: 'Registered · 1-digit (BK 7 QM)' },
  { value: 'unknown', label: 'Valid unknown · 2-digit (BL 42 QX)' },
  { value: 'low', label: 'Low confidence · 2-digit (AA 52 KR)' },
  { value: 'invalid', label: 'Invalid format · digit/letter mix' },
  { value: 'region', label: 'Invalid region · 1-letter prefix' },
];

const CASES = {
  valid: { plate: 'BK 7 QM', rawText: 'BK7QM', confidence: 97.4, result: 'valid' },
  unknown: { plate: 'BL 42 QX', rawText: 'BL 42 QX', confidence: 94.6, result: 'valid' },
  low: { plate: 'AA 52 KR', rawText: 'AA 52 KR', confidence: 73.8, result: 'low_confidence' },
  invalid: { plate: 'BK 12A4 XZ', rawText: 'BK 12A4 XZ', confidence: 68.2, result: 'invalid_format' },
  region: { plate: 'B 9921 ZZ', rawText: 'B 9921 ZZ', confidence: 82.4, result: 'invalid_format' },
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function ConfidenceGauge({ value, threshold }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;
  const color = value >= threshold ? '#10b981' : value >= 70 ? '#f59e0b' : '#f43f5e';
  return (
    <div className="relative h-[72px] w-[72px] shrink-0">
      <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90">
        <circle cx="36" cy="36" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="6" />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[13px] font-bold leading-none text-navy-950">{value.toFixed(1)}%</span>
        <span className="mt-0.5 text-[7px] font-bold uppercase tracking-wider text-slate-400">OCR</span>
      </div>
    </div>
  );
}

const resultLabel = (log) => {
  if (!log) return '—';
  if (log.status === 'Rejected') return 'Rejected';
  if (log.status === 'Invalid Format' || !validatePlate(log.plate).valid) return 'Invalid Format';
  if (log.status === 'Low Confidence') return 'Low Confidence';
  if (log.status === 'Verified') return 'Verified';
  return 'Valid';
};

const resultToneLabel = (log) => {
  if (!log) return '—';
  if (log.status === 'Verified') return 'Verified';
  if (log.status === 'Rejected') return 'Rejected';
  if (log.status === 'Invalid Format' || !validatePlate(log.plate).valid) return 'Invalid Format';
  if (log.status === 'Low Confidence') return 'Low Confidence';
  return 'Valid';
};

export default function ALPRMonitoring() {
  const navigate = useNavigate();
  const { alprLogs, addAlprLog, verifyAlpr, settings, pushToast } = useApp();
  const threshold = settings?.alpr?.confidenceThreshold ?? 85;

  const [cameraId, setCameraId] = useState(alprLogs[0]?.cameraId || 'CAM-ENTRY-01');
  const [cameraSource, setCameraSource] = useState('simulation');
  const [capturedFrame, setCapturedFrame] = useState(null);
  const [preset, setPreset] = useState('random');
  const [scanning, setScanning] = useState(false);
  const [scanStage, setScanStage] = useState(0);
  const [scanResult, setScanResult] = useState(null);
  const [focusId, setFocusId] = useState(alprLogs[0]?.id || null);
  const [manualPlate, setManualPlate] = useState(alprLogs[0]?.plate || '');
  const [verificationNote, setVerificationNote] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatus, setHistoryStatus] = useState('all');
  const [detailLog, setDetailLog] = useState(null);
  const [detailPlate, setDetailPlate] = useState('');
  const [detailNote, setDetailNote] = useState('');
  const [detailError, setDetailError] = useState('');
  const [detailRejectOpen, setDetailRejectOpen] = useState(false);
  const scanToken = useRef(0);

  const camera = cameraSeed.find((item) => item.id === cameraId) || cameraSeed[0];

  const activeLog = useMemo(() => {
    if (focusId) {
      const found = alprLogs.find((log) => log.id === focusId);
      if (found) return found;
    }
    if (scanResult) return scanResult;
    return alprLogs[0] || null;
  }, [alprLogs, focusId, scanResult]);

  useEffect(() => {
    return () => {
      scanToken.current += 1;
    };
  }, []);

  useEffect(() => {
    nudgeManualPlate(activeLog);
  }, [activeLog?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function nudgeManualPlate(log) {
    setManualPlate(log?.plate || '');
    setVerificationNote('');
    setVerifyError('');
  }

  useEffect(() => {
    if (!detailLog) return;
    setDetailPlate(detailLog.plate);
    setDetailNote('');
    setDetailError('');
  }, [detailLog]);

  const stats = useMemo(() => {
    const total = alprLogs.length;
    const average = total ? alprLogs.reduce((sum, log) => sum + Number(log.confidence || 0), 0) / total : 0;
    const verified = alprLogs.filter((log) => log.status === 'Verified').length;
    const needsReview = alprLogs.filter((log) =>
      ['Invalid Format', 'Low Confidence', 'Rejected'].includes(log.status),
    ).length;
    return { total, average, verified, needsReview };
  }, [alprLogs]);

  const filteredHistory = useMemo(() => {
    const query = historySearch.trim().toLowerCase();
    return alprLogs.filter((log) => {
      if (historyStatus !== 'all' && log.status !== historyStatus) return false;
      if (!query) return true;
      return (
        log.plate.toLowerCase().includes(query) ||
        log.id.toLowerCase().includes(query) ||
        log.cameraId.toLowerCase().includes(query)
      );
    });
  }, [alprLogs, historySearch, historyStatus]);

  const validation = validatePlate(manualPlate);

  const runScan = async (frame = null) => {
    if (scanning) return;
    scanToken.current += 1;
    const token = scanToken.current;
    setScanning(true);
    setScanStage(1);
    setScanResult(null);
    setCapturedFrame(frame ? { src: frame, timestamp: new Date().toISOString() } : null);
    setVerifyError('');
    try {
      await wait(260);
      if (token !== scanToken.current) return;
      setScanStage(2);
      await wait(300);
      if (token !== scanToken.current) return;
      setScanStage(3);
      const captured = await simulateAlprCapture({
        cameraId,
        threshold,
        forcedCase: preset === 'random' ? null : CASES[preset],
      });
      if (token !== scanToken.current) return;
      setScanResult(captured);
      setFocusId(captured.id);
      setScanning(false);
      setScanStage(4);
      addAlprLog({
        ...captured,
        note: `${captured.note} · ${frame ? 'device camera frame · ' : ''}ALPR console simulation`,
      });
      pushToast(
        captured.valid
          ? `${captured.plate} recognized · ${captured.confidence.toFixed(1)}% confidence${frame ? ' from device camera' : ''}.`
          : 'Format validation failed. Correct the plate before verifying.',
        captured.valid ? 'success' : 'warning',
        captured.valid ? 'Simulated recognition' : 'Manual review required',
      );
    } catch (error) {
      if (token !== scanToken.current) return;
      setScanning(false);
      setScanStage(0);
      pushToast(error.message || 'Capture failed.', 'error');
    }
  };

  const handleVerify = () => {
    if (!activeLog) return;
    setVerifyError('');
    if (!validation.valid) {
      setVerifyError(validation.error);
      return;
    }
    setVerifying(true);
    setTimeout(() => {
      const response = verifyAlpr(activeLog.id, {
        plate: manualPlate,
        status: 'Verified',
        note: verificationNote || 'Verified manually in ALPR console.',
      });
      setVerifying(false);
      if (!response.ok) {
        setVerifyError(response.error);
        return;
      }
    }, 420);
  };

  const handleDetailVerify = () => {
    if (!detailLog) return;
    setDetailError('');
    const check = validatePlate(detailPlate);
    if (!check.valid) {
      setDetailError(check.error);
      return;
    }
    const response = verifyAlpr(detailLog.id, {
      plate: detailPlate,
      status: 'Verified',
      note: detailNote || 'Verified manually from recognition history.',
    });
    if (!response.ok) {
      setDetailError(response.error);
      return;
    }
    setDetailLog(null);
  };

  const handleReject = (log) => {
    if (!log) return;
    verifyAlpr(log.id, {
      plate: log.plate,
      status: 'Rejected',
      note: 'Recognition rejected by administrator. No transaction generated.',
    });
    setDetailLog(null);
    setRejectTarget(null);
  };

  const exportHistory = () => {
    if (!filteredHistory.length) return;
    downloadCSV(
      `parkix-alpr-history-${toDateInput(new Date())}.csv`,
      filteredHistory.map((log) => ({
        'Recognition ID': log.id,
        'License Plate': log.plate,
        'Raw OCR': log.rawText || '',
        Confidence: `${Number(log.confidence || 0).toFixed(1)}%`,
        Result: resultLabel(log),
        'Processing Status': log.status,
        Camera: log.cameraId,
        Direction: log.direction || 'entry',
        Timestamp: formatDateTime(log.timestamp),
        'Processing (ms)': log.processingMs,
        Mode: log.mode || 'simulation',
      })),
    );
    pushToast(`${filteredHistory.length} recognition logs exported.`, 'info', 'Export ready');
  };

  const columns = [
    {
      key: 'id',
      header: 'Recognition ID',
      render: (log) => (
        <div>
          <p className="font-mono text-[10px] font-semibold text-slate-600">{log.id}</p>
          <p className="mt-0.5 text-[8.5px] text-slate-400">{log.mode === 'simulation' ? 'Simulated' : 'Live'}</p>
        </div>
      ),
    },
    {
      key: 'image',
      header: 'Captured Image',
      render: (log) => (
        <div className="relative">
          <VehicleThumb plate={log.plate} type="Car" className="h-9 w-14 shrink-0" />
          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-navy-950 text-[7px] font-bold text-white ring-2 ring-white">
            <Camera size={8} />
          </span>
        </div>
      ),
    },
    {
      key: 'plate',
      header: 'License Plate',
      render: (log) => (
        <div>
          <LicensePlateDisplay plate={log.plate} size="sm" invalid={!validatePlate(log.plate).valid} />
          <p className="mt-1 max-w-[120px] truncate font-mono text-[8.5px] text-slate-400">OCR: {log.rawText || log.plate}</p>
        </div>
      ),
    },
    {
      key: 'confidence',
      header: 'Confidence',
      render: (log) => (
        <div className="w-24">
          <div className="flex items-center justify-between">
            <span className={`font-mono text-[10px] font-bold ${Number(log.confidence) >= threshold ? 'text-park-700' : 'text-amber-600'}`}>
              {Number(log.confidence).toFixed(1)}%
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${Number(log.confidence) >= threshold ? 'bg-park-500' : 'bg-amber-500'}`}
              style={{ width: `${Math.min(100, Number(log.confidence))}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'result',
      header: 'Recognition Result',
      render: (log) => <StatusBadge status={resultToneLabel(log)} invalid={undefined} />,
    },
    {
      key: 'status',
      header: 'Processing Status',
      render: (log) => (
        <div>
          <StatusBadge status={log.status} />
          <p className="mt-1 font-mono text-[8px] text-slate-400">{log.processingMs} ms</p>
        </div>
      ),
    },
    {
      key: 'camera',
      header: 'Camera / Time',
      render: (log) => (
        <div>
          <p className="font-mono text-[9.5px] font-medium text-slate-600">{log.cameraId}</p>
          <p className="mt-0.5 text-[8.5px] text-slate-400">{formatDateTime(log.timestamp)}</p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (log) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setDetailLog(log);
          }}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-navy-900"
          aria-label={`Review ${log.id}`}
          title="Review recognition"
        >
          <Search size={14} />
        </button>
      ),
    },
  ];

  const isVerified = activeLog?.status === 'Verified';
  const isRejected = activeLog?.status === 'Rejected';

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations · Indonesian ALPR"
        title="ALPR recognition console"
        description="Inspect simulated YOLOv8n detections and EasyOCR output, then manually verify Indonesian XX XXXX XX plates before they reach a transaction."
        actions={
          <>
            <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
              <span className="rounded-md bg-navy-950 px-2.5 py-1.5 text-[10px] font-semibold text-white">Simulation</span>
              <span className="cursor-not-allowed rounded-md px-2.5 py-1.5 text-[10px] font-medium text-slate-300" title="Connects when the local Python AI service is available">
                Hardware
              </span>
            </div>
            <button type="button" className="btn-secondary" onClick={() => navigate('/settings')}>
              <Settings2 size={15} />
              Engine settings
            </button>
          </>
        }
      />

      <div className="flex flex-col gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Sparkles size={16} className="mt-0.5 shrink-0 text-amber-600" />
          <div>
            <p className="text-[11px] font-bold text-amber-900">Simulation mode active</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-amber-800/80">
              Recognition output remains simulated for UI testing. Device camera access is real and browser-native:
              webcam or USB frames are captured locally and never uploaded by this dashboard.
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-md border border-amber-300 bg-white px-2 py-1 font-mono text-[9px] font-semibold text-amber-700">
          MOCK ENGINE · XX XXXX XX
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 min-[800px]:grid-cols-4">
        {[
          { icon: ScanLine, label: 'Recognition logs', value: stats.total, sub: 'In local session', color: 'bg-sky-50 text-sky-600' },
          { icon: Gauge, label: 'Average confidence', value: `${stats.average.toFixed(1)}%`, sub: `Threshold ${threshold}%`, color: 'bg-navy-50 text-navy-700' },
          { icon: ShieldCheck, label: 'Verified results', value: stats.verified, sub: 'Manually confirmed', color: 'bg-park-50 text-park-600' },
          { icon: AlertTriangle, label: 'Needs review', value: stats.needsReview, sub: 'Invalid / low confidence', color: 'bg-amber-50 text-amber-600' },
        ].map((stat) => (
          <div key={stat.label} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.color}`}>
              <stat.icon size={18} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold text-slate-400">{stat.label}</p>
              <p className="mt-0.5 text-xl font-extrabold tracking-tight text-navy-950">{stat.value}</p>
              <p className="text-[8.5px] text-slate-400">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-5">
        {/* Camera + engine */}
        <div className="col-span-12 space-y-5 min-[1000px]:col-span-7">
          <section className="card overflow-hidden">
            <div className="panel-header">
              <div>
                <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                  Camera preview
                  <span className="flex items-center gap-1 rounded-full bg-park-50 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-park-700 ring-1 ring-park-200">
                    <span className="h-1 w-1 rounded-full bg-park-500" /> {camera.status}
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {camera.resolution} · {camera.fps} fps · {camera.ip}
                </p>
              </div>
              <div className="relative">
                <Camera size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={cameraId}
                  onChange={(event) => {
                    setCameraId(event.target.value);
                    setScanResult(null);
                    setCapturedFrame(null);
                    setScanStage(0);
                  }}
                  className="select h-8 w-[210px] pl-7 pr-8 text-[10px] font-semibold"
                  aria-label="Select ALPR camera"
                  disabled={scanning}
                >
                  {cameraSeed.map((item) => (
                    <option key={item.id} value={item.id} disabled={item.status === 'offline'}>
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
                    if (scanning) return;
                    setCameraSource(mode);
                    if (mode === 'simulation') setCapturedFrame(null);
                  }}
                  disabled={scanning}
                />
                <span className="flex items-center gap-1 text-[8.5px] font-medium text-slate-400">
                  <ShieldCheck size={10} className="text-park-600" />
                  {cameraSource === 'device' ? 'Browser permission required' : 'No camera permission needed'}
                </span>
              </div>

              {cameraSource === 'device' ? (
                <LiveCameraPanel
                  disabled={scanning}
                  captureLabel={scanning ? 'Processing…' : 'Capture & recognize'}
                  onCapture={(frame) => runScan(frame)}
                />
              ) : (
                <CameraFeed
                  plate={activeLog?.plate || ''}
                  cameraId={camera.id}
                  cameraName={`${camera.name} · ${camera.location}`}
                  status={camera.status}
                  timestamp={activeLog?.timestamp || new Date()}
                  detecting={scanning || Boolean(activeLog)}
                  confidence={activeLog?.confidence}
                  direction={camera.id === 'CAM-EXIT-01' ? 'exit' : 'entry'}
                />
              )}
              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <label htmlFor="alpr-preset" className="mb-1 flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.1em] text-slate-400">
                    <SlidersHorizontal size={10} /> Test recognition result
                  </label>
                  <select
                    id="alpr-preset"
                    value={preset}
                    onChange={(event) => setPreset(event.target.value)}
                    className="select h-9 w-full text-[10.5px] sm:w-[230px]"
                    disabled={scanning}
                  >
                    {PRESETS.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                </div>
                {cameraSource === 'simulation' ? (
                  <button type="button" className="btn-primary" onClick={() => runScan()} disabled={scanning}>
                    {scanning ? <Loader2 size={15} className="animate-spin" /> : <ScanLine size={15} />}
                    {scanning ? 'Running simulated pipeline…' : 'Capture & recognize'}
                  </button>
                ) : (
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[9.5px] font-medium text-slate-500">
                    Use the device camera capture button above
                  </span>
                )}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { icon: BrainCircuit, title: 'YOLOv8n', detail: 'Plate detection', status: scanning ? 'Detecting' : scanResult?.yoloMs ? `${scanResult.yoloMs} ms` : 'Ready', active: scanning && scanStage === 1 },
                  { icon: ScanLine, title: 'EasyOCR', detail: 'ID characters', status: scanning ? 'Reading' : scanResult?.ocrMs ? `${scanResult.ocrMs} ms` : 'Ready', active: scanning && scanStage === 2 },
                  { icon: ShieldCheck, title: 'Validation', detail: 'XX XXXX XX · 1–4 digits', status: scanning ? 'Waiting' : activeLog ? 'Checked' : 'Ready', active: scanning && scanStage >= 3 },
                ].map((engine) => (
                  <div key={engine.title} className={`rounded-lg border px-2.5 py-2 ${engine.active ? 'border-sky-200 bg-sky-50' : 'border-slate-100 bg-slate-50/50'}`}>
                    <div className="flex items-center gap-1.5">
                      <engine.icon size={11} className={engine.active ? 'text-sky-600' : 'text-slate-400'} />
                      <p className="text-[9.5px] font-bold text-slate-600">{engine.title}</p>
                    </div>
                    <p className="mt-0.5 text-[8px] text-slate-400">{engine.detail}</p>
                    <p className={`mt-1 font-mono text-[8px] font-semibold ${engine.active ? 'text-sky-700' : 'text-slate-500'}`}>{engine.status}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1 border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1 text-[9px] text-slate-400">
                <Info size={10} /> Recognition is simulated; device camera frames stay local.
              </p>
              <span className="font-mono text-[8.5px] text-slate-400">THRESHOLD {threshold}% · ANY REGION · LOCAL FRAME</span>
            </div>
          </section>

          <section className="card p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[12.5px] font-bold text-navy-950">Model pipeline</h3>
                <p className="mt-0.5 text-[9.5px] text-slate-400">Local laptop inference configuration</p>
              </div>
              <StatusBadge status="Simulation" tone="amber" />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { label: 'YOLOv8n detector', value: 'yolov8n.pt', meta: 'Plate ROI · 97 ms avg', icon: BrainCircuit },
                { label: 'EasyOCR engine', value: 'id · Latin', meta: '126 ms avg · GPU CPU fallback', icon: ScanLine },
                { label: 'Plate validator', value: '^[A-Z]{2}\\d{1,4}[A-Z]{2}$', meta: 'Any Indonesian region · 1–4 digits', icon: ShieldCheck },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-slate-100 bg-slate-50/50 p-2.5">
                  <div className="flex items-center gap-1.5">
                    <item.icon size={11} className="text-slate-400" />
                    <p className="text-[9px] font-semibold text-slate-500">{item.label}</p>
                  </div>
                  <p className="mt-1 truncate font-mono text-[9px] font-bold text-navy-950">{item.value}</p>
                  <p className="mt-0.5 truncate text-[8px] text-slate-400">{item.meta}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Recognition + manual verification */}
        <div className="col-span-12 min-[1000px]:col-span-5">
          <section className="card overflow-hidden min-[1000px]:sticky min-[1000px]:top-[86px]">
            <div className="panel-header">
              <div>
                <h2 className="text-[15px] font-bold tracking-tight text-navy-950">Recognition result</h2>
                <p className="mt-0.5 text-xs text-slate-500">Latest simulated inference output</p>
              </div>
              {activeLog && <StatusBadge status={activeLog.status} pulse={scanning} />}
            </div>

            {activeLog ? (
              <div className="min-[1000px]:max-h-[calc(100vh-180px)] min-[1000px]:overflow-y-auto">
                <div className="p-4">
                  <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-slate-400">Recognized plate</p>
                        <div className="mt-2">
                          <LicensePlateDisplay
                            plate={activeLog.plate}
                            size="lg"
                            invalid={!validatePlate(activeLog.plate).valid}
                          />
                        </div>
                        <p className="mt-2 font-mono text-[9px] text-slate-400">
                          Raw OCR: {activeLog.rawText || '—'}
                        </p>
                      </div>
                      <ConfidenceGauge value={Number(activeLog.confidence)} threshold={threshold} />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {activeLog.status === 'Verified' || activeLog.status === 'Rejected' ? (
                        <StatusBadge status={activeLog.status} />
                      ) : validatePlate(activeLog.plate).valid ? (
                        <StatusBadge status="Valid format" tone="green" />
                      ) : (
                        <StatusBadge status="Invalid format" />
                      )}
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-[8.5px] font-semibold text-slate-500">Indonesia · 2-letter region</span>
                      <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[8.5px] text-slate-500">{activeLog.processingMs} ms</span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div>
                      <p className="mb-1 flex items-center gap-1 text-[8px] font-bold uppercase tracking-wider text-slate-400">
                        <ImageIcon size={9} /> {capturedFrame ? 'Device capture' : 'Original frame'}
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
                          plate={activeLog.plate}
                          cameraId={activeLog.cameraId}
                          cameraName={activeLog.cameraName || camera.name}
                          timestamp={activeLog.timestamp}
                          compact
                          aspect="aspect-[4/3]"
                          className="rounded-md"
                        />
                      )}
                    </div>
                    <div>
                      <p className="mb-1 flex items-center gap-1 text-[8px] font-bold uppercase tracking-wider text-slate-400">
                        <Cpu size={9} /> Plate crop
                      </p>
                      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md border border-slate-700 bg-[radial-gradient(ellipse_at_center,#1e293b,#060b13)]">
                        <span className="absolute left-1.5 top-1.5 font-mono text-[6.5px] text-park-400/70">YOLOv8n ROI</span>
                        <LicensePlateDisplay plate={activeLog.plate} size="sm" invalid={!validatePlate(activeLog.plate).valid} />
                        <span className="absolute inset-x-0 top-2 h-px bg-park-400/60" />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg bg-slate-50 p-2.5">
                    {[
                      ['Camera', activeLog.cameraId],
                      ['Frame source', capturedFrame ? 'Device webcam / USB' : 'Simulated feed'],
                      ['Captured at', `${formatTime(activeLog.timestamp)} WIB`],
                      ['Processing', `${activeLog.processingMs} ms`],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="text-[8px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                        <p className="mt-0.5 font-mono text-[9px] font-medium text-slate-600">{value}</p>
                      </div>
                    ))}
                  </div>

                  {!validatePlate(activeLog.plate).valid && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-rose-700">
                      <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] font-semibold">Invalid format — cannot verify as-is</p>
                        <p className="mt-0.5 text-[9px] leading-relaxed text-rose-600/80">
                          Correct the plate below. Invalid recognitions never create a parking transaction automatically.
                        </p>
                      </div>
                    </div>
                  )}

                  {activeLog.status === 'Verified' && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-park-200 bg-park-50 px-3 py-2.5">
                      <ShieldCheck size={13} className="mt-0.5 shrink-0 text-park-600" />
                      <p className="text-[9.5px] leading-relaxed text-park-800">
                        Verified by {activeLog.verifiedBy || 'Administrator'} at {formatTime(activeLog.verifiedAt)} WIB. This
                        verified log did not create a parking transaction automatically.
                      </p>
                    </div>
                  )}

                  {activeLog.status === 'Rejected' && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5">
                      <Ban size={13} className="mt-0.5 shrink-0 text-rose-600" />
                      <p className="text-[9.5px] leading-relaxed text-rose-700">
                        This recognition was rejected and remains excluded from transaction processing.
                      </p>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 bg-slate-50/50 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-[11.5px] font-bold text-navy-950">
                      <ShieldCheck size={13} className="text-park-600" /> Manual verification
                    </h3>
                    <span className="font-mono text-[8px] uppercase tracking-wider text-slate-400">{activeLog.id}</span>
                  </div>
                  <PlateInput
                    value={manualPlate}
                    onChange={(value) => {
                      setManualPlate(value);
                      setVerifyError('');
                    }}
                    raw
                    label="Verified license plate"
                    helper="Edit if OCR is incorrect. Saved in uppercase XX XXXX XX format."
                    id="alpr-manual-plate"
                  />
                  <div className="mt-2.5">
                    <label className="label text-[11px]" htmlFor="verify-note">
                      Verification note <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <textarea
                      id="verify-note"
                      value={verificationNote}
                      onChange={(event) => setVerificationNote(event.target.value)}
                      placeholder="e.g. Plate confirmed against gate camera and vehicle receipt…"
                      className="textarea min-h-[56px] text-[10.5px]"
                    />
                  </div>
                  {verifyError && (
                    <p className="mt-2 flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-2 text-[9.5px] font-medium text-rose-600">
                      <XCircle size={11} /> {verifyError}
                    </p>
                  )}
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button type="button" className="btn-soft-danger" onClick={() => setRejectTarget(activeLog)} disabled={verifying}>
                      <Ban size={14} />
                      Reject
                    </button>
                    <button type="button" className="btn-primary" onClick={handleVerify} disabled={!validation.valid || verifying}>
                      {verifying ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                      {verifying ? 'Saving…' : activeLog.status === 'Verified' ? 'Update verification' : 'Confirm & save'}
                    </button>
                  </div>
                  <p className="mt-2 text-center text-[8.5px] leading-relaxed text-slate-400">
                    Verification updates the ALPR log only. Entry transactions are created explicitly from the vehicle
                    entry workflow.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/entry')}
                    className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-2 text-[9.5px] font-semibold text-slate-500 transition hover:border-park-300 hover:text-park-700"
                  >
                    Continue to entry workflow
                    <ArrowRightToLine size={11} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="px-5 py-14 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-400 ring-1 ring-slate-200">
                  <ScanLine size={20} />
                </span>
                <p className="mt-3 text-xs font-semibold text-slate-600">No recognition captured yet</p>
                <p className="mt-1 text-[10px] text-slate-400">Run a simulated capture to produce a result.</p>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Recognition history */}
      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 xl:flex-row xl:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
              <History size={15} className="text-slate-400" />
              Recognition history
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">All ALPR captures in this session, including manual reviews</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center xl:ml-auto">
            <div className="relative min-w-0 sm:w-[240px]">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={historySearch}
                onChange={(event) => setHistorySearch(event.target.value)}
                placeholder="Search plate, ID or camera…"
                className="input h-9 pl-9 pr-8 text-[11px]"
                aria-label="Search recognition history"
              />
              {historySearch && (
                <button
                  type="button"
                  onClick={() => setHistorySearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100"
                  aria-label="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            <select
              value={historyStatus}
              onChange={(event) => setHistoryStatus(event.target.value)}
              className="select h-9 w-full text-[10.5px] sm:w-[150px]"
              aria-label="Filter history status"
            >
              <option value="all">All statuses</option>
              <option value="Verified">Verified</option>
              <option value="Recognized">Recognized</option>
              <option value="Low Confidence">Low confidence</option>
              <option value="Invalid Format">Invalid format</option>
              <option value="Rejected">Rejected</option>
            </select>
            <button type="button" className="btn-secondary btn-sm h-9" onClick={exportHistory} disabled={!filteredHistory.length}>
              <Download size={13} />
              Export CSV
            </button>
          </div>
        </div>
        <DataTable
          columns={columns}
          data={filteredHistory}
          pageSize={7}
          tableClassName="min-w-[1080px]"
          emptyTitle="No recognition logs found"
          emptyDescription="Adjust the filters or capture a new plate from the camera."
          footerNote="Simulated recognition logs"
          onRowClick={(log) => setDetailLog(log)}
        />
      </section>

      {/* Detail / review modal */}
      <Modal
        open={Boolean(detailLog)}
        onClose={() => setDetailLog(null)}
        title={detailLog ? `Recognition ${detailLog.id}` : 'Recognition details'}
        subtitle="Original capture, cropped plate and manual verification"
        icon={ScanLine}
        size="xl"
        footer={
          detailLog && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-mono text-[9px] text-slate-400">
                {detailLog.mode === 'simulation' ? 'SIMULATED OUTPUT' : 'LIVE ENGINE'} · {formatDateTime(detailLog.timestamp)}
              </span>
              <div className="flex justify-end gap-2">
                <button type="button" className="btn-secondary btn-sm" onClick={() => setDetailLog(null)}>Close</button>
                <button type="button" className="btn-soft-danger btn-sm" onClick={() => setDetailRejectOpen(true)}>
                  <Ban size={12} /> Reject
                </button>
                <button type="button" className="btn-primary btn-sm" onClick={handleDetailVerify} disabled={!validatePlate(detailPlate).valid}>
                  <ShieldCheck size={12} /> Save verification
                </button>
              </div>
            </div>
          )
        }
      >
        {detailLog && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <CameraFeed
                plate={detailLog.plate}
                cameraId={detailLog.cameraId}
                cameraName={detailLog.cameraName || 'ALPR camera'}
                timestamp={detailLog.timestamp}
                detecting
                confidence={detailLog.confidence}
                aspect="aspect-video"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="mb-1 text-[8px] font-bold uppercase tracking-wider text-slate-400">Cropped plate</p>
                  <div className="relative flex aspect-[2/1] items-center justify-center rounded-lg border border-slate-700 bg-[radial-gradient(ellipse_at_center,#1e293b,#060b13)]">
                    <LicensePlateDisplay plate={detailLog.plate} size="md" invalid={!validatePlate(detailLog.plate).valid} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  {[
                    ['Camera', detailLog.cameraId],
                    ['Direction', detailLog.direction === 'exit' ? 'Exit' : 'Entry'],
                    ['YOLOv8n', `${detailLog.yoloMs || 97} ms`],
                    ['EasyOCR', `${detailLog.ocrMs || 126} ms`],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between rounded-md bg-slate-50 px-2 py-1">
                      <span className="text-[8px] font-semibold uppercase tracking-wider text-slate-400">{label}</span>
                      <span className="font-mono text-[8.5px] font-medium text-slate-600">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[8.5px] font-bold uppercase tracking-wider text-slate-400">Recognized plate</p>
                    <div className="mt-1.5">
                      <LicensePlateDisplay plate={detailLog.plate} size="md" invalid={!validatePlate(detailLog.plate).valid} />
                    </div>
                  </div>
                  <ConfidenceGauge value={Number(detailLog.confidence)} threshold={threshold} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <StatusBadge status={detailLog.status} />
                  <span className="rounded bg-slate-100 px-1.5 py-1 font-mono text-[8px] text-slate-500">RAW: {detailLog.rawText || '—'}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-1 font-mono text-[8px] text-slate-500">{detailLog.processingMs} ms</span>
                </div>
              </div>
              <PlateInput
                value={detailPlate}
                onChange={(value) => {
                  setDetailPlate(value);
                  setDetailError('');
                }}
                raw
                label="Verified license plate"
                helper="Correct OCR output before saving verification."
                id="detail-alpr-plate"
              />
              <div>
                <label className="label text-[11px]" htmlFor="detail-note">Review note</label>
                <textarea
                  id="detail-note"
                  value={detailNote}
                  onChange={(event) => setDetailNote(event.target.value)}
                  className="textarea min-h-[60px] text-[10.5px]"
                  placeholder="Reason for manual correction or verification…"
                />
              </div>
              {detailError && (
                <p className="rounded-lg bg-rose-50 px-2.5 py-2 text-[9.5px] font-medium text-rose-600">{detailError}</p>
              )}
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[9px] leading-relaxed text-amber-800/80">
                Saving verification updates the recognition log only. The entry workflow must be completed separately to
                create a parking transaction.
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={() => handleReject(rejectTarget)}
        title="Reject this recognition?"
        description={
          rejectTarget
            ? `${rejectTarget.id} (${rejectTarget.plate}) will be marked Rejected. No parking transaction will be created. This action is logged for the administrator audit trail.`
            : ''
        }
        confirmLabel="Reject recognition"
        icon={Ban}
      />
      <ConfirmDialog
        open={detailRejectOpen}
        onClose={() => setDetailRejectOpen(false)}
        onConfirm={() => {
          handleReject(detailLog);
          setDetailRejectOpen(false);
        }}
        title="Reject this recognition?"
        description="The recognition will be excluded from parking transactions and saved with a rejected status in the audit trail."
        confirmLabel="Reject recognition"
        icon={Ban}
      />
    </div>
  );
}
