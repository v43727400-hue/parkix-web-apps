import express from 'express';
import crypto from 'node:crypto';
import multer from 'multer';
import { config } from '../config.js';
import { query } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';
import { requireRole } from '../middleware/auth.js';
import { normalizePlate, validatePlate } from '../utils/plate.js';
import { makeId, logSystem } from '../utils/logger.js';

const router = express.Router();
const CONFIDENCE_THRESHOLD = 85;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return callback(new HttpError(400, 'Only JPEG, PNG or WebP images are accepted.', 'INVALID_IMAGE_TYPE'));
    }
    return callback(null, true);
  },
});

/**
 * Test scenarios for simulation mode only. These values are NOT model output.
 * Real inference is performed by the local Python service in ai-service/.
 */
const SIMULATION_CASES = [
  { plate: 'BP 7788 GH', rawText: 'BP7788GH', confidence: 97.8, valid: true },
  { plate: 'BK 7 QM', rawText: 'BK7QM', confidence: 96.2, valid: true },
  { plate: 'AA 52 KR', rawText: 'AA52KR', confidence: 95.1, valid: true },
  { plate: 'AD 836 LN', rawText: 'AD836LN', confidence: 95.9, valid: true },
  { plate: 'BE 9184 TP', rawText: 'BE9184TP', confidence: 93.7, valid: true },
  { plate: 'BP 7712 RS', rawText: 'BP 7712 R5', confidence: 78.4, valid: true },
  { plate: 'BK 12A4 XZ', rawText: 'BK 12A4 XZ', confidence: 68.9, valid: false },
  { plate: 'B 9921 ZZ', rawText: 'B 9921 ZZ', confidence: 84.3, valid: false },
];

function evaluate(plate, confidence) {
  const validation = validatePlate(plate);
  if (!validation.valid) {
    return { result: 'invalid_format', status: 'Invalid Format', validation };
  }
  if (Number(confidence) < CONFIDENCE_THRESHOLD) {
    return { result: 'low_confidence', status: 'Low Confidence', validation };
  }
  return { result: 'valid', status: 'Recognized', validation };
}

async function simulate() {
  await new Promise((resolve) => setTimeout(resolve, 650));
  const testCase = SIMULATION_CASES[crypto.randomInt(0, SIMULATION_CASES.length)];
  const validation = validatePlate(testCase.plate);
  const yoloMs = crypto.randomInt(74, 132);
  const ocrMs = crypto.randomInt(96, 182);
  return {
    plate: validation.valid ? validation.normalized : normalizePlate(testCase.plate),
    rawText: testCase.rawText,
    confidence: testCase.confidence,
    yoloMs,
    ocrMs,
    processingMs: yoloMs + ocrMs,
    mode: 'simulation',
    engine: 'YOLOv8n + EasyOCR (simulated output)',
    validation,
  };
}

async function detectWithLocalAI(buffer, mimetype) {
  if (!buffer) throw new HttpError(400, 'An image is required in real ALPR mode.', 'IMAGE_REQUIRED');
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimetype }), 'capture.jpg');
  const headers = config.aiInternalToken ? { 'x-internal-token': config.aiInternalToken } : {};

  let response;
  try {
    response = await fetch(`${config.aiServiceUrl}/recognize`, {
      method: 'POST',
      body: form,
      headers,
      signal: AbortSignal.timeout(config.aiTimeoutMs),
    });
  } catch {
    throw new HttpError(502, 'Local AI service is unreachable. Check the Python service on the laptop.', 'AI_UNAVAILABLE');
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new HttpError(502, payload.detail || 'Local AI service could not process the image.', 'AI_ERROR');
  }
  const ai = await response.json();
  const validation = validatePlate(ai.plate || '');
  return {
    plate: validation.valid ? validation.normalized : normalizePlate(ai.plate || ''),
    rawText: ai.raw_text || ai.rawText || '',
    confidence: Number(ai.confidence || 0),
    yoloMs: Number(ai.yolo_ms || 0),
    ocrMs: Number(ai.ocr_ms || 0),
    processingMs: Number(ai.processing_ms || 0),
    mode: 'hardware',
    engine: 'YOLOv8n + EasyOCR (local laptop inference)',
    validation,
  };
}

