import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  RefreshCw,
  CalendarClock,
  CarFront,
  CircleCheck,
  Wrench,
  Wifi,
  WifiOff,
  Clock3,
  Timer,
  ArrowRight,
  Radio,
  SlidersHorizontal,
  X,
  History,
  Loader2,
  ScanLine,
  UserRound,
  ExternalLink,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import Modal from '../components/Modal';
import VehicleThumb from '../components/VehicleThumb';
import { useApp } from '../context/AppContext';
import { durationMinutes, formatDateTime, formatDuration, formatTime } from '../utils/formatters';

const statusTheme = {
  available: {
    wrap: 'border-park-200/80 bg-gradient-to-br from-park-50/80 via-white to-white hover:border-park-300 hover:shadow-md',
    stripe: 'bg-park-500',
    icon: 'bg-park-100 text-park-700',
    title: 'text-park-800',
    iconComponent: SquareIcon,
  },
  occupied: {
    wrap: 'border-rose-200/80 bg-gradient-to-br from-rose-50/70 via-white to-white hover:border-rose-300 hover:shadow-md',
    stripe: 'bg-rose-400',
    icon: 'bg-rose-100 text-rose-600',
    title: 'text-rose-700',
    iconComponent: CarFront,
  },
  reserved: {
    wrap: 'border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-white hover:border-amber-300 hover:shadow-md',
    stripe: 'bg-amber-400',
    icon: 'bg-amber-100 text-amber-700',
    title: 'text-amber-700',
    iconComponent: CalendarClock,
  },
  maintenance: {
    wrap: 'border-slate-200 bg-gradient-to-br from-slate-100/80 via-white to-white hover:border-slate-300 hover:shadow-md',
    stripe: 'bg-slate-400',
    icon: 'bg-slate-200 text-slate-500',
    title: 'text-slate-600',
    iconComponent: Wrench,
  },
};

function SquareIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
    </svg>
  );
}

const summaryConfig = [
  { key: 'available', label: 'Available', className: 'text-park-700 bg-park-50 border-park-100', dot: 'bg-park-500', icon: CircleCheck },
  { key: 'occupied', label: 'Occupied', className: 'text-rose-700 bg-rose-50 border-rose-100', dot: 'bg-rose-500', icon: CarFront },
  { key: 'reserved', label: 'Reserved', className: 'text-amber-700 bg-amber-50 border-amber-100', dot: 'bg-amber-500', icon: CalendarClock },
  { key: 'maintenance', label: 'Maintenance', className: 'text-slate-600 bg-slate-100 border-slate-200', dot: 'bg-slate-400', icon: Wrench },
];

