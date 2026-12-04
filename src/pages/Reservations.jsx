import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarCheck2,
  CalendarPlus,
  Clock3,
  CircleCheck,
  XCircle,
  CalendarX2,
  Search,
  X,
  Check,
  Ban,
  Eye,
  Smartphone,
  Plus,
  AlertCircle,
  Loader2,
  Save,
  Terminal,
  ShieldCheck,
  CalendarDays,
  UserRound,
  SquareParking,
  ArrowRight,
  Radio,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import PlateInput from '../components/PlateInput';
import { useApp } from '../context/AppContext';
import { formatDate, formatDateTime, formatTime, toDateInput, toTimeInput } from '../utils/formatters';

const STATUS_META = [
  { key: 'Pending', icon: Clock3, color: 'text-amber-700 bg-amber-50 border-amber-100', dot: 'bg-amber-500' },
  { key: 'Confirmed', icon: CircleCheck, color: 'text-park-700 bg-park-50 border-park-100', dot: 'bg-park-500' },
  { key: 'Completed', icon: Check, color: 'text-navy-700 bg-navy-50 border-navy-100', dot: 'bg-navy-500' },
  { key: 'Cancelled', icon: XCircle, color: 'text-rose-700 bg-rose-50 border-rose-100', dot: 'bg-rose-500' },
  { key: 'Expired', icon: CalendarX2, color: 'text-slate-600 bg-slate-100 border-slate-200', dot: 'bg-slate-400' },
];

const STATUS_TABS = ['all', 'Pending', 'Confirmed', 'Completed', 'Cancelled', 'Expired'];

const emptyForm = (slot = '') => ({
  plate: '',
  owner: '',
  slotId: slot,
  date: toDateInput(new Date()),
  time: '16:30',
  status: 'Pending',
  source: 'Web Dashboard',
  note: '',
});

