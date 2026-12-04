import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Cpu,
  ScanLine,
  CircleParking,
  Wifi,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import Logo from '../components/Logo';
import CameraFeed from '../components/CameraFeed';
import LicensePlateDisplay from '../components/LicensePlateDisplay';
import Modal from '../components/Modal';
import { useApp } from '../context/AppContext';
import { demoCredentials } from '../data/mockData';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, pushToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [now] = useState(new Date());

  useEffect(() => {
    if (location.state?.message) setError(location.state.message);
  }, [location.state]);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const fillDemo = () => {
    setEmail(demoCredentials.email);
    setPassword(demoCredentials.password);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter both your administrator email and password.');
      return;
    }
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 550));
    const result = await login(email.trim(), password, remember);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const destination = location.state?.from || '/';
    navigate(destination, { replace: true });
  };

  const handleReset = (event) => {
    event.preventDefault();
    if (!resetEmail.trim()) return;
    setResetSent(true);
    setTimeout(() => {
      setResetOpen(false);
      setResetSent(false);
      setResetEmail('');
      pushToast('Password reset instructions prepared for the demo account.', 'info', 'Demo only');
    }, 900);
  };

  return (
    <div className="min-h-screen bg-white min-[960px]:grid min-[960px]:grid-cols-[1.06fr_0.94fr]">
      {/* Brand / showcase panel */}
      <section className="relative hidden overflow-hidden bg-navy-950 min-[960px]:flex min-[960px]:flex-col">
        <div className="surface-grid pointer-events-none absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-park-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-[420px] w-[420px] rounded-full bg-sky-500/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-white/10" />

        <div className="relative flex min-h-screen flex-col px-8 py-8 xl:px-14 xl:py-10">
          <div className="flex items-center justify-between">
            <Logo size={40} />
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Administrator Console
            </span>
          </div>

          <div className="my-auto max-w-[560px] py-8">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-park-400/25 bg-park-500/10 px-3 py-1.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-park-300">
              <Sparkles size={12} />
              Smart mobility · Indonesia
            </div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">
              Smart Parking Management System
            </p>
            <h1 className="text-balance text-[40px] font-extrabold leading-[1.06] tracking-[-0.035em] text-white xl:text-[52px]">
              Parking intelligence,
              <br />
              <span className="bg-gradient-to-r from-park-300 via-park-400 to-emerald-200 bg-clip-text text-transparent">
                processed locally.
              </span>
            </h1>
            <p className="mt-4 max-w-[470px] text-[13.5px] leading-relaxed text-slate-400">
              Indonesian license plate recognition, IoT slot sensing and real-time parking operations — powered by a
              laptop-based local processing unit.
            </p>

            <div className="mt-7 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] p-2.5 shadow-2xl backdrop-blur-sm">
              <CameraFeed
                plate="BP 1234 AB"
                cameraId="CAM-ENTRY-01"
                cameraName="Gate Masuk A · Batam"
                timestamp={now}
                detecting
                confidence={98.4}
                className="rounded-xl"
              />
              <div className="flex flex-col gap-3 px-2 pb-1 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <LicensePlateDisplay plate="BP 1234 AB" size="md" />
                  <div>
                    <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-park-300">
                      <CheckCircle2 size={12} />
                      Valid · BP XXXX XX
                    </p>
                    <p className="mt-0.5 font-mono text-[9px] text-slate-500">Confidence 98.4% · 214 ms</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-amber-400/10 px-2 py-1 text-[8.5px] font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/20">
                    Simulation preview
                  </span>
                  <span className="hidden items-center gap-1 font-mono text-[9px] text-slate-500 sm:flex">
                    <Wifi size={10} className="text-park-400" /> LIVE
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { value: '24', label: 'Parking slots', icon: CircleParking },
                { value: '186', label: 'Plates today', icon: ScanLine },
                { value: '<1s', label: 'Local inference', icon: Cpu },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3">
                  <stat.icon size={14} className="text-park-400" />
                  <p className="mt-2 text-xl font-extrabold tracking-tight text-white">{stat.value}</p>
                  <p className="mt-0.5 text-[9px] font-medium uppercase tracking-wider text-slate-500">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.07] pt-4 text-[9px] font-medium text-slate-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={11} className="text-park-500" /> Role-based access
            </span>
            <span className="text-slate-700">·</span>
            <span>YOLOv8n · EasyOCR</span>
            <span className="text-slate-700">·</span>
            <span>Node.js · MySQL</span>
            <span className="text-slate-700">·</span>
            <span>Laptop-local AI processing</span>
          </div>
        </div>
      </section>

      {/* Login panel */}
      <section className="relative flex min-h-screen flex-col bg-white">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8 min-[960px]:px-6">
          <div className="min-[960px]:hidden">
            <Logo size={36} dark subtitle={false} />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => pushToast('Contact your system administrator at support@parkix.id.', 'info', 'Prototype support')}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
            >
              <HelpCircle size={13} />
              Need help?
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-10 pt-2 sm:px-8">
          <div className="w-full max-w-[410px] animate-slide-up">
            <div className="mb-7">
              <p className="eyebrow mb-2">Authorized personnel only</p>
              <h2 className="text-[30px] font-extrabold leading-tight tracking-[-0.03em] text-navy-950">
                Welcome back
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
                Sign in to monitor parking occupancy, ALPR recognition and your local processing unit.
              </p>
            </div>

            <div className="mb-5 rounded-xl border border-park-200/70 bg-gradient-to-br from-park-50/90 to-emerald-50/40 p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[10.5px] font-bold text-park-800">
                    <Sparkles size={12} /> Demo credentials
                  </p>
                  <div className="mt-1.5 space-y-0.5 font-mono text-[10.5px] text-park-900/80">
                    <p>{demoCredentials.email}</p>
                    <p>{demoCredentials.password}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={fillDemo}
                  className="shrink-0 rounded-lg border border-park-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-park-700 shadow-sm transition hover:bg-park-50"
                >
                  Fill in
                </button>
              </div>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-rose-700">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <p className="text-[11.5px] font-medium leading-relaxed">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="label">
                  Administrator email
                </label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="admin@parkix.id"
                    className="input h-11 pl-10"
                    disabled={loading}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="label">
                  Password
                </label>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="input h-11 pl-10 pr-11"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-0.5">
                <label className="flex cursor-pointer items-center gap-2 text-[11.5px] font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-park-600 accent-park-600 focus:ring-park-500"
                  />
                  Remember me on this laptop
                </label>
                <button
                  type="button"
                  onClick={() => setResetOpen(true)}
                  className="text-[11.5px] font-semibold text-park-700 transition hover:text-park-800 hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <button type="submit" disabled={loading} className="btn-primary h-11 w-full text-[13px]">
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Authenticating…
                  </>
                ) : (
                  <>
                    Sign in to dashboard
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-[10px] leading-relaxed text-slate-400">
              <ShieldCheck size={13} className="mt-0.5 shrink-0 text-slate-400" />
              <p>
                Prototype authentication runs locally with a hashed demo credential. Production deployments use
                bcrypt-hashed passwords, JWT sessions and role-based API authorization.
              </p>
            </div>

            <p className="mt-6 text-center text-[10px] text-slate-400">
              © 2026 Parkix · Smart Parking Management System
              <span className="mx-1.5">·</span>
              Indonesia LPR &amp; IoT Monitoring
            </p>
          </div>
        </div>
      </section>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset administrator password"
        subtitle="Demo environment — no email will actually be sent."
        icon={ShieldCheck}
        size="sm"
      >
        {resetSent ? (
          <div className="flex flex-col items-center py-4 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-park-50 text-park-600">
              <CheckCircle2 size={24} />
            </span>
            <p className="mt-3 text-sm font-bold text-navy-950">Reset instructions prepared</p>
            <p className="mt-1 text-xs text-slate-500">In production, the backend would send a signed reset link.</p>
          </div>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-500">
              Enter the administrator email. The live system would validate it against the MySQL users table and issue a
              time-limited reset token.
            </p>
            <div>
              <label className="label" htmlFor="reset-email">
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={resetEmail}
                onChange={(event) => setResetEmail(event.target.value)}
                placeholder="admin@parkix.id"
                className="input"
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              Send reset instructions
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
