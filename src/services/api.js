/**
 * API service layer.
 *
 * The browser prototype defaults to a mock adapter so every screen is fully
 * interactive without a camera, IR sensors, Python AI service or MySQL.
 * Flip VITE_USE_MOCK=false to call the Express backend in /server.
 *
 * Backend endpoints expected by this layer:
 *   POST   /api/auth/login
 *   GET    /api/vehicles
 *   POST   /api/vehicles
 *   PUT    /api/vehicles/:id
 *   DELETE /api/vehicles/:id
 *   GET    /api/parking-slots
 *   GET    /api/transactions
 *   POST   /api/transactions/entry
 *   POST   /api/transactions/:id/exit
 *   GET    /api/reservations
 *   POST   /api/reservations
 *   PATCH  /api/reservations/:id
 *   GET    /api/alpr/logs
 *   POST   /api/alpr/capture
 *   PATCH  /api/alpr/logs/:id/verify
 *   GET    /api/monitoring/status
 *   GET    /api/reports/summary
 */
import { alprTestCases } from '../data/mockData';
import { validatePlate, normalizePlate } from '../utils/plateValidator';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    credentials: 'include',
    ...options,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || `Request failed (${response.status})`);
  }
  return response.json();
}

/**
 * Simulates the shape of the Python AI service response.
 * IMPORTANT: this is a mock. No YOLOv8n or EasyOCR inference runs in the browser.
 */
export async function simulateAlprCapture({ cameraId = 'CAM-ENTRY-01', threshold = 85, forcedCase = null } = {}) {
  await wait(900);
  const testCase = forcedCase || alprTestCases[Math.floor(Math.random() * alprTestCases.length)];
  const validation = validatePlate(testCase.plate);
  const yoloMs = Math.round(74 + Math.random() * 58);
  const ocrMs = Math.round(96 + Math.random() * 84);
  const belowThreshold = testCase.confidence < threshold;
  const status = !validation.valid
    ? 'Invalid Format'
    : belowThreshold || testCase.result === 'low_confidence'
      ? 'Low Confidence'
      : 'Recognized';

  return {
    id: `ALPR-SIM-${Date.now().toString(36).toUpperCase()}`,
    plate: validation.valid ? validation.normalized : normalizePlate(testCase.plate),
    rawText: testCase.rawText || testCase.plate,
    confidence: testCase.confidence,
    valid: validation.valid,
    validationCode: validation.code,
    validationError: validation.error,
    result: !validation.valid ? 'invalid_format' : belowThreshold ? 'low_confidence' : 'valid',
    status,
    timestamp: new Date().toISOString(),
    cameraId,
    cameraName: cameraId === 'CAM-EXIT-01' ? 'Gate Keluar A' : cameraId === 'CAM-ENTRY-02' ? 'Gate Masuk B' : 'Gate Masuk A',
    direction: cameraId === 'CAM-EXIT-01' ? 'exit' : 'entry',
    processingMs: yoloMs + ocrMs,
    yoloMs,
    ocrMs,
    mode: 'simulation',
    engine: 'YOLOv8n + EasyOCR (simulated result)',
    imageSeed: Math.floor(Math.random() * 90) + 1,
    note: !validation.valid
      ? validation.error
      : belowThreshold
        ? `Confidence is below the configured ${threshold}% threshold.`
        : 'Simulated pipeline completed successfully.',
  };
}

export const api = {
  isMock: USE_MOCK,
  alpr: {
    capture: async (payload) => (USE_MOCK ? simulateAlprCapture(payload) : request('/alpr/capture', { method: 'POST', body: JSON.stringify(payload) })),
    logs: async () => (USE_MOCK ? [] : request('/alpr/logs')),
    verify: async (id, payload) => (USE_MOCK ? { id, ...payload } : request(`/alpr/logs/${id}/verify`, { method: 'PATCH', body: JSON.stringify(payload) })),
  },
  health: async () => (USE_MOCK ? { status: 'ok', mode: 'simulation' } : request('/monitoring/status')),
  vehicles: {
    list: async () => (USE_MOCK ? [] : request('/vehicles')),
    create: async (payload) => (USE_MOCK ? payload : request('/vehicles', { method: 'POST', body: JSON.stringify(payload) })),
  },
};
