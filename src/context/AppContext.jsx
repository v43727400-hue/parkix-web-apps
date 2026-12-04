import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  alprLogSeed,
  demoCredentials,
  notificationSeed,
  parkingSlotSeed,
  reservationSeed,
  settingsSeed,
  systemLogSeed,
  transactionSeed,
  vehicleSeed,
} from '../data/mockData';
import { calculateParkingFee, durationMinutes, toDateInput } from '../utils/formatters';
import { normalizePlate, validatePlate } from '../utils/plateValidator';

const DATA_KEY = 'parkix-demo-data-v1';
const AUTH_SESSION_KEY = 'parkix-demo-session';
const AUTH_CREDENTIALS_KEY = 'parkix-demo-credentials';

const AppContext = createContext(null);

const clone = (value) => JSON.parse(JSON.stringify(value));

const buildSeedState = () => ({
  vehicles: clone(vehicleSeed),
  slots: clone(parkingSlotSeed),
  transactions: clone(transactionSeed),
  reservations: clone(reservationSeed),
  alprLogs: clone(alprLogSeed),
  notifications: clone(notificationSeed),
  logs: clone(systemLogSeed),
  settings: clone(settingsSeed),
});

const mergeStoredState = (stored) => {
  const seed = buildSeedState();
  if (!stored || typeof stored !== 'object') return seed;
  return {
    vehicles: Array.isArray(stored.vehicles) ? stored.vehicles : seed.vehicles,
    slots: Array.isArray(stored.slots) ? stored.slots : seed.slots,
    transactions: Array.isArray(stored.transactions) ? stored.transactions : seed.transactions,
    reservations: Array.isArray(stored.reservations) ? stored.reservations : seed.reservations,
    alprLogs: Array.isArray(stored.alprLogs) ? stored.alprLogs : seed.alprLogs,
    notifications: Array.isArray(stored.notifications) ? stored.notifications : seed.notifications,
    logs: Array.isArray(stored.logs) ? stored.logs : seed.logs,
    settings: {
      ...seed.settings,
      ...(stored.settings || {}),
      profile: { ...seed.settings.profile, ...(stored.settings?.profile || {}) },
      alpr: { ...seed.settings.alpr, ...(stored.settings?.alpr || {}) },
      system: { ...seed.settings.system, ...(stored.settings?.system || {}) },
      notifications: { ...seed.settings.notifications, ...(stored.settings?.notifications || {}) },
      integrations: { ...seed.settings.integrations, ...(stored.settings?.integrations || {}) },
    },
  };
};

const loadData = () => {
  try {
    const stored = localStorage.getItem(DATA_KEY);
    return mergeStoredState(stored ? JSON.parse(stored) : null);
  } catch (error) {
    console.warn('Could not load saved demo data:', error);
    return buildSeedState();
  }
};

