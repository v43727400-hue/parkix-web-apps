import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import ToastContainer from '../components/ToastContainer';

export default function DashboardLayout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('parkix-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  useEffect(() => {
    try {
      localStorage.setItem('parkix-sidebar-collapsed', String(collapsed));
    } catch {
      // Storage may be disabled; collapsing simply won't persist.
    }
  }, [collapsed]);

  const toggleSidebar = () => {
    if (window.innerWidth < 1280) setMobileOpen((current) => !current);
    else setCollapsed((current) => !current);
  };

  return (
    <div className="min-h-screen bg-transparent">
      <Sidebar
        open={mobileOpen}
        collapsed={mobileOpen ? false : collapsed}
        onClose={() => setMobileOpen(false)}
        onToggleCollapse={() => setCollapsed((current) => !current)}
      />
      <div className={`flex min-h-screen flex-col transition-[padding] duration-300 print:pl-0 ${collapsed ? 'xl:pl-[88px]' : 'xl:pl-[264px]'}`}>
        <Navbar onToggleSidebar={toggleSidebar} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7 print:p-0">
          <div key={location.pathname} className="mx-auto w-full max-w-[1480px] animate-fade-in">
            <Outlet />
          </div>
        </main>
        <footer className="no-print border-t border-slate-200/70 px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1480px] flex-col items-start justify-between gap-1.5 text-[10px] text-slate-400 sm:flex-row sm:items-center">
            <p>
              <span className="font-semibold text-slate-500">SMART PARKING MANAGEMENT SYSTEM</span> · Indonesia License Plate
              Recognition &amp; IoT Monitoring
            </p>
            <p className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Frontend prototype · recognition output simulated until local AI service is connected
            </p>
          </div>
        </footer>
      </div>
      <ToastContainer />
    </div>
  );
}