router.get(
  '/logs',
  asyncHandler(async (req, res) => {
    const { search = '', status = '', limit = 100 } = req.query;
    const conditions = [];
    const params = [];
    if (search) {
      conditions.push('(plate LIKE ? OR id LIKE ? OR raw_text LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
    const rows = await query(
      `SELECT id, plate, raw_text AS rawText, confidence, result, status,
              camera_id AS cameraId, direction, processing_ms AS processingMs,
              yolo_ms AS yoloMs, ocr_ms AS ocrMs, mode, note,
              verified_by AS verifiedBy, verified_at AS verifiedAt, created_at AS timestamp
         FROM alpr_recognition_logs ${where}
        ORDER BY created_at DESC
        LIMIT ${safeLimit}`,
      params,
    );
    res.json({ data: rows, mode: config.alprMode });
  }),
);

router.post(
  '/capture',
  upload.single('image'),
  asyncHandler(async (req, res) => {
    const direction = req.body?.direction === 'exit' ? 'exit' : 'entry';
    const requestedCameraId = req.body?.cameraId || 'CAM-ENTRY-01';
    const cameras = await query('SELECT id, name FROM camera_devices WHERE id = ? LIMIT 1', [requestedCameraId]);
    const cameraId = cameras[0]?.id || null;

    const result = config.alprMode === 'real'
      ? await detectWithLocalAI(req.file?.buffer, req.file?.mimetype)
      : await simulate();

    const evaluation = evaluate(result.plate, result.confidence);
    const id = makeId('ALPR', 6);

    await query(
      `INSERT INTO alpr_recognition_logs
         (id, plate, raw_text, confidence, result, status, camera_id, direction,
          processing_ms, yolo_ms, ocr_ms, mode, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        result.plate,
        result.rawText,
        result.confidence,
        evaluation.result,
        evaluation.status,
        cameraId,
        direction,
        Math.round(result.processingMs),
        Math.round(result.yoloMs),
        Math.round(result.ocrMs),
        result.mode,
        result.mode === 'simulation'
          ? 'Simulation mode — no YOLOv8n/EasyOCR inference executed.'
          : evaluation.validation.error || 'Local laptop inference.',
      ],
    );

    if (evaluation.result === 'invalid_format') {
      await logSystem('warning', 'ALPR', `Invalid plate captured at ${cameraId || 'unknown camera'}: ${result.plate}.`);
    }

    res.status(201).json({
      data: {
        id,
        plate: result.plate,
        rawText: result.rawText,
        confidence: result.confidence,
        result: evaluation.result,
        status: evaluation.status,
        cameraId,
        cameraName: cameras[0]?.name || 'Entrance camera',
        direction,
        processingMs: Math.round(result.processingMs),
        yoloMs: Math.round(result.yoloMs),
        ocrMs: Math.round(result.ocrMs),
        mode: result.mode,
        engine: result.engine,
        timestamp: new Date().toISOString(),
        validation: {
          valid: evaluation.validation.valid,
          normalized: evaluation.validation.normalized,
          error: evaluation.validation.error,
          regex: '^[A-Z]{2}\\s?\\d{1,4}\\s?[A-Z]{2}$',
        },
        note: 'Recognition logs never create parking transactions automatically.',
      },
      simulation: result.mode === 'simulation',
    });
  }),
);

router.patch(
  '/logs/:id/verify',
  requireRole('super_admin', 'operator'),
  asyncHandler(async (req, res) => {
    const status = req.body?.status === 'Rejected' ? 'Rejected' : 'Verified';
    const rows = await query('SELECT * FROM alpr_recognition_logs WHERE id = ? LIMIT 1', [req.params.id]);
    if (!rows[0]) throw new HttpError(404, 'Recognition log not found.', 'NOT_FOUND');

    let plate = rows[0].plate;
    if (status === 'Verified') {
      const validation = validatePlate(req.body?.plate || rows[0].plate);
      if (!validation.valid) throw new HttpError(400, validation.error, validation.code);
      plate = validation.normalized;
    }

    await query(
      `UPDATE alpr_recognition_logs
          SET plate = ?, status = ?, result = ?, note = ?, verified_by = ?, verified_at = NOW()
        WHERE id = ?`,
      [
        plate,
        status,
        status === 'Verified' ? 'valid' : 'rejected',
        req.body?.note || '',
        req.user.name || req.user.email,
        req.params.id,
      ],
    );
    await logSystem(
      status === 'Rejected' ? 'warning' : 'info',
      'ALPR',
      `${req.params.id} ${status.toLowerCase()} as ${plate} by ${req.user.name}. No transaction was created.`,
    );

    res.json({
      ok: true,
      data: { id: req.params.id, plate, status },
      note: 'Verification updates the recognition log only. Use /transactions/entry to create a parking session.',
    });
  }),
);

export default router;
