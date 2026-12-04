import express from 'express';
import { query, withTransaction } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';
import { requireRole } from '../middleware/auth.js';
import { validatePlate } from '../utils/plate.js';
import { logSystem } from '../utils/logger.js';

const router = express.Router();
const SLOT_STATUSES = ['available', 'occupied', 'reserved', 'maintenance'];

const slotQuery = `
  SELECT ps.id, ps.zone, ps.floor, ps.status, ps.reserved_for AS reservedFor,
         ps.reservation_id AS reservationId, ps.note, ps.updated_at AS lastSync,
         s.id AS sensorId, s.status AS sensorStatus, s.last_heartbeat_at AS sensorHeartbeat,
         t.id AS transactionId, t.plate, t.vehicle_type AS vehicleType, t.entry_time AS entryTime
    FROM parking_slots ps
    LEFT JOIN iot_sensors s ON s.slot_id = ps.id
    LEFT JOIN parking_transactions t ON t.slot_id = ps.id AND t.status = 'Active'
`;

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const rows = await query(`${slotQuery} ORDER BY ps.id`);
    res.json({
      data: rows.map((row) => ({
        ...row,
        sensorOnline: row.sensorStatus === 'online',
      })),
    });
  }),
);

router.get(
  '/summary',
  asyncHandler(async (_req, res) => {
    const rows = await query(
      `SELECT status, COUNT(*) AS count FROM parking_slots GROUP BY status`,
    );
    const summary = { total: 0, available: 0, occupied: 0, reserved: 0, maintenance: 0 };
    rows.forEach((row) => {
      summary[row.status] = Number(row.count);
      summary.total += Number(row.count);
    });
    res.json({ data: summary });
  }),
);

router.patch(
  '/:id/status',
  requireRole('super_admin', 'operator'),
  asyncHandler(async (req, res) => {
    const status = String(req.body?.status || '').toLowerCase();
    if (!SLOT_STATUSES.includes(status)) throw new HttpError(400, 'Invalid slot status.', 'VALIDATION_ERROR');

    await withTransaction(async (connection) => {
      const [slots] = await connection.query('SELECT * FROM parking_slots WHERE id = ? FOR UPDATE', [req.params.id]);
      const slot = slots[0];
      if (!slot) throw new HttpError(404, 'Parking slot not found.', 'NOT_FOUND');

      if (slot.status === 'occupied' && status !== 'occupied') {
        throw new HttpError(409, 'Occupied slots must be released through the exit workflow.', 'SLOT_OCCUPIED');
      }

      let reservedFor = null;
      let reservationId = null;
      if (status === 'reserved') {
        const validation = validatePlate(req.body?.reservedFor);
        if (!validation.valid) throw new HttpError(400, validation.error, validation.code);
        reservedFor = validation.normalized;
        reservationId = req.body?.reservationId || null;
      }

      await connection.query(
        `UPDATE parking_slots
            SET status = ?, reserved_for = ?, reservation_id = ?, note = ?, updated_at = NOW()
          WHERE id = ?`,
        [status, reservedFor, reservationId, req.body?.note || '', req.params.id],
      );
      await logSystem(status === 'maintenance' ? 'warning' : 'info', 'Slot', `Slot ${req.params.id} set to ${status}.`);
    });

    res.json({ ok: true });
  }),
);

export default router;
