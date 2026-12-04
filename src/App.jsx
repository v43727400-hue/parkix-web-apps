import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ParkingSlots from './pages/ParkingSlots';
import Vehicles from './pages/Vehicles';
import VehicleEntry from './pages/VehicleEntry';
import VehicleExit from './pages/VehicleExit';
import ALPRMonitoring from './pages/ALPRMonitoring';
import Transactions from './pages/Transactions';
import Reservations from './pages/Reservations';
import Reports from './pages/Reports';
import SystemMonitoring from './pages/SystemMonitoring';
import Settings from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="/slots" element={<ParkingSlots />} />
              <Route path="/entry" element={<VehicleEntry />} />
              <Route path="/exit" element={<VehicleExit />} />
              <Route path="/alpr" element={<ALPRMonitoring />} />
              <Route path="/vehicles" element={<Vehicles />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/reservations" element={<Reservations />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/monitoring" element={<SystemMonitoring />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppProvider>
    </BrowserRouter>
  );
}
