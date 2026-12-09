import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CarFront,
  Plus,
  Search,
  Download,
  Eye,
  Pencil,
  Trash2,
  CircleCheck,
  Zap,
  Clock3,
  X,
  Loader2,
  AlertCircle,
  Phone,
  Mail,
  CalendarDays,
  Palette,
  History,
  ArrowUpRight,
  Save,
  UserRound,
  SlidersHorizontal,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import VehicleThumb from '../components/VehicleThumb';
import PlateInput from '../components/PlateInput';
import { useApp } from '../context/AppContext';
import { validatePlate } from '../utils/plateValidator';
import { downloadCSV } from '../utils/csv';
import { formatCurrency, formatDate, formatDuration, formatTime, toDateInput } from '../utils/formatters';

const VEHICLE_TYPES = ['SUV', 'MPV', 'Sedan', 'Hatchback', 'EV', 'Pickup', 'Motorcycle'];

const typeTone = {
  SUV: 'bg-navy-50 text-navy-700 border-navy-100',
  MPV: 'bg-sky-50 text-sky-700 border-sky-100',
  Sedan: 'bg-violet-50 text-violet-700 border-violet-100',
  Hatchback: 'bg-amber-50 text-amber-700 border-amber-100',
  EV: 'bg-park-50 text-park-700 border-park-100',
  Pickup: 'bg-slate-100 text-slate-600 border-slate-200',
  Motorcycle: 'bg-rose-50 text-rose-700 border-rose-100',
  Car: 'bg-slate-100 text-slate-600 border-slate-200',
};

const emptyForm = () => ({
  plate: '',
  owner: '',
  type: 'SUV',
  brand: '',
  model: '',
  color: '',
  status: 'Active',
  registeredAt: toDateInput(new Date()),
  phone: '',
  email: '',
});

