import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Cpu,
  Server,
  Camera,
  ScanLine,
  RadioTower,
  Database,
  RefreshCw,
  Loader2,
  Activity,
  HardDrive,
  Wifi,
  WifiOff,
  Clock3,
  GitBranch,
  Network,
  Laptop,
  ArrowRight,
  SquareParking,
  Search,
  SlidersHorizontal,
  X,
  ShieldCheck,
  AlertTriangle,
  Terminal,
  BrainCircuit,
  Gauge,
  CheckCircle2,
  Zap,
  Monitor,
  Info,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import CameraFeed from '../components/CameraFeed';
import DataTable from '../components/DataTable';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import { useApp } from '../context/AppContext';
import { cameraSeed, systemSeed } from '../data/mockData';
import { formatDateTime, formatTime, relativeTime } from '../utils/formatters';
import { validatePlate } from '../utils/plateValidator';

const serviceIcons = {
  processing: Cpu,
  camera: Camera,
  ai: ScanLine,
  sensor: RadioTower,
  database: Database,
};

function GaugeRing({ value, label, color = '#10b981', size = 82 }) {
  const radius = 33;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 82 82" className="h-full w-full -rotate-90">
          <circle cx="41" cy="41" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <circle
            cx="41"
            cy="41"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-base font-bold leading-none text-white">{Math.round(value)}%</span>
          <span className="mt-1 text-[7px] font-bold uppercase tracking-wider text-slate-500">{label}</span>
        </div>
      </div>
    </div>
  );
}

const levelStyles = {
  info: { dot: 'bg-sky-400', text: 'text-sky-300', chip: 'bg-sky-500/10 text-sky-300 ring-sky-400/20' },
  warning: { dot: 'bg-amber-400', text: 'text-amber-300', chip: 'bg-amber-400/10 text-amber-300 ring-amber-400/20' },
  error: { dot: 'bg-rose-400', text: 'text-rose-300', chip: 'bg-rose-500/10 text-rose-300 ring-rose-400/20' },
};

