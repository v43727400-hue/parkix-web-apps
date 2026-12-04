import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  Clock3,
  CarFront,
  SquareParking,
  ClipboardList,
  CalendarCheck2,
  ScanLine,
  Settings,
  Monitor,
  LogOut,
  CheckCheck,
  Plus,
  X,
  ArrowRight,
  UserRound,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatTime, relativeTime } from '../utils/formatters';

const pageMeta = {
  '/': { group: 'Operations', title: 'Dashboard Overview' },
  '/slots': { group: 'Operations', title: 'Parking Slot Monitoring' },
  '/entry': { group: 'Operations', title: 'Vehicle Entry' },
  '/exit': { group: 'Operations', title: 'Vehicle Exit' },
  '/alpr': { group: 'Operations', title: 'ALPR Monitoring' },
  '/vehicles': { group: 'Management', title: 'Vehicle Management' },
  '/transactions': { group: 'Management', title: 'Transactions' },
  '/reservations': { group: 'Management', title: 'Reservations' },
  '/reports': { group: 'Insights', title: 'Reports & Analytics' },
  '/monitoring': { group: 'System', title: 'Laptop Processing' },
  '/settings': { group: 'System', title: 'Settings' },
};

const notificationTone = {
  success: 'bg-park-50 text-park-600',
  warning: 'bg-amber-50 text-amber-600',
  error: 'bg-rose-50 text-rose-600',
  info: 'bg-sky-50 text-sky-600',
};

function Highlight({ text, query }) {
  if (!query) return text;
  const index = String(text).toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return text;
  return (
    <>
      {String(text).slice(0, index)}
      <mark className="rounded bg-park-100 px-0.5 text-park-800">{String(text).slice(index, index + query.length)}</mark>
      {String(text).slice(index + query.length)}
    </>
  );
}

