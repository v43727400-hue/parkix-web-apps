-- ============================================================
-- Parkix demo seed data (run once on a fresh schema)
-- Demo credentials:
--   admin@parkix.id    / admin123  (super_admin)
--   operator@parkix.id / admin123  (operator)
--   viewer@parkix.id   / admin123  (viewer)
-- Change all passwords before any real deployment.
-- ============================================================

USE parkix_db;
SET time_zone = '+07:00';

INSERT INTO users (id, name, email, password_hash, role, is_active) VALUES
  ('USR-ADMIN-001', 'Administrator', 'admin@parkix.id',
   '$2a$12$V9z//OltZqjv3WZ72H9W.OGHtubMA9AT9.DVQTdJ0kfSs1PiVis9.', 'super_admin', 1),
  ('USR-OP-001', 'Parking Operator', 'operator@parkix.id',
   '$2a$12$V9z//OltZqjv3WZ72H9W.OGHtubMA9AT9.DVQTdJ0kfSs1PiVis9.', 'operator', 1),
  ('USR-VIEW-001', 'Report Viewer', 'viewer@parkix.id',
   '$2a$12$V9z//OltZqjv3WZ72H9W.OGHtubMA9AT9.DVQTdJ0kfSs1PiVis9.', 'viewer', 1);

INSERT INTO vehicles (id, plate, owner_name, type, brand, model, color, phone, email, status, registered_at) VALUES
  ('VH-001', 'BP 1234 AB', 'Budi Santoso', 'SUV', 'Toyota', 'Fortuner', 'Black', '+62 812-1100-2233', 'budi.santoso@email.id', 'Active', '2024-01-15'),
  ('VH-002', 'BP 5678 CD', 'Siti Rahmawati', 'SUV', 'Honda', 'CR-V', 'White', '+62 812-2233-4455', 'siti.rahma@email.id', 'Active', '2024-02-03'),
  ('VH-003', 'BP 9012 EF', 'Ahmad Fauzi', 'MPV', 'Toyota', 'Avanza', 'Silver', '+62 813-3344-5566', 'ahmad.fauzi@email.id', 'Active', '2024-03-11'),
  ('VH-004', 'BP 2345 GH', 'Dewi Lestari', 'Sedan', 'Honda', 'City', 'Gray', '+62 811-4455-6677', 'dewi.lestari@email.id', 'Active', '2024-04-22'),
  ('VH-005', 'BP 6789 OP', 'Nur Aisyah', 'SUV', 'Hyundai', 'Creta', 'White', '+62 812-5566-7788', 'nur.aisyah@email.id', 'Active', '2024-05-09'),
  ('VH-006', 'BP 8901 ST', 'Rina Marlina', 'Hatchback', 'Honda', 'Brio', 'Red', '+62 815-6677-8899', 'rina.marlina@email.id', 'Active', '2024-05-27'),
  ('VH-007', 'BP 9012 UV', 'Agus Setiawan', 'MPV', 'Toyota', 'Innova Zenix', 'Black', '+62 811-7788-9900', 'agus.setiawan@email.id', 'Active', '2024-06-14'),
  ('VH-008', 'BP 1123 WX', 'Lina Kartika', 'EV', 'Wuling', 'Air EV', 'Blue', '+62 813-8899-0011', 'lina.kartika@email.id', 'Active', '2024-07-02'),
  ('VH-009', 'BP 2234 YZ', 'Hendra Gunawan', 'Pickup', 'Isuzu', 'Panther', 'White', '+62 812-9900-1122', 'hendra.gunawan@email.id', 'Active', '2024-07-19'),
  ('VH-010', 'BP 3345 AC', 'Putri Maharani', 'SUV', 'Honda', 'HR-V', 'Gray', '+62 811-0011-2233', 'putri.maharani@email.id', 'Active', '2024-08-08'),
  ('VH-011', 'BP 3456 IJ', 'Rizky Pratama', 'MPV', 'Mitsubishi', 'Xpander', 'Silver', '+62 815-1122-3344', 'rizky.pratama@email.id', 'Active', '2024-08-25'),
  ('VH-012', 'BP 7890 QR', 'Fajar Nugroho', 'SUV', 'Daihatsu', 'Terios', 'White', '+62 812-2233-4466', 'fajar.nugroho@email.id', 'Active', '2024-09-03'),
  ('VH-013', 'BP 4567 KL', 'Maya Anggraini', 'Hatchback', 'Toyota', 'Yaris', 'White', '+62 813-3344-5577', 'maya.anggraini@email.id', 'Active', '2024-09-21'),
  ('VH-014', 'BP 5678 MN', 'Andi Wijaya', 'MPV', 'Suzuki', 'Ertiga', 'Brown', '+62 811-4455-6688', 'andi.wijaya@email.id', 'Active', '2024-10-06'),
  ('VH-015', 'BP 8899 TT', 'Reza Maulana', 'Sedan', 'Toyota', 'Camry', 'Black', '+62 812-5566-7799', 'reza.maulana@email.id', 'Active', '2024-10-18'),
  ('VH-016', 'BP 4455 QR', 'Indah Permata', 'SUV', 'Nissan', 'Kicks', 'Orange', '+62 815-6677-8800', 'indah.permata@email.id', 'Active', '2024-11-02'),
  ('VH-025', 'BK 7 QM', 'Rudi Hartono', 'SUV', 'Toyota', 'Rush', 'White', '+62 811-7766-5500', 'rudi.hartono@email.id', 'Active', '2025-04-10'),
  ('VH-026', 'AA 52 KR', 'Sari Wulandari', 'MPV', 'Toyota', 'Veloz', 'Silver', '+62 812-6655-4433', 'sari.wulandari@email.id', 'Active', '2025-05-06'),
  ('VH-027', 'AD 836 LN', 'Joko Susilo', 'Hatchback', 'Honda', 'Brio', 'Red', '+62 813-5544-3322', 'joko.susilo@email.id', 'Active', '2025-06-12'),
  ('VH-028', 'BE 9184 TP', 'Dian Lestari', 'Sedan', 'Toyota', 'Camry', 'Black', '+62 815-4433-2211', 'dian.lestari@email.id', 'Active', '2025-07-21');