export default function Vehicles() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { vehicles, transactions, addVehicle, updateVehicle, deleteVehicle, pushToast } = useApp();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [detailVehicle, setDetailVehicle] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const query = searchParams.get('search');
    if (query) setSearch(query);
  }, [searchParams]);

  const activeSessions = useMemo(() => transactions.filter((trx) => trx.status === 'Active'), [transactions]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return vehicles.filter((vehicle) => {
      if (typeFilter !== 'all' && vehicle.type !== typeFilter) return false;
      if (statusFilter !== 'all' && vehicle.status !== statusFilter) return false;
      if (!query) return true;
      return (
        vehicle.plate.toLowerCase().includes(query) ||
        vehicle.owner.toLowerCase().includes(query) ||
        vehicle.id.toLowerCase().includes(query) ||
        `${vehicle.brand} ${vehicle.model}`.toLowerCase().includes(query)
      );
    });
  }, [vehicles, search, typeFilter, statusFilter]);

  const detailHistory = useMemo(() => {
    if (!detailVehicle) return [];
    return transactions
      .filter((trx) => trx.plate === detailVehicle.plate)
      .sort((a, b) => new Date(b.entryTime) - new Date(a.entryTime));
  }, [detailVehicle, transactions]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (vehicle) => {
    setEditing(vehicle);
    setForm({
      plate: vehicle.plate,
      owner: vehicle.owner,
      type: vehicle.type,
      brand: vehicle.brand === '—' ? '' : vehicle.brand,
      model: vehicle.model === '—' ? '' : vehicle.model,
      color: vehicle.color === '—' ? '' : vehicle.color,
      status: vehicle.status,
      registeredAt: vehicle.registeredAt,
      phone: vehicle.phone || '',
      email: vehicle.email || '',
    });
    setFormError('');
    setFormOpen(true);
    setDetailVehicle(null);
  };

  const field = (key) => ({
    value: form[key] || '',
    onChange: (event) => setForm((current) => ({ ...current, [key]: event.target.value })),
  });

  const handleSave = (event) => {
    event.preventDefault();
    setFormError('');
    if (!form.owner.trim()) {
      setFormError('Vehicle owner is required.');
      return;
    }
    const validation = validatePlate(form.plate);
    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }
    setSaving(true);
    setTimeout(() => {
      const result = editing ? updateVehicle(editing.id, form) : addVehicle(form);
      setSaving(false);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      pushToast(
        `${validation.normalized} ${editing ? 'updated in' : 'added to'} the vehicle registry.`,
        'success',
        editing ? 'Vehicle updated' : 'Vehicle registered',
      );
      setFormOpen(false);
    }, 420);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const result = deleteVehicle(deleteTarget.id);
    if (!result.ok) {
      pushToast(result.error, 'error', 'Cannot delete vehicle');
      setDeleteTarget(null);
      return;
    }
    pushToast(`${deleteTarget.plate} removed from the registry.`, 'success', 'Vehicle deleted');
    setDeleteTarget(null);
  };

  const exportVehicles = () => {
    if (!filtered.length) return;
    downloadCSV(
      `parkix-vehicles-${toDateInput(new Date())}.csv`,
      filtered.map((vehicle) => ({
        'Vehicle ID': vehicle.id,
        'License Plate': vehicle.plate,
        Type: vehicle.type,
        Owner: vehicle.owner,
        Brand: vehicle.brand,
        Model: vehicle.model,
        Color: vehicle.color,
        'Registered At': vehicle.registeredAt,
        Status: vehicle.status,
        Phone: vehicle.phone,
        Email: vehicle.email,
      })),
    );
    pushToast(`${filtered.length} vehicle records exported to CSV.`, 'info', 'Export ready');
  };

  const parkedPlates = new Set(activeSessions.map((trx) => trx.plate));
  const evCount = vehicles.filter((vehicle) => vehicle.type === 'EV').length;

  const columns = [
    {
      key: 'id',
      header: 'Vehicle ID',
      render: (vehicle) => (
        <span className="font-mono text-[10.5px] font-semibold text-slate-500">{vehicle.id}</span>
      ),
    },
    {
      key: 'plate',
      header: 'License Plate',
      render: (vehicle) => (
        <div className="flex items-center gap-2.5">
          <VehicleThumb plate={vehicle.plate} type={vehicle.type} className="h-8 w-11 shrink-0" />
          <div>
            <LicensePlateDisplay plate={vehicle.plate} size="sm" />
            <p className="mt-1 text-[9.5px] text-slate-400">
              {vehicle.brand} {vehicle.model}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Vehicle Type',
      render: (vehicle) => (
        <span className={`inline-flex rounded-md border px-2 py-1 text-[10px] font-semibold ${typeTone[vehicle.type] || typeTone.Car}`}>
          {vehicle.type}
        </span>
      ),
    },
    {
      key: 'owner',
      header: 'Vehicle Owner',
      render: (vehicle) => (
        <div>
          <p className="text-[11.5px] font-semibold text-slate-700">{vehicle.owner}</p>
          <p className="mt-0.5 text-[9.5px] text-slate-400">{vehicle.phone || 'No phone recorded'}</p>
        </div>
      ),
    },
    {
      key: 'registeredAt',
      header: 'Registration Date',
      render: (vehicle) => <span className="text-[10.5px] text-slate-500">{formatDate(vehicle.registeredAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (vehicle) => (
        <div className="flex flex-col gap-1">
          <StatusBadge status={vehicle.status} />
          {parkedPlates.has(vehicle.plate) && (
            <span className="inline-flex items-center gap-1 text-[8.5px] font-semibold text-park-700">
              <span className="h-1 w-1 rounded-full bg-park-500" /> Currently parked
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (vehicle) => (
        <div className="flex items-center justify-end gap-0.5">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setDetailVehicle(vehicle);
            }}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-navy-900"
            aria-label={`View ${vehicle.plate}`}
            title="View details"
          >
            <Eye size={14} />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              openEdit(vehicle);
            }}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-sky-700"
            aria-label={`Edit ${vehicle.plate}`}
            title="Edit vehicle"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setDeleteTarget(vehicle);
            }}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            aria-label={`Delete ${vehicle.plate}`}
            title="Delete vehicle"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Management · Vehicle registry"
        title="Vehicle management"
        description="Registered vehicles validated against the flexible Indonesian XX XXXX XX plate format — any two-letter region and 1–4 digits. Records are used to match entry and exit events."
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={exportVehicles} disabled={!filtered.length}>
              <Download size={15} />
              Export CSV
            </button>
            <button type="button" className="btn-primary" onClick={openAdd}>
              <Plus size={15} />
              Add vehicle
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">
        <StatCard title="Registered vehicles" value={vehicles.length} icon={CarFront} tone="navy" footer="In local registry" />
        <StatCard
          title="Active registrations"
          value={vehicles.filter((vehicle) => vehicle.status === 'Active').length}
          icon={CircleCheck}
          tone="park"
          footer="Eligible for entry"
        />
        <StatCard title="Electric vehicles" value={evCount} icon={Zap} tone="sky" footer="EV / low emission" />
        <StatCard
          title="Currently parked"
          value={activeSessions.length}
          icon={Clock3}
          tone="amber"
          footer="Matched to active sessions"
        />
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1 lg:max-w-[340px]">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search plate, owner, or vehicle ID…"
              className="input h-10 pl-10 pr-9"
              aria-label="Search vehicles"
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
            <div className="relative">
              <SlidersHorizontal size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="select h-9 w-[150px] pl-8 text-[11px]"
                aria-label="Filter by vehicle type"
              >
                <option value="all">All vehicle types</option>
                {VEHICLE_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="select h-9 w-[132px] text-[11px]"
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            {(search || typeFilter !== 'all' || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                  setStatusFilter('all');
                }}
                className="btn-ghost btn-sm h-9 text-[10.5px]"
              >
                <X size={12} /> Reset
              </button>
            )}
          </div>
          <p className="ml-auto text-[10px] font-medium text-slate-400">
            {filtered.length} of {vehicles.length} vehicles
          </p>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          tableClassName="min-w-[940px]"
          emptyTitle="No vehicles found"
          emptyDescription="Adjust the search or filters, or register a new vehicle with a valid Indonesian plate."
          footerNote="XX XXXX XX validation · 1–4 digits"
          onRowClick={(vehicle) => setDetailVehicle(vehicle)}
        />
      </section>

      <p className="rounded-xl border border-slate-200 bg-white/60 px-3.5 py-2.5 text-[10px] leading-relaxed text-slate-400">
        License plates are normalized to uppercase and stored in the canonical <span className="font-mono">XX 1234 XX</span>{' '}
        format. The middle number may contain <span className="font-semibold">1–4 digits</span>. In production, plate data is
        encrypted at rest and access is restricted by administrator role.
      </p>

      {/* Add / edit form */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit vehicle' : 'Register a vehicle'}
        subtitle={
          editing
            ? `Update the registry record for ${editing.plate}. Changes are reflected in active sessions.`
            : 'Add a vehicle to the local registry. The Indonesian plate format is validated before saving.'
        }
        icon={CarFront}
        size="lg"
        footer={
          <div className="flex items-center justify-between gap-2">
            <p className="hidden text-[9.5px] text-slate-400 sm:block">
              Primary format <span className="font-mono font-semibold">XX XXXX XX</span>
            </p>
            <div className="ml-auto flex gap-2">
              <button type="button" className="btn-secondary" onClick={() => setFormOpen(false)} disabled={saving}>
                Cancel
              </button>
              <button type="submit" form="vehicle-form" className="btn-primary" disabled={saving}>
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Register vehicle'}
              </button>
            </div>
          </div>
        }
      >
        <form id="vehicle-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[11px] font-medium text-rose-700">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              {formError}
            </div>
          )}

          <PlateInput
            value={form.plate}
            onChange={(value) => setForm((current) => ({ ...current, plate: value }))}
            required
            id="vehicle-plate"
            helper="Format: XX XXXX XX · any 2-letter region · 1–4 digits · 2-letter suffix. Duplicate plates are rejected."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="owner">
                Vehicle owner <span className="text-rose-500">*</span>
              </label>
              <input
                id="owner"
                value={form.owner}
                onChange={(event) => setForm((current) => ({ ...current, owner: event.target.value }))}
                placeholder="e.g. Budi Santoso"
                className="input"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="vehicle-type">
                Vehicle type
              </label>
              <select id="vehicle-type" {...field('type')} className="select">
                {VEHICLE_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="brand">
                Brand
              </label>
              <input id="brand" value={form.brand} onChange={(event) => setForm((current) => ({ ...current, brand: event.target.value }))} placeholder="Toyota" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="model">
                Model
              </label>
              <input id="model" value={form.model} onChange={(event) => setForm((current) => ({ ...current, model: event.target.value }))} placeholder="Fortuner" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="color">
                Color
              </label>
              <input id="color" value={form.color} onChange={(event) => setForm((current) => ({ ...current, color: event.target.value }))} placeholder="Black" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="registeredAt">
                Registration date
              </label>
              <input id="registeredAt" type="date" {...field('registeredAt')} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="phone">
                Phone
              </label>
              <input id="phone" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} placeholder="+62 812-3456-7890" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input id="email" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder="owner@email.id" className="input" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="status">
                Registry status
              </label>
              <select id="status" {...field('status')} className="select">
                <option value="Active">Active — eligible for parking</option>
                <option value="Inactive">Inactive — blocked from entry</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Vehicle details */}
      <Modal
        open={Boolean(detailVehicle)}
        onClose={() => setDetailVehicle(null)}
        title={detailVehicle ? `Vehicle ${detailVehicle.id}` : 'Vehicle details'}
        subtitle="Registry profile, owner information and parking history"
        icon={CarFront}
        size="lg"
        footer={
          detailVehicle && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400">Registered {formatDate(detailVehicle.registeredAt)}</span>
              <div className="flex gap-2">
                <button type="button" className="btn-secondary btn-sm" onClick={() => setDetailVehicle(null)}>
                  Close
                </button>
                <button type="button" className="btn-primary btn-sm" onClick={() => openEdit(detailVehicle)}>
                  <Pencil size={13} /> Edit vehicle
                </button>
              </div>
            </div>
          )
        }
      >
        {detailVehicle && (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-xl bg-navy-950 p-4">
              <div className="surface-grid pointer-events-none absolute inset-0 opacity-50" />
              <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-park-500/20 blur-2xl" />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
                <VehicleThumb plate={detailVehicle.plate} type={detailVehicle.type} className="h-20 w-28 shrink-0 ring-1 ring-white/10" />
                <div className="min-w-0 flex-1">
                  <LicensePlateDisplay plate={detailVehicle.plate} size="lg" />
                  <p className="mt-2 text-[12px] font-semibold text-white">{detailVehicle.owner}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {detailVehicle.brand} {detailVehicle.model} · {detailVehicle.color} · {detailVehicle.type}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-1.5 sm:items-end">
                  <StatusBadge status={detailVehicle.status} />
                  {parkedPlates.has(detailVehicle.plate) && (
                    <StatusBadge status="Currently parked" tone="sky" pulse />
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { icon: CarFront, label: 'Vehicle type', value: detailVehicle.type },
                { icon: Palette, label: 'Color', value: detailVehicle.color },
                { icon: CalendarDays, label: 'Registered', value: formatDate(detailVehicle.registeredAt) },
                { icon: UserRound, label: 'Owner', value: detailVehicle.owner },
                { icon: Phone, label: 'Phone', value: detailVehicle.phone || '—' },
                { icon: Mail, label: 'Email', value: detailVehicle.email || '—' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                  <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                    <item.icon size={10} />
                    {item.label}
                  </p>
                  <p className="mt-1.5 break-words text-[11px] font-semibold text-slate-700">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-navy-950">
                    <History size={13} className="text-slate-400" />
                    Parking history
                  </p>
                  <p className="mt-0.5 text-[9.5px] text-slate-400">
                    {detailHistory.length} sessions ·{' '}
                    {formatCurrency(detailHistory.reduce((sum, trx) => sum + (trx.fee || 0), 0))} billed
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDetailVehicle(null);
                    navigate(`/transactions?search=${encodeURIComponent(detailVehicle.plate)}`);
                  }}
                  className="flex items-center gap-1 text-[10px] font-semibold text-park-700 hover:text-park-800"
                >
                  All transactions <ArrowUpRight size={11} />
                </button>
              </div>
              {detailHistory.length ? (
                <div className="divide-y divide-slate-100">
                  {detailHistory.slice(0, 4).map((trx) => (
                    <div key={trx.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                      <span className="w-20 shrink-0 font-mono text-[9px] text-slate-400">{trx.id.slice(-9)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10.5px] font-semibold text-slate-700">
                          Slot {trx.slotId}
                          <span className="ml-1.5 font-normal text-slate-400">{formatDate(trx.entryTime)}</span>
                        </p>
                        <p className="mt-0.5 text-[9px] text-slate-400">
                          {formatTime(trx.entryTime)} → {trx.exitTime ? formatTime(trx.exitTime) : 'still parked'} ·{' '}
                          {formatDuration(trx.durationMinutes)}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] font-semibold text-slate-600">
                        {trx.fee ? formatCurrency(trx.fee) : '—'}
                      </span>
                      <StatusBadge status={trx.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="px-4 py-6 text-center text-[11px] text-slate-400">No parking sessions recorded for this vehicle.</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete vehicle record?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.plate} (${deleteTarget.owner}) from the vehicle registry? Historical transactions will remain intact. Vehicles with an active parking session cannot be deleted.`
            : ''
        }
        confirmLabel="Delete vehicle"
        icon={Trash2}
      />
    </div>
  );
}
