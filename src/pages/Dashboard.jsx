import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  SquareParking,
  CircleCheck,
  CarFront,
  CalendarClock,
  Gauge,
  ArrowRight,
  ArrowUpRight,
  Plus,
  ArrowLeftFromLine,
  Camera,
  Cpu,
  ScanLine,
  RadioTower,
  Database,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  Monitor,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { systemSeed } from '../data/mockData';
import { addDays, dayKey, formatDuration, formatFullDate, formatTime, isToday, durationMinutes } from '../utils/formatters';
import { validatePlate } from '../utils/plateValidator';
import StatCard from '../components/StatCard';
import ChartCard from '../components/ChartCard';
import StatusBadge from '../components/StatusBadge';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import CameraFeed from '../components/CameraFeed';
import VehicleThumb from '../components/VehicleThumb';

const donutColors = {
  available: '#10b981',
  occupied: '#fb7185',
  reserved: '#f59e0b',
  maintenance: '#cbd5e1',
};

const serviceIcons = {
  processing: Cpu,
  camera: Camera,
  ai: ScanLine,
  sensor: RadioTower,
  database: Database,
};

function sameDay(value, compare) {
  if (!value) return false;
  const a = new Date(value);
  const b = new Date(compare);
  return a.toDateString() === b.toDateString();
}

function ActivityTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur">
      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-6 py-0.5">
          <span className="flex items-center gap-1.5 text-[10.5px] text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
            {entry.dataKey === 'incoming' ? 'Incoming' : 'Outgoing'}
          </span>
          <span className="font-mono text-[11px] font-bold text-navy-950">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { slots, transactions, alprLogs, session, vehicles } = useApp();
  const [telemetry, setTelemetry] = useState({ cpu: 42, ram: 61 });
  const [chartTab, setChartTab] = useState('today');

  useEffect(() => {
    const timer = setInterval(() => {
      setTelemetry((current) => ({
        cpu: Math.min(74, Math.max(24, current.cpu + Math.round((Math.random() - 0.47) * 9))),
        ram: Math.min(78, Math.max(46, current.ram + Math.round((Math.random() - 0.52) * 5))),
      }));
    }, 4200);
    return () => clearInterval(timer);
  }, []);

  const counts = useMemo(() => {
    const result = { available: 0, occupied: 0, reserved: 0, maintenance: 0 };
    slots.forEach((slot) => {
      result[slot.status] = (result[slot.status] || 0) + 1;
    });
    return result;
  }, [slots]);

  const activeSessions = useMemo(
    () => transactions.filter((trx) => trx.status === 'Active'),
    [transactions],
  );

  const vehiclesToday = useMemo(() => {
    const plates = new Set(
      transactions
        .filter((trx) => isToday(trx.entryTime))
        .map((trx) => trx.plate),
    );
    return plates.size;
  }, [transactions]);

  const yesterdayVehicles = useMemo(() => {
    const yesterday = addDays(new Date(), -1);
    const plates = new Set(
      transactions
        .filter((trx) => sameDay(trx.entryTime, yesterday))
        .map((trx) => trx.plate),
    );
    return plates.size;
  }, [transactions]);

  const todayTrend =
    yesterdayVehicles > 0 ? Math.round(((vehiclesToday - yesterdayVehicles) / yesterdayVehicles) * 1000) / 10 : 0;

  const occupancyPercent = Math.round((counts.occupied / Math.max(1, slots.length)) * 100);
  const availablePercent = Math.round((counts.available / Math.max(1, slots.length)) * 100);

  const sparkDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(new Date(), -6 + index);
      return new Set(
        transactions.filter((trx) => sameDay(trx.entryTime, date)).map((trx) => trx.plate),
      ).size;
    });
  }, [transactions]);

  const donutData = [
    { name: 'Available', key: 'available', value: counts.available },
    { name: 'Occupied', key: 'occupied', value: counts.occupied },
    { name: 'Reserved', key: 'reserved', value: counts.reserved },
    { name: 'Maintenance', key: 'maintenance', value: counts.maintenance },
  ];

  const activityData = useMemo(() => {
    if (chartTab === 'today') {
      return Array.from({ length: 17 }, (_, index) => {
        const hour = index + 6;
        const incoming = transactions.filter(
          (trx) => isToday(trx.entryTime) && new Date(trx.entryTime).getHours() === hour,
        ).length;
        const outgoing = transactions.filter(
          (trx) => isToday(trx.exitTime) && new Date(trx.exitTime).getHours() === hour,
        ).length;
        return { label: `${String(hour).padStart(2, '0')}:00`, incoming, outgoing };
      });
    }
    const days = chartTab === 'week' ? 7 : 30;
    return Array.from({ length: days }, (_, index) => {
      const date = addDays(new Date(), -(days - 1) + index);
      const incoming = transactions.filter((trx) => sameDay(trx.entryTime, date)).length;
      const outgoing = transactions.filter((trx) => sameDay(trx.exitTime, date)).length;
      const label =
        days === 7
          ? new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric' }).format(date)
          : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(date);
      return { label, incoming, outgoing };
    });
  }, [chartTab, transactions]);

  const activityTotals = useMemo(
    () =>
      activityData.reduce(
        (acc, item) => ({ incoming: acc.incoming + item.incoming, outgoing: acc.outgoing + item.outgoing }),
        { incoming: 0, outgoing: 0 },
      ),
    [activityData],
  );

  const recent = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime))
        .slice(0, 5),
    [transactions],
  );

  const latestAlpr = alprLogs[0];
  const latestValid = latestAlpr ? validatePlate(latestAlpr.plate).valid : false;

  const zoneMap = useMemo(() => {
    return ['A', 'B', 'C'].map((zone) => {
      const zoneSlots = slots.filter((slot) => slot.zone === zone);
      const occupied = zoneSlots.filter((slot) => slot.status === 'occupied').length;
      return { zone, slots: zoneSlots, occupied, available: zoneSlots.filter((slot) => slot.status === 'available').length };
    });
  }, [slots]);

  const sensorsOnline = slots.filter((slot) => slot.sensorOnline).length;
  const greeting =
    new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';

  const statCards = [
    {
      title: 'Total Parking Slots',
      value: slots.length,
      icon: SquareParking,
      tone: 'navy',
      footer: 'Across 3 parking zones',
      to: '/slots',
    },
    {
      title: 'Available Slots',
      value: counts.available,
      suffix: 'slots',
      icon: CircleCheck,
      tone: 'park',
      footer: `${availablePercent}% of total capacity`,
      to: '/slots?status=available',
    },
    {
      title: 'Occupied Slots',
      value: counts.occupied,
      suffix: 'slots',
      icon: CarFront,
      tone: 'rose',
      footer: `${occupancyPercent}% occupancy rate`,
      to: '/slots?status=occupied',
    },
    {
      title: 'Reserved Slots',
      value: counts.reserved,
      icon: CalendarClock,
      tone: 'amber',
      footer: 'Active & pending holds',
      to: '/reservations',
    },
    {
      title: 'Vehicles Currently Parked',
      value: activeSessions.length,
      suffix: 'active',
      icon: Gauge,
      tone: 'sky',
      footer: 'Live parking sessions',
      to: '/transactions',
      sparkline: sparkDays,
      sparkColor: '#0ea5e9',
    },
    {
      title: 'Total Vehicles Today',
      value: vehiclesToday,
      icon: Activity,
      tone: 'slate',
      trend: todayTrend,
      trendLabel: 'vs yesterday',
      to: '/reports',
      sparkline: sparkDays,
      sparkColor: '#10b981',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Dashboard heading */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-park-500" />
            {formatFullDate(new Date())} · Batam, Kepulauan Riau
          </p>
          <h1 className="page-title mt-2">
            {greeting}, {session?.name?.split(' ')[0] || 'Administrator'}
          </h1>
          <p className="page-subtitle">
            Everything is running smoothly. Here is the live parking pulse across your facility.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/exit" className="btn-secondary">
            <ArrowLeftFromLine size={16} />
            Process exit
          </Link>
          <Link to="/entry" className="btn-primary">
            <Plus size={16} />
            Register entry
          </Link>
        </div>
      </div>

      {/* Statistic cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-[900px]:grid-cols-3 2xl:grid-cols-6">
        {statCards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      {/* Occupancy + activity */}
      <div className="grid grid-cols-12 gap-5">
        <ChartCard
          className="col-span-12 min-[1000px]:col-span-4"
          title="Parking occupancy"
          subtitle="Live distribution of all 24 slots"
          actions={<StatusBadge status="Live" tone="green" pulse />}
          bodyClassName="p-4 sm:p-5"
        >
          <div className="relative h-[196px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={64}
                  outerRadius={87}
                  paddingAngle={3}
                  cornerRadius={6}
                  dataKey="value"
                  stroke="none"
                  isAnimationActive
                  animationDuration={700}
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.key} fill={donutColors[entry.key]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[30px] font-extrabold leading-none tracking-tight text-navy-950 tabular-nums">
                {occupancyPercent}%
              </span>
              <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Occupied</span>
            </div>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-2.5">
            {donutData.map((entry) => (
              <div key={entry.key} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                  <span className="h-2 w-2 rounded-full" style={{ background: donutColors[entry.key] }} />
                  {entry.name}
                </span>
                <span className="font-mono text-[11px] font-bold text-navy-950">{entry.value}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-slate-500">
              <RefreshCw size={11} className="text-park-600" />
              Sensor sync
            </span>
            <span className="font-mono text-[10px] font-semibold text-slate-600">Just now · {sensorsOnline}/24</span>
          </div>
        </ChartCard>

        <ChartCard
          className="col-span-12 min-[1000px]:col-span-8"
          title="Vehicle activity"
          subtitle="Incoming and outgoing movement through the gates"
          actions={
            <div className="flex rounded-lg bg-slate-100 p-0.5">
              {[
                { key: 'today', label: 'Today' },
                { key: 'week', label: '7 days' },
                { key: 'month', label: '30 days' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setChartTab(tab.key)}
                  className={`rounded-md px-2.5 py-1.5 text-[10.5px] font-semibold transition ${
                    chartTab === tab.key ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        >
          <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-slate-400">Incoming</p>
              <p className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-xl font-extrabold tracking-tight text-navy-950 tabular-nums">
                  {activityTotals.incoming}
                </span>
                <span className="text-[10px] text-slate-400">vehicles</span>
              </p>
            </div>
            <div className="h-8 w-px bg-slate-100" />
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-slate-400">Outgoing</p>
              <p className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-xl font-extrabold tracking-tight text-navy-950 tabular-nums">
                  {activityTotals.outgoing}
                </span>
                <span className="text-[10px] text-slate-400">vehicles</span>
              </p>
            </div>
            <div className="ml-auto hidden items-center gap-4 sm:flex">
              <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                <span className="h-2 w-2 rounded-full bg-park-500" /> Incoming
              </span>
              <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                <span className="h-2 w-2 rounded-full bg-navy-700" /> Outgoing
              </span>
            </div>
          </div>
          <div className="h-[236px] w-full sm:h-[252px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData} margin={{ top: 5, right: 6, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomingFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.26} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="outgoingFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1c2f4e" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#1c2f4e" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#eef2f7" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9.5, fill: '#94a3b8', fontFamily: 'Plus Jakarta Sans' }}
                  interval={chartTab === 'today' ? 1 : chartTab === 'month' ? 4 : 0}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9.5, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                  allowDecimals={false}
                  width={44}
                />
                <Tooltip content={<ActivityTooltip />} cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }} />
                <Area
                  type="monotone"
                  dataKey="incoming"
                  stroke="#10b981"
                  strokeWidth={2.2}
                  fill="url(#incomingFill)"
                  activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
                  isAnimationActive
                  animationDuration={700}
                />
                <Area
                  type="monotone"
                  dataKey="outgoing"
                  stroke="#1c2f4e"
                  strokeWidth={1.8}
                  strokeDasharray="5 4"
                  fill="url(#outgoingFill)"
                  activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#fff' }}
                  isAnimationActive
                  animationDuration={700}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Recent activity + ALPR */}
      <div className="grid grid-cols-12 gap-5">
        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-7">
          <div className="panel-header">
            <div>
              <h2 className="text-[15px] font-bold tracking-tight text-navy-950">Recent activities</h2>
              <p className="mt-0.5 text-xs text-slate-500">Latest vehicle movements and transaction status</p>
            </div>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-park-700 transition hover:text-park-800"
            >
              View all
              <ArrowRight size={13} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table min-w-[520px]">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Entry</th>
                  <th>Exit / Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((trx) => {
                  const duration = trx.exitTime
                    ? trx.durationMinutes
                    : durationMinutes(trx.entryTime, new Date());
                  return (
                    <tr key={trx.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <VehicleThumb plate={trx.plate} type={trx.vehicleType} className="h-9 w-12 shrink-0" />
                          <div className="min-w-0">
                            <LicensePlateDisplay plate={trx.plate} size="sm" />
                            <p className="mt-1 truncate text-[10px] text-slate-400">
                              {trx.vehicleType} · {trx.owner?.split(' ')[0]}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[11.5px]">
                        <span className="font-medium text-slate-700">{formatTime(trx.entryTime)}</span>
                        <p className="mt-0.5 text-[9.5px] text-slate-400">Slot {trx.slotId}</p>
                      </td>
                      <td className="whitespace-nowrap text-[11px] font-medium text-slate-600">
                        {trx.exitTime ? formatTime(trx.exitTime) : <span className="text-slate-400">Still parked</span>}
                        <p className="mt-0.5 font-mono text-[9px] font-normal text-slate-400">{formatDuration(duration)}</p>
                      </td>
                      <td>
                        <div className="flex items-center justify-between gap-1">
                          <StatusBadge status={trx.status} />
                          <Link
                            to={`/transactions?search=${encodeURIComponent(trx.plate)}`}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-300 transition hover:bg-slate-100 hover:text-navy-900"
                            aria-label={`View transaction ${trx.id}`}
                          >
                            <ArrowUpRight size={13} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-5">
          <div className="panel-header">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                ALPR live recognition
                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-amber-700 ring-1 ring-amber-200">
                  Simulated
                </span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Latest capture from Gate Masuk A</p>
            </div>
            <Link to="/alpr" className="text-[11px] font-semibold text-park-700 hover:text-park-800">
              Open console
            </Link>
          </div>
          <div className="p-4">
            <CameraFeed
              plate={latestAlpr?.plate || 'BP 1234 AB'}
              cameraId={latestAlpr?.cameraId || 'CAM-ENTRY-01'}
              cameraName={latestAlpr?.cameraName || 'Gate Masuk A'}
              timestamp={latestAlpr?.timestamp || new Date()}
              detecting
              confidence={latestAlpr?.confidence}
              compact
              className="rounded-lg"
            />
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <LicensePlateDisplay
                  plate={latestAlpr?.plate}
                  size="md"
                  invalid={!latestValid}
                />
                <div>
                  <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    {latestValid ? (
                      <>
                        <CheckCircle2 size={11} className="text-park-600" /> Valid Indonesian format
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={11} className="text-amber-600" /> Needs review
                      </>
                    )}
                  </p>
                  <p className="mt-0.5 font-mono text-[9px] text-slate-400">
                    {latestAlpr ? formatTime(latestAlpr.timestamp) : '—'} · {latestAlpr?.confidence?.toFixed(1)}%
                  </p>
                </div>
              </div>
              <StatusBadge status={latestAlpr?.status || 'Recognized'} />
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between text-[9.5px] font-medium text-slate-400">
                <span>OCR confidence</span>
                <span className="font-mono font-bold text-slate-600">{latestAlpr?.confidence?.toFixed(1)}%</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-park-400 to-park-600 transition-all duration-700"
                  style={{ width: `${latestAlpr?.confidence || 0}%` }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2">
                <span className="flex items-center gap-1.5 font-mono text-[9px] text-slate-500">
                  <Clock3 size={10} />
                  Pipeline {latestAlpr?.processingMs || 214} ms
                </span>
                <span className="font-mono text-[9px] text-slate-400">YOLOv8n · EasyOCR</span>
              </div>
            </div>
            <Link
              to="/entry"
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2 text-[10.5px] font-semibold text-slate-600 transition hover:border-park-300 hover:bg-park-50 hover:text-park-700"
            >
              Verify &amp; register entry
              <ArrowRight size={12} />
            </Link>
          </div>
          <p className="border-t border-slate-100 bg-amber-50/40 px-4 py-2 text-[9px] leading-relaxed text-amber-700/80">
            Demo output only — no YOLOv8n or EasyOCR inference is running in this browser build.
          </p>
        </section>
      </div>

      {/* Processing + slot map */}
      <div className="grid grid-cols-12 gap-5">
        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-7">
          <div className="panel-header">
            <div>
              <h2 className="text-[15px] font-bold tracking-tight text-navy-950">Laptop processing status</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Local core · <span className="font-mono">{systemSeed.laptop.hostname}</span>
              </p>
            </div>
            <Link
              to="/monitoring"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <Monitor size={12} />
              Monitor
            </Link>
          </div>
          <div className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute h-full w-full animate-ping rounded-full bg-park-400 opacity-60" />
                  <span className="relative h-2 w-2 rounded-full bg-park-500" />
                </span>
                <span className="text-[10.5px] font-semibold text-slate-600">Local server operational</span>
              </div>
              <span className="font-mono text-[9px] text-slate-400">UPTIME {systemSeed.laptop.uptime} · SIMULATION TELEMETRY</span>
            </div>
            <div className="space-y-0.5">
              {systemSeed.services.map((service) => {
                const Icon = serviceIcons[service.key] || Activity;
                return (
                  <div
                    key={service.key}
                    className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-inset ring-slate-200/80">
                      <Icon size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11.5px] font-semibold text-slate-700">{service.name}</p>
                      <p className="mt-0.5 truncate font-mono text-[9px] text-slate-400">{service.detail}</p>
                    </div>
                    <span className="hidden font-mono text-[9.5px] text-slate-400 sm:block">{service.metric}</span>
                    <StatusBadge status={service.status} pulse={service.status === 'processing'} />
                  </div>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {[
                { label: 'CPU usage', value: telemetry.cpu, color: 'bg-park-500' },
                { label: 'RAM usage', value: telemetry.ram, color: 'bg-sky-500' },
              ].map((meter) => (
                <div key={meter.label} className="rounded-xl border border-slate-100 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">{meter.label}</span>
                    <span className="font-mono text-[11px] font-bold text-navy-950 tabular-nums">{meter.value}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ${meter.color}`}
                      style={{ width: `${meter.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="card col-span-12 overflow-hidden min-[1000px]:col-span-5">
          <div className="panel-header">
            <div>
              <h2 className="text-[15px] font-bold tracking-tight text-navy-950">Parking slot map</h2>
              <p className="mt-0.5 text-xs text-slate-500">Live zone overview · click a slot to inspect</p>
            </div>
            <Link to="/slots" className="text-[11px] font-semibold text-park-700 hover:text-park-800">
              Full monitor
            </Link>
          </div>
          <div className="p-4 sm:p-5">
            <div className="space-y-4">
              {zoneMap.map((zone) => (
                <div key={zone.zone}>
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-navy-950 font-mono text-[9px] font-bold text-white">
                        {zone.zone}
                      </span>
                      <span className="text-[10.5px] font-semibold text-slate-600">
                        Zone {zone.zone}
                        <span className="ml-1 font-normal text-slate-400">· Lantai {zone.zone === 'C' ? '2' : '1'}</span>
                      </span>
                    </div>
                    <span className="font-mono text-[9px] text-slate-400">
                      {zone.occupied}/8 occupied
                    </span>
                  </div>
                  <div className="grid grid-cols-8 gap-1.5">
                    {zone.slots.map((slot) => (
                      <Link
                        key={slot.id}
                        to={`/slots?slot=${slot.id}`}
                        title={`${slot.id} · ${slot.status}${slot.plate ? ` · ${slot.plate}` : ''}`}
                        className={`group relative flex aspect-square items-center justify-center overflow-hidden rounded-md border text-[8px] font-bold transition hover:z-10 hover:scale-110 hover:shadow-md ${
                          slot.status === 'available'
                            ? 'border-park-200 bg-park-100 text-park-800 hover:border-park-400'
                            : slot.status === 'occupied'
                              ? 'border-rose-200 bg-rose-100 text-rose-700 hover:border-rose-400'
                              : slot.status === 'reserved'
                                ? 'border-amber-200 bg-amber-100 text-amber-700 hover:border-amber-400'
                                : 'border-slate-200 bg-slate-100 text-slate-400 hover:border-slate-400'
                        }`}
                      >
                        <span>{zone.zone}{slot.id.slice(1)}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-100 pt-3">
              {[
                { label: 'Available', color: 'bg-park-500' },
                { label: 'Occupied', color: 'bg-rose-400' },
                { label: 'Reserved', color: 'bg-amber-400' },
                { label: 'Maintenance', color: 'bg-slate-300' },
              ].map((item) => (
                <span key={item.label} className="flex items-center gap-1.5 text-[9px] font-medium text-slate-400">
                  <span className={`h-1.5 w-1.5 rounded-full ${item.color}`} />
                  {item.label}
                </span>
              ))}
              <span className="ml-auto flex items-center gap-1 font-mono text-[9px] text-amber-600">
                <AlertTriangle size={10} />
                1 sensor offline
              </span>
            </div>
          </div>
        </section>
      </div>

      <div className="flex flex-col items-start justify-between gap-2 rounded-xl border border-dashed border-slate-200 bg-white/60 px-4 py-3 text-[10px] text-slate-400 sm:flex-row sm:items-center">
        <p className="flex items-center gap-1.5">
          <AlertTriangle size={12} className="text-amber-500" />
          This dashboard is a frontend prototype. Live metrics are simulated until the local Node.js API, MySQL
          database and Python ALPR service are connected.
        </p>
        <Link to="/monitoring" className="flex shrink-0 items-center gap-1 font-semibold text-slate-500 hover:text-navy-900">
          System architecture
          <ArrowRight size={11} />
        </Link>
      </div>
    </div>
  );
}
