import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
} from 'recharts';
import {
  CarFront,
  ArrowLeftFromLine,
  ClipboardList,
  Timer,
  CircleCheck,
  Gauge,
  Printer,
  Download,
  CalendarDays,
  TrendingUp,
  Clock3,
  Trophy,
  Info,
  BarChart3,
  Wallet,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import ChartCard from '../components/ChartCard';
import DataTable from '../components/DataTable';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import VehicleThumb from '../components/VehicleThumb';
import StatusBadge from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import { downloadCSV } from '../utils/csv';
import {
  addDays,
  dayKey,
  durationMinutes,
  formatCurrency,
  formatDate,
  formatDuration,
  formatTime,
  toDateInput,
} from '../utils/formatters';
import { validatePlate } from '../utils/plateValidator';

const TABS = [
  { key: 'daily', label: 'Daily', days: 30, description: 'Day-by-day performance' },
  { key: 'weekly', label: 'Weekly', days: 90, description: 'Week-over-week trends' },
  { key: 'monthly', label: 'Monthly', days: 180, description: 'Month-level summary' },
];

const RANGE_CHIPS = [
  { key: 7, label: '7 days' },
  { key: 30, label: '30 days' },
  { key: 90, label: '90 days' },
  { key: 180, label: '6 months' },
];

const DONUT = {
  available: '#10b981',
  occupied: '#fb7185',
  reserved: '#f59e0b',
  maintenance: '#cbd5e1',
};

const TYPE_COLORS = ['#10b981', '#1c2f4e', '#38bdf8', '#f59e0b', '#a78bfa', '#fb7185'];

function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d;
}

function addMonths(date, months) {
  const d = new Date(date);
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  return d;
}

function inRange(date, from, to) {
  if (!date) return false;
  const d = new Date(date);
  return d >= from && d <= to;
}

