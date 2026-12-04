import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ClipboardList,
  CarFront,
  CircleCheck,
  Wallet,
  Search,
  Download,
  X,
  CalendarDays,
  ArrowUpRight,
  Clock3,
  Timer,
  SquareParking,
  CreditCard,
  ScanLine,
  UserRound,
  ReceiptText,
  Printer,
  ExternalLink,
  MousePointerClick,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import VehicleThumb from '../components/VehicleThumb';
import { useApp } from '../context/AppContext';
import { downloadCSV } from '../utils/csv';
import {
  addDays,
  durationMinutes,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDuration,
  formatTime,
  isToday,
  toDateInput,
} from '../utils/formatters';

const QUICK_RANGES = [
  { key: 'today', label: 'Today', days: 0 },
  { key: 'week', label: '7 days', days: 7 },
  { key: 'month', label: '30 days', days: 30 },
  { key: 'all', label: 'All time', days: null },
];

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'Active', label: 'Active' },
  { key: 'Completed', label: 'Completed' },
  { key: 'Cancelled', label: 'Cancelled' },
];

function printReceipt(transaction) {
  const win = window.open('', '_blank', 'width=440,height=680');
  if (!win) return false;
  const fee = transaction.fee ? formatCurrency(transaction.fee) : 'Pending at exit';
  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Parkix Receipt - ${transaction.id}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap');
          * { box-sizing: border-box; }
          body { font-family: 'Plus Jakarta Sans', sans-serif; color: #0a1628; padding: 28px; margin: 0; width: 380px; }
          .brand { display:flex; align-items:center; gap:10px; border-bottom:1px dashed #cbd5e1; padding-bottom:16px; }
          .mark { width: 38px; height: 38px; border-radius: 10px; background: linear-gradient(135deg, #34d399, #059669); color: #052e22; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:20px; }
          h1 { font-size: 15px; margin: 0; letter-spacing: -0.2px; }
          .muted { color:#64748b; font-size:10px; margin-top:2px; }
          .center { text-align:center; margin:20px 0 14px; }
          .plate { display:inline-block; background:#0b1220; color:#fff; border:1px solid #334155; padding:9px 20px; border-radius:6px; font-family:'JetBrains Mono',monospace; font-weight:700; font-size:20px; letter-spacing:3px; }
          .rows { border-top:1px dashed #cbd5e1; border-bottom:1px dashed #cbd5e1; padding:12px 0; }
          .row { display:flex; justify-content:space-between; gap:20px; padding:5px 0; font-size:11px; }
          .row span:first-child { color:#64748b; }
          .row span:last-child { font-weight:700; text-align:right; }
          .total { margin-top:16px; background:#f0fdf9; border:1px solid #a7f3d0; padding:12px 14px; border-radius:10px; display:flex; justify-content:space-between; align-items:center; }
          .total p { margin:0; font-size:10px; color:#047857; text-transform:uppercase; letter-spacing:1px; }
          .total strong { font-size:18px; color:#065f46; }
          .footer { margin-top:20px; text-align:center; font-size:9px; color:#94a3b8; line-height:1.6; }
          .badge { display:inline-block; padding:3px 8px; border-radius:99px; background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; font-size:8px; font-weight:700; text-transform:uppercase; letter-spacing:.5px; }
          @media print { body { width:auto; padding: 10px; } }
        </style>
      </head>
      <body>
        <div class="brand">
          <div class="mark">P</div>
          <div>
            <h1>PARKIX SMART PARKING</h1>
            <div class="muted">Indonesia LPR &amp; IoT Monitoring · Batam</div>
          </div>
        </div>
        <div class="center">
          <div class="plate">${transaction.plate}</div>
          <div style="margin-top:10px"><span class="badge">${transaction.status}</span></div>
        </div>
        <div class="rows">
          <div class="row"><span>Transaction ID</span><span>${transaction.id}</span></div>
          <div class="row"><span>Vehicle</span><span>${transaction.vehicleType || '—'}</span></div>
          <div class="row"><span>Owner</span><span>${transaction.owner || '—'}</span></div>
          <div class="row"><span>Parking slot</span><span>${transaction.slotId}</span></div>
          <div class="row"><span>Entry</span><span>${formatDateTime(transaction.entryTime)}</span></div>
          <div class="row"><span>Exit</span><span>${transaction.exitTime ? formatDateTime(transaction.exitTime) : 'Still parked'}</span></div>
          <div class="row"><span>Duration</span><span>${formatDuration(transaction.durationMinutes)}</span></div>
          <div class="row"><span>Payment</span><span>${transaction.paymentMethod || 'QRIS'}</span></div>
        </div>
        <div class="total">
          <p>Total parking fee</p>
          <strong>${fee}</strong>
        </div>
        <div class="footer">
          Demo receipt generated by the Parkix frontend prototype.<br/>
          Recognition and payment values are simulated.<br/>
          Thank you for parking with Parkix.
        </div>
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 350);
  return true;
}

export default function Transactions() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { transactions, pushToast } = useApp();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [rangePreset, setRangePreset] = useState('month');
  const [fromDate, setFromDate] = useState(toDateInput(addDays(new Date(), -29)));
  const [toDate, setToDate] = useState(toDateInput(new Date()));
  const [detail, setDetail] = useState(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const query = searchParams.get('search');
    if (query) setSearch(query);
  }, [searchParams]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const stats = useMemo(() => {
    const active = transactions.filter((trx) => trx.status === 'Active').length;
    const completedToday = transactions.filter((trx) => trx.status === 'Completed' && isToday(trx.exitTime)).length;
    const revenueToday = transactions
      .filter((trx) => trx.status === 'Completed' && isToday(trx.exitTime))
      .reduce((sum, trx) => sum + (trx.fee || 0), 0);
    return { active, completedToday, revenueToday };
  }, [transactions]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const to = toDate ? new Date(`${toDate}T23:59:59.999`) : null;

    return transactions
      .filter((trx) => {
        if (statusFilter !== 'all' && trx.status !== statusFilter) return false;
        if (query && !trx.plate.toLowerCase().includes(query) && !trx.id.toLowerCase().includes(query) && !trx.slotId.toLowerCase().includes(query)) return false;
        const entry = new Date(trx.entryTime);
        if (from && entry < from) return false;
        if (to && entry > to) return false;
        return true;
      })
      .sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime));
  }, [transactions, search, statusFilter, fromDate, toDate]);

  const applyRange = (range) => {
    setRangePreset(range.key);
    if (range.days === null) {
      setFromDate('');
      setToDate('');
      return;
    }
    setFromDate(toDateInput(addDays(new Date(), -range.days)));
    setToDate(toDateInput(new Date()));
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setRangePreset('month');
    setFromDate(toDateInput(addDays(new Date(), -29)));
    setToDate(toDateInput(new Date()));
  };

  const exportTransactions = () => {
    if (!filtered.length) return;
    downloadCSV(
      `parkix-transactions-${toDateInput(new Date())}.csv`,
      filtered.map((trx) => ({
        'Transaction ID': trx.id,
        'License Plate': trx.plate,
        'Vehicle Type': trx.vehicleType,
        Owner: trx.owner,
        'Entry Time': formatDateTime(trx.entryTime),
        'Exit Time': trx.exitTime ? formatDateTime(trx.exitTime) : '',
        'Duration (h:m)': formatDuration(trx.durationMinutes),
        'Parking Slot': trx.slotId,
        Status: trx.status,
        Fee: trx.fee || 0,
        Payment: trx.paymentMethod || '',
        'Payment Status': trx.paymentStatus,
      })),
    );
    pushToast(`${filtered.length} transactions exported to CSV.`, 'info', 'Export ready');
  };

  const columns = [
    {
      key: 'id',
      header: 'Transaction ID',
      render: (trx) => (
        <div>
          <p className="font-mono text-[10px] font-semibold text-slate-600">{trx.id}</p>
          <p className="mt-0.5 text-[8.5px] text-slate-400">{trx.method} · {trx.gate}</p>
        </div>
      ),
    },
    {
      key: 'image',
      header: 'Vehicle Image',
      render: (trx) => <VehicleThumb plate={trx.plate} type={trx.vehicleType} className="h-9 w-14 shrink-0" />,
    },
    {
      key: 'plate',
      header: 'License Plate',
      render: (trx) => (
        <div>
          <LicensePlateDisplay plate={trx.plate} size="sm" />
          <p className="mt-1 text-[8.5px] text-slate-400">{trx.vehicleType} · {trx.owner?.split(' ')[0]}</p>
        </div>
      ),
    },
    {
      key: 'entryTime',
      header: 'Entry Time',
      render: (trx) => (
        <div>
          <p className="text-[10.5px] font-medium text-slate-700">{formatTime(trx.entryTime)}</p>
          <p className="mt-0.5 text-[8.5px] text-slate-400">{formatDate(trx.entryTime)}</p>
        </div>
      ),
    },
    {
      key: 'exitTime',
      header: 'Exit Time',
      render: (trx) =>
        trx.exitTime ? (
          <div>
            <p className="text-[10.5px] font-medium text-slate-700">{formatTime(trx.exitTime)}</p>
            <p className="mt-0.5 text-[8.5px] text-slate-400">{formatDate(trx.exitTime)}</p>
          </div>
        ) : (
          <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-md bg-sky-50 px-2 py-1 text-[9px] font-semibold text-sky-700">
            <span className="h-1 w-1 animate-pulse rounded-full bg-sky-500" /> Still parked
          </span>
        ),
    },
    {
      key: 'duration',
      header: 'Duration',
      render: (trx) => (
        <span className="whitespace-nowrap font-mono text-[10px] font-medium text-slate-600">
          {formatDuration(trx.exitTime ? trx.durationMinutes : durationMinutes(trx.entryTime, now))}
        </span>
      ),
    },
    {
      key: 'slot',
      header: 'Parking Slot',
      render: (trx) => (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[9.5px] font-semibold text-slate-600">
          <SquareParking size={10} />
          {trx.slotId}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (trx) => <StatusBadge status={trx.status} />,
    },
    {
      key: 'actions',
      header: '',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (trx) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setDetail(trx);
          }}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-navy-900"
          aria-label={`View ${trx.id}`}
          title="Transaction detail"
        >
          <ArrowUpRight size={14} />
        </button>
      ),
    },
  ];

  const detailDuration = detail
    ? detail.exitTime
      ? detail.durationMinutes
      : durationMinutes(detail.entryTime, now)
    : 0;
  const detailFee = detail ? (detail.fee ?? (detail.status === 'Active' ? undefined : 0)) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Management · Parking ledger"
        title="Parking transactions"
        description="Complete entry and exit history for every Indonesian vehicle, including fees, slots and verification status."
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={exportTransactions} disabled={!filtered.length}>
              <Download size={15} />
              Export CSV
            </button>
            <button type="button" className="btn-primary" onClick={() => navigate('/entry')}>
              <ScanLine size={15} />
              New entry
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">
        <StatCard title="Total transactions" value={transactions.length} icon={ClipboardList} tone="navy" footer="All-time local ledger" />
        <StatCard title="Active sessions" value={stats.active} icon={CarFront} tone="sky" footer="Vehicles currently parked" />
        <StatCard title="Completed today" value={stats.completedToday} icon={CircleCheck} tone="park" footer="Verified exits today" />
        <StatCard title="Revenue today" value={`Rp ${Math.round(stats.revenueToday / 1000)}k`} icon={Wallet} tone="amber" footer={`${formatCurrency(stats.revenueToday)} from completed exits`} />
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-4 py-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative min-w-0 flex-1 xl:max-w-[320px]">
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search plate, transaction ID or slot…"
                className="input h-10 pl-10 pr-9"
                aria-label="Search transactions"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Clear search">
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex rounded-lg bg-slate-100 p-0.5">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-md px-2.5 py-1.5 text-[10.5px] font-semibold transition ${
                    statusFilter === tab.key ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_RANGES.map((range) => (
                <button
                  key={range.key}
                  type="button"
                  onClick={() => applyRange(range)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
                    rangePreset === range.key
                      ? 'border-navy-200 bg-navy-50 text-navy-800'
                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <CalendarDays size={14} className="text-slate-400" />
              <label className="text-[10px] font-medium text-slate-400" htmlFor="from-date">From</label>
              <input
                id="from-date"
                type="date"
                value={fromDate}
                onChange={(event) => {
                  setFromDate(event.target.value);
                  setRangePreset('custom');
                }}
                className="input h-8 w-[140px] text-[10.5px]"
              />
              <span className="text-[10px] text-slate-300">→</span>
              <label className="text-[10px] font-medium text-slate-400" htmlFor="to-date">To</label>
              <input
                id="to-date"
                type="date"
                value={toDate}
                onChange={(event) => {
                  setToDate(event.target.value);
                  setRangePreset('custom');
                }}
                className="input h-8 w-[140px] text-[10.5px]"
              />
            </div>
            {(search || statusFilter !== 'all' || rangePreset !== 'month') && (
              <button type="button" onClick={clearFilters} className="btn-ghost btn-sm h-8 text-[10px]">
                <X size={12} /> Reset filters
              </button>
            )}
            <p className="ml-auto flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
              <span className="flex h-1.5 w-1.5 rounded-full bg-park-500" />
              {filtered.length} matching records
            </p>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          pageSize={10}
          tableClassName="min-w-[1080px]"
          emptyTitle="No transactions in this range"
          emptyDescription="Try widening the date range or clearing the status and search filters."
          footerNote="Click any row for the full transaction record"
          onRowClick={(trx) => setDetail(trx)}
        />
      </section>

      <p className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white/60 px-3.5 py-2.5 text-[10px] leading-relaxed text-slate-400">
        <MousePointerClick size={12} className="mt-0.5 shrink-0" />
        Transaction records persist in your browser for this demo. In production they are served from the MySQL
        <span className="mx-1 font-mono">parking_transactions</span> table through the local Express API.
      </p>

      {/* Detail modal */}
      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `Transaction ${detail.id}` : 'Transaction detail'}
        subtitle="Full parking record, fee summary and audit timeline"
        icon={ReceiptText}
        size="lg"
        footer={
          detail && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-[9.5px] text-slate-400">Recorded {formatDateTime(detail.entryTime)} · {detail.method}</span>
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" className="btn-secondary btn-sm" onClick={() => setDetail(null)}>Close</button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    const opened = printReceipt(detail);
                    if (opened) pushToast('Receipt sent to the browser print dialog.', 'info', 'Print receipt');
                  }}
                >
                  <Printer size={13} /> Print receipt
                </button>
                {detail.status === 'Active' && (
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => navigate(`/exit?plate=${encodeURIComponent(detail.plate)}`)}
                  >
                    <Clock3 size={13} /> Process exit
                  </button>
                )}
              </div>
            </div>
          )
        }
      >
        {detail && (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-xl bg-navy-950 p-4">
              <div className="surface-grid pointer-events-none absolute inset-0 opacity-50" />
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-park-500/20 blur-3xl" />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <VehicleThumb plate={detail.plate} type={detail.vehicleType} className="h-16 w-24 shrink-0 ring-1 ring-white/10" />
                  <div>
                    <LicensePlateDisplay plate={detail.plate} size="lg" />
                    <p className="mt-2 text-[11px] font-semibold text-white">{detail.owner}</p>
                    <p className="mt-0.5 text-[9.5px] text-slate-400">{detail.vehicleType} · {detail.gate}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  <StatusBadge status={detail.status} />
                  <StatusBadge status={detail.paymentStatus} tone={detail.paymentStatus === 'Paid' ? 'green' : 'amber'} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { icon: Clock3, label: 'Entry time', value: formatDateTime(detail.entryTime) },
                { icon: Clock3, label: 'Exit time', value: detail.exitTime ? formatDateTime(detail.exitTime) : 'Still parked' },
                { icon: Timer, label: 'Duration', value: formatDuration(detailDuration), highlight: true },
                { icon: SquareParking, label: 'Slot', value: detail.slotId, mono: true },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                  <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
                    <item.icon size={9} /> {item.label}
                  </p>
                  <p className={`mt-1 text-[10px] font-bold leading-relaxed ${item.highlight ? 'text-park-700' : 'text-slate-700'} ${item.mono ? 'font-mono' : ''}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <CreditCard size={11} /> Payment summary
                </p>
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-400">First hour</span>
                    <span className="font-mono font-semibold text-slate-600">{formatCurrency(5000)}</span>
                  </div>
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-400">Additional hours</span>
                    <span className="font-mono font-semibold text-slate-600">
                      {formatCurrency(Math.max(0, (Math.max(1, Math.ceil(detailDuration / 60)) - 1) * 3000))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                    <span className="text-[10.5px] font-semibold text-slate-600">Total fee</span>
                    <span className="text-base font-extrabold text-navy-950">
                      {formatCurrency(detail.fee ?? (detail.status === 'Active' ? 5000 + Math.max(0, (Math.max(1, Math.ceil(detailDuration / 60)) - 1) * 3000) : 0))}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-[9px] text-slate-400">Method</span>
                    <span className="text-[9.5px] font-semibold text-slate-600">{detail.paymentMethod || 'Pending'}</span>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <UserRound size={11} /> Verification
                </p>
                <div className="mt-2.5 space-y-1.5">
                  {[
                    ['Entry method', detail.method],
                    ['Exit method', detail.status === 'Completed' ? detail.method : '—'],
                    ['Operator', detail.operator],
                    ['Vehicle ID', detail.vehicleId || '—'],
                    ['Recognition mode', 'Simulation'],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 text-[10px]">
                      <span className="text-slate-400">{label}</span>
                      <span className={`text-right font-semibold text-slate-600 ${label === 'Vehicle ID' ? 'font-mono text-[9px]' : ''}`}>{value}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDetail(null);
                    navigate(`/vehicles?search=${encodeURIComponent(detail.plate)}`);
                  }}
                  className="mt-2.5 flex items-center gap-1 text-[9.5px] font-semibold text-park-700 hover:text-park-800"
                >
                  View vehicle profile <ExternalLink size={10} />
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Activity timeline</p>
              <div className="mt-3 space-y-0">
                {[
                  { label: 'Entry recorded', time: detail.entryTime, done: true },
                  { label: `Parked at slot ${detail.slotId}`, time: detail.entryTime, done: true },
                  { label: detail.exitTime ? 'Exit verified' : 'Awaiting exit', time: detail.exitTime, done: Boolean(detail.exitTime) },
                  { label: detail.paymentStatus === 'Paid' ? 'Payment settled' : 'Payment pending', time: detail.exitTime, done: detail.paymentStatus === 'Paid' },
                  { label: 'Slot released after sensor check', time: detail.exitTime, done: detail.status === 'Completed' },
                ].map((step, index) => (
                  <div key={step.label} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${step.done ? 'border-park-500 bg-park-500' : 'border-slate-200 bg-white'}`}>
                        {step.done && <span className="h-1 w-1 rounded-full bg-white" />}
                      </span>
                      {index < 4 && <span className={`h-6 w-px ${step.done ? 'bg-park-200' : 'bg-slate-100'}`} />}
                    </div>
                    <div className="flex flex-1 items-start justify-between gap-2 pb-3">
                      <p className={`text-[10px] font-medium ${step.done ? 'text-slate-600' : 'text-slate-400'}`}>{step.label}</p>
                      <p className="font-mono text-[8.5px] text-slate-400">{step.time ? formatTime(step.time) : '—'}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
