import express from 'express';
import { config } from '../config.js';
import { query } from '../db.js';
import { asyncHandler } from '../middleware/errors.js';

const router = express.Router();

router.get(
  '/summary',
  asyncHandler(async (_req, res) => {
    const [slotRows, todayRow, activeRow, revenueRow, recent, latestAlpr, reservationRows, cameraRows] = await Promise.all([
      query('SELECT status, COUNT(*) AS count FROM parking_slots GROUP BY status'),
      query(
        'SELECT COUNT(DISTINCT plate) AS vehicles FROM parking_transactions WHERE DATE(entry_time) = CURDATE()',
      ),
      query("SELECT COUNT(*) AS active FROM parking_transactions WHERE status = 'Active'"),
      query(
        "SELECT COALESCE(SUM(fee), 0) AS revenue FROM parking_transactions WHERE status = 'Completed' AND DATE(exit_time) = CURDATE()",
      ),
      query(
        `SELECT id, plate, vehicle_type AS vehicleType, slot_id AS slotId,
                entry_time AS entryTime, exit_time AS exitTime,
                duration_minutes AS durationMinutes, status
           FROM parking_transactions
          ORDER BY entry_time DESC
          LIMIT 8`,
      ),
      query(
        `SELECT id, plate, confidence, status, camera_id AS cameraId, created_at AS timestamp, mode
           FROM alpr_recognition_logs ORDER BY created_at DESC LIMIT 1`,
      ),
      query(
        "SELECT status, COUNT(*) AS count FROM parking_reservations WHERE reservation_date >= CURDATE() GROUP BY status",
      ),
      query('SELECT status, COUNT(*) AS count FROM camera_devices GROUP BY status'),
    ]);

    const slots = { total: 0, available: 0, occupied: 0, reserved: 0, maintenance: 0 };
    slotRows.forEach((row) => {
      slots[row.status] = Number(row.count);
      slots.total += Number(row.count);
    });
    const reservations = {};
    reservationRows.forEach((row) => {
      reservations[row.status] = Number(row.count);
    });

    res.json({
      mode: config.alprMode,
      data: {
        slots,
        vehiclesToday: Number(todayRow[0].vehicles),
        activeSessions: Number(activeRow[0].active),
        revenueToday: Number(revenueRow[0].revenue),
        recent,
        latestAlpr: latestAlpr[0] || null,
        reservations,
        cameras: cameraRows,
      },
    });
  }),
);

export default router;
