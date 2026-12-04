import express from 'express';
import { query } from '../db.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';
import { requireRole } from '../middleware/auth.js';
import { validatePlate } from '../utils/plate.js';
import { makeId, logSystem } from '../utils/logger.js';

const router = express.Router();

const mapVehicle = (row) => ({
  id: row.id,
  plate: row.plate,
  type: row.type,
  owner: row.owner,
  brand: row.brand,
  model: row.model,
  color: row.color,
  status: row.status,
  registeredAt: row.registeredAt,
  phone: row.phone,
  email: row.email,
  lastLoginAt: row.lastLoginAt,
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', type = '', status = '' } = req.query;
    const conditions = [];
    const params = [];
    if (search) {
      conditions.push('(plate LIKE ? OR owner_name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (type) {
      conditions.push('type = ?');
      params.push(type);
    }
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await query(
      `SELECT id, plate, type, owner_name AS owner, brand, model, color, status,
              DATE_FORMAT(registered_at, '%Y-%m-%d') AS registeredAt, phone, email
         FROM vehicles ${where}
        ORDER BY created_at DESC
        LIMIT 500`,
      params,
    );
    res.json({ data: rows.map(mapVehicle), total: rows.length });
  }),
);

router.get(
  '/:id/history',
  asyncHandler(async (req, res) => {
    const rows = await query(
      `SELECT id, plate, slot_id AS slotId, entry_time AS entryTime, exit_time AS exitTime,
              duration_minutes AS durationMinutes, fee, status, payment_method AS paymentMethod
         FROM parking_transactions
        WHERE vehicle_id = ?
        ORDER BY entry_time DESC
        LIMIT 100`,
      [req.params.id],
    );
    res.json({ data: rows });
  }),
);

router.post(
  '/',
  requireRole('super_admin', 'operator'),
  asyncHandler(async (req, res) => {
    const { owner, type = 'Car', brand = '', model = '', color = '', phone = '', email = '', status = 'Active' } = req.body || {};
    const validation = validatePlate(req.body?.plate);
    if (!validation.valid) throw new HttpError(400, validation.error, validation.code);
    if (!owner?.trim()) throw new HttpError(400, 'Vehicle owner is required.', 'VALIDATION_ERROR');

    const duplicate = await query('SELECT id FROM vehicles WHERE plate = ? LIMIT 1', [validation.normalized]);
    if (duplicate.length) throw new HttpError(409, 'A vehicle with this plate already exists.', 'DUPLICATE_PLATE');

    const id = makeId('VH');
    await query(
      `INSERT INTO vehicles (id, plate, owner_name, type, brand, model, color, phone, email, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, validation.normalized, owner.trim(), type, brand, model, color, phone, email, status === 'Inactive' ? 'Inactive' : 'Active'],
    );
    await logSystem('info', 'Vehicle', `${validation.normalized} added to the registry.`);

    const rows = await query(
      `SELECT id, plate, type, owner_name AS owner, brand, model, color, status,
              DATE_FORMAT(registered_at, '%Y-%m-%d') AS registeredAt, phone, email
         FROM vehicles WHERE id = ?`,
      [id],
    );
    res.status(201).json({ data: rows[0] });
  }),
);

router.put(
  '/:id',
  requireRole('super_admin', 'operator'),
  asyncHandler(async (req, res) => {
    const validation = validatePlate(req.body?.plate);
    if (!validation.valid) throw new HttpError(400, validation.error, validation.code);
    if (!req.body?.owner?.trim()) throw new HttpError(400, 'Vehicle owner is required.', 'VALIDATION_ERROR');

    const existing = await query('SELECT id FROM vehicles WHERE id = ? LIMIT 1', [req.params.id]);
    if (!existing.length) throw new HttpError(404, 'Vehicle not found.', 'NOT_FOUND');

    const duplicate = await query('SELECT id FROM vehicles WHERE plate = ? AND id <> ? LIMIT 1', [validation.normalized, req.params.id]);
    if (duplicate.length) throw new HttpError(409, 'Another vehicle already uses this plate.', 'DUPLICATE_PLATE');

    await query(
      `UPDATE vehicles
          SET plate = ?, owner_name = ?, type = ?, brand = ?, model = ?, color = ?,
              phone = ?, email = ?, status = ?
        WHERE id = ?`,
      [
        validation.normalized,
        req.body.owner.trim(),
        req.body.type || 'Car',
        req.body.brand || '',
        req.body.model || '',
        req.body.color || '',
        req.body.phone || '',
        req.body.email || '',
        req.body.status === 'Inactive' ? 'Inactive' : 'Active',
        req.params.id,
      ],
    );
    await logSystem('info', 'Vehicle', `${validation.normalized} registry record updated.`);
    res.json({ ok: true });
  }),
);

router.delete(
  '/:id',
  requireRole('super_admin'),
  asyncHandler(async (req, res) => {
    const vehicles = await query('SELECT plate FROM vehicles WHERE id = ? LIMIT 1', [req.params.id]);
    if (!vehicles.length) throw new HttpError(404, 'Vehicle not found.', 'NOT_FOUND');
    const active = await query(
      "SELECT id FROM parking_transactions WHERE plate = ? AND status = 'Active' LIMIT 1",
      [vehicles[0].plate],
    );
    if (active.length) throw new HttpError(409, 'Vehicle has an active parking session.', 'ACTIVE_SESSION');
    await query('DELETE FROM vehicles WHERE id = ?', [req.params.id]);
    await logSystem('warning', 'Vehicle', `${vehicles[0].plate} removed from the registry.`);
    res.json({ ok: true });
  }),
);

export default router;
