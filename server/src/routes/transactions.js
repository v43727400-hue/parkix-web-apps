import express from 'express';
import { config } from '../config.js';
import { query, withTransaction } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';
import { requireRole } from '../middleware/auth.js';
import { validatePlate } from '../utils/plate.js';
import { calculateParkingFee, parkingDurationMinutes } from '../utils/fees.js';
import { makeId, logSystem, transactionId } from '../utils/logger.js';

const router = express.Router();

const transactionSelect = `
  SELECT t.id, t.plate, t.vehicle_id AS vehicleId, t.vehicle_type AS vehicleType,
         COALESCE(v.owner_name, 'Walk-in Visitor') AS owner,
         t.entry_time AS entryTime, t.exit_time AS exitTime,
         t.duration_minutes AS durationMinutes, t.slot_id AS slotId,
         t.status, t.fee, t.payment_method AS paymentMethod,
         t.payment_status AS paymentStatus, t.method, t.gate, t.notes AS note,
         COALESCE(u.name, t.operator_name, 'Automated') AS operator
    FROM parking_transactions t
    LEFT JOIN vehicles v ON v.id = t.vehicle_id
    LEFT JOIN users u ON u.id = t.operator_id
`;

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', status = '', from = '', to = '', limit = 50, offset = 0 } = req.query;
    const conditions = [];
    const params = [];
    if (search) {
      conditions.push('(t.plate LIKE ? OR t.id LIKE ? OR t.slot_id LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (status) {
      conditions.push('t.status = ?');
      params.push(status);
    }
    if (from) {
      conditions.push('t.entry_time >= ?');
      params.push(`${from} 00:00:00`);
    }
    if (to) {
      conditions.push('t.entry_time <= ?');
      params.push(`${to} 23:59:59`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));
    const safeOffset = Math.max(0, Number(offset) || 0);

    const rows = await query(
      `${transactionSelect} ${where} ORDER BY t.entry_time DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params,
    );
    const countRows = await query(
      `SELECT COUNT(*) AS total FROM parking_transactions t ${where}`,
      params,
    );
    res.json({ data: rows, pagination: { total: Number(countRows[0].total), limit: safeLimit, offset: safeOffset } });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const rows = await query(`${transactionSelect} WHERE t.id = ? LIMIT 1`, [req.params.id]);
    if (!rows[0]) throw new HttpError(404, 'Transaction not found.', 'NOT_FOUND');
    res.json({ data: rows[0] });
  }),
);

router.post(
  '/entry',
  requireRole('super_admin', 'operator'),
  asyncHandler(async (req, res) => {
    const { slotId = null, owner = '', type = 'Car', method = 'Manual', gate = 'Gate Masuk A', note = '' } = req.body || {};
    const validation = validatePlate(req.body?.plate);
    if (!validation.valid) throw new HttpError(400, validation.error, validation.code);

    const transaction = await withTransaction(async (connection) => {
      const [active] = await connection.query(
        "SELECT id, slot_id FROM parking_transactions WHERE plate = ? AND status = 'Active' LIMIT 1 FOR UPDATE",
        [validation.normalized],
      );
      if (active.length) {
        throw new HttpError(409, `Vehicle already parked at slot ${active[0].slot_id}.`, 'ALREADY_PARKED');
      }

      let slotRows;
      if (slotId) {
        [slotRows] = await connection.query(
          "SELECT * FROM parking_slots WHERE id = ? AND status = 'available' LIMIT 1 FOR UPDATE",
          [slotId],
        );
      } else {
        [slotRows] = await connection.query(
          "SELECT * FROM parking_slots WHERE status = 'available' ORDER BY id LIMIT 1 FOR UPDATE",
        );
      }
      const slot = slotRows[0];
      if (!slot) throw new HttpError(409, 'No suitable parking slot is available.', 'NO_AVAILABLE_SLOT');

      const [vehicles] = await connection.query('SELECT * FROM vehicles WHERE plate = ? LIMIT 1', [validation.normalized]);
      let vehicle = vehicles[0];
      if (!vehicle) {
        if (!String(owner).trim()) {
          throw new HttpError(
            409,
            'Vehicle is not in the registry. Provide an owner to create a walk-in record.',
            'VEHICLE_NOT_REGISTERED',
          );
        }
        const vehicleId = makeId('VH');
        await connection.query(
          `INSERT INTO vehicles (id, plate, owner_name, type, status)
           VALUES (?, ?, ?, ?, 'Active')`,
          [vehicleId, validation.normalized, owner.trim(), type || 'Car'],
        );
        vehicle = { id: vehicleId, type: type || 'Car' };
      }
      if (vehicle.status === 'Inactive') {
        throw new HttpError(403, 'Vehicle is marked inactive in the registry.', 'VEHICLE_INACTIVE');
      }

      const id = transactionId();
      await connection.query(
        `INSERT INTO parking_transactions
           (id, plate, vehicle_id, vehicle_type, slot_id, entry_time, status, method, gate, notes, operator_id, operator_name)
         VALUES (?, ?, ?, ?, ?, NOW(), 'Active', ?, ?, ?, ?, ?)`,
        [id, validation.normalized, vehicle.id, vehicle.type || type || 'Car', slot.id, method === 'ALPR' ? 'ALPR' : 'Manual', gate, note, req.user.sub, req.user.name],
      );
      await connection.query(
        "UPDATE parking_slots SET status = 'occupied', reserved_for = NULL, reservation_id = NULL, updated_at = NOW() WHERE id = ?",
        [slot.id],
      );
      await logSystem('info', 'Entry', `${validation.normalized} entered at ${gate}, slot ${slot.id}.`);
      return { id, slotId: slot.id };
    });

    // The slot sensor should confirm physical occupancy; in simulation mode we mark it immediately.
    await query('UPDATE iot_sensors SET last_occupancy = 1, last_heartbeat_at = NOW() WHERE slot_id = ?', [transaction.slotId]);
    const rows = await query(`${transactionSelect} WHERE t.id = ?`, [transaction.id]);
    res.status(201).json({ data: rows[0] });
  }),
);

router.post(
  '/:id/exit',
  requireRole('super_admin', 'operator'),
  asyncHandler(async (req, res) => {
    const { paymentMethod = 'QRIS', manualReason = '' } = req.body || {};
    const sensorConfirmed = Boolean(req.body?.sensorConfirmed) || config.simulateSensors;
    if (!sensorConfirmed) {
      throw new HttpError(409, 'Waiting for the IR slot sensor to confirm the bay is empty.', 'SENSOR_NOT_CONFIRMED');
    }
    const allowedPayments = ['QRIS', 'Cash', 'E-Wallet'];
    const method = allowedPayments.includes(paymentMethod) ? paymentMethod : 'QRIS';

    const transactionIdValue = await withTransaction(async (connection) => {
      const [rows] = await connection.query(
        "SELECT * FROM parking_transactions WHERE id = ? AND status = 'Active' LIMIT 1 FOR UPDATE",
        [req.params.id],
      );
      const trx = rows[0];
      if (!trx) throw new HttpError(404, 'Active transaction not found.', 'NOT_FOUND');

      const duration = parkingDurationMinutes(trx.entry_time, new Date());
      const fee = calculateParkingFee(duration);
      const note = manualReason
        ? `${trx.notes ? `${trx.notes} · ` : ''}Manual exit: ${String(manualReason).slice(0, 240)}`
        : trx.notes;

      await connection.query(
        `UPDATE parking_transactions
            SET exit_time = NOW(), duration_minutes = ?, fee = ?, status = 'Completed',
                payment_method = ?, payment_status = 'Paid', notes = ?
          WHERE id = ?`,
        [duration, fee, method, note, req.params.id],
      );
      await connection.query(
        `UPDATE parking_slots
            SET status = 'available', reserved_for = NULL, reservation_id = NULL, updated_at = NOW()
          WHERE id = ?`,
        [trx.slot_id],
      );
      await connection.query(
        'UPDATE iot_sensors SET last_occupancy = 0, last_heartbeat_at = NOW() WHERE slot_id = ?',
        [trx.slot_id],
      );
      await logSystem(
        manualReason ? 'warning' : 'info',
        'Exit',
        `${trx.plate} exited slot ${trx.slot_id}. Duration ${duration} min · fee Rp ${fee.toLocaleString('id-ID')}.`,
      );
      return trx.id;
    });

    const updated = await query(`${transactionSelect} WHERE t.id = ?`, [transactionIdValue]);
    res.json({ data: updated[0], slotReleased: true });
  }),
);

export default router;