function ChartTooltip({ active, payload, label, labelSuffix = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur">
      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
        {labelSuffix}
      </p>
      {payload.map((entry) => (
        <div key={entry.dataKey || entry.name} className="flex items-center justify-between gap-5 py-0.5">
          <span className="flex items-center gap-1.5 text-[10.5px] capitalize text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color || entry.fill }} />
            {entry.name}
          </span>
          <span className="font-mono text-[11px] font-bold text-navy-950">
            {entry.dataKey === 'revenue'
              ? formatCurrency(entry.value)
              : entry.dataKey === 'avgDuration'
                ? formatDuration(entry.value)
                : entry.dataKey === 'utilization'
                  ? `${entry.value}%`
                  : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function Reports() {
  const { transactions, slots, vehicles, session, pushToast } = useApp();
  const today = new Date();
  const [tab, setTab] = useState('daily');
  const [fromDate, setFromDate] = useState(toDateInput(addDays(today, -29)));
  const [toDate, setToDate] = useState(toDateInput(today));

  const from = useMemo(() => new Date(`${fromDate || toDateInput(today)}T00:00:00`), [fromDate, toDate]);
  const to = useMemo(() => new Date(`${toDate || toDateInput(today)}T23:59:59.999`), [toDate]);

  const switchTab = (key) => {
    const meta = TABS.find((item) => item.key === key);
    setTab(key);
    setFromDate(toDateInput(addDays(new Date(), -(meta.days - 1))));
    setToDate(toDateInput(new Date()));
  };

  const applyRange = (days) => {
    setFromDate(toDateInput(addDays(new Date(), -(days - 1))));
    setToDate(toDateInput(new Date()));
  };

  const label = TABS.find((item) => item.key === tab)?.label || 'Daily';

  const rangeTransactions = useMemo(
    () => transactions.filter((trx) => inRange(trx.entryTime, from, to)),
    [transactions, from, to],
  );

  const outgoingInRange = useMemo(
    () => transactions.filter((trx) => trx.exitTime && inRange(trx.exitTime, from, to)),
    [transactions, from, to],
  );

  const completedInRange = useMemo(
    () => rangeTransactions.filter((trx) => trx.status === 'Completed' && trx.durationMinutes),
    [rangeTransactions],
  );

  const kpis = useMemo(() => {
    const avgDuration =
      completedInRange.length
        ? Math.round(completedInRange.reduce((sum, trx) => sum + trx.durationMinutes, 0) / completedInRange.length)
        : 0;
    const revenue = outgoingInRange
      .filter((trx) => trx.status === 'Completed')
      .reduce((sum, trx) => sum + (trx.fee || 0), 0);
    const uniquePlates = new Set(rangeTransactions.map((trx) => trx.plate)).size;
    return {
      incoming: rangeTransactions.length,
      outgoing: outgoingInRange.filter((trx) => trx.status === 'Completed').length,
      avgDuration,
      revenue,
      uniquePlates,
    };
  }, [rangeTransactions, outgoingInRange, completedInRange]);

  const counts = useMemo(() => {
    const result = { available: 0, occupied: 0, reserved: 0, maintenance: 0 };
    slots.forEach((slot) => {
      result[slot.status] = (result[slot.status] || 0) + 1;
    });
    return result;
  }, [slots]);

  const occupancyPercent = Math.round((counts.occupied / Math.max(1, slots.length)) * 100);

  const buckets = useMemo(() => {
    const items = [];
    if (tab === 'monthly') {
      let cursor = new Date(from.getFullYear(), from.getMonth(), 1);
      while (cursor <= to) {
        const start = new Date(cursor);
        const end = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59, 999);
        items.push({
          key: `${start.getFullYear()}-${start.getMonth()}`,
          label: new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' }).format(start),
          start,
          end,
        });
        cursor = addMonths(cursor, 1);
      }
    } else if (tab === 'weekly') {
      let cursor = startOfWeek(from);
      while (cursor <= to) {
        const start = new Date(cursor);
        const end = addDays(start, 6);
        end.setHours(23, 59, 59, 999);
        items.push({
          key: dayKey(start),
          label: new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(start),
          start,
          end,
        });
        cursor = addDays(cursor, 7);
      }
    } else {
      let cursor = new Date(from);
      cursor.setHours(0, 0, 0, 0);
      while (cursor <= to) {
        const start = new Date(cursor);
        const end = new Date(cursor);
        end.setHours(23, 59, 59, 999);
        items.push({
          key: dayKey(start),
          label: new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(start),
          start,
          end,
        });
        cursor = addDays(cursor, 1);
      }
    }

    return items.map((bucket) => {
      const entries = rangeTransactions.filter((trx) => inRange(trx.entryTime, bucket.start, bucket.end));
      const exits = transactions.filter((trx) => trx.exitTime && inRange(trx.exitTime, bucket.start, bucket.end));
      const completed = entries.filter((trx) => trx.status === 'Completed' && trx.durationMinutes);
      const avgDuration = completed.length
        ? Math.round(completed.reduce((sum, trx) => sum + trx.durationMinutes, 0) / completed.length)
        : 0;
      const uniqueSlots = new Set(entries.map((trx) => trx.slotId)).size;
      return {
        ...bucket,
        incoming: entries.length,
        outgoing: exits.filter((trx) => trx.status === 'Completed').length,
        transactions: entries.length,
        avgDuration,
        revenue: exits.filter((trx) => trx.status === 'Completed').reduce((sum, trx) => sum + (trx.fee || 0), 0),
        utilization: Math.min(100, Math.round((uniqueSlots / Math.max(1, slots.length)) * 100)),
        uniqueSlots,
      };
    });
  }, [tab, from, to, rangeTransactions, transactions, slots.length]);

  const peakHour = useMemo(() => {
    const hourCounts = Array.from({ length: 24 }, (_, hour) => ({ hour, entries: 0 }));
    rangeTransactions.forEach((trx) => {
      hourCounts[new Date(trx.entryTime).getHours()].entries += 1;
    });
    return hourCounts.reduce((best, item) => (item.entries > best.entries ? item : best), hourCounts[0]);
  }, [rangeTransactions]);

  const hourlyData = useMemo(() => {
    return Array.from({ length: 17 }, (_, index) => {
      const hour = index + 6;
      const entries = rangeTransactions.filter((trx) => new Date(trx.entryTime).getHours() === hour).length;
      return { hour: `${String(hour).padStart(2, '0')}:00`, entries, peak: hour === peakHour.hour };
    });
  }, [rangeTransactions, peakHour.hour]);

  const topVehicles = useMemo(() => {
    const map = new Map();
    rangeTransactions.forEach((trx) => {
      const current = map.get(trx.plate) || {
        plate: trx.plate,
        count: 0,
        type: trx.vehicleType,
        owner: trx.owner,
        last: trx.entryTime,
      };
      current.count += 1;
      if (new Date(trx.entryTime) > new Date(current.last)) current.last = trx.entryTime;
      map.set(trx.plate, current);
    });
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }, [rangeTransactions]);

  const typeMix = useMemo(() => {
    const map = new Map();
    rangeTransactions.forEach((trx) => {
      map.set(trx.vehicleType, (map.get(trx.vehicleType) || 0) + 1);
    });
    const total = rangeTransactions.length || 1;
    return [...map.entries()]
      .map(([type, count], index) => ({ type, count, percent: Math.round((count / total) * 100), color: TYPE_COLORS[index % TYPE_COLORS.length] }))
      .sort((a, b) => b.count - a.count);
  }, [rangeTransactions]);

  const monthlyTotals = useMemo(() => {
    const items = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const start = addMonths(new Date(), -offset);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
      const entries = transactions.filter((trx) => inRange(trx.entryTime, start, end));
      items.push({
        label: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(start),
        transactions: entries.length,
        outgoing: transactions.filter((trx) => trx.exitTime && inRange(trx.exitTime, start, end) && trx.status === 'Completed').length,
        revenue: transactions
          .filter((trx) => trx.exitTime && inRange(trx.exitTime, start, end) && trx.status === 'Completed')
          .reduce((sum, trx) => sum + (trx.fee || 0), 0),
      });
    }
    return items;
  }, [transactions]);

  const busyBucket = useMemo(
    () => buckets.reduce((best, bucket) => (bucket.incoming > (best?.incoming || 0) ? bucket : best), null),
    [buckets],
  );

  const summaryRows = useMemo(() => [...buckets].reverse(), [buckets]);

  const exportReport = () => {
    if (!rangeTransactions.length) return;
    downloadCSV(
      `parkix-${tab}-report-${toDateInput(from)}_${toDateInput(to)}.csv`,
      rangeTransactions.map((trx) => ({
        'Transaction ID': trx.id,
        Period: new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(trx.entryTime)),
        'License Plate': trx.plate,
        'Vehicle Type': trx.vehicleType,
        'Entry Time': trx.entryTime,
        'Exit Time': trx.exitTime || '',
        'Duration (minutes)': trx.durationMinutes || '',
        'Parking Slot': trx.slotId,
        Status: trx.status,
        Fee: trx.fee || 0,
      })),
    );
    pushToast(`${rangeTransactions.length} transaction rows exported for the ${label.toLowerCase()} report.`, 'info', 'CSV report ready');
  };

  const summaryColumns = [
    {
      key: 'label',
      header: tab === 'monthly' ? 'Month' : tab === 'weekly' ? 'Week Starting' : 'Date',
      render: (row) => (
        <span className="text-[10.5px] font-semibold text-navy-950">{row.label}</span>
      ),
    },
    {
      key: 'incoming',
      header: 'Incoming',
      render: (row) => <span className="font-mono text-[10.5px] font-semibold text-park-700">{row.incoming}</span>,
    },
    {
      key: 'outgoing',
      header: 'Outgoing',
      render: (row) => <span className="font-mono text-[10.5px] text-slate-600">{row.outgoing}</span>,
    },
    {
      key: 'avgDuration',
      header: 'Avg. Duration',
      render: (row) => <span className="font-mono text-[10px] text-slate-500">{row.avgDuration ? formatDuration(row.avgDuration) : '—'}</span>,
    },
    {
      key: 'utilization',
      header: 'Slot Utilization',
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-park-500" style={{ width: `${row.utilization}%` }} />
          </div>
          <span className="font-mono text-[9px] text-slate-500">{row.utilization}%</span>
        </div>
      ),
    },
    {
      key: 'revenue',
      header: 'Revenue',
      render: (row) => <span className="font-mono text-[10px] font-medium text-slate-600">{formatCurrency(row.revenue)}</span>,
    },
    {
      key: 'status',
      header: 'Signal',
      render: (row) => (
        <StatusBadge
          status={row.incoming === 0 ? 'No traffic' : row.incoming >= 8 ? 'High' : row.incoming >= 4 ? 'Normal' : 'Low'}
          tone={row.incoming === 0 ? 'slate' : row.incoming >= 8 ? 'amber' : 'green'}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5 print-page">
      <div className="hidden print:block print-area mb-5">
        <div className="flex items-center justify-between border-b-2 border-navy-950 pb-4">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">Smart Parking Management System</p>
            <h1 className="mt-1 text-xl font-extrabold text-navy-950">Parking {label} Report</h1>
            <p className="mt-1 text-[10px] text-slate-500">Indonesia License Plate Recognition &amp; IoT Monitoring</p>
          </div>
          <div className="text-right text-[10px] text-slate-500">
            <p>Period: {formatDate(from)} – {formatDate(to)}</p>
            <p>Generated: {formatDate(new Date())} {formatTime(new Date())} WIB</p>
            <p>Operator: {session?.name || 'Administrator'}</p>
          </div>
        </div>
      </div>

      <PageHeader
        eyebrow="Insights · Parking analytics"
        title="Reports & analytics"
        description="Explore parking demand, duration, revenue and slot utilization for the selected period."
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={exportReport} disabled={!rangeTransactions.length}>
              <Download size={15} />
              Export CSV
            </button>
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              <Printer size={15} />
              Print report
            </button>
          </div>
        }
      />

      {/* Filters */}
      <div className="no-print card p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg bg-slate-100 p-0.5">
              {TABS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => switchTab(item.key)}
                  className={`rounded-md px-3 py-1.5 text-[10.5px] font-semibold transition ${
                    tab === item.key ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title={item.description}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="hidden text-[10px] text-slate-400 md:inline">{TABS.find((item) => item.key === tab)?.description}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5">
              <CalendarDays size={13} className="text-slate-400" />
              <input
                type="date"
                value={fromDate}
                max={toDate}
                onChange={(event) => setFromDate(event.target.value)}
                className="border-0 bg-transparent p-0 font-mono text-[10px] font-medium text-slate-600 outline-none"
                aria-label="Report start date"
              />
              <span className="text-slate-300">→</span>
              <input
                type="date"
                value={toDate}
                min={fromDate}
                onChange={(event) => setToDate(event.target.value)}
                className="border-0 bg-transparent p-0 font-mono text-[10px] font-medium text-slate-600 outline-none"
                aria-label="Report end date"
              />
            </div>
            <div className="flex items-center gap-1">
              {RANGE_CHIPS.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => applyRange(chip.key)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[9.5px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-1 border-t border-slate-100 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5 text-[9.5px] text-slate-400">
            <Info size={10} />
            {formatDate(from)} – {formatDate(to)} · {rangeTransactions.length} recorded entries · {kpis.uniquePlates} unique vehicles
          </p>
          <p className="flex items-center gap-1.5 text-[9.5px] text-slate-400">
            <Wallet size={10} /> {formatCurrency(kpis.revenue)} collected in period
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-3 2xl:grid-cols-6">
        <StatCard title="Vehicles In" value={kpis.incoming} icon={CarFront} tone="navy" footer={`${kpis.uniquePlates} unique plates`} />
        <StatCard title="Vehicles Out" value={kpis.outgoing} icon={ArrowLeftFromLine} tone="sky" footer="Completed exits in range" />
        <StatCard title="Transactions" value={rangeTransactions.length} icon={ClipboardList} tone="park" footer={`${label.toLowerCase()} ledger rows`} />
        <StatCard title="Avg. Duration" value={formatDuration(kpis.avgDuration)} icon={Timer} tone="amber" footer={`${completedInRange.length} completed sessions`} />
        <StatCard title="Available Now" value={counts.available} icon={CircleCheck} tone="park" footer="Live slot snapshot" />
        <StatCard title="Occupied Now" value={counts.occupied} icon={Gauge} tone="rose" footer={`${occupancyPercent}% occupancy`} />
      </div>

      {/* Main charts */}
      <div className="grid grid-cols-12 gap-5">
        <ChartCard
          className="col-span-12 min-[1000px]:col-span-8"
          title="Vehicle activity"
          subtitle={`${label} aggregation · incoming vs outgoing`}
          actions={
            <div className="flex items-center gap-3 text-[9.5px] text-slate-500">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-park-500" /> Incoming</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-navy-700" /> Outgoing</span>
            </div>
          }
        >
          <div className="h-[286px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buckets} margin={{ top: 6, right: 4, left: -22, bottom: 2 }} barGap={2}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#eef2f7" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'Plus Jakarta Sans' }}
                  interval={tab === 'daily' ? Math.max(0, Math.floor(buckets.length / 10)) : 0}
                  dy={8}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }} allowDecimals={false} width={44} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
                <Bar dataKey="incoming" name="Incoming" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="outgoing" name="Outgoing" fill="#1c2f4e" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-slate-100 pt-3 text-[9.5px] text-slate-400">
            <span className="flex items-center gap-1"><TrendingUp size={10} className="text-park-600" /> Peak {tab === 'daily' ? 'day' : tab === 'weekly' ? 'week' : 'month'}: <span className="font-semibold text-slate-600">{busyBucket?.label || '—'}</span></span>
            <span className="flex items-center gap-1"><Clock3 size={10} /> Peak hour: <span className="font-semibold text-slate-600">{String(peakHour.hour).padStart(2, '0')}:00 WIB</span></span>
            <span className="ml-auto font-mono">{kpis.incoming} in · {kpis.outgoing} out</span>
          </div>
        </ChartCard>

        <ChartCard
          className="col-span-12 min-[1000px]:col-span-4"
          title="Live occupancy"
          subtitle="Current slot distribution"
          actions={<StatusBadge status="Live" tone="green" pulse />}
          bodyClassName="p-4 sm:p-5"
        >
          <div className="relative h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { key: 'available', value: counts.available },
                    { key: 'occupied', value: counts.occupied },
                    { key: 'reserved', value: counts.reserved },
                    { key: 'maintenance', value: counts.maintenance },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={59}
                  outerRadius={81}
                  paddingAngle={3}
                  cornerRadius={6}
                  dataKey="value"
                  stroke="none"
                >
                  {['available', 'occupied', 'reserved', 'maintenance'].map((key) => (
                    <Cell key={key} fill={DONUT[key]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[27px] font-extrabold leading-none text-navy-950">{occupancyPercent}%</span>
              <span className="mt-1 text-[8px] font-semibold uppercase tracking-wider text-slate-400">Occupied</span>
            </div>
          </div>
          <div className="space-y-2">
            {[
              ['Available', counts.available, '#10b981'],
              ['Occupied', counts.occupied, '#fb7185'],
              ['Reserved', counts.reserved, '#f59e0b'],
              ['Maintenance', counts.maintenance, '#cbd5e1'],
            ].map(([name, value, color]) => (
              <div key={name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[10px] text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} /> {name}
                </span>
                <span className="font-mono text-[10px] font-bold text-slate-700">{value}</span>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* Secondary charts */}
      <div className="grid grid-cols-12 gap-5">
        <ChartCard
          className="col-span-12 min-[1000px]:col-span-7"
          title="Peak parking hours"
          subtitle="Entry distribution across the selected period"
          actions={<span className="rounded-md bg-park-50 px-2 py-1 text-[9px] font-bold text-park-700">PEAK {String(peakHour.hour).padStart(2, '0')}:00</span>}
        >
          <div className="h-[248px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData} margin={{ top: 4, right: 4, left: -26, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#eef2f7" />
                <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 8.5, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }} interval={1} dy={6} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }} allowDecimals={false} width={36} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
                <Bar dataKey="entries" name="Entries" radius={[4, 4, 0, 0]} maxBarSize={24}>
                  {hourlyData.map((entry) => (
                    <Cell key={entry.hour} fill={entry.peak ? '#10b981' : '#c7d2e1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[9px] text-slate-400">
            Busiest window: {String(peakHour.hour).padStart(2, '0')}:00–{String(peakHour.hour + 1).padStart(2, '0')}:00 WIB · {peakHour.entries} entries recorded.
          </p>
        </ChartCard>

        <div className="col-span-12 min-[1000px]:col-span-5">
          <section className="card h-full overflow-hidden">
            <div className="panel-header">
              <div>
                <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-navy-950">
                  <Trophy size={14} className="text-amber-500" />
                  Most frequent vehicles
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">Repeat detections in the selected period</p>
              </div>
              <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[9px] text-slate-500">{kpis.uniquePlates} unique</span>
            </div>
            <div className="divide-y divide-slate-100">
              {topVehicles.length ? (
                topVehicles.map((vehicle, index) => {
                  const vehicleRecord = vehicles.find((item) => item.plate === vehicle.plate);
                  return (
                    <div key={vehicle.plate} className="flex items-center gap-2.5 px-4 py-2.5">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[9px] font-bold ${index === 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                        {index + 1}
                      </span>
                      <VehicleThumb plate={vehicle.plate} type={vehicle.type} className="h-8 w-11 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <LicensePlateDisplay plate={vehicle.plate} size="xs" />
                        <p className="mt-1 truncate text-[8.5px] text-slate-400">{vehicleRecord?.owner || vehicle.owner} · {vehicle.type}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[11px] font-bold text-navy-950">{vehicle.count}×</p>
                        <p className="text-[8px] text-slate-400">{formatDate(vehicle.last)}</p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="px-4 py-10 text-center text-[11px] text-slate-400">No vehicle entries in this period.</div>
              )}
            </div>
            {typeMix.length > 0 && (
              <div className="border-t border-slate-100 px-4 py-3">
                <p className="text-[8.5px] font-bold uppercase tracking-wider text-slate-400">Vehicle type mix</p>
                <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-100">
                  {typeMix.map((item) => (
                    <span key={item.type} style={{ width: `${item.percent}%`, background: item.color }} title={`${item.type} ${item.percent}%`} />
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {typeMix.map((item) => (
                    <span key={item.type} className="flex items-center gap-1 text-[8px] text-slate-400">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: item.color }} /> {item.type} {item.percent}%
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <ChartCard
          className="col-span-12 min-[1000px]:col-span-5"
          title="Duration & utilization"
          subtitle={`${label} trend · completed sessions and bays used`}
          actions={
            <div className="flex items-center gap-2.5 text-[9px] text-slate-500">
              <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-navy-800" /> Duration</span>
              <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-park-500" /> Utilization</span>
            </div>
          }
        >
          <div className="h-[232px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={buckets} margin={{ top: 8, right: 2, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#eef2f7" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 8.5, fill: '#94a3b8', fontFamily: 'Plus Jakarta Sans' }}
                  interval={tab === 'daily' ? Math.max(0, Math.floor(buckets.length / 6)) : 0}
                  dy={6}
                />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 8.5, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }} width={40} tickFormatter={(value) => `${Math.round(value / 60)}h`} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 8, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }} width={32} domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="avgDuration"
                  name="Avg duration"
                  stroke="#1c2f4e"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="utilization"
                  name="Slots used"
                  stroke="#10b981"
                  strokeWidth={1.7}
                  strokeDasharray="4 3"
                  dot={false}
                  activeDot={{ r: 3.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2.5">
            <span className="text-[9px] font-medium text-slate-400">Period average · peak slot utilization</span>
            <span className="font-mono text-[11px] font-bold text-navy-950">
              {formatDuration(kpis.avgDuration)} · {Math.max(0, ...buckets.map((bucket) => bucket.utilization))}%
            </span>
          </div>
        </ChartCard>

        <ChartCard
          className="col-span-12 min-[1000px]:col-span-7"
          title="Monthly transaction totals"
          subtitle="Rolling six-month volume across all transactions"
          actions={<BarChart3 size={14} className="text-slate-400" />}
        >
          <div className="h-[232px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTotals} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#eef2f7" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8' }} dy={6} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }} width={38} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
                <Bar dataKey="transactions" name="Transactions" fill="#1c2f4e" radius={[5, 5, 0, 0]} maxBarSize={40} />
                <Bar dataKey="outgoing" name="Completed exits" fill="#34d399" radius={[5, 5, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5">
            <div>
              <p className="text-[8px] uppercase tracking-wider text-slate-400">6-month entries</p>
              <p className="mt-0.5 font-mono text-[11px] font-bold text-navy-950">{monthlyTotals.reduce((sum, item) => sum + item.transactions, 0)}</p>
            </div>
            <div>
              <p className="text-[8px] uppercase tracking-wider text-slate-400">Completed exits</p>
              <p className="mt-0.5 font-mono text-[11px] font-bold text-navy-950">{monthlyTotals.reduce((sum, item) => sum + item.outgoing, 0)}</p>
            </div>
            <div>
              <p className="text-[8px] uppercase tracking-wider text-slate-400">Revenue</p>
              <p className="mt-0.5 font-mono text-[11px] font-bold text-park-700">{formatCurrency(monthlyTotals.reduce((sum, item) => sum + item.revenue, 0))}</p>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Summary table */}
      <section className="card overflow-hidden">
        <div className="panel-header">
          <div>
            <h2 className="text-[15px] font-bold tracking-tight text-navy-950">{label} report detail</h2>
            <p className="mt-0.5 text-xs text-slate-500">Aggregated by {tab === 'monthly' ? 'month' : tab === 'weekly' ? 'week' : 'day'} · {formatDate(from)} → {formatDate(to)}</p>
          </div>
          <StatusBadge status="Client-side demo data" tone="amber" />
        </div>
        <DataTable
          columns={summaryColumns}
          data={summaryRows}
          pageSize={8}
          emptyTitle="No report rows"
          emptyDescription="There are no transactions in the selected date range."
          footerNote={`${label} buckets · local ledger`}
          rowKey="key"
        />
      </section>

      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white/60 px-4 py-3 text-[10px] leading-relaxed text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-1.5">
          <Info size={12} className="mt-0.5 shrink-0 text-amber-500" />
          Reports are compiled from the local demo transaction ledger. Live occupancy is read from the current slot
          snapshot. Connect MySQL through the Node.js API for authoritative historical reporting.
        </p>
        <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider">Generated {formatDate(new Date())}</span>
      </div>
    </div>
  );
}
