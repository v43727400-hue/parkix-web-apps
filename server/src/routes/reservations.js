import express from 'express';
import { query, withTransaction } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';
import { requireRole } from '../middleware/auth.js';
import { validatePlate } from '../utils/plate.js';
import { makeId, logSystem } from '../utils/logger.js';

const router = express.Router();

const reservationSelect = `
  SELECT r.id, r.plate, r.owner_name AS owner, r.vehicle_id AS vehicleId,
         r.slot_id AS slotId, DATE_FORMAT(r.reservation_date, '%Y-%m-%d') AS date,
         TIME_FORMAT(r.reservation_time, '%H:%i') AS time, r.status, r.source,
         r.note, r.created_at AS createdAt, r.updated_at AS updatedAt
    FROM parking_reservations r
`;

const TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled', 'Expired'],
  Confirmed: ['Completed', 'Cancelled', 'Expired'],
  Completed: [],
  Cancelled: [],
  Expired: [],
};

function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', status = '', date = '' } = req.query;
    const conditions = [];
    const params = [];
    if (search) {
      conditions.push('(r.plate LIKE ? OR r.owner_name LIKE ? OR r.slot_id LIKE ? OR r.id LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    if (status) {
      conditions.push('r.status = ?');
      params.push(status);
    }
    if (date) {
      conditions.push('r.reservation_date = ?');
      params.push(date);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await query(`${reservationSelect} ${where} ORDER BY r.reservation_date DESC, r.reservation_time DESC LIMIT 500`, params);
    res.json({ data: rows });
  }),
);

router.post(
  '/',
  requireRole('super_admin', 'operator'),
  asyncHandler(async (req, res) => {
    const { owner = '', slotId, date = todayString(), time = '09:00', status = 'Pending', source = 'Web Dashboard', note = '' } = req.body || {};
    const validation = validatePlate(req.body?.plate);
    if (!validation.valid) throw new HttpError(400, validation.error, validation.code);
    if (!owner?.trim()) throw new HttpError(400, 'Reservation owner is required.', 'VALIDATION_ERROR');
    if (!slotId) throw new HttpError(400, 'Parking slot is required.', 'VALIDATION_ERROR');
    if (!['Pending', 'Confirmed'].includes(status)) throw new HttpError(400, 'Initial reservation status must be Pending or Confirmed.', 'VALIDATION_ERROR');

    const id = makeId('RSV');

    await withTransaction(async (connection) => {
      const [slots] = await connection.query('SELECT * FROM parking_slots WHERE id = ? FOR UPDATE', [slotId]);
      const slot = slots[0];
      if (!slot) throw new HttpError(404, 'Parking slot not found.', 'NOT_FOUND');
      if (!['available', 'reserved'].includes(slot.status)) {
        throw new HttpError(409, `Slot ${slotId} is currently ${slot.status}.`, 'SLOT_UNAVAILABLE');
      }
      if (slot.reserved_for && slot.reserved_for !== validation.normalized) {
        throw new HttpError(409, `Slot ${slotId} is already reserved for ${slot.reserved_for}.`, 'SLOT_RESERVED');
      }

      const [vehicles] = await connection.query('SELECT id FROM vehicles WHERE plate = ? LIMIT 1', [validation.normalized]);
      await connection.query(
        `INSERT INTO parking_reservations
           (id, plate, owner_name, vehicle_id, slot_id, reservation_date, reservation_time, status, source, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, validation.normalized, owner.trim(), vehicles[0]?.id || null, slotId, date, time, status, source, note],
      );

      if (date === todayString() && slot.status === 'available') {
        await connection.query(
          `UPDATE parking_slots SET status = 'reserved', reserved_for = ?, reservation_id = ?, updated_at = NOW() WHERE id = ?`,
          [validation.normalized, id, slotId],
        );
      }
      await logSystem('info', 'Reservation', `Reservation ${id} created for ${validation.normalized}, slot ${slotId}.`);
    });

    const rows = await query(`${reservationSelect} WHERE r.id = ?`, [id]);
    res.status(201).json({ data: rows[0] });
  }),
);

router.patch(
  '/:id',
  requireRole('super_admin', 'operator'),
  asyncHandler(async (req, res) => {
    const nextStatus = String(req.body?.status || '');
    const rows = await query('SELECT * FROM parking_reservations WHERE id = ? LIMIT 1', [req.params.id]);
    const reservation = rows[0];
    if (!reservation) throw new HttpError(404, 'Reservation not found.', 'NOT_FOUND');

    const allowed = TRANSITIONS[reservation.status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new HttpError(409, `Reservation cannot move from ${reservation.status} to ${nextStatus}.`, 'INVALID_TRANSITION');
    }

    await withTransaction(async (connection) => {
      const [slots] = await connection.query('SELECT * FROM parking_slots WHERE id = ? FOR UPDATE', [reservation.slot_id]);
      const slot = slots[0];
      if (nextStatus === 'Confirmed') {
        if (!slot || slot.status === 'occupied') {
          throw new HttpError(409, `Slot ${reservation.slot_id} is occupied and cannot be reserved.`, 'SLOT_OCCUPIED');
        }
        await connection.query(
          `UPDATE parking_slots SET status = 'reserved', reserved_for = ?, reservation_id = ?, updated_at = NOW() WHERE id = ?`,
          [reservation.plate, reservation.id, reservation.slot_id],
        );
      }
      if (['Completed', 'Cancelled', 'Expired'].includes(nextStatus) && slot?.reservation_id === reservation.id) {
        await connection.query(
          `UPDATE parking_slots SET status = 'available', reserved_for = NULL, reservation_id = NULL, updated_at = NOW() WHERE id = ?`,
          [reservation.slot_id],
        );
      }
      await connection.query(
        'UPDATE parking_reservations SET status = ?, note = COALESCE(?, note), updated_at = NOW() WHERE id = ?',
        [nextStatus, req.body?.note?.trim() || null, reservation.id],
      );
      await logSystem(
        nextStatus === 'Cancelled' || nextStatus === 'Expired' ? 'warning' : 'info',
        'Reservation',
        `Reservation ${reservation.id} marked ${nextStatus}.`,
      );
    });

    const updated = await query(`${reservationSelect} WHERE r.id = ?`, [req.params.id]);
    res.json({ data: updated[0] });
  }),
);

export default router;