INSERT INTO parking_slots (id, zone, floor, sensor_id, status, note) VALUES
  ('A01', 'A', 'Lantai 1', 'IRS-A01', 'available', NULL),
  ('A02', 'A', 'Lantai 1', 'IRS-A02', 'available', NULL),
  ('A03', 'A', 'Lantai 1', 'IRS-A03', 'available', NULL),
  ('A04', 'A', 'Lantai 1', 'IRS-A04', 'available', NULL),
  ('A05', 'A', 'Lantai 1', 'IRS-A05', 'available', NULL),
  ('A06', 'A', 'Lantai 1', 'IRS-A06', 'available', NULL),
  ('A07', 'A', 'Lantai 1', 'IRS-A07', 'available', NULL),
  ('A08', 'A', 'Lantai 1', 'IRS-A08', 'maintenance', 'Sensor calibration in progress'),
  ('B01', 'B', 'Lantai 1', 'IRS-B01', 'available', NULL),
  ('B02', 'B', 'Lantai 1', 'IRS-B02', 'available', NULL),
  ('B03', 'B', 'Lantai 1', 'IRS-B03', 'available', NULL),
  ('B04', 'B', 'Lantai 1', 'IRS-B04', 'available', NULL),
  ('B05', 'B', 'Lantai 1', 'IRS-B05', 'available', NULL),
  ('B06', 'B', 'Lantai 1', 'IRS-B06', 'available', NULL),
  ('B07', 'B', 'Lantai 1', 'IRS-B07', 'available', NULL),
  ('B08', 'B', 'Lantai 1', 'IRS-B08', 'available', NULL),
  ('C01', 'C', 'Lantai 2', 'IRS-C01', 'available', NULL),
  ('C02', 'C', 'Lantai 2', 'IRS-C02', 'available', NULL),
  ('C03', 'C', 'Lantai 2', 'IRS-C03', 'available', NULL),
  ('C04', 'C', 'Lantai 2', 'IRS-C04', 'available', NULL),
  ('C05', 'C', 'Lantai 2', 'IRS-C05', 'available', NULL),
  ('C06', 'C', 'Lantai 2', 'IRS-C06', 'available', NULL),
  ('C07', 'C', 'Lantai 2', 'IRS-C07', 'available', NULL),
  ('C08', 'C', 'Lantai 2', 'IRS-C08', 'available', 'Sensor offline — inspect connection');

