import express from 'express';
import os from 'node:os';
import { config } from '../config.js';
import { query, pingDatabase } from '../db.js';
import { asyncHandler } from '../middleware/errors.js';

const router = express.Router();

function cpuPercent() {
  const load = os.loadavg()[0];
  if (load > 0) return Math.min(100, Math.round((load / os.cpus().length) * 100));
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  cpus.forEach((cpu) => {
    const times = cpu.times;
    idle += times.idle;
    total += times.user + times.nice + times.sys + times.idle + times.irq;
  });
  if (!total) return 0;
  return Math.round((1 - idle / total) * 100);
}

async function checkAiHealth() {
  if (config.alprMode === 'simulation') {
    return {
      status: 'simulation',
      yolo: { name: 'YOLOv8n', status: 'Simulated' },
      ocr: { name: 'EasyOCR', status: 'Simulated' },
      note: 'No model inference is requested while ALPR_MODE=simulation.',
    };
  }
  try {
    const response = await fetch(`${config.aiServiceUrl}/health`, {
      signal: AbortSignal.timeout(2000),
      headers: config.aiInternalToken ? { 'x-internal-token': config.aiInternalToken } : {},
    });
    if (!response.ok) throw new Error('unhealthy');
    return await response.json();
  } catch {
    return {
      status: 'offline',
      yolo: { name: 'YOLOv8n', status: 'Unreachable' },
      ocr: { name: 'EasyOCR', status: 'Unreachable' },
      note: `Could not reach ${config.aiServiceUrl}.`,
    };
  }
}

router.get(
  '/status',
  asyncHandler(async (_req, res) => {
    const [cameras, logs, sensorCounts, latestUpdate, dbTest, ai] = await Promise.all([
      query('SELECT id, name, location, connection_type AS type, status, resolution, fps, ip_address AS ip, last_frame_at AS lastFrameAt FROM camera_devices ORDER BY id'),
      query('SELECT id, level, source, message, created_at AS time FROM system_logs ORDER BY created_at DESC LIMIT 30'),
      query("SELECT COUNT(*) AS total, SUM(status = 'online') AS online FROM iot_sensors"),
      query('SELECT MAX(event_time) AS latest FROM (SELECT MAX(entry_time) AS event_time FROM parking_transactions UNION ALL SELECT MAX(exit_time) FROM parking_transactions) e'),
      pingDatabase().catch((error) => ({ ok: false, latencyMs: null, error: error.message })),
      checkAiHealth(),
    ]);

    const memoryTotal = os.totalmem();
    const memoryFree = os.freemem();
    const ramUsedPercent = Math.round(((memoryTotal - memoryFree) / memoryTotal) * 100);
    const camerasOnline = cameras.filter((camera) => camera.status === 'online').length;
    const sensorsOnline = Number(sensorCounts[0]?.online || 0);
    const sensorsTotal = Number(sensorCounts[0]?.total || 0);

    res.json({
      mode: config.alprMode,
      telemetrySource: 'Laptop host metrics are live; camera/sensor/AI state comes from configured hardware services.',
      generatedAt: new Date().toISOString(),
      laptop: {
        hostname: os.hostname(),
        os: `${os.type()} ${os.release()}`,
        platform: os.platform(),
        arch: os.arch(),
        cpuModel: os.cpus()[0]?.model || 'Unknown CPU',
        cores: os.cpus().length,
        cpuPercent: cpuPercent(),
        ramUsedPercent,
        ramUsedGb: Number(((memoryTotal - memoryFree) / 1024 ** 3).toFixed(1)),
        ramTotalGb: Number((memoryTotal / 1024 ** 3).toFixed(1)),
        uptimeSeconds: Math.round(os.uptime()),
        localServer: { status: 'online', port: config.port },
        processingMode: config.alprMode,
      },
      ai,
      cameras: cameras.map((camera) => ({
        ...camera,
        online: camera.status === 'online',
      })),
      sensors: {
        total: sensorsTotal,
        online: sensorsOnline,
        offline: sensorsTotal - sensorsOnline,
      },
      database: {
        engine: 'MySQL',
        status: dbTest.ok ? 'Connected' : 'Error',
        latencyMs: dbTest.latencyMs,
        latestDataUpdate: latestUpdate[0]?.latest || null,
        error: dbTest.ok ? undefined : dbTest.error,
      },
      logs,
    });
  }),
);

router.get(
  '/logs',
  asyncHandler(async (req, res) => {
    const level = String(req.query.level || '').toLowerCase();
    const rows = await query(
      `SELECT id, level, source, message, created_at AS time
         FROM system_logs
        ${['info', 'warning', 'error'].includes(level) ? 'WHERE level = ?' : ''}
        ORDER BY created_at DESC LIMIT 100`,
      level ? [level] : [],
    );
    res.json({ data: rows });
  }),
);

export default router;