const loadSession = () => {
  try {
    const stored = localStorage.getItem(AUTH_SESSION_KEY) || sessionStorage.getItem(AUTH_SESSION_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

const generateStamp = (date = new Date()) =>
  `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;

const randomDigits = (length = 4) => String(Math.floor(Math.random() * 10 ** length)).padStart(length, '0');

async function hashValue(value) {
  if (window.crypto?.subtle) {
    const bytes = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  return btoa(unescape(encodeURIComponent(value)));
}

const readCredentials = () => {
  try {
    return JSON.parse(localStorage.getItem(AUTH_CREDENTIALS_KEY) || 'null');
  } catch {
    return null;
  }
};

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_VEHICLE':
      return { ...state, vehicles: [action.payload, ...state.vehicles] };

    case 'UPDATE_VEHICLE': {
      const updated = action.payload;
      return {
        ...state,
        vehicles: state.vehicles.map((vehicle) => (vehicle.id === updated.id ? { ...vehicle, ...updated } : vehicle)),
        transactions: state.transactions.map((trx) =>
          trx.vehicleId === updated.id && trx.status === 'Active'
            ? { ...trx, plate: updated.plate, owner: updated.owner, vehicleType: updated.type }
            : trx,
        ),
        slots: state.slots.map((slot) =>
          slot.transactionId &&
          state.transactions.some(
            (trx) => trx.id === slot.transactionId && trx.vehicleId === updated.id && trx.status === 'Active',
          )
            ? { ...slot, plate: updated.plate, vehicleType: updated.type }
            : slot,
        ),
      };
    }

    case 'DELETE_VEHICLE':
      return { ...state, vehicles: state.vehicles.filter((vehicle) => vehicle.id !== action.payload) };

    case 'CREATE_ENTRY': {
      const { transaction, log } = action.payload;
      return {
        ...state,
        transactions: [transaction, ...state.transactions],
        slots: state.slots.map((slot) =>
          slot.id === transaction.slotId
            ? {
                ...slot,
                status: 'occupied',
                plate: transaction.plate,
                vehicleType: transaction.vehicleType,
                entryTime: transaction.entryTime,
                transactionId: transaction.id,
                reservedFor: null,
                reservationId: null,
                lastSync: new Date().toISOString(),
              }
            : slot,
        ),
        logs: log ? [log, ...state.logs].slice(0, 60) : state.logs,
      };
    }

    case 'COMPLETE_EXIT': {
      const { transactionId, exitTime, minutes, fee, note, log, paymentMethod } = action.payload;
      const target = state.transactions.find((trx) => trx.id === transactionId);
      return {
        ...state,
        transactions: state.transactions.map((trx) =>
          trx.id === transactionId
            ? {
                ...trx,
                exitTime,
                durationMinutes: minutes,
                fee,
                paymentMethod: paymentMethod || trx.paymentMethod || 'QRIS',
                paymentStatus: 'Paid',
                status: 'Completed',
                note: note || trx.note,
              }
            : trx,
        ),
        slots: state.slots.map((slot) =>
          slot.transactionId === transactionId
            ? {
                ...slot,
                status: 'available',
                plate: null,
                vehicleType: null,
                entryTime: null,
                transactionId: null,
                reservedFor: null,
                reservationId: null,
                lastSync: new Date().toISOString(),
              }
            : slot,
        ),
        logs: [
          ...(log ? [log] : []),
          ...state.logs.filter((entry) => entry.id !== (log?.id ?? '')),
        ].slice(0, 60),
        lastExitPlate: target?.plate || null,
      };
    }

    case 'UPDATE_SLOT': {
      const { slotId, updates } = action.payload;
      return {
        ...state,
        slots: state.slots.map((slot) =>
          slot.id === slotId ? { ...slot, ...updates, lastSync: new Date().toISOString() } : slot,
        ),
      };
    }

    case 'ADD_RESERVATION': {
      const { reservation, log } = action.payload;
      const isToday = reservation.date === toDateInput(new Date());
      const shouldReserve = isToday && ['Pending', 'Confirmed'].includes(reservation.status);
      return {
        ...state,
        reservations: [reservation, ...state.reservations],
        slots: state.slots.map((slot) =>
          shouldReserve && slot.id === reservation.slotId && slot.status === 'available'
            ? {
                ...slot,
                status: 'reserved',
                reservedFor: reservation.plate,
                reservationId: reservation.id,
                plate: null,
                vehicleType: null,
                entryTime: null,
                transactionId: null,
              }
            : slot,
        ),
        logs: log ? [log, ...state.logs].slice(0, 60) : state.logs,
      };
    }

    case 'UPDATE_RESERVATION': {
      const { id, status, log } = action.payload;
      const reservation = state.reservations.find((item) => item.id === id);
      if (!reservation) return state;
      const release = ['Cancelled', 'Expired', 'Completed'].includes(status);
      const reserve = status === 'Confirmed';
      return {
        ...state,
        reservations: state.reservations.map((item) => (item.id === id ? { ...item, status } : item)),
        slots: state.slots.map((slot) => {
          if (slot.reservationId === id) {
            if (release) {
              return {
                ...slot,
                status: 'available',
                reservedFor: null,
                reservationId: null,
                plate: null,
                lastSync: new Date().toISOString(),
              };
            }
            return {
              ...slot,
              status: 'reserved',
              reservedFor: reservation.plate,
              lastSync: new Date().toISOString(),
            };
          }
          if (reserve && slot.id === reservation.slotId && slot.status === 'available') {
            return {
              ...slot,
              status: 'reserved',
              reservedFor: reservation.plate,
              reservationId: id,
              lastSync: new Date().toISOString(),
            };
          }
          return slot;
        }),
        logs: log ? [log, ...state.logs].slice(0, 60) : state.logs,
      };
    }

    case 'ADD_ALPR_LOG':
      return { ...state, alprLogs: [action.payload, ...state.alprLogs].slice(0, 120) };

    case 'UPDATE_ALPR_LOG': {
      const { id, updates, log } = action.payload;
      return {
        ...state,
        alprLogs: state.alprLogs.map((item) => (item.id === id ? { ...item, ...updates } : item)),
        logs: log ? [log, ...state.logs].slice(0, 60) : state.logs,
      };
    }

    case 'UPDATE_SETTINGS': {
      const { section, values } = action.payload;
      return {
        ...state,
        settings: {
          ...state.settings,
          [section]: { ...state.settings[section], ...values },
        },
      };
    }

    case 'MARK_NOTIFICATIONS_READ':
      return {
        ...state,
        notifications: state.notifications.map((item) =>
          action.payload === 'all' || item.id === action.payload ? { ...item, read: true } : item,
        ),
      };

    case 'RESET_DATA':
      return buildSeedState();

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadData);
  const [session, setSession] = useState(loadSession);
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Could not persist demo data:', error);
    }
  }, [state]);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message, type = 'success', title = null) => {
      toastId.current += 1;
      const id = toastId.current;
      setToasts((current) => [...current.slice(-3), { id, message, type, title }]);
      setTimeout(() => dismissToast(id), 4600);
      return id;
    },
    [dismissToast],
  );

  const login = useCallback(
    async (email, password, remember = true) => {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      if (!normalizedEmail || !password) {
        return { ok: false, error: 'Email and password are required.' };
      }
      const stored = readCredentials();
      let valid = false;
      if (stored) {
        valid = normalizedEmail === stored.email && (await hashValue(password)) === stored.hash;
      } else {
        const demoEmailMatch =
          normalizedEmail === demoCredentials.email ||
          normalizedEmail === String(state.settings.profile.email || '').toLowerCase();
        valid = demoEmailMatch && password === demoCredentials.password;
      }
      if (!valid) {
        return { ok: false, error: 'Incorrect email or password. Try the demo credentials below.' };
      }

      const nextSession = {
        email: stored?.email || demoCredentials.email,
        name: stored?.name || state.settings.profile.name || 'Administrator',
        role: stored?.role || 'Super Administrator',
        loginAt: new Date().toISOString(),
      };
      setSession(nextSession);
      localStorage.removeItem(AUTH_SESSION_KEY);
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      if (remember) localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(nextSession));
      else sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(nextSession));
      return { ok: true };
    },
    [state.settings.profile.name],
  );

  const logout = useCallback(() => {
    setSession(null);
    localStorage.removeItem(AUTH_SESSION_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  }, []);

  const changePassword = useCallback(
    async (currentPassword, nextPassword) => {
      if (!nextPassword || nextPassword.length < 8) {
        return { ok: false, error: 'New password must be at least 8 characters.' };
      }
      const stored = readCredentials();
      let currentValid = false;
      if (stored) {
        currentValid = (await hashValue(currentPassword)) === stored.hash;
      } else {
        currentValid = currentPassword === demoCredentials.password;
      }
      if (!currentValid) return { ok: false, error: 'Current password is incorrect.' };
      const credentials = {
        email: stored?.email || demoCredentials.email,
        name: stored?.name || state.settings.profile.name,
        role: 'Super Administrator',
        hash: await hashValue(nextPassword),
      };
      localStorage.setItem(AUTH_CREDENTIALS_KEY, JSON.stringify(credentials));
      return { ok: true };
    },
    [state.settings.profile.name],
  );

  const updateProfile = useCallback(
    (values) => {
      dispatch({ type: 'UPDATE_SETTINGS', payload: { section: 'profile', values } });
      setSession((current) => {
        if (!current) return current;
        const next = { ...current, name: values.name ?? current.name, email: values.email ?? current.email };
        const remembered = localStorage.getItem(AUTH_SESSION_KEY);
        if (remembered) localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(next));
        else sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(next));
        return next;
      });
      const stored = readCredentials();
      if (stored) {
        localStorage.setItem(
          AUTH_CREDENTIALS_KEY,
          JSON.stringify({
            ...stored,
            email: (values.email || stored.email).toLowerCase(),
            name: values.name || stored.name,
          }),
        );
      }
    },
    [],
  );

  const addVehicle = useCallback(
    (payload) => {
      const validation = validatePlate(payload.plate);
      if (!validation.valid) return { ok: false, error: validation.error };
      if (state.vehicles.some((vehicle) => vehicle.plate === validation.normalized)) {
        return { ok: false, error: 'A vehicle with this license plate already exists.' };
      }
      const vehicle = {
        id: `VH-${randomDigits(3)}`,
        plate: validation.normalized,
        type: payload.type || 'Car',
        owner: payload.owner?.trim() || 'Unregistered Owner',
        brand: payload.brand?.trim() || '—',
        model: payload.model?.trim() || '—',
        color: payload.color?.trim() || '—',
        registeredAt: payload.registeredAt || toDateInput(new Date()),
        status: payload.status || 'Active',
        phone: payload.phone?.trim() || '',
        email: payload.email?.trim() || '',
      };
      dispatch({ type: 'ADD_VEHICLE', payload: vehicle });
      return { ok: true, vehicle };
    },
    [state.vehicles],
  );

  const updateVehicle = useCallback(
    (id, payload) => {
      const validation = validatePlate(payload.plate);
      if (!validation.valid) return { ok: false, error: validation.error };
      if (state.vehicles.some((vehicle) => vehicle.id !== id && vehicle.plate === validation.normalized)) {
        return { ok: false, error: 'Another vehicle already uses this license plate.' };
      }
      const existing = state.vehicles.find((vehicle) => vehicle.id === id);
      if (!existing) return { ok: false, error: 'Vehicle not found.' };
      dispatch({
        type: 'UPDATE_VEHICLE',
        payload: { ...existing, ...payload, plate: validation.normalized },
      });
      return { ok: true };
    },
    [state.vehicles],
  );

  const deleteVehicle = useCallback(
    (id) => {
      const vehicle = state.vehicles.find((item) => item.id === id);
      if (!vehicle) return { ok: false, error: 'Vehicle not found.' };
      const active = state.transactions.some((trx) => trx.plate === vehicle.plate && trx.status === 'Active');
      if (active) {
        return { ok: false, error: 'This vehicle has an active parking session and cannot be deleted.' };
      }
      dispatch({ type: 'DELETE_VEHICLE', payload: id });
      return { ok: true };
    },
    [state.vehicles, state.transactions],
  );

  const createEntry = useCallback(
    ({ plate, slotId, owner, type, vehicleId, method = 'Manual', note = '' }) => {
      const validation = validatePlate(plate);
      if (!validation.valid) return { ok: false, error: validation.error };
      const normalized = validation.normalized;
      const existingActive = state.transactions.find(
        (trx) => trx.plate === normalized && trx.status === 'Active',
      );
      if (existingActive) {
        return { ok: false, error: `This vehicle is already parked at slot ${existingActive.slotId}.` };
      }
      const slot = state.slots.find((item) => item.id === slotId);
      if (!slot) return { ok: false, error: 'Please choose a parking slot.' };
      if (slot.status !== 'available') {
        return { ok: false, error: `Slot ${slot.id} is not available.` };
      }

      let resolvedVehicle = vehicleId ? state.vehicles.find((item) => item.id === vehicleId) : null;
      if (!resolvedVehicle) {
        resolvedVehicle = state.vehicles.find((vehicle) => vehicle.plate === normalized) || null;
      }
      if (!resolvedVehicle) {
        resolvedVehicle = {
          id: `VH-${randomDigits(3)}`,
          plate: normalized,
          type: type || 'Car',
          owner: owner?.trim() || 'Walk-in Visitor',
          brand: '—',
          model: '—',
          color: '—',
          registeredAt: toDateInput(new Date()),
          status: 'Active',
          phone: '',
          email: '',
        };
        dispatch({ type: 'ADD_VEHICLE', payload: resolvedVehicle });
      }

      const now = new Date();
      const transaction = {
        id: `TRX-${generateStamp(now)}-${randomDigits(4)}`,
        plate: normalized,
        vehicleId: resolvedVehicle.id,
        vehicleType: type || resolvedVehicle.type,
        owner: owner || resolvedVehicle.owner,
        entryTime: now.toISOString(),
        exitTime: null,
        durationMinutes: null,
        slotId,
        status: 'Active',
        fee: null,
        paymentMethod: null,
        paymentStatus: 'Pending',
        gate: 'Gate Masuk A',
        method,
        operator: method === 'ALPR' ? 'Automated' : 'Admin',
        imageSeed: Math.floor(Math.random() * 80) + 1,
        note,
      };
      const log = {
        id: `LOG-${randomDigits(6)}`,
        time: now.toISOString(),
        level: 'info',
        source: 'Entry',
        message: `${normalized} entered at Gate Masuk A · slot ${slotId}.`,
      };
      dispatch({ type: 'CREATE_ENTRY', payload: { transaction, log } });
      pushToast(`${normalized} checked in at slot ${slotId}.`, 'success', 'Vehicle entry recorded');
      return { ok: true, transaction, vehicle: resolvedVehicle };
    },
    [state.transactions, state.slots, state.vehicles, pushToast],
  );

  const completeExit = useCallback(
    (transactionId, { note = '', manual = false, paymentMethod = 'QRIS' } = {}) => {
      const trx = state.transactions.find((item) => item.id === transactionId);
      if (!trx) return { ok: false, error: 'Active parking transaction not found.' };
      if (trx.status !== 'Active') return { ok: false, error: 'This transaction is no longer active.' };
      const exitTime = new Date();
      const minutes = Math.max(1, durationMinutes(trx.entryTime, exitTime));
      const fee = calculateParkingFee(minutes);
      const log = {
        id: `LOG-${randomDigits(6)}`,
        time: exitTime.toISOString(),
        level: manual ? 'warning' : 'info',
        source: 'Exit',
        message: `${trx.plate} exited slot ${trx.slotId}. Duration ${minutes} min · fee Rp ${fee.toLocaleString('id-ID')}${manual ? ' (manual verification)' : ''}.`,
      };
      dispatch({
        type: 'COMPLETE_EXIT',
        payload: { transactionId, exitTime: exitTime.toISOString(), minutes, fee, note, log, paymentMethod },
      });
      pushToast(`${trx.plate} checked out. Fee ${formatRupiah(fee)}.`, 'success', 'Vehicle exit verified');
      return {
        ok: true,
        transaction: {
          ...trx,
          exitTime: exitTime.toISOString(),
          durationMinutes: minutes,
          fee,
          status: 'Completed',
          paymentStatus: 'Paid',
          paymentMethod,
          note: note || trx.note,
        },
        slotReleased: true,
      };
    },
    [state.transactions, pushToast],
  );

  const updateSlot = useCallback(
    (slotId, updates) => {
      const slot = state.slots.find((item) => item.id === slotId);
      if (!slot) return { ok: false, error: 'Slot not found.' };
      if (updates.status === 'available' && slot.status === 'occupied') {
        return { ok: false, error: 'Occupied slots must be cleared through the vehicle exit workflow.' };
      }
      dispatch({ type: 'UPDATE_SLOT', payload: { slotId, updates } });
      return { ok: true };
    },
    [state.slots],
  );

  const addReservation = useCallback(
    (payload) => {
      const validation = validatePlate(payload.plate);
      if (!validation.valid) return { ok: false, error: validation.error };
      const slot = state.slots.find((item) => item.id === payload.slotId);
      if (!slot) return { ok: false, error: 'Please select a parking slot.' };
      if (!['available', 'reserved'].includes(slot.status)) {
        return { ok: false, error: `Slot ${slot.id} is currently ${slot.status}.` };
      }
      if (slot.reservedFor && slot.reservedFor !== validation.normalized) {
        return { ok: false, error: `Slot ${slot.id} is already reserved for ${slot.reservedFor}.` };
      }
      const now = new Date();
      const reservation = {
        id: `RSV-${generateStamp(now)}-${randomDigits(3)}`,
        plate: validation.normalized,
        owner: payload.owner?.trim() || 'Guest',
        vehicleId: state.vehicles.find((vehicle) => vehicle.plate === validation.normalized)?.id || null,
        slotId: payload.slotId,
        date: payload.date || toDateInput(now),
        time: payload.time || '09:00',
        status: payload.status || 'Pending',
        source: payload.source || 'Web Dashboard',
        createdAt: now.toISOString(),
        note: payload.note?.trim() || '',
      };
      const log = {
        id: `LOG-${randomDigits(6)}`,
        time: now.toISOString(),
        level: 'info',
        source: 'Reservation',
        message: `Reservation ${reservation.id} created for ${reservation.plate} · slot ${reservation.slotId}.`,
      };
      dispatch({ type: 'ADD_RESERVATION', payload: { reservation, log } });
      pushToast(`Reservation created for ${reservation.plate}.`, 'success', 'Reservation saved');
      return { ok: true, reservation };
    },
    [state.slots, state.vehicles, pushToast],
  );

  const updateReservation = useCallback(
    (id, status) => {
      const reservation = state.reservations.find((item) => item.id === id);
      if (!reservation) return { ok: false, error: 'Reservation not found.' };
      const slot = state.slots.find((item) => item.id === reservation.slotId);
      if (status === 'Confirmed' && slot && slot.status === 'occupied') {
        return { ok: false, error: `Slot ${slot.id} is occupied and cannot be reserved.` };
      }
      const log = {
        id: `LOG-${randomDigits(6)}`,
        time: new Date().toISOString(),
        level: status === 'Cancelled' || status === 'Expired' ? 'warning' : 'info',
        source: 'Reservation',
        message: `Reservation ${reservation.id} marked ${status}.`,
      };
      dispatch({ type: 'UPDATE_RESERVATION', payload: { id, status, log } });
      pushToast(`Reservation ${reservation.id} marked ${status}.`, status === 'Cancelled' ? 'warning' : 'success');
      return { ok: true };
    },
    [state.reservations, state.slots, pushToast],
  );

  const addAlprLog = useCallback((record) => {
    dispatch({
      type: 'ADD_ALPR_LOG',
      payload: {
        ...record,
        id: record.id || `ALPR-${generateStamp()}-${randomDigits(4)}`,
      },
    });
  }, []);

  const verifyAlpr = useCallback(
    (id, { plate, status = 'Verified', note = '' }) => {
      if (status === 'Rejected') {
        const log = {
          id: `LOG-${randomDigits(6)}`,
          time: new Date().toISOString(),
          level: 'warning',
          source: 'ALPR',
          message: `${id} rejected by administrator. No parking transaction was created.`,
        };
        dispatch({
          type: 'UPDATE_ALPR_LOG',
          payload: {
            id,
            updates: {
              status: 'Rejected',
              result: 'rejected',
              note,
              verifiedAt: new Date().toISOString(),
              verifiedBy: session?.name || 'Administrator',
            },
            log,
          },
        });
        pushToast(`${id} rejected. No transaction was created.`, 'warning', 'Recognition rejected');
        return { ok: true };
      }

      const validation = validatePlate(plate);
      if (!validation.valid) return { ok: false, error: validation.error };
      const log = {
        id: `LOG-${randomDigits(6)}`,
        time: new Date().toISOString(),
        level: 'info',
        source: 'ALPR',
        message: `${id} verified as ${validation.normalized} by administrator.`,
      };
      dispatch({
        type: 'UPDATE_ALPR_LOG',
        payload: {
          id,
          updates: {
            plate: validation.normalized,
            status,
            result: 'valid',
            note,
            verifiedAt: new Date().toISOString(),
            verifiedBy: session?.name || 'Administrator',
          },
          log,
        },
      });
      pushToast(`${validation.normalized} saved as ${status}. No entry transaction was created.`, 'success', 'Recognition review');
      return { ok: true };
    },
    [pushToast, session],
  );

  const saveSettings = useCallback((section, values) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: { section, values } });
  }, []);

  const markNotificationRead = useCallback((id) => {
    dispatch({ type: 'MARK_NOTIFICATIONS_READ', payload: id });
  }, []);

  const resetDemoData = useCallback(() => {
    dispatch({ type: 'RESET_DATA' });
    pushToast('All demo tables have been restored to the seeded data.', 'info', 'Demo data reset');
  }, [pushToast]);

  const unreadNotifications = state.notifications.filter((item) => !item.read).length;

  const value = {
    ...state,
    session,
    isAuthenticated: Boolean(session),
    toasts,
    unreadNotifications,
    login,
    logout,
    changePassword,
    updateProfile,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    createEntry,
    completeExit,
    updateSlot,
    addReservation,
    updateReservation,
    addAlprLog,
    verifyAlpr,
    saveSettings,
    markNotificationRead,
    resetDemoData,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