export default function Navbar({ onToggleSidebar }) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    session,
    logout,
    notifications,
    unreadNotifications,
    markNotificationRead,
    vehicles,
    slots,
    transactions,
    reservations,
  } = useApp();

  const [now, setNow] = useState(new Date());
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNotif, setMobileNotif] = useState(false);

  const searchRef = useRef(null);
  const actionsRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const searchInputRef = useRef(null);

  const meta = pageMeta[location.pathname] || { group: 'Parkix', title: 'Overview' };
  const initials = (session?.name || 'Administrator')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setSearchOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
    setMobileSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClick = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target) && mobileSearchRef.current && !mobileSearchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
      if (actionsRef.current && !actionsRef.current.contains(event.target)) {
        setNotifOpen(false);
        setProfileOpen(false);
        setMobileNotif(false);
      }
    };
    const handleKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (window.innerWidth < 768) {
          setMobileSearchOpen(true);
          setTimeout(() => searchInputRef.current?.focus(), 60);
        } else {
          searchInputRef.current?.focus();
          setSearchOpen(true);
        }
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setMobileNotif(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const query = search.trim();
  const results = useMemo(() => {
    if (query.length < 2) return [];
    const q = query.toLowerCase();
    const list = [];
    vehicles
      .filter((vehicle) => vehicle.plate.toLowerCase().includes(q) || vehicle.owner.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((vehicle) =>
        list.push({
          key: `vehicle-${vehicle.id}`,
          icon: CarFront,
          label: vehicle.plate,
          description: `${vehicle.owner} · ${vehicle.type}`,
          group: 'Vehicle registry',
          to: `/vehicles?search=${encodeURIComponent(vehicle.plate)}`,
        }),
      );
    slots
      .filter((slot) => slot.id.toLowerCase().includes(q) || (slot.plate && slot.plate.toLowerCase().includes(q)))
      .slice(0, 2)
      .forEach((slot) =>
        list.push({
          key: `slot-${slot.id}`,
          icon: SquareParking,
          label: `Slot ${slot.id}`,
          description: `${slot.status}${slot.plate ? ` · ${slot.plate}` : ''}`,
          group: 'Parking slots',
          to: `/slots?slot=${slot.id}`,
        }),
      );
    const seenTrx = new Set();
    transactions
      .filter((trx) => trx.plate.toLowerCase().includes(q) || trx.id.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((trx) => {
        if (seenTrx.has(trx.plate)) return;
        seenTrx.add(trx.plate);
        list.push({
          key: `trx-${trx.id}`,
          icon: ClipboardList,
          label: trx.id,
          description: `${trx.plate} · ${trx.status}`,
          group: 'Transactions',
          to: `/transactions?search=${encodeURIComponent(trx.plate)}`,
        });
      });
    reservations
      .filter((reservation) => reservation.plate.toLowerCase().includes(q) || reservation.id.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((reservation) =>
        list.push({
          key: `rsv-${reservation.id}`,
          icon: CalendarCheck2,
          label: reservation.id,
          description: `${reservation.plate} · ${reservation.status}`,
          group: 'Reservations',
          to: `/reservations?search=${encodeURIComponent(reservation.plate)}`,
        }),
      );
    return list.slice(0, 8);
  }, [query, vehicles, slots, transactions, reservations]);

  const goTo = (to) => {
    navigate(to);
    setSearch('');
    setSearchOpen(false);
    setMobileSearchOpen(false);
  };

  const searchBox = (
    <>
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          ref={searchInputRef}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setSearchOpen(true);
          }}
          onFocus={() => setSearchOpen(true)}
          placeholder="Search plate, slot, transaction…"
          className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-12 text-[13px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-park-400 focus:bg-white focus:ring-4 focus:ring-park-500/10 md:w-[260px] xl:w-[300px]"
          aria-label="Global search"
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 md:flex">
          <span className="kbd">Ctrl</span>
          <span className="kbd">K</span>
        </span>
      </div>
      {searchOpen && query.length >= 2 && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift md:w-[380px]">
          <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Quick results</p>
            <span className="font-mono text-[9px] text-slate-400">{results.length} found</span>
          </div>
          {results.length ? (
            <div className="max-h-[360px] overflow-y-auto p-1.5">
              {results.map((result) => {
                const Icon = result.icon;
                return (
                  <button
                    type="button"
                    key={result.key}
                    onClick={() => goTo(result.to)}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-slate-50"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <Icon size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-navy-950">
                        <Highlight text={result.label} query={query} />
                      </span>
                      <span className="mt-0.5 block truncate text-[10px] text-slate-500">
                        <Highlight text={result.description} query={query} />
                      </span>
                    </span>
                    <span className="shrink-0 text-[9px] font-medium text-slate-400">{result.group}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-semibold text-slate-600">No matches for “{query}”</p>
              <p className="mt-1 text-[11px] text-slate-400">Try a plate number such as BP 1234 AB.</p>
            </div>
          )}
        </div>
      )}
      {searchOpen && query.length === 1 && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-400 shadow-lift md:w-[300px]">
          Keep typing to search records…
        </div>
      )}
    </>
  );

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
      <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-navy-950"
          aria-label="Toggle navigation"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <p className="hidden text-[9px] font-bold uppercase tracking-[0.15em] text-slate-400 sm:block">
            {meta.group}
            <span className="mx-1.5 text-slate-300">/</span>
            Smart Parking
          </p>
          <h2 className="truncate text-[14px] font-bold tracking-tight text-navy-950 sm:text-[15px]">{meta.title}</h2>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div ref={searchRef} className="relative hidden md:block">
            {searchBox}
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((current) => !current);
              setTimeout(() => searchInputRef.current?.focus(), 60);
            }}
            className="btn-icon md:hidden"
            aria-label="Open search"
          >
            <Search size={16} />
          </button>

          <span className="hidden items-center gap-1.5 rounded-full border border-park-200 bg-park-50 px-2.5 py-1.5 text-[10px] font-bold text-park-700 lg:flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-park-500 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-park-500" />
            </span>
            Live demo
          </span>

          <span className="hidden items-center gap-1.5 rounded-xl px-2 py-1.5 font-mono text-[10.5px] font-medium tabular-nums text-slate-500 xl:flex">
            <Clock3 size={13} className="text-slate-400" />
            {formatTime(now)} WIB
            <span className="text-slate-300">·</span>
            {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(now)}
          </span>

          <button
            type="button"
            onClick={() => navigate('/entry')}
            className="btn-primary btn-sm hidden h-9 sm:inline-flex"
          >
            <Plus size={14} />
            New entry
          </button>

          <div ref={actionsRef} className="relative flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((current) => !current);
                setProfileOpen(false);
              }}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-navy-950"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadNotifications > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[8px] font-bold text-white ring-2 ring-white">
                  {unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setProfileOpen((current) => !current);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-1.5 transition hover:bg-slate-100 sm:pr-2"
              aria-label="Account menu"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-navy-800 to-navy-950 text-[10px] font-bold text-white ring-2 ring-white">
                {initials}
              </span>
              <span className="hidden text-left lg:block">
                <span className="block max-w-[110px] truncate text-[11.5px] font-semibold leading-tight text-navy-950">
                  {session?.name || 'Administrator'}
                </span>
                <span className="block text-[9px] leading-tight text-slate-400">Super Admin</span>
              </span>
              <ChevronDown size={13} className="hidden text-slate-400 sm:block" />
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-[360px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div>
                    <p className="text-[13px] font-bold text-navy-950">Notifications</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{unreadNotifications} unread alerts</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => markNotificationRead('all')}
                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-park-700 transition hover:bg-park-50"
                  >
                    <CheckCheck size={12} />
                    Mark all read
                  </button>
                </div>
                <div className="max-h-[330px] overflow-y-auto">
                  {notifications.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => markNotificationRead(item.id)}
                      className={`flex w-full items-start gap-3 border-b border-slate-50 px-4 py-3 text-left transition last:border-0 hover:bg-slate-50 ${
                        item.read ? 'opacity-65' : ''
                      }`}
                    >
                      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${notificationTone[item.type] || notificationTone.info}`}>
                        <Bell size={13} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[11.5px] font-semibold text-navy-950">{item.title}</span>
                          {!item.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-park-500" />}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[10.5px] leading-relaxed text-slate-500">
                          {item.description}
                        </span>
                        <span className="mt-1 block text-[9px] text-slate-400">{relativeTime(item.time)}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/monitoring');
                  }}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50/60 py-2.5 text-[10.5px] font-semibold text-slate-600 transition hover:bg-slate-100"
                >
                  View system monitor
                  <ArrowRight size={12} />
                </button>
              </div>
            )}

            {profileOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift">
                <div className="border-b border-slate-100 bg-slate-50/60 px-4 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-950 text-[11px] font-bold text-white">
                      {initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-navy-950">{session?.name || 'Administrator'}</p>
                      <p className="truncate text-[9.5px] text-slate-500">{session?.email || 'admin@parkix.id'}</p>
                    </div>
                  </div>
                  <span className="mt-2 inline-flex rounded-md bg-navy-100 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-navy-700">
                    {session?.role || 'Super Admin'}
                  </span>
                </div>
                <div className="p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-navy-950"
                  >
                    <UserRound size={14} className="text-slate-400" />
                    Profile & settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/monitoring');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-navy-950"
                  >
                    <Monitor size={14} className="text-slate-400" />
                    System health
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/alpr');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-navy-950"
                  >
                    <ScanLine size={14} className="text-slate-400" />
                    ALPR console
                  </button>
                </div>
                <div className="border-t border-slate-100 p-1.5">
                  <button
                    type="button"
                    onClick={logout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut size={14} />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {mobileSearchOpen && (
        <div ref={mobileSearchRef} className="border-t border-slate-100 bg-white px-4 py-2.5 md:hidden">
          <div className="relative">
            {searchBox}
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              className="absolute right-2.5 top-[9px] z-10 rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              aria-label="Close search"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