export default function Reservations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    reservations,
    slots,
    vehicles,
    addReservation,
    updateReservation,
    pushToast,
  } = useApp();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(Boolean(searchParams.get('slot')));
  const [form, setForm] = useState(() => emptyForm(searchParams.get('slot') || ''));
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [actionId, setActionId] = useState(null);

  const availableSlots = useMemo(() => slots.filter((slot) => slot.status === 'available'), [slots]);

  useEffect(() => {
    const slotParam = searchParams.get('slot');
    if (slotParam) {
      setForm(emptyForm(slotParam));
      setFormOpen(true);
    }
    const query = searchParams.get('search');
    if (query) setSearch(query);
  }, [searchParams]);

  useEffect(() => {
    if (!form.slotId && availableSlots.length) {
      setForm((current) => ({ ...current, slotId: availableSlots[0].id }));
    }
  }, [availableSlots, form.slotId]);

  const counts = useMemo(() => {
    const result = {};
    STATUS_META.forEach((status) => {
      result[status.key] = reservations.filter((reservation) => reservation.status === status.key).length;
    });
    return result;
  }, [reservations]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return reservations
      .filter((reservation) => {
        if (statusFilter !== 'all' && reservation.status !== statusFilter) return false;
        if (!query) return true;
        return (
          reservation.plate.toLowerCase().includes(query) ||
          reservation.id.toLowerCase().includes(query) ||
          reservation.owner.toLowerCase().includes(query) ||
          reservation.slotId.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [reservations, search, statusFilter]);

  const closeForm = () => {
    setFormOpen(false);
    setFormError('');
    if (searchParams.has('slot')) {
      const next = new URLSearchParams(searchParams);
      next.delete('slot');
      setSearchParams(next, { replace: true });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');
    if (!form.owner.trim()) {
      setFormError('Vehicle owner or guest name is required.');
      return;
    }
    if (!form.slotId) {
      setFormError('Please select a parking slot.');
      return;
    }
    setSaving(true);
    setTimeout(() => {
      const result = addReservation(form);
      setSaving(false);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      closeForm();
      setForm(emptyForm());
    }, 450);
  };

  const handleStatus = (reservation, status) => {
    setActionId(reservation.id);
    setTimeout(() => {
      const result = updateReservation(reservation.id, status);
      setActionId(null);
      if (!result.ok) {
        pushToast(result.error, 'error', 'Reservation update blocked');
        return;
      }
      setDetail((current) =>
        current && current.id === reservation.id ? { ...current, status } : current,
      );
    }, 350);
  };

  const columns = [
    {
      key: 'id',
      header: 'Reservation ID',
      render: (reservation) => (
        <div>
          <p className="font-mono text-[10px] font-semibold text-slate-600">{reservation.id}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[8.5px] text-slate-400">
            {reservation.source === 'Android App' ? <Smartphone size={9} /> : <Radio size={9} />}
            {reservation.source}
          </p>
        </div>
      ),
    },
    {
      key: 'plate',
      header: 'License Plate',
      render: (reservation) => (
        <div>
          <LicensePlateDisplay plate={reservation.plate} size="sm" />
          <p className="mt-1 max-w-[110px] truncate text-[8.5px] text-slate-400">{reservation.owner}</p>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Vehicle Owner',
      render: (reservation) => (
        <div>
          <p className="text-[11px] font-semibold text-slate-700">{reservation.owner}</p>
          <p className="mt-0.5 text-[8.5px] text-slate-400">{reservation.vehicleId || 'Guest reservation'}</p>
        </div>
      ),
    },
    {
      key: 'slot',
      header: 'Parking Slot',
      render: (reservation) => (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[9.5px] font-semibold text-slate-600">
          <SquareParking size={10} /> {reservation.slotId}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Reservation Date',
      render: (reservation) => (
        <div>
          <p className="text-[10.5px] font-medium text-slate-700">{formatDate(`${reservation.date}T00:00:00`)}</p>
          <p className="mt-0.5 text-[8.5px] text-slate-400">Created {formatDate(reservation.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'time',
      header: 'Time',
      render: (reservation) => (
        <span className="inline-flex rounded-md bg-slate-50 px-2 py-1 font-mono text-[10px] font-semibold text-slate-600">
          {reservation.time} WIB
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (reservation) => <StatusBadge status={reservation.status} />,
    },
    {
      key: 'actions',
      header: '',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (reservation) => (
        <div className="flex items-center justify-end gap-0.5">
          {reservation.status === 'Pending' && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleStatus(reservation, 'Confirmed');
                }}
                disabled={actionId === reservation.id}
                className="rounded-lg p-1.5 text-park-600 transition hover:bg-park-50 disabled:opacity-40"
                title="Confirm reservation"
                aria-label="Confirm reservation"
              >
                {actionId === reservation.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleStatus(reservation, 'Cancelled');
                }}
                disabled={actionId === reservation.id}
                className="rounded-lg p-1.5 text-rose-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                title="Cancel reservation"
                aria-label="Cancel reservation"
              >
                <Ban size={14} />
              </button>
            </>
          )}
          {reservation.status === 'Confirmed' && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleStatus(reservation, 'Completed');
                }}
                disabled={actionId === reservation.id}
                className="rounded-lg p-1.5 text-sky-600 transition hover:bg-sky-50 disabled:opacity-40"
                title="Mark completed"
                aria-label="Complete reservation"
              >
                {actionId === reservation.id ? <Loader2 size={14} className="animate-spin" /> : <CircleCheck size={14} />}
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleStatus(reservation, 'Cancelled');
                }}
                disabled={actionId === reservation.id}
                className="rounded-lg p-1.5 text-rose-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                title="Cancel reservation"
                aria-label="Cancel reservation"
              >
                <Ban size={14} />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setDetail(reservation);
            }}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-navy-900"
            title="View reservation"
            aria-label="View reservation"
          >
            <Eye size={14} />
          </button>
        </div>
      ),
    },
  ];

  const detailActions = detail && (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="font-mono text-[9px] text-slate-400">{detail.id}</span>
      <div className="flex flex-wrap justify-end gap-2">
        {detail.status === 'Pending' && (
          <>
            <button type="button" className="btn-soft-danger btn-sm" onClick={() => handleStatus(detail, 'Cancelled')}>
              <Ban size={12} /> Cancel
            </button>
            <button type="button" className="btn-primary btn-sm" onClick={() => handleStatus(detail, 'Confirmed')}>
              <Check size={12} /> Confirm reservation
            </button>
          </>
        )}
        {detail.status === 'Confirmed' && (
          <>
            <button type="button" className="btn-soft-danger btn-sm" onClick={() => handleStatus(detail, 'Cancelled')}>
              <Ban size={12} /> Cancel
            </button>
            <button type="button" className="btn-primary btn-sm" onClick={() => handleStatus(detail, 'Completed')}>
              <CircleCheck size={12} /> Mark completed
            </button>
          </>
        )}
        {['Completed', 'Cancelled', 'Expired'].includes(detail.status) && (
          <button type="button" className="btn-secondary btn-sm" onClick={() => setDetail(null)}>
            Close
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Management · Slot reservations"
        title="Reservation management"
        description="Manage advance parking holds from the web dashboard or the future Android booking app, with automatic slot locking."
        actions={
          <button type="button" className="btn-primary" onClick={() => setFormOpen(true)}>
            <Plus size={15} />
            New reservation
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 min-[900px]:grid-cols-5">
        {STATUS_META.map((status) => {
          const Icon = status.icon;
          const active = statusFilter === status.key;
          return (
            <button
              key={status.key}
              type="button"
              onClick={() => setStatusFilter(active ? 'all' : status.key)}
              className={`flex items-center justify-between rounded-xl border bg-white p-3.5 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-lift ${
                active ? 'border-navy-300 ring-2 ring-navy-900/5' : 'border-slate-200/80'
              }`}
            >
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                  {status.key}
                </p>
                <p className="mt-1 text-xl font-extrabold tracking-tight text-navy-950">{counts[status.key] || 0}</p>
              </div>
              <span className={`flex h-8 w-8 items-center justify-center rounded-lg border ${status.color}`}>
                <Icon size={14} />
              </span>
            </button>
          );
        })}
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1 lg:max-w-[330px]">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search plate, owner, slot or reservation ID…"
              className="input h-10 pl-10 pr-9"
              aria-label="Search reservations"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Clear search">
                <X size={13} />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold transition ${
                  statusFilter === status ? 'bg-navy-950 text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {status === 'all' ? 'All' : status}
              </button>
            ))}
          </div>
          <p className="ml-auto text-[10px] font-medium text-slate-400">{filtered.length} reservations</p>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          emptyTitle="No reservations found"
          emptyDescription="Create a reservation or adjust the search and status filters."
          footerNote="Slot holds are applied automatically"
          onRowClick={(reservation) => setDetail(reservation)}
        />
      </section>

      {/* Android readiness */}
      <section className="overflow-hidden rounded-2xl bg-navy-950 text-white shadow-card">
        <div className="surface-grid pointer-events-none absolute opacity-0" />
        <div className="grid grid-cols-1 gap-0 lg:grid-cols-[1.1fr_1fr]">
          <div className="relative p-5 sm:p-6">
            <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-park-500/15 blur-3xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-park-400/25 bg-park-500/10 px-2.5 py-1 text-[8.5px] font-bold uppercase tracking-wider text-park-300">
                <Smartphone size={11} /> Mobile-ready module
              </span>
              <h2 className="mt-3 text-lg font-extrabold tracking-tight">Android reservation integration</h2>
              <p className="mt-1.5 max-w-md text-[11px] leading-relaxed text-slate-400">
                The reservation module is prepared for a future Android application. Drivers will be able to book a bay,
                receive a hold confirmation and present a QR code at the gate. Authentication, role scopes and slot
                locking are already modelled.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['JWT authentication', 'Slot hold locking', 'QR check-in', 'Push notifications'].map((item) => (
                  <span key={item} className="flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[8.5px] text-slate-300">
                    <ShieldCheck size={9} className="text-park-400" /> {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 bg-white/[0.03] p-4 lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 font-mono text-[9px] font-semibold text-slate-400">
                <Terminal size={11} className="text-park-400" /> ANDROID API · PLANNED
              </p>
              <span className="rounded bg-amber-400/10 px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/20">
                Not connected
              </span>
            </div>
            <pre className="mt-2.5 overflow-x-auto rounded-lg border border-white/[0.07] bg-navy-950/80 p-3 font-mono text-[8.5px] leading-relaxed text-slate-300">
{`POST /api/v1/mobile/reservations
Authorization: Bearer <token>

{
  "plate": "BP 1234 AB",
  "slot_id": "B03",
  "date": "2026-12-04",
  "time": "16:30",
  "channel": "android"
}

201 Created
{ "reservation_id": "RSV-…",
  "status": "pending" }`}
            </pre>
          </div>
        </div>
      </section>

      {/* New reservation modal */}
      <Modal
        open={formOpen}
        onClose={closeForm}
        title="Create a reservation"
        subtitle="Hold an available bay for a registered vehicle or future Android guest"
        icon={CalendarPlus}
        size="lg"
        footer={
          <div className="flex items-center justify-between gap-2">
            <p className="hidden text-[9.5px] text-slate-400 sm:block">Pending & confirmed holds reserve the bay immediately.</p>
            <div className="ml-auto flex gap-2">
              <button type="button" className="btn-secondary" onClick={closeForm} disabled={saving}>Cancel</button>
              <button type="submit" form="reservation-form" className="btn-primary" disabled={saving}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {saving ? 'Saving…' : 'Create reservation'}
              </button>
            </div>
          </div>
        }
      >
        <form id="reservation-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[10.5px] font-medium text-rose-700">
              <AlertCircle size={13} className="mt-0.5 shrink-0" /> {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PlateInput
              value={form.plate}
              onChange={(value) => {
                const match = vehicles.find((vehicle) => vehicle.plate === value);
                setForm((current) => ({
                  ...current,
                  plate: value,
                  owner: match ? match.owner : current.owner,
                }));
              }}
              required
              id="reservation-plate"
            />
            <div>
              <label className="label" htmlFor="reservation-owner">
                Vehicle owner <span className="text-rose-500">*</span>
              </label>
              <input
                id="reservation-owner"
                value={form.owner}
                onChange={(event) => setForm((current) => ({ ...current, owner: event.target.value }))}
                placeholder="Guest or registered owner"
                className="input h-11"
                required
              />
              <p className="mt-1.5 text-[10px] text-slate-400">Auto-filled when the plate is registered.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="reservation-slot">Parking slot</label>
              <select
                id="reservation-slot"
                value={form.slotId}
                onChange={(event) => setForm((current) => ({ ...current, slotId: event.target.value }))}
                className="input h-11 cursor-pointer"
              >
                {!availableSlots.length && <option value="">No available bays</option>}
                {availableSlots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.id} · Zone {slot.zone}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="reservation-date">Date</label>
              <input
                id="reservation-date"
                type="date"
                min={toDateInput(new Date())}
                value={form.date}
                onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
                className="input h-11"
              />
            </div>
            <div>
              <label className="label" htmlFor="reservation-time">Arrival time</label>
              <input
                id="reservation-time"
                type="time"
                value={form.time}
                onChange={(event) => setForm((current) => ({ ...current, time: event.target.value }))}
                className="input h-11"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="reservation-status">Initial status</label>
              <select
                id="reservation-status"
                value={form.status}
                onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
                className="select"
              >
                <option value="Pending">Pending — awaiting confirmation</option>
                <option value="Confirmed">Confirmed — reserve immediately</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="reservation-source">Booking channel</label>
              <select
                id="reservation-source"
                value={form.source}
                onChange={(event) => setForm((current) => ({ ...current, source: event.target.value }))}
                className="select"
              >
                <option value="Web Dashboard">Web Dashboard</option>
                <option value="Android App">Android App (future)</option>
                <option value="Walk-in">Walk-in / phone</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="reservation-note">Note <span className="font-normal text-slate-400">(optional)</span></label>
            <textarea
              id="reservation-note"
              value={form.note}
              onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
              className="textarea"
              placeholder="Accessibility needs, arrival instructions or internal notes…"
            />
          </div>

          <div className="rounded-lg border border-amber-200/70 bg-amber-50/60 px-3 py-2 text-[9.5px] leading-relaxed text-amber-800/80">
            Confirmed and pending reservations place a soft hold on the selected bay. The slot sensor still has final
            authority on physical occupancy.
          </div>
        </form>
      </Modal>

      {/* Detail modal */}
      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `Reservation ${detail.id}` : 'Reservation detail'}
        subtitle={detail ? `${detail.source} · created ${formatDateTime(detail.createdAt)}` : ''}
        icon={CalendarCheck2}
        size="lg"
        footer={detailActions}
      >
        {detail && (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-xl bg-navy-950 p-4">
              <div className="surface-grid pointer-events-none absolute inset-0 opacity-50" />
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-park-500/20 blur-2xl" />
              <div className="relative flex flex-wrap items-center justify-between gap-4">
                <div>
                  <LicensePlateDisplay plate={detail.plate} size="lg" />
                  <p className="mt-2 text-[11.5px] font-semibold text-white">{detail.owner}</p>
                  <p className="mt-0.5 font-mono text-[9px] text-slate-400">{detail.vehicleId || 'Guest reservation'}</p>
                </div>
                <div className="text-right">
                  <StatusBadge status={detail.status} />
                  <p className="mt-2 text-[9px] text-slate-400">Slot hold</p>
                  <p className="font-mono text-xl font-extrabold text-white">{detail.slotId}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: CalendarDays, label: 'Date', value: formatDate(`${detail.date}T00:00:00`) },
                { icon: Clock3, label: 'Arrival', value: `${detail.time} WIB` },
                { icon: UserRound, label: 'Owner', value: detail.owner },
                { icon: CalendarCheck2, label: 'Channel', value: detail.source },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                  <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
                    <item.icon size={9} /> {item.label}
                  </p>
                  <p className="mt-1 truncate text-[10px] font-bold text-slate-700">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Administrator note</p>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                {detail.note || 'No additional notes attached to this reservation.'}
              </p>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-[9.5px] leading-relaxed text-slate-500">
              <ArrowRight size={12} className="mt-0.5 shrink-0" />
              Confirming a reservation places a slot hold. Completing or cancelling it releases the hold. Use the vehicle
              entry workflow to create the actual parking session when the guest arrives.
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
