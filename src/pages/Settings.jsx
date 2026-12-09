import React, { useState } from 'react';
import {
  UserRound,
  Settings2,
  ScanLine,
  Bell,
  ShieldCheck,
  Network,
  Database,
  Save,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  LogOut,
  Download,
  RotateCcw,
  Copy,
  Plug,
  LockKeyhole,
  Smartphone,
  Clock3,
  Server,
  Cpu,
  Gauge,
  Check,
  Minus,
  Info,
  Trash2,
  KeyRound,
  Mail,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import { useApp } from '../context/AppContext';
import { settingsSeed, cameraSeed } from '../data/mockData';
import { formatDateTime } from '../utils/formatters';

const SECTIONS = [
  { key: 'profile', label: 'Profile', description: 'Admin identity', icon: UserRound },
  { key: 'system', label: 'System preferences', description: 'Site & operating hours', icon: Settings2 },
  { key: 'alpr', label: 'ALPR engine', description: 'Recognition thresholds', icon: ScanLine },
  { key: 'notifications', label: 'Notifications', description: 'Alerts & summaries', icon: Bell },
  { key: 'security', label: 'Security', description: 'Password & access', icon: ShieldCheck },
  { key: 'integrations', label: 'Integrations', description: 'API & hardware', icon: Network },
  { key: 'data', label: 'Demo data', description: 'Reset & export', icon: Database },
];

function Toggle({ checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={`relative inline-flex h-[22px] w-[40px] shrink-0 items-center rounded-full transition ${
        checked ? 'bg-park-500' : 'bg-slate-200'
      } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
    >
      <span
        className={`inline-block h-[16px] w-[16px] transform rounded-full bg-white shadow-sm transition ${
          checked ? 'translate-x-[21px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

function ToggleRow({ icon: Icon, title, description, checked, onChange, badge }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 px-3.5 py-3">
      <div className="flex items-start gap-2.5">
        {Icon && (
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
            <Icon size={13} />
          </span>
        )}
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
            {title}
            {badge && <span className="rounded bg-amber-50 px-1 py-0.5 text-[7px] font-bold uppercase tracking-wider text-amber-700">{badge}</span>}
          </p>
          <p className="mt-0.5 text-[9.5px] leading-relaxed text-slate-400">{description}</p>
        </div>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

function Panel({ icon: Icon, title, description, children, footer, badge }) {
  return (
    <section className="card overflow-hidden">
      <div className="panel-header">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700 ring-1 ring-inset ring-navy-100">
            <Icon size={16} />
          </span>
          <div>
            <h2 className="text-[15px] font-bold tracking-tight text-navy-950">{title}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{description}</p>
          </div>
        </div>
        {badge}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
      {footer && <div className="flex items-center justify-end border-t border-slate-100 bg-slate-50/50 px-4 py-3 sm:px-5">{footer}</div>}
    </section>
  );
}

const clone = (value) => JSON.parse(JSON.stringify(value));

export default function Settings() {
  const {
    session,
    settings,
    vehicles,
    transactions,
    reservations,
    alprLogs,
    updateProfile,
    saveSettings,
    changePassword,
    resetDemoData,
    pushToast,
    logout,
  } = useApp();

  const [section, setSection] = useState('profile');
  const [profileForm, setProfileForm] = useState({ ...settings.profile });
  const [systemForm, setSystemForm] = useState({ ...settings.system });
  const [alprForm, setAlprForm] = useState({ ...settings.alpr });
  const [notifForm, setNotifForm] = useState({ ...settings.notifications });
  const [integrationForm, setIntegrationForm] = useState({ ...settings.integrations });
  const [savingSection, setSavingSection] = useState(null);
  const [formError, setFormError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [testing, setTesting] = useState(false);

  const initials = (session?.name || 'Administrator')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const storageBytes = (() => {
    try {
      return new Blob([localStorage.getItem('parkix-demo-data-v1') || '']).size;
    } catch {
      return 0;
    }
  })();

  const saveWithFeedback = (key, action, message) => {
    setSavingSection(key);
    setFormError('');
    setTimeout(() => {
      try {
        action();
        pushToast(message, 'success', 'Settings saved');
      } catch (error) {
        pushToast('Could not save these settings in the browser.', 'error');
      }
      setSavingSection(null);
    }, 420);
  };

  const saveProfile = () => {
    if (!profileForm.name.trim()) {
      setFormError('Administrator name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email)) {
      setFormError('Enter a valid email address.');
      return;
    }
    saveWithFeedback('profile', () => updateProfile(profileForm), 'Administrator profile and login email updated.');
  };

  const saveSystem = () => {
    if (!systemForm.siteName.trim()) {
      setFormError('Site name is required.');
      return;
    }
    if (!systemForm.operatingHoursStart || !systemForm.operatingHoursEnd) {
      setFormError('Operating hours are required.');
      return;
    }
    saveWithFeedback('system', () => saveSettings('system', systemForm), 'System preferences updated.');
  };

  const saveAlpr = () => {
    const threshold = Number(alprForm.confidenceThreshold);
    if (Number.isNaN(threshold) || threshold < 50 || threshold > 99) {
      setFormError('Confidence threshold must be between 50 and 99.');
      return;
    }
    saveWithFeedback('alpr', () => saveSettings('alpr', { ...alprForm, confidenceThreshold: threshold }), `ALPR confidence threshold set to ${threshold}%.`);
  };

  const saveNotifications = () => {
    saveWithFeedback('notifications', () => saveSettings('notifications', notifForm), 'Notification preferences updated.');
  };

  const saveIntegrations = () => {
    if (!integrationForm.apiBaseUrl.trim()) {
      setFormError('Local API base URL is required.');
      return;
    }
    saveWithFeedback('integrations', () => saveSettings('integrations', integrationForm), 'Integration endpoints stored. Secrets must stay on the backend.');
  };

  const handlePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    if (!currentPassword) {
      setPasswordError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setPasswordSaving(true);
    const result = await changePassword(currentPassword, newPassword);
    setPasswordSaving(false);
    if (!result.ok) {
      setPasswordError(result.error);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    pushToast('Your demo login password has been updated (SHA-256 local hash).', 'success', 'Password changed');
  };

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast(`${label} copied to clipboard.`, 'info');
    } catch {
      pushToast('Clipboard is blocked in this browser context.', 'warning');
    }
  };

  const testConnection = () => {
    setTesting(true);
    setTimeout(() => {
      setTesting(false);
      pushToast(`Simulated handshake to ${integrationForm.apiBaseUrl} completed. No secrets leave this browser.`, 'info', 'Connection test (mock)');
    }, 900);
  };

  const exportSnapshot = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      mode: 'simulation',
      vehicles,
      transactions,
      reservations,
      alprLogs,
      settings,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `parkix-demo-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast('Demo data snapshot downloaded as JSON.', 'success', 'Export ready');
  };

  const handleReset = () => {
    resetDemoData();
    setProfileForm(clone(settingsSeed.profile));
    setSystemForm(clone(settingsSeed.system));
    setAlprForm(clone(settingsSeed.alpr));
    setNotifForm(clone(settingsSeed.notifications));
    setIntegrationForm(clone(settingsSeed.integrations));
    setResetOpen(false);
  };

  const submitButton = (key, label, formId) => (
    <button type="submit" form={formId} className="btn-primary btn-sm" disabled={savingSection === key}>
      {savingSection === key ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
      {savingSection === key ? 'Saving…' : label}
    </button>
  );

  const errorBanner = formError && (
    <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[11px] font-medium text-rose-700">
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      {formError}
    </div>
  );

  const activeMeta = SECTIONS.find((item) => item.key === section);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="System · Administrator configuration"
        title="Settings"
        description="Manage the administrator profile, local ALPR engine, notification rules, roles and integration endpoints."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-medium text-slate-500">
            <ShieldCheck size={12} className="text-park-600" />
            Super Administrator access
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[250px_1fr]">
        {/* Section navigation */}
        <aside className="card self-start overflow-hidden lg:sticky lg:top-[86px]">
          <div className="border-b border-slate-100 bg-gradient-to-br from-navy-950 to-navy-900 p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[12px] font-bold text-white ring-2 ring-white/10">
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-bold text-white">{session?.name || 'Administrator'}</p>
                <p className="truncate text-[9px] text-slate-400">{session?.email || settings.profile.email}</p>
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              <span className="rounded bg-park-500/15 px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-wider text-park-300 ring-1 ring-park-400/20">
                {session?.role || 'Super Administrator'}
              </span>
              <span className="rounded bg-white/5 px-1.5 py-0.5 text-[7.5px] font-medium text-slate-400">Demo</span>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto p-2 lg:flex-col">
            {SECTIONS.map((item) => {
              const Icon = item.icon;
              const active = section === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setSection(item.key);
                    setFormError('');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition lg:w-full ${
                    active ? 'bg-navy-50 text-navy-950' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${active ? 'bg-white text-navy-800 shadow-sm' : 'bg-slate-100 text-slate-400'}`}>
                    <Icon size={12} />
                  </span>
                  <span className="min-w-0">
                    <span className="block whitespace-nowrap text-[10.5px] font-semibold">{item.label}</span>
                    <span className="hidden text-[8.5px] text-slate-400 lg:block">{item.description}</span>
                  </span>
                </button>
              );
            })}
          </nav>
          <div className="hidden border-t border-slate-100 px-3 py-2.5 lg:block">
            <p className="flex items-start gap-1 text-[8px] leading-relaxed text-slate-400">
              <Info size={9} className="mt-0.5 shrink-0" />
              Preferences persist in this browser. Production values come from the secured backend configuration.
            </p>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          <div className="flex items-center gap-2 lg:hidden">
            <h2 className="text-sm font-bold text-navy-950">{activeMeta.label}</h2>
          </div>

          {section === 'profile' && (
            <Panel
              icon={UserRound}
              title="Administrator profile"
              description="Identity shown across the console and audit logs"
              badge={<StatusBadge status="Super Admin" tone="navy" />}
              footer={submitButton('profile', 'Save profile', 'profile-form')}
            >
              <form
                id="profile-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveProfile();
                }}
                className="space-y-4"
              >
                {errorBanner}
                <div className="flex flex-col gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4 sm:flex-row sm:items-center">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-park-400 to-park-700 text-xl font-extrabold text-white shadow-md shadow-park-600/20 ring-4 ring-white">
                    {initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold text-navy-950">{profileForm.name || 'Administrator'}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{profileForm.email}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[8px] font-semibold text-slate-500 ring-1 ring-slate-200">
                        <ShieldCheck size={9} className="text-park-600" /> Role-based access
                      </span>
                      <span className="flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[8px] font-semibold text-slate-500 ring-1 ring-slate-200">
                        <LockKeyhole size={9} /> Session active
                      </span>
                    </div>
                  </div>
                  <span className="rounded-lg border border-dashed border-slate-300 px-3 py-2 text-[8.5px] font-medium text-slate-400">
                    Avatar upload · backend
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="profile-name">Full name</label>
                    <input
                      id="profile-name"
                      value={profileForm.name}
                      onChange={(event) => setProfileForm((current) => ({ ...current, name: event.target.value }))}
                      className="input"
                      placeholder="Administrator"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="profile-email">Login email</label>
                    <input
                      id="profile-email"
                      type="email"
                      value={profileForm.email}
                      onChange={(event) => setProfileForm((current) => ({ ...current, email: event.target.value }))}
                      className="input"
                    />
                    <p className="mt-1 text-[9px] text-slate-400">Changing this updates your demo login identity.</p>
                  </div>
                  <div>
                    <label className="label" htmlFor="profile-phone">Phone</label>
                    <input
                      id="profile-phone"
                      value={profileForm.phone}
                      onChange={(event) => setProfileForm((current) => ({ ...current, phone: event.target.value }))}
                      className="input"
                      placeholder="+62 812-3456-7890"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="profile-site">Site</label>
                    <input
                      id="profile-site"
                      value={profileForm.site}
                      onChange={(event) => setProfileForm((current) => ({ ...current, site: event.target.value }))}
                      className="input"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="profile-role">Role</label>
                    <input id="profile-role" value={profileForm.role} readOnly className="input cursor-not-allowed bg-slate-50 text-slate-400" />
                    <p className="mt-1 text-[9px] text-slate-400">Roles are assigned by the backend users table.</p>
                  </div>
                </div>
              </form>
            </Panel>
          )}

          {section === 'system' && (
            <Panel
              icon={Settings2}
              title="System preferences"
              description="Facility identity, timezone and operating window"
              footer={submitButton('system', 'Save preferences', 'system-form')}
            >
              <form
                id="system-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveSystem();
                }}
                className="space-y-4"
              >
                {errorBanner}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="site-name">Site name</label>
                    <input
                      id="site-name"
                      value={systemForm.siteName}
                      onChange={(event) => setSystemForm((current) => ({ ...current, siteName: event.target.value }))}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="timezone">Timezone</label>
                    <select
                      id="timezone"
                      value={systemForm.timezone}
                      onChange={(event) => setSystemForm((current) => ({ ...current, timezone: event.target.value }))}
                      className="select"
                    >
                      <option value="Asia/Jakarta">Asia/Jakarta (WIB · UTC+7)</option>
                      <option value="Asia/Makassar">Asia/Makassar (WITA · UTC+8)</option>
                      <option value="Asia/Jayapura">Asia/Jayapura (WIT · UTC+9)</option>
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="currency">Currency</label>
                    <select
                      id="currency"
                      value={systemForm.currency}
                      onChange={(event) => setSystemForm((current) => ({ ...current, currency: event.target.value }))}
                      className="select"
                    >
                      <option value="IDR">IDR — Indonesian Rupiah</option>
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="hours-start">Operating hours open</label>
                    <input
                      id="hours-start"
                      type="time"
                      value={systemForm.operatingHoursStart}
                      onChange={(event) => setSystemForm((current) => ({ ...current, operatingHoursStart: event.target.value }))}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="hours-end">Operating hours close</label>
                    <input
                      id="hours-end"
                      type="time"
                      value={systemForm.operatingHoursEnd}
                      onChange={(event) => setSystemForm((current) => ({ ...current, operatingHoursEnd: event.target.value }))}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="capacity">Total parking capacity</label>
                    <input id="capacity" value={systemForm.capacity} readOnly className="input cursor-not-allowed bg-slate-50 text-slate-400" />
                    <p className="mt-1 text-[9px] text-slate-400">Derived from the parking_slots table.</p>
                  </div>
                  <div>
                    <label className="label" htmlFor="environment">Processing environment</label>
                    <input id="environment" value="Simulation · laptop-local" readOnly className="input cursor-not-allowed bg-slate-50 text-slate-400" />
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg border border-sky-100 bg-sky-50/60 px-3 py-2.5 text-[9.5px] leading-relaxed text-sky-800">
                  <Info size={12} className="mt-0.5 shrink-0" />
                  The facility opens 06:00–23:00 WIB. Outside these hours the barrier remains closed unless a reservation
                  grants access. Timezone changes are stored for backend synchronization.
                </div>
              </form>
            </Panel>
          )}

          {section === 'alpr' && (
            <Panel
              icon={ScanLine}
              title="ALPR recognition engine"
              description="Indonesian XX XXXX XX plate validation and confidence policy"
              badge={<StatusBadge status="Simulation" tone="amber" />}
              footer={submitButton('alpr', 'Save engine settings', 'alpr-form')}
            >
              <form
                id="alpr-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveAlpr();
                }}
                className="space-y-4"
              >
                {errorBanner}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { icon: Cpu, name: 'YOLOv8n', detail: 'Plate detector · local', status: 'Loaded (mock)' },
                    { icon: ScanLine, name: 'EasyOCR', detail: 'Indonesian · Latin', status: 'Loaded (mock)' },
                    { icon: Gauge, name: 'Threshold', detail: `${alprForm.confidenceThreshold}% minimum`, status: 'Configurable' },
                  ].map((item) => (
                    <div key={item.name} className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                      <div className="flex items-center gap-1.5">
                        <item.icon size={12} className="text-slate-400" />
                        <p className="text-[10px] font-bold text-slate-600">{item.name}</p>
                      </div>
                      <p className="mt-1 text-[8.5px] text-slate-400">{item.detail}</p>
                      <span className="mt-1.5 inline-flex rounded bg-white px-1.5 py-0.5 font-mono text-[7.5px] font-semibold text-slate-500 ring-1 ring-slate-200">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="label mb-0" htmlFor="threshold">Confidence threshold</label>
                    <span className="font-mono text-[13px] font-bold text-park-700">{alprForm.confidenceThreshold}%</span>
                  </div>
                  <input
                    id="threshold"
                    type="range"
                    min="50"
                    max="99"
                    value={alprForm.confidenceThreshold}
                    onChange={(event) => setAlprForm((current) => ({ ...current, confidenceThreshold: Number(event.target.value) }))}
                    className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-park-600"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[8px] text-slate-400">
                    <span>50%</span><span>70%</span><span>85% default</span><span>99%</span>
                  </div>
                  <p className="mt-2 text-[9.5px] leading-relaxed text-slate-400">
                    Recognitions below this threshold are marked Low Confidence and require manual verification. Invalid
                    plate formats are never auto-approved, regardless of confidence.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="alpr-camera">Default entrance camera</label>
                    <select
                      id="alpr-camera"
                      value={alprForm.activeCamera}
                      onChange={(event) => setAlprForm((current) => ({ ...current, activeCamera: event.target.value }))}
                      className="select"
                    >
                      {cameraSeed.filter((camera) => camera.id.startsWith('CAM-ENTRY')).map((camera) => (
                        <option key={camera.id} value={camera.id}>{camera.id} · {camera.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="region">Region &amp; number rule</label>
                    <div className="relative">
                      <input id="region" value="Any 2-letter region · 1–4 digits" readOnly className="input cursor-not-allowed border-park-200 bg-park-50/50 pr-8 font-mono text-[11px] text-park-800" />
                      <CheckCircle2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-park-600" />
                    </div>
                    <p className="mt-1 font-mono text-[8.5px] text-slate-400">{'^[A-Z]{2}\\s?\\d{1,4}\\s?[A-Z]{2}$'}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <ToggleRow
                    icon={ShieldCheck}
                    title="Auto-verify high-confidence valid plates"
                    description="Only passes records matching XX XXXX XX (any two-letter region, 1–4 digits) above the threshold. No transaction is created automatically from ALPR alone."
                    checked={alprForm.autoVerify}
                    onChange={(value) => setAlprForm((current) => ({ ...current, autoVerify: value }))}
                  />
                  <ToggleRow
                    icon={Smartphone}
                    title="Open entry gate after verification"
                    description="Requires the local gate controller. In the simulation, the barrier animation is not sent to hardware."
                    checked={alprForm.autoOpenGate}
                    onChange={(value) => setAlprForm((current) => ({ ...current, autoOpenGate: value }))}
                  />
                  <ToggleRow
                    icon={Clock3}
                    title="Process only during operating hours"
                    description="Ignore captures outside the configured facility windows."
                    checked={alprForm.workingHoursOnly}
                    onChange={(value) => setAlprForm((current) => ({ ...current, workingHoursOnly: value }))}
                  />
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2.5 text-[9.5px] leading-relaxed text-amber-800">
                  <AlertCircle size={12} className="mt-0.5 shrink-0" />
                  Engine state is mocked in this build. The Python service at <span className="font-mono">{integrationForm.aiServiceUrl}</span>{' '}
                  is expected to host YOLOv8n and EasyOCR locally on the laptop.
                </div>
              </form>
            </Panel>
          )}

          {section === 'notifications' && (
            <Panel
              icon={Bell}
              title="Notification preferences"
              description="Choose which operational alerts reach the administrator"
              footer={
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => pushToast('Test alert · BK 12A4 XZ requires manual review at Gate Masuk A.', 'warning', 'Parkix notification')}
                  >
                    Send test alert
                  </button>
                  {submitButton('notifications', 'Save notifications', 'notifications-form')}
                </div>
              }
            >
              <form
                id="notifications-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveNotifications();
                }}
                className="space-y-2"
              >
                {errorBanner}
                <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Operational alerts</p>
                <ToggleRow
                  icon={ScanLine}
                  title="Invalid license plate recognition"
                  description="Alert when OCR output fails XX XXXX XX validation or falls below the confidence threshold."
                  checked={notifForm.invalidPlate}
                  onChange={(value) => setNotifForm((current) => ({ ...current, invalidPlate: value }))}
                />
                <ToggleRow
                  icon={Network}
                  title="Sensor or camera offline"
                  description="Notify when IR sensors stop reporting or a camera stream disconnects."
                  checked={notifForm.sensorOffline}
                  onChange={(value) => setNotifForm((current) => ({ ...current, sensorOffline: value }))}
                />
                <ToggleRow
                  icon={Clock3}
                  title="Daily operational summary"
                  description="Receive a daily digest of entries, exits, revenue and occupancy at closing time."
                  checked={notifForm.dailySummary}
                  onChange={(value) => setNotifForm((current) => ({ ...current, dailySummary: value }))}
                />
                <p className="mb-1 mt-4 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Delivery channels</p>
                <ToggleRow
                  icon={Mail}
                  title="Email notifications"
                  description={`Send alerts to ${settings.profile.email}. The backend owns SMTP credentials.`}
                  checked={notifForm.email}
                  onChange={(value) => setNotifForm((current) => ({ ...current, email: value }))}
                />
                <ToggleRow
                  icon={Smartphone}
                  title="Desktop / push notifications"
                  description="Browser push requires explicit permission and a future service worker integration."
                  checked={notifForm.desktop}
                  onChange={(value) => setNotifForm((current) => ({ ...current, desktop: value }))}
                  badge="Browser only"
                />
              </form>
            </Panel>
          )}

          {section === 'security' && (
            <div className="space-y-5">
              <Panel
                icon={KeyRound}
                title="Change administrator password"
                description="Local demo credential is stored as a SHA-256 hash in this browser"
              >
                <form onSubmit={handlePassword} className="space-y-4">
                  {passwordError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[11px] font-medium text-rose-700">
                      <AlertCircle size={14} className="mt-0.5 shrink-0" /> {passwordError}
                    </div>
                  )}
                  <div>
                    <label className="label" htmlFor="current-password">Current password</label>
                    <input
                      id="current-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      className="input"
                      autoComplete="current-password"
                      placeholder="Enter current password"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="new-password">New password</label>
                      <input
                        id="new-password"
                        type={showPasswords ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        className="input"
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="confirm-password">Confirm new password</label>
                      <input
                        id="confirm-password"
                        type={showPasswords ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        className="input"
                        autoComplete="new-password"
                        placeholder="Repeat new password"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button type="button" onClick={() => setShowPasswords((current) => !current)} className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 hover:text-slate-800">
                      {showPasswords ? <EyeOff size={12} /> : <Eye size={12} />}
                      {showPasswords ? 'Hide passwords' : 'Show passwords'}
                    </button>
                    <button type="submit" className="btn-primary btn-sm" disabled={passwordSaving}>
                      {passwordSaving ? <Loader2 size={13} className="animate-spin" /> : <KeyRound size={13} />}
                      {passwordSaving ? 'Updating…' : 'Update password'}
                    </button>
                  </div>
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-[9px] leading-relaxed text-slate-400">
                    Production passwords are hashed with bcrypt in the Node.js backend and never stored in the React
                    bundle. This browser hash is a demo-only convenience.
                  </p>
                </form>
              </Panel>

              <Panel
                icon={ShieldCheck}
                title="Session & access control"
                description="Active administrator session and role matrix"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { label: 'Session started', value: session?.loginAt ? formatDateTime(session.loginAt) : '—', icon: Clock3 },
                    { label: 'Authentication', value: 'Local demo (SHA-256)', icon: LockKeyhole },
                    { label: 'Two-factor auth', value: 'Not configured', icon: ShieldCheck },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                      <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-wider text-slate-400">
                        <item.icon size={9} /> {item.label}
                      </p>
                      <p className="mt-1.5 text-[10px] font-semibold text-slate-700">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[540px] text-left text-[9.5px]">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50 text-[8px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="px-3 py-2">Capability</th>
                        <th className="px-3 py-2 text-center">Super Admin</th>
                        <th className="px-3 py-2 text-center">Operator</th>
                        <th className="px-3 py-2 text-center">Viewer</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[
                        ['View dashboard & reports', true, true, true],
                        ['Monitor parking slots & sensors', true, true, true],
                        ['Create vehicle entries & exits', true, true, false],
                        ['Manage vehicle registry', true, true, false],
                        ['Verify ALPR recognition', true, true, false],
                        ['Manage reservations', true, true, false],
                        ['Change system settings', true, false, false],
                        ['Manage administrators', true, false, false],
                      ].map(([capability, admin, operator, viewer]) => (
                        <tr key={capability}>
                          <td className="px-3 py-2 text-slate-600">{capability}</td>
                          {[admin, operator, viewer].map((allowed, index) => (
                            <td key={index} className="px-3 py-2 text-center">
                              {allowed ? (
                                <Check size={11} className="mx-auto text-park-600" />
                              ) : (
                                <Minus size={11} className="mx-auto text-slate-300" />
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-[8.5px] text-slate-400">
                  Operator and Viewer roles are prepared for the backend RBAC layer. The demo session uses Super
                  Administrator.
                </p>

                <div className="mt-4 flex flex-col gap-2 rounded-xl border border-rose-100 bg-rose-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[10.5px] font-bold text-rose-700">Sign out of all sessions</p>
                    <p className="mt-0.5 text-[9px] text-rose-600/70">Clears the local session and returns to the login screen.</p>
                  </div>
                  <button type="button" className="btn-soft-danger btn-sm shrink-0" onClick={() => setSignOutOpen(true)}>
                    <LogOut size={12} /> Sign out
                  </button>
                </div>
              </Panel>
            </div>
          )}

          {section === 'integrations' && (
            <Panel
              icon={Network}
              title="Integrations & local endpoints"
              description="Connect the React client to the laptop backend and hardware services"
              badge={<StatusBadge status="Mock connections" tone="amber" />}
              footer={submitButton('integrations', 'Save integration config', 'integrations-form')}
            >
              <form
                id="integrations-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveIntegrations();
                }}
                className="space-y-4"
              >
                {errorBanner}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="api-base">Local API base URL</label>
                    <input
                      id="api-base"
                      value={integrationForm.apiBaseUrl}
                      onChange={(event) => setIntegrationForm((current) => ({ ...current, apiBaseUrl: event.target.value }))}
                      className="input font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="ai-url">Python AI service URL</label>
                    <input
                      id="ai-url"
                      value={integrationForm.aiServiceUrl}
                      onChange={(event) => setIntegrationForm((current) => ({ ...current, aiServiceUrl: event.target.value }))}
                      className="input font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="rtsp">Camera RTSP stream</label>
                    <input
                      id="rtsp"
                      value={integrationForm.cameraRtsp}
                      onChange={(event) => setIntegrationForm((current) => ({ ...current, cameraRtsp: event.target.value }))}
                      className="input font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="mysql-host">MySQL host</label>
                    <input
                      id="mysql-host"
                      value={integrationForm.mysqlHost}
                      onChange={(event) => setIntegrationForm((current) => ({ ...current, mysqlHost: event.target.value }))}
                      className="input font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="integration-env">Environment</label>
                    <select
                      id="integration-env"
                      value={integrationForm.environment}
                      onChange={(event) => setIntegrationForm((current) => ({ ...current, environment: event.target.value }))}
                      className="select"
                    >
                      <option value="simulation">Simulation — mock data</option>
                      <option value="local">Local backend — development</option>
                      <option value="production">Production — hardware</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button type="button" className="btn-secondary w-full" onClick={testConnection} disabled={testing}>
                      {testing ? <Loader2 size={14} className="animate-spin" /> : <Plug size={14} />}
                      {testing ? 'Testing handshake…' : 'Test API connection'}
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
                    <p className="flex items-center gap-1.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                      <Server size={11} /> Planned API endpoints
                    </p>
                    <span className="font-mono text-[8px] text-slate-400">JWT protected</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {[
                      ['POST', '/auth/login', 'Administrator authentication'],
                      ['POST', '/alpr/capture', 'Run YOLOv8n + EasyOCR pipeline'],
                      ['GET', '/parking-slots', 'Live slot & sensor state'],
                      ['POST', '/transactions/entry', 'Create verified entry'],
                      ['POST', '/transactions/:id/exit', 'Release slot after sensor check'],
                      ['GET', '/monitoring/status', 'Laptop & hardware telemetry'],
                    ].map(([method, path, description]) => (
                      <div key={path} className="flex flex-wrap items-center gap-2 px-3.5 py-2">
                        <span className={`rounded px-1.5 py-0.5 font-mono text-[7.5px] font-bold ${method === 'GET' ? 'bg-sky-50 text-sky-700' : 'bg-park-50 text-park-700'}`}>
                          {method}
                        </span>
                        <span className="font-mono text-[9px] text-slate-600">{path}</span>
                        <span className="hidden text-[8px] text-slate-400 md:inline">· {description}</span>
                        <button
                          type="button"
                          onClick={() => copyText(`${integrationForm.apiBaseUrl}${path}`, path)}
                          className="ml-auto rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                          aria-label={`Copy ${path}`}
                        >
                          <Copy size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-rose-100 bg-rose-50/60 px-3 py-2.5 text-[9px] leading-relaxed text-rose-700/80">
                  <AlertCircle size={12} className="mt-0.5 shrink-0" />
                  Never place database credentials, JWT secrets or camera passwords in frontend configuration. The React
                  client only receives non-sensitive endpoint URLs.
                </div>
              </form>
            </Panel>
          )}

          {section === 'data' && (
            <div className="space-y-5">
              <Panel
                icon={Database}
                title="Demo data & local storage"
                description="Manage the simulated dataset used by this frontend prototype"
                badge={<StatusBadge status="Simulation" tone="amber" />}
              >
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { label: 'Vehicles', value: vehicles.length },
                    { label: 'Transactions', value: transactions.length },
                    { label: 'Reservations', value: reservations.length },
                    { label: 'ALPR logs', value: alprLogs.length },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-center">
                      <p className="font-mono text-lg font-bold text-navy-950">{item.value}</p>
                      <p className="mt-0.5 text-[8px] font-semibold uppercase tracking-wider text-slate-400">{item.label}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-col gap-2 rounded-xl border border-slate-200 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[10.5px] font-semibold text-slate-700">Browser storage</p>
                    <p className="mt-0.5 text-[9px] text-slate-400">
                      {storageBytes ? `${(storageBytes / 1024).toFixed(1)} KB` : 'No data'} persisted in localStorage · key
                      <span className="ml-1 font-mono">parkix-demo-data-v1</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="btn-secondary btn-sm" onClick={exportSnapshot}>
                      <Download size={12} /> Export JSON
                    </button>
                  </div>
                </div>

                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-900">
                    <RotateCcw size={12} /> Reset all demo data
                  </p>
                  <p className="mt-1 text-[9.5px] leading-relaxed text-amber-800/80">
                    Restores the seeded 24 parking bays, 24 registered vehicles, six months of transactions, reservations
                    and ALPR logs. Administrator login is preserved.
                  </p>
                  <button type="button" className="btn-soft-danger btn-sm mt-2.5" onClick={() => setResetOpen(true)}>
                    <Trash2 size={12} /> Reset demo dataset
                  </button>
                </div>
              </Panel>

              <Panel
                icon={Info}
                title="Prototype disclosure"
                description="What is simulated vs. what is ready for backend integration"
              >
                <div className="space-y-2">
                  {[
                    ['Simulated', 'ALPR recognition output, telemetry, sensor heartbeats, camera feed, database sync and email delivery.'],
                    ['Functional', 'Authentication, route protection, vehicle registry, entry/exit workflows, reservations, filters, CSV exports, printing, settings persistence.'],
                    ['Backend-ready', 'MySQL schema, Node.js Express API and Python YOLOv8n/EasyOCR service scaffolds included in the project folders.'],
                    ['Not present', 'The architecture is laptop-native. The laptop is the sole image-processing unit and local server; no single-board computer is used.'],
                  ].map(([title, description]) => (
                    <div key={title} className="flex items-start gap-2.5 rounded-lg border border-slate-100 px-3 py-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-50 text-slate-400">
                        <Info size={10} />
                      </span>
                      <div>
                        <p className="text-[10px] font-bold text-slate-600">{title}</p>
                        <p className="mt-0.5 text-[9px] leading-relaxed text-slate-400">{description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          logout();
        }}
        title="Sign out of the console?"
        description="Your local session will be cleared. Demo data remains saved in this browser."
        confirmLabel="Sign out"
        icon={LogOut}
      />
      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        title="Reset the entire demo dataset?"
        description="All entries, exits, reservations, verification logs and settings changes you made will be replaced with the original seeded demo data. This cannot be undone."
        confirmLabel="Reset demo data"
        icon={RotateCcw}
      />
    </div>
  );
}