INSERT INTO camera_devices (id, name, location, connection_type, status, resolution, fps, ip_address, last_frame_at) VALUES
  ('CAM-ENTRY-01', 'Gate Masuk A', 'Entrance · Lane 1', 'USB Camera', 'online', '1080p', 30, '192.168.1.21', NOW()),
  ('CAM-EXIT-01', 'Gate Keluar A', 'Exit · Lane 1', 'IP Camera', 'online', '1080p', 25, '192.168.1.22', NOW()),
  ('CAM-ENTRY-02', 'Gate Masuk B', 'Entrance · Lane 2', 'USB Camera', 'online', '720p', 30, '192.168.1.23', NOW()),
  ('CAM-OVERVIEW-01', 'Area Overview', 'Zone A · Ceiling', 'IP Camera', 'offline', '1440p', 0, '192.168.1.24', NULL);

INSERT INTO iot_sensors (id, slot_id, status, last_occupancy, last_heartbeat_at) VALUES
  ('IRS-A01', 'A01', 'online', 1, NOW()), ('IRS-A02', 'A02', 'online', 1, NOW()),
  ('IRS-A03', 'A03', 'online', 1, NOW()), ('IRS-A04', 'A04', 'online', 0, NOW()),
  ('IRS-A05', 'A05', 'online', 0, NOW()), ('IRS-A06', 'A06', 'online', 0, NOW()),
  ('IRS-A07', 'A07', 'online', 0, NOW()), ('IRS-A08', 'A08', 'online', 0, NOW()),
  ('IRS-B01', 'B01', 'online', 0, NOW()), ('IRS-B02', 'B02', 'online', 0, NOW()),
  ('IRS-B03', 'B03', 'online', 0, NOW()), ('IRS-B04', 'B04', 'online', 0, NOW()),
  ('IRS-B05', 'B05', 'online', 0, NOW()), ('IRS-B06', 'B06', 'online', 0, NOW()),
  ('IRS-B07', 'B07', 'online', 0, NOW()), ('IRS-B08', 'B08', 'online', 0, NOW()),
  ('IRS-C01', 'C01', 'online', 0, NOW()), ('IRS-C02', 'C02', 'online', 0, NOW()),
  ('IRS-C03', 'C03', 'online', 0, NOW()), ('IRS-C04', 'C04', 'online', 0, NOW()),
  ('IRS-C05', 'C05', 'online', 0, NOW()), ('IRS-C06', 'C06', 'online', 0, NOW()),
  ('IRS-C07', 'C07', 'online', 0, NOW()), ('IRS-C08', 'C08', 'offline', NULL, NOW() - INTERVAL 14 MINUTE);

-- Demo transactions: 3 active sessions and 1 completed session
INSERT INTO parking_transactions
  (id, plate, vehicle_id, vehicle_type, slot_id, entry_time, exit_time, duration_minutes, fee, status, payment_method, payment_status, method, gate, operator_name, notes)
