import express from 'express';
import { config } from '../config.js';
import { query } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';

const router = express.Router();
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 29);
  const fmt = (date) => date.toISOString().slice(0, 10);
  return { from: fmt(from), to: fmt(to) };
}

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const fallback = defaultRange();
    const from = ISO_DATE.test(String(req.query.from || '')) ? req.query.from : fallback.from;
    const to = ISO_DATE.test(String(req.query.to || '')) ? req.query.to : fallback.to;
    if (from > to) throw new HttpError(400, 'Start date must be before end date.', 'INVALID_RANGE');

    const params = [`${from} 00:00:00`, `${to} 23:59:59`];
    const [incomingRows, exitRows, dailyRows, hourRows, topRows, utilizationRows, slotRows] = await Promise.all([
      query(
        'SELECT COUNT(*) AS total, COUNT(DISTINCT plate) AS uniqueVehicles FROM parking_transactions WHERE entry_time BETWEEN ? AND ?',
        params,
      ),
      query(
        `SELECT COUNT(*) AS total, COALESCE(SUM(fee), 0) AS revenue, ROUND(AVG(duration_minutes)) AS avgDuration
           FROM parking_transactions
          WHERE status = 'Completed' AND exit_time BETWEEN ? AND ?`,
        params,
      ),
      query(
        `SELECT DATE(entry_time) AS date, COUNT(*) AS incoming
           FROM parking_transactions
          WHERE entry_time BETWEEN ? AND ?
          GROUP BY DATE(entry_time)
          ORDER BY date`,
        params,
      ),
      query(
        `SELECT HOUR(entry_time) AS hour, COUNT(*) AS entries
           FROM parking_transactions
          WHERE entry_time BETWEEN ? AND ?
          GROUP BY HOUR(entry_time)
          ORDER BY hour`,
        params,
      ),
      query(
        `SELECT t.plate, COUNT(*) AS count, MAX(t.vehicle_type) AS vehicleType,
                COALESCE(v.owner_name, 'Walk-in Visitor') AS owner
           FROM parking_transactions t
           LEFT JOIN vehicles v ON v.id = t.vehicle_id
          WHERE t.entry_time BETWEEN ? AND ?
          GROUP BY t.plate
          ORDER BY count DESC, t.plate
          LIMIT 10`,
        params,
      ),
      query(
        'SELECT COUNT(DISTINCT slot_id) AS usedSlots FROM parking_transactions WHERE entry_time BETWEEN ? AND ?',
        params,
      ),
      query('SELECT status, COUNT(*) AS count FROM parking_slots GROUP BY status'),
    ]);

    const liveSlots = { total: 0, available: 0, occupied: 0, reserved: 0, maintenance: 0 };
    slotRows.forEach((row) => {
      liveSlots[row.status] = Number(row.count);
      liveSlots.total += Number(row.count);
    });

    const exitTotals = exitRows[0];
    res.json({
      mode: config.alprMode,
      data: {
        range: { from, to },
        totals: {
          incoming: Number(incomingRows[0].total),
          outgoing: Number(exitTotals.total),
          uniqueVehicles: Number(incomingRows[0].uniqueVehicles),
          revenue: Number(exitTotals.revenue),
          avgDurationMinutes: Number(exitTotals.avgDuration || 0),
        },
        dailyActivity: dailyRows,
        peakHours: hourRows,
        topVehicles: topRows,
        utilization: {
          usedSlots: Number(utilizationRows[0].usedSlots),
          totalSlots: liveSlots.total,
          percent: liveSlots.total
            ? Math.round((Number(utilizationRows[0].usedSlots) / liveSlots.total) * 100)
            : 0,
        },
        liveSlots,
      },
    });
  }),
);

export default router;