function SlotCard({ slot, onClick }) {
  const theme = statusTheme[slot.status] || statusTheme.available;
  const Icon = theme.iconComponent;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex flex-col overflow-hidden rounded-xl border p-3 text-left transition duration-200 ${theme.wrap}`}
    >
      <span className={`absolute inset-x-0 top-0 h-[2.5px] ${theme.stripe}`} />
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-bold tracking-wide text-navy-950">{slot.id}</span>
        <span
          className={`flex items-center gap-1 text-[8px] font-semibold uppercase tracking-wider ${
            slot.sensorOnline ? 'text-slate-400' : 'text-rose-500'
          }`}
          title={slot.sensorOnline ? `${slot.sensorId} online` : `${slot.sensorId} offline`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${slot.sensorOnline ? 'bg-park-500' : 'bg-rose-500 animate-pulse'}`} />
          {slot.sensorOnline ? 'IRS' : 'OFF'}
        </span>
      </div>
      <div className="mt-2.5 flex items-start gap-2">
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${theme.icon}`}>
          <Icon size={13} />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`text-[10.5px] font-bold capitalize leading-tight ${theme.title}`}>{slot.status}</p>
          {slot.status === 'occupied' && slot.plate ? (
            <div className="mt-1.5">
              <LicensePlateDisplay plate={slot.plate} size="xs" className="max-w-full" />
            </div>
          ) : slot.status === 'reserved' ? (
            <p className="mt-1 truncate font-mono text-[9px] font-semibold text-amber-700">{slot.reservedFor || 'Held slot'}</p>
          ) : slot.status === 'maintenance' ? (
            <p className="mt-1 line-clamp-2 text-[8.5px] leading-snug text-slate-400">{slot.note || 'Temporarily unavailable'}</p>
          ) : (
            <p className="mt-1 text-[8.5px] text-slate-400">Ready to park</p>
          )}
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-slate-900/[0.05] pt-2">
        <span className="flex items-center gap-1 text-[8px] text-slate-400">
          <Clock3 size={9} />
          {slot.status === 'occupied' && slot.entryTime ? formatTime(slot.entryTime) : slot.floor}
        </span>
        <ArrowRight size={10} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
      </div>
    </button>
  );
}

export default function ParkingSlots() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { slots, updateSlot, pushToast, transactions } = useApp();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(() => {
    const value = searchParams.get('status');
    return ['available', 'occupied', 'reserved', 'maintenance'].includes(value) ? value : 'all';
  });
  const [zone, setZone] = useState('all');
  const [sensorFilter, setSensorFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(searchParams.get('slot') || null);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(new Date());
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const slotParam = searchParams.get('slot');
    if (slotParam) setSelectedId(slotParam);
    const statusParam = searchParams.get('status');
    if (['available', 'occupied', 'reserved', 'maintenance'].includes(statusParam)) setStatus(statusParam);
    const searchValue = searchParams.get('search');
    if (searchValue) setSearch(searchValue);
  }, [searchParams]);

  const counts = useMemo(() => {
    const result = { available: 0, occupied: 0, reserved: 0, maintenance: 0 };
    slots.forEach((slot) => {
      result[slot.status] = (result[slot.status] || 0) + 1;
    });
    return result;
  }, [slots]);

  const sensorsOnline = slots.filter((slot) => slot.sensorOnline).length;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return slots.filter((slot) => {
      if (status !== 'all' && slot.status !== status) return false;
      if (zone !== 'all' && slot.zone !== zone) return false;
      if (sensorFilter === 'online' && !slot.sensorOnline) return false;
      if (sensorFilter === 'offline' && slot.sensorOnline) return false;
      if (query && !slot.id.toLowerCase().includes(query) && !(slot.plate || '').toLowerCase().includes(query)) return false;
      return true;
    });
  }, [slots, status, zone, sensorFilter, search]);

  const zones = useMemo(() => {
    return ['A', 'B', 'C']
      .map((letter) => {
        const zoneSlots = filtered.filter((slot) => slot.zone === letter);
        const allInZone = slots.filter((slot) => slot.zone === letter);
        const occupied = allInZone.filter((slot) => slot.status === 'occupied').length;
        return { letter, slots: zoneSlots, total: allInZone.length, occupied };
      })
      .filter((item) => item.slots.length);
  }, [filtered, slots]);

  const selectedSlot = selectedId ? slots.find((slot) => slot.id === selectedId) : null;
  const selectedTransaction = selectedSlot?.transactionId
    ? transactions.find((trx) => trx.id === selectedSlot.transactionId)
    : null;

  const hasFilters = search || status !== 'all' || zone !== 'all' || sensorFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setStatus('all');
    setZone('all');
    setSensorFilter('all');
  };

  const closeModal = () => {
    setSelectedId(null);
    setMaintenanceMode(false);
    if (searchParams.has('slot')) {
      const next = new URLSearchParams(searchParams);
      next.delete('slot');
      setSearchParams(next, { replace: true });
    }
  };

  const syncSensors = () => {
    setSyncing(true);
    setTimeout(() => {
      setSyncing(false);
      setLastSync(new Date());
      pushToast(`Sensor scan complete — ${sensorsOnline} of ${slots.length} IR sensors responding.`, 'success', 'Sensor network synced');
    }, 950);
  };

  const handleAvailableAction = () => {
    if (!selectedSlot) return;
    setActionLoading(true);
    setTimeout(() => {
      const result = updateSlot(selectedSlot.id, {
        status: 'maintenance',
        note: `Set to maintenance by ${'Administrator'} · sensor check required`,
        plate: null,
        vehicleType: null,
        entryTime: null,
        transactionId: null,
      });
      setActionLoading(false);
      if (!result.ok) {
        pushToast(result.error, 'error');
        return;
      }
      setMaintenanceMode(false);
      pushToast(`Slot ${selectedSlot.id} moved to maintenance.`, 'warning', 'Slot status updated');
    }, 450);
  };

  const handleReturnToService = () => {
    if (!selectedSlot) return;
    setActionLoading(true);
    setTimeout(() => {
      const result = updateSlot(selectedSlot.id, {
        status: 'available',
        note: '',
        lastSync: new Date().toISOString(),
      });
      setActionLoading(false);
      if (!result.ok) {
        pushToast(result.error, 'error');
        return;
      }
      pushToast(`Slot ${selectedSlot.id} is available again.`, 'success', 'Slot back in service');
    }, 450);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations · Live facility map"
        title="Parking slot monitoring"
        description="Track occupancy, sensor health and reserved bays across all three parking zones in real time."
        actions={
          <>
            <span className="hidden items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[10.5px] font-medium text-slate-500 ring-1 ring-slate-200 sm:inline-flex">
              <Clock3 size={12} className="text-slate-400" />
              Synced {formatTime(lastSync)}
            </span>
            <button type="button" className="btn-secondary" onClick={syncSensors} disabled={syncing}>
              {syncing ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
              {syncing ? 'Scanning sensors…' : 'Sync sensors'}
            </button>
          </>
        }
      />

      {/* Status summary */}
      <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">
        {summaryConfig.map((item) => {
          const Icon = item.icon;
          const active = status === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatus(active ? 'all' : item.key)}
              className={`flex items-center justify-between rounded-2xl border bg-white p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-lift ${
                active ? 'border-navy-300 ring-2 ring-navy-900/5' : 'border-slate-200/80'
              }`}
            >
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
                  {item.label}
                </p>
                <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-navy-950 tabular-nums">
                  {counts[item.key]}
                  <span className="ml-1 text-[10px] font-medium text-slate-400">/ 24</span>
                </p>
              </div>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl border ${item.className}`}>
                <Icon size={16} />
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1 xl:max-w-[320px]">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search slot ID or license plate…"
              className="input h-10 pl-10 pr-9"
              aria-label="Search parking slots"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg bg-slate-100 p-0.5">
              {['all', 'A', 'B', 'C'].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setZone(item)}
                  className={`rounded-md px-3 py-1.5 text-[10.5px] font-semibold transition ${
                    zone === item ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {item === 'all' ? 'All zones' : `Zone ${item}`}
                </button>
              ))}
            </div>

            <div className="relative">
              <SlidersHorizontal size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="select h-9 w-[144px] pl-8 text-[11px] font-medium"
                aria-label="Filter by slot status"
              >
                <option value="all">All statuses</option>
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="reserved">Reserved</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>

            <select
              value={sensorFilter}
              onChange={(event) => setSensorFilter(event.target.value)}
              className="select h-9 w-[138px] text-[11px] font-medium"
              aria-label="Filter by sensor connection"
            >
              <option value="all">All sensors</option>
              <option value="online">Sensor online</option>
              <option value="offline">Sensor offline</option>
            </select>

            {hasFilters && (
              <button type="button" onClick={resetFilters} className="btn-ghost btn-sm h-9 text-[10.5px] text-slate-500">
                <X size={12} />
                Reset
              </button>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2 text-[10px] font-medium text-slate-400">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute h-full w-full animate-ping rounded-full bg-park-400 opacity-60" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-park-500" />
            </span>
            {filtered.length} of {slots.length} slots · {sensorsOnline} sensors online
          </div>
        </div>
      </div>

      {/* Zone grids */}
      {zones.length ? (
        <div className="grid grid-cols-1 gap-4 min-[1000px]:grid-cols-3">
          {zones.map((zoneItem) => (
            <section key={zoneItem.letter} className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-950 font-mono text-[13px] font-bold text-white shadow-sm">
                    {zoneItem.letter}
                  </span>
                  <div>
                    <h2 className="text-[12.5px] font-bold text-navy-950">
                      Zone {zoneItem.letter}
                      <span className="ml-1.5 font-normal text-slate-400">
                        · {zoneItem.letter === 'C' ? 'Lantai 2' : 'Lantai 1'}
                      </span>
                    </h2>
                    <p className="mt-0.5 text-[9px] text-slate-400">
                      {zoneItem.slots.length} shown · {zoneItem.occupied}/{zoneItem.total} occupied
                    </p>
                  </div>
                </div>
                <div className="flex h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                  <span className="bg-rose-400" style={{ width: `${(zoneItem.occupied / zoneItem.total) * 100}%` }} />
                  <span className="bg-park-400" style={{ width: `${(zoneItem.slots.filter((slot) => slot.status === 'available').length / zoneItem.total) * 100}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 p-3.5">
                {zoneItem.slots.map((slot) => (
                  <SlotCard key={slot.id} slot={slot} onClick={() => setSelectedId(slot.id)} />
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 px-3.5 py-2.5">
                <span className="flex items-center gap-1.5 text-[9px] font-medium text-slate-400">
                  <Radio size={10} className="text-park-500" />
                  {zoneItem.slots.filter((slot) => slot.sensorOnline).length}/{zoneItem.slots.length} IR sensors online
                </span>
                <span className="font-mono text-[8.5px] uppercase tracking-wider text-slate-300">Live map</span>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 ring-1 ring-inset ring-slate-200">
            <Search size={23} />
          </span>
          <h3 className="mt-3 text-sm font-bold text-navy-950">No slots match these filters</h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Try another slot ID, license plate or reset the active filters.
          </p>
          <button type="button" className="btn-secondary btn-sm mt-4" onClick={resetFilters}>
            Reset filters
          </button>
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl border border-amber-200/60 bg-amber-50/40 px-3.5 py-2.5 text-[10px] leading-relaxed text-amber-700/80">
        <ScanLine size={13} className="mt-0.5 shrink-0" />
        <p>
          Sensor telemetry is simulated for this prototype. Occupancy changes made by the entry/exit workflows update the
          map immediately and persist in your browser. Connect the Node.js API and MySQL database for live IR hardware
          data.
        </p>
      </div>

      {/* Slot details modal */}
      <Modal
        open={Boolean(selectedSlot)}
        onClose={closeModal}
        title={selectedSlot ? `Slot ${selectedSlot.id}` : 'Slot details'}
        subtitle={selectedSlot ? `Zone ${selectedSlot.zone} · ${selectedSlot.floor} · ${selectedSlot.sensorId}` : ''}
        icon={SquareIcon}
        size="lg"
        footer={
          selectedSlot && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-[10px] text-slate-400">
                Last sensor sync · {formatDateTime(selectedSlot.lastSync)}
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                {selectedSlot.status === 'available' && (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate(`/reservations?slot=${selectedSlot.id}`)}
                      className="btn-secondary btn-sm"
                    >
                      <CalendarClock size={13} />
                      Create reservation
                    </button>
                    <button type="button" onClick={handleAvailableAction} disabled={actionLoading} className="btn-soft-danger btn-sm">
                      {actionLoading ? <Loader2 size={13} className="animate-spin" /> : <Wrench size={13} />}
                      Set maintenance
                    </button>
                  </>
                )}
                {selectedSlot.status === 'maintenance' && (
                  <button type="button" onClick={handleReturnToService} disabled={actionLoading} className="btn-primary btn-sm">
                    {actionLoading ? <Loader2 size={13} className="animate-spin" /> : <Wrench size={13} />}
                    Return to service
                  </button>
                )}
                {selectedSlot.status === 'occupied' && (
                  <button type="button" onClick={() => navigate(`/exit?plate=${encodeURIComponent(selectedSlot.plate)}`)} className="btn-primary btn-sm">
                    <CarFront size={13} />
                    Process vehicle exit
                  </button>
                )}
                {selectedSlot.status === 'reserved' && (
                  <button type="button" onClick={() => navigate(`/reservations?search=${encodeURIComponent(selectedSlot.reservedFor)}`)} className="btn-secondary btn-sm">
                    <CalendarClock size={13} />
                    Manage reservation
                  </button>
                )}
                <button type="button" className="btn-secondary btn-sm" onClick={closeModal}>
                  Close
                </button>
              </div>
            </div>
          )
        }
      >
        {selectedSlot && (
          <div className="space-y-4">
            <div className={`relative overflow-hidden rounded-xl border p-4 ${statusTheme[selectedSlot.status].wrap}`}>
              <span className={`absolute inset-x-0 top-0 h-1 ${statusTheme[selectedSlot.status].stripe}`} />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Current status</p>
                  <div className="mt-1.5">
                    <StatusBadge status={selectedSlot.status} className="capitalize" />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Floor</p>
                  <p className="mt-1 text-[12px] font-bold text-navy-950">{selectedSlot.floor}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Slot ID', value: selectedSlot.id, mono: true },
                { label: 'Zone', value: `Zone ${selectedSlot.zone}`, mono: false },
                {
                  label: 'Sensor device',
                  value: selectedSlot.sensorId,
                  mono: true,
                },
                {
                  label: 'Sensor connection',
                  value: selectedSlot.sensorOnline ? 'Online' : 'Offline',
                  badge: selectedSlot.sensorOnline ? 'online' : 'offline',
                },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{item.label}</p>
                  {item.badge ? (
                    <div className="mt-1.5">
                      <StatusBadge status={item.badge === 'online' ? 'Online' : item.badge === 'offline' ? 'Offline' : item.badge} />
                    </div>
                  ) : (
                    <p className={`mt-1 text-[12px] font-bold text-navy-950 ${item.mono ? 'font-mono' : ''}`}>{item.value}</p>
                  )}
                </div>
              ))}
            </div>

            {selectedSlot.sensorOnline ? (
              <div className="flex items-center gap-2 rounded-lg border border-park-100 bg-park-50/60 px-3 py-2 text-[10px] font-medium text-park-700">
                <Wifi size={13} />
                IR occupancy sensor responding · last heartbeat {formatTime(selectedSlot.lastSync)} WIB
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-[10px] font-medium text-rose-700">
                <WifiOff size={13} />
                Sensor offline — occupancy state is based on the last known reading and requires inspection.
              </div>
            )}

            {selectedSlot.status === 'occupied' && selectedTransaction && (
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Associated vehicle</p>
                  <LinkButton onClick={() => navigate(`/vehicles?search=${encodeURIComponent(selectedSlot.plate)}`)}>
                    Vehicle profile
                  </LinkButton>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <VehicleThumb plate={selectedSlot.plate} type={selectedSlot.vehicleType} className="h-14 w-[74px] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <LicensePlateDisplay plate={selectedSlot.plate} size="md" />
                    <p className="mt-1.5 truncate text-[11px] font-semibold text-slate-700">
                      {selectedTransaction.owner}
                      <span className="ml-1.5 font-normal text-slate-400">· {selectedSlot.vehicleType}</span>
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <InfoLine icon={Clock3} label="Entry time" value={formatDateTime(selectedSlot.entryTime)} />
                  <InfoLine
                    icon={Timer}
                    label="Duration"
                    value={formatDuration(durationMinutes(selectedSlot.entryTime, new Date()))}
                    highlight
                  />
                  <InfoLine icon={History} label="Transaction" value={selectedSlot.transactionId} mono />
                  <InfoLine icon={UserRound} label="Operator" value={selectedTransaction.operator || 'Automated'} />
                </div>
                <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-[9.5px] text-slate-400">Gate {selectedTransaction.gate} · {selectedTransaction.method}</span>
                  <button
                    type="button"
                    onClick={() => navigate(`/transactions?search=${encodeURIComponent(selectedSlot.plate)}`)}
                    className="flex items-center gap-1 text-[10px] font-semibold text-park-700 hover:text-park-800"
                  >
                    View parking history
                    <ExternalLink size={11} />
                  </button>
                </div>
              </div>
            )}

            {selectedSlot.status === 'reserved' && (
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700/70">Reserved vehicle</p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                  <LicensePlateDisplay plate={selectedSlot.reservedFor} size="md" />
                  <div className="text-right">
                    <p className="font-mono text-[9px] text-amber-800/60">Reservation</p>
                    <p className="font-mono text-[10px] font-semibold text-amber-900">{selectedSlot.reservationId}</p>
                  </div>
                </div>
                <p className="mt-2.5 text-[10px] leading-relaxed text-amber-800/70">
                  This bay is being held for an arriving guest. Cancel or complete the reservation from the reservations
                  module to release the slot.
                </p>
              </div>
            )}

            {selectedSlot.status === 'maintenance' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  <Wrench size={12} /> Maintenance note
                </p>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                  {selectedSlot.note || 'This slot is under maintenance. Complete the inspection, then return it to service.'}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function InfoLine({ icon: Icon, label, value, mono = false, highlight = false }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
        <Icon size={10} />
        {label}
      </p>
      <p className={`mt-1 text-[10.5px] font-semibold ${highlight ? 'text-park-700' : 'text-slate-700'} ${mono ? 'font-mono text-[10px]' : ''}`}>
        {value || '—'}
      </p>
    </div>
  );
}

function LinkButton({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-1 text-[10px] font-semibold text-park-700 hover:text-park-800">
      {children}
      <ArrowRight size={10} />
    </button>
  );
}