VALUES
  ('TRX-DEMO-1001', 'BP 1234 AB', 'VH-001', 'SUV', 'A01', NOW() - INTERVAL 4 HOUR, NULL, NULL, NULL, 'Active', NULL, 'Pending', 'ALPR', 'Gate Masuk A', 'Automated', 'Seeded active session'),
  ('TRX-DEMO-1002', 'BP 5678 CD', 'VH-002', 'SUV', 'A02', NOW() - INTERVAL 3 HOUR, NULL, NULL, NULL, 'Active', NULL, 'Pending', 'ALPR', 'Gate Masuk A', 'Automated', 'Seeded active session'),
  ('TRX-DEMO-1003', 'BP 9012 EF', 'VH-003', 'MPV', 'A03', NOW() - INTERVAL 2 HOUR, NULL, NULL, NULL, 'Active', NULL, 'Pending', 'ALPR', 'Gate Masuk A', 'Automated', 'Seeded active session'),
  ('TRX-DEMO-0900', 'BP 8899 TT', 'VH-015', 'Sedan', 'B01', NOW() - INTERVAL 6 HOUR, NOW() - INTERVAL 4 HOUR, 120, 8000, 'Completed', 'QRIS', 'Paid', 'ALPR', 'Gate Keluar A', 'Automated', 'Completed demo session');

INSERT INTO parking_reservations
  (id, plate, owner_name, vehicle_id, slot_id, reservation_date, reservation_time, status, source, note)
VALUES
  ('RSV-DEMO-001', 'BP 4567 KL', 'Maya Anggraini', 'VH-013', 'B03', CURDATE(), '16:30:00', 'Confirmed', 'Android App', 'Premium slot near lift lobby'),
  ('RSV-DEMO-002', 'BP 5678 MN', 'Andi Wijaya', 'VH-014', 'B05', CURDATE(), '17:00:00', 'Confirmed', 'Web Dashboard', NULL),
  ('RSV-DEMO-003', 'BP 1123 WX', 'Lina Kartika', 'VH-008', 'C02', CURDATE(), '18:15:00', 'Pending', 'Android App', 'Awaiting payment confirmation');

UPDATE parking_slots SET status = 'occupied' WHERE id IN ('A01', 'A02', 'A03');
UPDATE parking_slots
   SET status = 'reserved', reserved_for = 'BP 4567 KL', reservation_id = 'RSV-DEMO-001'
 WHERE id = 'B03';
UPDATE parking_slots
   SET status = 'reserved', reserved_for = 'BP 5678 MN', reservation_id = 'RSV-DEMO-002'
 WHERE id = 'B05';
UPDATE parking_slots
   SET status = 'reserved', reserved_for = 'BP 1123 WX', reservation_id = 'RSV-DEMO-003'
 WHERE id = 'C02';
UPDATE parking_slots SET status = 'maintenance', note = 'Sensor calibration in progress' WHERE id = 'A08';

INSERT INTO alpr_recognition_logs
  (id, plate, raw_text, confidence, result, status, camera_id, direction, processing_ms, yolo_ms, ocr_ms, mode, note)
VALUES
  ('ALPR-DEMO-1001', 'BP 1234 AB', 'BP1234AB', 98.40, 'valid', 'Verified', 'CAM-ENTRY-01', 'entry', 214, 92, 122, 'simulation', 'Seeded demo recognition'),
  ('ALPR-DEMO-1002', 'BP 7712 RS', 'BP 7712 R5', 74.60, 'low_confidence', 'Low Confidence', 'CAM-ENTRY-01', 'entry', 301, 127, 174, 'simulation', 'Below confidence threshold'),
  ('ALPR-DEMO-1003', 'BP 12A4 XZ', 'BP 12A4 XZ', 71.30, 'invalid_format', 'Invalid Format', 'CAM-ENTRY-02', 'entry', 288, 118, 170, 'simulation', 'Non-numeric character in digit group');

INSERT INTO system_logs (level, source, message) VALUES
  ('info', 'System', 'Parkix local API started on the laptop processing unit.'),
  ('info', 'Database', 'MySQL schema and demo data loaded successfully.'),
  ('warning', 'Sensor', 'IRS-C08 heartbeat missed. Sensor marked offline for inspection.');
