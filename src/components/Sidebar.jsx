import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  SquareParking,
  CarFront,
  ArrowRightToLine,
  ArrowLeftFromLine,
  ScanLine,
  ClipboardList,
  CalendarCheck2,
  BarChart3,
  Monitor,
  Settings,
  X,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Cpu,
  CircleParking,
} from 'lucide-react';
import Logo from './Logo';
import { useApp } from '../context/AppContext';

const groups = [
  {
    label: 'Operations',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/slots', label: 'Parking Slots', icon: SquareParking, badge: 'slots' },
      { to: '/entry', label: 'Vehicle Entry', icon: ArrowRightToLine },
      { to: '/exit', label: 'Vehicle Exit', icon: ArrowLeftFromLine },
      { to: '/alpr', label: 'ALPR Monitoring', icon: ScanLine, badge: 'live' },
    ],
  },
  {
    label: 'Management',
    items: [
      { to: '/vehicles', label: 'Vehicles', icon: CarFront },
      { to: '/transactions', label: 'Transactions', icon: ClipboardList },
      { to: '/reservations', label: 'Reservations', icon: CalendarCheck2 },
    ],
  },
  {
    label: 'Insights & System',
    items: [
      { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/monitoring', label: 'System Monitoring', icon: Monitor },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar({ open, collapsed, onClose, onToggleCollapse }) {
  const { session, logout, slots } = useApp();
  const available = slots.filter((slot) => slot.status === 'available').length;
  const initials = (session?.name || 'Administrator')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[276px] flex-col bg-navy-950 text-white shadow-2xl shadow-navy-950/20 transition-all duration-300 xl:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'xl:w-[88px]' : 'xl:w-[264px]'}`}
      >
        <div className="surface-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-park-500/10 blur-3xl" />

        <div className={`relative flex h-[70px] shrink-0 items-center border-b border-white/[0.07] px-4 ${collapsed ? 'xl:justify-center xl:px-2' : 'justify-between'}`}>
          <NavLink to="/" onClick={onClose} className="min-w-0">
            <Logo showWordmark={!collapsed} size={36} subtitle={false} />
          </NavLink>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.07] hover:text-white xl:flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronsRight size={17} /> : <ChevronsLeft size={17} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.07] hover:text-white xl:hidden"
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <nav className="relative flex-1 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.label} className="mb-5">
              {!collapsed && (
                <p className="mb-2 px-3 text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  {group.label}
                </p>
              )}
              {/* Collapsed group markers */}
              {collapsed && <div className="mx-auto mb-2 h-px w-6 bg-white/[0.07]" />}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `sidebar-link ${isActive ? 'sidebar-link-active' : ''} ${collapsed ? 'xl:justify-center xl:px-2' : ''}`
                      }
                    >
                      <Icon size={18} strokeWidth={1.9} className="shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.badge === 'live' && (
                            <span className="flex items-center gap-1 rounded-full bg-park-400/10 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-park-300 ring-1 ring-park-400/20">
                              <span className="h-1 w-1 rounded-full bg-park-400 animate-pulse" />
                              Live
                            </span>
                          )}
                          {item.badge === 'slots' && (
                            <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-slate-400">
                              {available}/24
                            </span>
                          )}
                        </>
                      )}
                      {collapsed && item.badge === 'live' && (
                        <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-park-400" />
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}

          {!collapsed && (
            <div className="mx-1 mt-2 rounded-xl border border-white/[0.08] bg-gradient-to-br from-white/[0.055] to-transparent p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-park-400/10 text-park-300 ring-1 ring-park-400/15">
                    <Cpu size={14} />
                  </span>
                  <div>
                    <p className="text-[10.5px] font-bold text-slate-200">Laptop Processing</p>
                    <p className="mt-0.5 font-mono text-[8.5px] text-slate-500">PARKIX-CORE-01</p>
                  </div>
                </div>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-park-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-park-400" />
                </span>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.08]">
                <div className="h-full w-[42%] rounded-full bg-gradient-to-r from-park-500 to-park-300" />
              </div>
              <p className="mt-2 text-[8.5px] text-slate-500">CPU 42% · RAM 61% · Local mode</p>
            </div>
          )}
        </nav>

        <div className="relative border-t border-white/[0.07] p-3">
          <div className={`flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 ${collapsed ? 'xl:flex-col' : ''}`}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-park-400 to-park-700 text-[11px] font-extrabold text-white ring-2 ring-white/10">
              {initials}
            </span>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-semibold text-white">{session?.name || 'Administrator'}</p>
                <p className="truncate text-[9.5px] text-slate-500">{session?.role || 'Administrator'}</p>
              </div>
            )}
            <button
              type="button"
              onClick={logout}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/[0.07] hover:text-rose-300"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
          {!collapsed && (
            <div className="mt-2 flex items-center justify-between px-1.5">
              <span className="flex items-center gap-1 text-[8.5px] font-medium text-slate-600">
                <CircleParking size={10} />
                SPMS v1.0 · Indonesia
              </span>
              <span className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-slate-500">
                Demo
              </span>
            </div>
          )}
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-sm xl:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
    </>
  );
}