export default function SystemMonitoring() {
  const { slots, alprLogs, logs, transactions, vehicles, reservations, pushToast } = useApp();
  const [telemetry, setTelemetry] = useState(() =>
    Array.from({ length: 24 }, (_, index) => ({
      time: new Date(Date.now() - (23 - index) * 3000),
      cpu: 34 + Math.round(Math.sin(index / 3) * 10 + Math.random() * 8),
      ram: 56 + Math.round(Math.cos(index / 4) * 6 + Math.random() * 4),
    })),
  );
  const [selectedCameraId, setSelectedCameraId] = useState(cameraSeed[0].id);
  const [lastFrames, setLastFrames] = useState({});
  const [capturing, setCapturing] = useState(false);
  const [healthChecking, setHealthChecking] = useState(false);
  const [dbSync, setDbSync] = useState(null);
  const [syncingDb, setSyncingDb] = useState(false);
  const [sensorSearch, setSensorSearch] = useState('');
  const [sensorFilter, setSensorFilter] = useState('all');
  const [logFilter, setLogFilter] = useState('all');
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const telemetryTimer = setInterval(() => {
      setTelemetry((current) => {
        const last = current[current.length - 1];
        const nextCpu = Math.min(82, Math.max(22, last.cpu + Math.round((Math.random() - 0.48) * 12)));
        const nextRam = Math.min(84, Math.max(42, last.ram + Math.round((Math.random() - 0.55) * 5)));
        return [...current.slice(1), { time: new Date(), cpu: nextCpu, ram: nextRam }];
      });
      setNow(new Date());
    }, 3000);
    return () => clearInterval(telemetryTimer);
  }, []);

  const current = telemetry[telemetry.length - 1];
  const selectedCamera = cameraSeed.find((camera) => camera.id === selectedCameraId) || cameraSeed[0];
  const activeSessions = transactions.filter((trx) => trx.status === 'Active');
  const sensorsOnline = slots.filter((slot) => slot.sensorOnline).length;
  const camerasOnline = cameraSeed.filter((camera) => camera.status === 'online').length;
  const latestAlpr = alprLogs[0];
  const latestUpdate = transactions
    .map((trx) => trx.exitTime || trx.entryTime)
    .sort((a, b) => new Date(b) - new Date(a))[0];

  const averageConfidence = useMemo(() => {
    if (!alprLogs.length) return 0;
    return alprLogs.reduce((sum, log) => sum + Number(log.confidence || 0), 0) / alprLogs.length;
  }, [alprLogs]);

  const sensorRows = useMemo(() => {
    return slots
      .map((slot) => ({
        id: slot.sensorId,
        slotId: slot.id,
        zone: slot.zone,
        floor: slot.floor,
        online: slot.sensorOnline,
        status: slot.sensorOnline ? (slot.status === 'occupied' ? 'Occupied' : 'Vacant') : 'Unknown',
        slotStatus: slot.status,
        lastSync: slot.lastSync,
        plate: slot.plate,
      }))
      .filter((sensor) => {
        if (sensorFilter === 'online' && !sensor.online) return false;
        if (sensorFilter === 'offline' && sensor.online) return false;
        const query = sensorSearch.trim().toLowerCase();
        if (query && !sensor.id.toLowerCase().includes(query) && !sensor.slotId.toLowerCase().includes(query)) return false;
        return true;
      });
  }, [slots, sensorFilter, sensorSearch]);

  const filteredLogs = logs.filter((log) => logFilter === 'all' || log.level === logFilter);

  const handleCapture = () => {
    if (selectedCamera.status === 'offline') {
      pushToast(`${selectedCamera.id} is offline and cannot capture a frame.`, 'error', 'Camera unavailable');
      return;
    }
    setCapturing(true);
    setTimeout(() => {
      setCapturing(false);
      setLastFrames((current) => ({ ...current, [selectedCamera.id]: new Date().toISOString() }));
      pushToast(`Test frame captured from ${selectedCamera.id} (simulated).`, 'success', 'Camera capture');
    }, 650);
  };

  const handleHealthCheck = () => {
    setHealthChecking(true);
    setTimeout(() => {
      setHealthChecking(false);
      pushToast('All five local services responded. Health check completed.', 'success', 'Laptop health check');
    }, 1200);
  };

  const handleDbSync = () => {
    setSyncingDb(true);
    setTimeout(() => {
      setSyncingDb(false);
      setDbSync(new Date().toISOString());
      pushToast('MySQL database synchronized — 9 tables up to date.', 'success', 'Database sync');
    }, 900);
  };

  const chartData = telemetry.map((point) => ({
    ...point,
    label: formatTime(point.time),
  }));

  const sensorColumns = [
    {
      key: 'id',
      header: 'Sensor ID',
      render: (sensor) => <span className="font-mono text-[10px] font-semibold text-slate-600">{sensor.id}</span>,
    },
    {
      key: 'slot',
      header: 'Parking Slot',
      render: (sensor) => (
        <div>
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-slate-600">
            <SquareParking size={9} /> {sensor.slotId}
          </span>
          <p className="mt-0.5 text-[8px] text-slate-400">Zone {sensor.zone} · {sensor.floor}</p>
        </div>
      ),
    },
    {
      key: 'connection',
      header: 'Connection',
      render: (sensor) => <StatusBadge status={sensor.online ? 'Online' : 'Offline'} pulse={false} />,
    },
    {
      key: 'occupancy',
      header: 'Occupancy Detection',
      render: (sensor) => (
        <StatusBadge
          status={sensor.status}
          tone={sensor.status === 'Occupied' ? 'rose' : sensor.status === 'Vacant' ? 'green' : 'slate'}
        />
      ),
    },
    {
      key: 'plate',
      header: 'Detected Plate',
      render: (sensor) => (sensor.plate ? <LicensePlateDisplay plate={sensor.plate} size="xs" /> : <span className="text-[10px] text-slate-300">—</span>),
    },
    {
      key: 'lastSync',
      header: 'Last Signal',
      render: (sensor) => (
        <span className="font-mono text-[9px] text-slate-400">{relativeTime(sensor.lastSync)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="System · Laptop processing unit"
        title="Laptop processing monitoring"
        description="Health, cameras, AI engines, IR sensors and MySQL synchronization for the on-premise parking server."
        actions={
          <>
            <span className="hidden items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[10px] font-semibold text-amber-700 sm:flex">
              <Zap size={12} />
              Simulated telemetry
            </span>
            <button type="button" className="btn-secondary" onClick={handleHealthCheck} disabled={healthChecking}>
              {healthChecking ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
              {healthChecking ? 'Running health check…' : 'Run health check'}
            </button>
          </>
        }
      />

      {/* Host hero */}
      <section className="relative overflow-hidden rounded-2xl bg-navy-950 shadow-card">
        <div className="surface-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -left-16 -top-24 h-80 w-80 rounded-full bg-park-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-10 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/[0.06] text-park-300 ring-1 ring-white/10">
              <Laptop size={26} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-white">{systemSeed.laptop.hostname}</h1>
                <span className="flex items-center gap-1 rounded-full bg-park-500/10 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-park-300 ring-1 ring-park-400/20">
                  <span className="h-1 w-1 rounded-full bg-park-400 animate-pulse" /> Local server online
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {systemSeed.laptop.os} · {systemSeed.laptop.cpuModel}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[9.5px] text-slate-500">
                <span className="flex items-center gap-1"><Network size={11} /> {systemSeed.laptop.ip}</span>
                <span className="flex items-center gap-1"><Server size={11} /> :{systemSeed.laptop.nodePort}</span>
                <span className="flex items-center gap-1"><Clock3 size={11} /> Uptime {systemSeed.laptop.uptime}</span>
                <span className="flex items-center gap-1"><GitBranch size={11} /> Branch main</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3">
              <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-slate-500">Processing mode</p>
              <p className="mt-1 text-[11px] font-bold text-amber-300">Simulation</p>
              <p className="mt-0.5 font-mono text-[8px] text-slate-500">Mock telemetry feed</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3">
              <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-slate-500">Local endpoints</p>
              <p className="mt-1 font-mono text-[9px] text-slate-300">API :4000</p>
              <p className="font-mono text-[9px] text-slate-300">AI :8000</p>
            </div>
            <GaugeRing value={current.cpu} label="CPU" color="#34d399" />
            <GaugeRing value={current.ram} label="RAM" color="#38bdf8" />
          </div>
        </div>
        <div className="relative grid grid-cols-2 gap-px border-t border-white/[0.07] bg-white/[0.06] sm:grid-cols-4">
          {[
            { label: 'AI engine', value: 'YOLOv8n + EasyOCR', status: 'Ready', icon: BrainCircuit },
            { label: 'Cameras', value: `${camerasOnline} of ${cameraSeed.length} streaming`, status: camerasOnline === cameraSeed.length ? 'Online' : 'Warning', icon: Camera },
            { label: 'IR sensors', value: `${sensorsOnline} of ${slots.length} reporting`, status: 'Warning', icon: RadioTower },
            { label: 'MySQL', value: 'parkix_db · in sync', status: 'Online', icon: Database },
          ].map((item) => (
            <div key={item.label} className="bg-navy-950/80 px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">
                  <item.icon size={11} className="text-slate-400" /> {item.label}
                </span>
                <StatusBadge status={item.status} className="!px-1.5 !py-0.5 !text-[8px]" />
              </div>
              <p className="mt-1.5 truncate text-[10px] font-medium text-slate-300">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Telemetry + processing */}
      <div className="grid grid-cols-12 gap-5">
        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-8">
          <div className="panel-header">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                <Activity size={15} className="text-park-600" /> Live resource usage
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">CPU and memory telemetry from the local processing unit</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-[9.5px] text-slate-500"><span className="h-1.5 w-1.5 rounded-full bg-park-500" /> CPU {current.cpu}%</span>
              <span className="flex items-center gap-1.5 text-[9.5px] text-slate-500"><span className="h-1.5 w-1.5 rounded-full bg-sky-500" /> RAM {current.ram}%</span>
              <span className="hidden rounded bg-amber-50 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-700 ring-1 ring-amber-200 sm:block">
                Mock
              </span>
            </div>
          </div>
          <div className="p-4">
            <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { icon: Cpu, label: 'CPU usage', value: `${current.cpu}%`, sub: '8 logical cores' },
                { icon: HardDrive, label: 'RAM usage', value: `${current.ram}%`, sub: `${((current.ram / 100) * systemSeed.laptop.ramTotal).toFixed(1)} / ${systemSeed.laptop.ramTotal} GB` },
                { icon: Gauge, label: 'Inference', value: '214 ms', sub: 'YOLO + OCR average' },
                { icon: ShieldCheck, label: 'Temperature', value: '54°C', sub: 'Within safe range' },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-slate-100 bg-slate-50/50 px-2.5 py-2">
                  <p className="flex items-center gap-1 text-[8px] font-semibold uppercase tracking-wider text-slate-400">
                    <item.icon size={9} /> {item.label}
                  </p>
                  <p className="mt-1 font-mono text-[13px] font-bold text-navy-950">{item.value}</p>
                  <p className="truncate text-[7.5px] text-slate-400">{item.sub}</p>
                </div>
              ))}
            </div>
            <div className="h-[214px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#eef2f7" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 8, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                    interval={4}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 8.5, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                    width={40}
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 10 }}
                    labelStyle={{ fontSize: 9, color: '#94a3b8' }}
                    formatter={(value, name) => [`${value}%`, name === 'cpu' ? 'CPU' : 'RAM']}
                  />
                  <Line type="monotone" dataKey="cpu" stroke="#10b981" strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="ram" stroke="#0ea5e9" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-4">
          <div className="panel-header">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                <Laptop size={15} className="text-slate-400" /> Processing unit
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Laptop host &amp; local services</p>
            </div>
            <StatusBadge status="Online" pulse />
          </div>
          <div className="p-4">
            <div className="space-y-0.5 rounded-xl border border-slate-100 p-2">
              {[
                ['Hostname', systemSeed.laptop.hostname],
                ['Operating system', systemSeed.laptop.os],
                ['Processor', systemSeed.laptop.cpuModel],
                ['Cores', systemSeed.laptop.cores],
                ['Memory', `${systemSeed.laptop.ramTotal} GB`],
                ['Local IP', systemSeed.laptop.ip],
                ['Processing mode', 'Simulation (browser telemetry)'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 border-b border-slate-100 px-2 py-2 last:border-0">
                  <span className="text-[9.5px] text-slate-400">{label}</span>
                  <span className={`text-right text-[9.5px] font-semibold text-slate-600 ${label === 'Hostname' || label === 'Local IP' ? 'font-mono' : ''}`}>{value}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-1.5">
              {systemSeed.services.map((service) => {
                const Icon = serviceIcons[service.key] || Activity;
                return (
                  <div key={service.key} className="flex items-center gap-2.5 rounded-lg border border-slate-100 px-2.5 py-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-50 text-slate-500">
                      <Icon size={11} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[9.5px] font-semibold text-slate-600">{service.name}</p>
                      <p className="truncate font-mono text-[7.5px] text-slate-400">{service.detail}</p>
                    </div>
                    <StatusBadge status={service.status} className="!px-1.5 !py-0.5 !text-[8px]" />
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={handleHealthCheck} disabled={healthChecking} className="btn-secondary btn-sm mt-3 w-full">
              {healthChecking ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              Check service health
            </button>
          </div>
        </section>
      </div>

      {/* Cameras + AI */}
      <div className="grid grid-cols-12 gap-5">
        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-7">
          <div className="panel-header">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                <Camera size={15} className="text-slate-400" /> Camera monitoring
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Local USB and IP camera connections</p>
            </div>
            <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[9px] font-semibold text-slate-500">{camerasOnline}/{cameraSeed.length} ONLINE</span>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.35fr_1fr]">
              <div>
                <CameraFeed
                  plate={latestAlpr?.plate || 'BP 1234 AB'}
                  cameraId={selectedCamera.id}
                  cameraName={`${selectedCamera.name} · ${selectedCamera.location}`}
                  status={selectedCamera.status}
                  timestamp={lastFrames[selectedCamera.id] || new Date()}
                  detecting={selectedCamera.status === 'online'}
                  confidence={latestAlpr?.confidence}
                  aspect="aspect-video"
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-[8.5px] text-slate-400">
                    {selectedCamera.status === 'online'
                      ? `Streaming ${selectedCamera.resolution} @ ${selectedCamera.fps} fps`
                      : 'Stream unavailable'}
                  </p>
                  <button type="button" onClick={handleCapture} disabled={capturing || selectedCamera.status === 'offline'} className="btn-secondary btn-sm h-7 !px-2 text-[9px]">
                    {capturing ? <Loader2 size={10} className="animate-spin" /> : <Camera size={10} />}
                    Capture frame
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {cameraSeed.map((camera) => (
                  <button
                    key={camera.id}
                    type="button"
                    onClick={() => setSelectedCameraId(camera.id)}
                    className={`flex w-full items-center gap-2 rounded-lg border p-2.5 text-left transition ${
                      selectedCamera.id === camera.id
                        ? 'border-park-300 bg-park-50/50 ring-1 ring-park-500/10'
                        : 'border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${camera.status === 'online' ? 'bg-slate-100 text-slate-500' : 'bg-rose-50 text-rose-500'}`}>
                      {camera.status === 'online' ? <Camera size={12} /> : <WifiOff size={12} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-[8.5px] font-semibold text-slate-600">{camera.id}</p>
                      <p className="truncate text-[8px] text-slate-400">{camera.name}</p>
                    </div>
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${camera.status === 'online' ? 'bg-park-500' : 'bg-rose-500'}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-5">
          <div className="panel-header">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                <BrainCircuit size={15} className="text-slate-400" /> AI processing engine
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Local model state and inference performance</p>
            </div>
            <StatusBadge status="Mock engine" tone="amber" />
          </div>
          <div className="p-4">
            <div className="space-y-2.5">
              {[
                {
                  icon: ScanLine,
                  name: 'YOLOv8n object detector',
                  detail: 'Plate region detection · yolov8n.pt',
                  status: 'Loaded',
                  metric: `${systemSeed.ai.yolo.averageMs} ms`,
                },
                {
                  icon: BrainCircuit,
                  name: 'EasyOCR recognition',
                  detail: 'Indonesian characters · Latin',
                  status: 'Loaded',
                  metric: `${systemSeed.ai.ocr.averageMs} ms`,
                },
              ].map((engine) => (
                <div key={engine.name} className="rounded-xl border border-slate-100 p-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-slate-100">
                      <engine.icon size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10.5px] font-semibold text-slate-700">{engine.name}</p>
                      <p className="truncate text-[8.5px] text-slate-400">{engine.detail}</p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={engine.status} className="!px-1.5 !py-0.5 !text-[8px]" />
                      <p className="mt-1 font-mono text-[8.5px] text-slate-400">{engine.metric}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-50 p-2.5 text-center">
                <p className="font-mono text-[15px] font-bold text-navy-950">{averageConfidence.toFixed(1)}%</p>
                <p className="mt-0.5 text-[7.5px] uppercase tracking-wider text-slate-400">Avg confidence</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 text-center">
                <p className="font-mono text-[15px] font-bold text-navy-950">{systemSeed.ai.processedToday}</p>
                <p className="mt-0.5 text-[7.5px] uppercase tracking-wider text-slate-400">Plates today</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 text-center">
                <p className="font-mono text-[15px] font-bold text-navy-950">{systemSeed.ai.yolo.averageMs + systemSeed.ai.ocr.averageMs}</p>
                <p className="mt-0.5 text-[7.5px] uppercase tracking-wider text-slate-400">Pipeline ms</p>
              </div>
            </div>
            {latestAlpr && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">Latest recognition</p>
                  <span className="font-mono text-[8px] text-slate-400">{formatTime(latestAlpr.timestamp)} WIB</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <LicensePlateDisplay plate={latestAlpr.plate} size="sm" invalid={!validatePlate(latestAlpr.plate).valid} />
                  <span className={`font-mono text-[10px] font-bold ${latestAlpr.confidence >= 85 ? 'text-park-700' : 'text-amber-600'}`}>
                    {Number(latestAlpr.confidence).toFixed(1)}%
                  </span>
                  <StatusBadge status={latestAlpr.status} className="!px-1.5 !py-0.5 !text-[8px]" />
                </div>
              </div>
            )}
            <p className="mt-2.5 flex items-start gap-1 text-[8px] leading-relaxed text-slate-400">
              <AlertTriangle size={9} className="mt-0.5 shrink-0 text-amber-500" />
              Model status and inference times are mock values for the frontend prototype. Real values come from the local
              Python ALPR service.
            </p>
          </div>
        </section>
      </div>

      {/* Sensors + database */}
      <div className="grid grid-cols-12 gap-5">
        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-7">
          <div className="panel-header">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                <RadioTower size={15} className="text-slate-400" /> IoT sensor network
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Infrared occupancy sensors associated with parking bays</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="flex items-center gap-1 rounded-md bg-park-50 px-1.5 py-1 font-mono text-[8px] font-bold text-park-700">
                <span className="h-1 w-1 rounded-full bg-park-500" /> {sensorsOnline} ONLINE
              </span>
              <span className="flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-1 font-mono text-[8px] font-bold text-rose-600">
                <span className="h-1 w-1 rounded-full bg-rose-500" /> {slots.length - sensorsOnline} OFFLINE
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-2.5 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={sensorSearch}
                onChange={(event) => setSensorSearch(event.target.value)}
                placeholder="Search sensor or slot ID…"
                className="input h-8 pl-8 pr-8 text-[10.5px]"
                aria-label="Search sensors"
              />
              {sensorSearch && (
                <button type="button" onClick={() => setSensorSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Clear sensor search">
                  <X size={11} />
                </button>
              )}
            </div>
            <div className="relative">
              <SlidersHorizontal size={11} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={sensorFilter}
                onChange={(event) => setSensorFilter(event.target.value)}
                className="select h-8 w-[130px] pl-7 text-[9.5px]"
                aria-label="Filter sensors"
              >
                <option value="all">All sensors</option>
                <option value="online">Online only</option>
                <option value="offline">Offline only</option>
              </select>
            </div>
            <span className="font-mono text-[8.5px] text-slate-400">{sensorRows.length} SHOWN</span>
          </div>
          <DataTable
            columns={sensorColumns}
            data={sensorRows}
            pageSize={6}
            rowKey="id"
            emptyTitle="No sensors match"
            emptyDescription="Adjust the sensor filters to see IR devices."
            footerNote="IR occupancy hardware simulation"
          />
        </section>

        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-5">
          <div className="panel-header">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                <Database size={15} className="text-slate-400" /> Database monitoring
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">MySQL connection &amp; synchronization state</p>
            </div>
            <StatusBadge status="Connected" />
          </div>
          <div className="p-4">
            <div className="rounded-xl border border-park-100 bg-gradient-to-br from-park-50/70 to-white p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-park-600 shadow-sm ring-1 ring-park-100">
                    <Database size={18} />
                  </span>
                  <div>
                    <p className="font-mono text-[11px] font-bold text-navy-950">parkix_db</p>
                    <p className="mt-0.5 font-mono text-[8.5px] text-slate-400">{systemSeed.db.engine} · localhost:3306</p>
                  </div>
                </div>
                <StatusBadge status="In sync" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-park-100/60 pt-2.5">
                <div>
                  <p className="text-[7.5px] uppercase tracking-wider text-slate-400">Tables</p>
                  <p className="font-mono text-[13px] font-bold text-navy-950">{systemSeed.db.tables}</p>
                </div>
                <div>
                  <p className="text-[7.5px] uppercase tracking-wider text-slate-400">Latency</p>
                  <p className="font-mono text-[13px] font-bold text-navy-950">{systemSeed.db.latency}</p>
                </div>
                <div>
                  <p className="text-[7.5px] uppercase tracking-wider text-slate-400">Size</p>
                  <p className="font-mono text-[13px] font-bold text-navy-950">{systemSeed.db.size}</p>
                </div>
              </div>
            </div>
            <div className="mt-3 space-y-0.5 rounded-lg border border-slate-100 px-3">
              {[
                ['Connection', 'TCP · secured'],
                ['Database user', 'parkix_app (restricted)'],
                ['Last sync', formatDateTime(dbSync || systemSeed.db.lastSync)],
                ['Latest data update', latestUpdate ? formatDateTime(latestUpdate) : '—'],
                ['Tables', 'users, vehicles, parking_slots, …'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 last:border-0">
                  <span className="text-[9px] text-slate-400">{label}</span>
                  <span className={`max-w-[190px] truncate text-right text-[9px] font-semibold text-slate-600 ${label === 'Database user' || label === 'Connection' ? 'font-mono text-[8.5px]' : ''}`}>{value}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {[
                ['Vehicles', vehicles.length],
                ['Sessions', transactions.length],
                ['Hold', reservations.filter((reservation) => ['Pending', 'Confirmed'].includes(reservation.status)).length],
                ['ALPR', alprLogs.length],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-slate-50 px-2 py-2 text-center">
                  <p className="font-mono text-[11px] font-bold text-navy-950">{value}</p>
                  <p className="mt-0.5 text-[7px] uppercase tracking-wider text-slate-400">{label}</p>
                </div>
              ))}
            </div>
            <button type="button" onClick={handleDbSync} disabled={syncingDb} className="btn-secondary btn-sm mt-3 w-full">
              {syncingDb ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              {syncingDb ? 'Synchronizing…' : 'Simulate database sync'}
            </button>
            <p className="mt-2 text-center text-[7.5px] leading-relaxed text-slate-400">
              Credentials and connection strings are never exposed to this React client in production.
            </p>
          </div>
        </section>
      </div>

      {/* Architecture */}
      <section className="card overflow-hidden">
        <div className="panel-header">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
              <GitBranch size={15} className="text-slate-400" /> Local processing architecture
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">Everything runs locally on the laptop — no cloud inference dependency</p>
          </div>
          <StatusBadge status="Laptop-local" tone="green" />
        </div>
        <div className="overflow-x-auto p-4">
          <div className="flex min-w-[760px] items-center gap-2">
            {[
              { icon: Camera, label: 'USB / IP cameras', sub: '1080p · 30 fps' },
              { icon: RadioTower, label: 'IR sensors', sub: '24 parking bays' },
              { icon: Cpu, label: 'Laptop processing', sub: 'PARKIX-CORE-01' },
              { icon: BrainCircuit, label: 'YOLOv8n + EasyOCR', sub: 'Local inference' },
              { icon: Server, label: 'Express API', sub: 'localhost:4000' },
              { icon: Database, label: 'MySQL 8.0', sub: 'parkix_db' },
              { icon: Monitor, label: 'Admin dashboard', sub: 'React client' },
            ].map((node, index) => (
              <React.Fragment key={node.label}>
                <div className="flex flex-1 flex-col items-center rounded-xl border border-slate-100 bg-slate-50/50 px-2 py-3 text-center">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${index === 2 || index === 3 ? 'bg-park-100 text-park-700' : 'bg-white text-slate-500'} ring-1 ring-slate-200/60`}>
                    <node.icon size={15} />
                  </span>
                  <p className="mt-2 text-[9px] font-bold leading-tight text-slate-600">{node.label}</p>
                  <p className="mt-0.5 font-mono text-[7px] text-slate-400">{node.sub}</p>
                </div>
                {index < 6 && <ArrowRight size={13} className="shrink-0 text-slate-300" />}
              </React.Fragment>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1 text-[8.5px] text-slate-400">
            <Info size={10} /> Backend connectivity is mocked in this prototype. The React dashboard is ready for the local API.
          </p>
          <span className="font-mono text-[8px] text-slate-400">YOLOv8n · EasyOCR · Node.js · Express · MySQL</span>
        </div>
      </section>

      {/* Logs */}
      <section className="overflow-hidden rounded-2xl bg-navy-950 shadow-card">
        <div className="flex flex-col gap-3 border-b border-white/[0.07] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-[13px] font-bold text-white">
              <Terminal size={14} className="text-park-400" /> System event log
            </h2>
            <p className="mt-0.5 text-[9px] text-slate-500">Latest local service, sensor and gate events</p>
          </div>
          <div className="flex items-center gap-1.5">
            {['all', 'info', 'warning', 'error'].map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setLogFilter(level)}
                className={`rounded-md px-2 py-1 text-[8.5px] font-semibold uppercase tracking-wider transition ${
                  logFilter === level ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {level}
              </button>
            ))}
            <span className="ml-1 flex items-center gap-1 font-mono text-[8px] text-slate-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-park-400" /> LIVE
            </span>
          </div>
        </div>
        <div className="max-h-[320px] overflow-y-auto p-2 font-mono">
          {filteredLogs.length ? (
            filteredLogs.map((log) => {
              const style = levelStyles[log.level] || levelStyles.info;
              return (
                <div key={log.id} className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition hover:bg-white/[0.03]">
                  <span className={`mt-1.5 flex h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
                  <span className="mt-0.5 w-16 shrink-0 text-[8px] text-slate-500">{formatTime(log.time)}</span>
                  <span className={`mt-0.5 w-14 shrink-0 rounded px-1 py-0.5 text-center text-[7px] font-bold uppercase tracking-wider ring-1 ${style.chip}`}>
                    {log.level}
                  </span>
                  <span className="mt-0.5 w-16 shrink-0 text-[8px] text-slate-500">{log.source}</span>
                  <p className="min-w-0 flex-1 text-[9px] leading-relaxed text-slate-300">{log.message}</p>
                </div>
              );
            })
          ) : (
            <p className="px-4 py-10 text-center text-[10px] text-slate-500">No log entries at this level.</p>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-2">
          <span className="font-mono text-[8px] text-slate-500">{filteredLogs.length} events · refreshed {formatTime(now)} WIB</span>
          <Link to="/settings" className="flex items-center gap-1 text-[8.5px] font-semibold text-slate-400 hover:text-white">
            Log settings <ArrowRight size={10} />
          </Link>
        </div>
      </section>
    </div>
  );
}
