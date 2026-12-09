-- ============================================================
-- SMART PARKING MANAGEMENT SYSTEM — MySQL schema
-- Target: MySQL 8.0+
-- All timestamps are DATETIME and should be written in WIB (UTC+7)
-- by the local Express API. Never expose this schema's credentials
-- to the React frontend.
-- ============================================================

CREATE DATABASE IF NOT EXISTS parkix_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE parkix_db;

SET time_zone = '+07:00';
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS system_logs;
DROP TABLE IF EXISTS alpr_recognition_logs;
DROP TABLE IF EXISTS parking_reservations;
DROP TABLE IF EXISTS parking_transactions;
DROP TABLE IF EXISTS iot_sensors;
DROP TABLE IF EXISTS camera_devices;
DROP TABLE IF EXISTS parking_slots;
DROP TABLE IF EXISTS vehicles;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. Administrators and role-based access control
CREATE TABLE users (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('super_admin', 'operator', 'viewer') NOT NULL DEFAULT 'viewer',
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  last_login_at DATETIME     NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB;

-- 2. Indonesian vehicle registry (XX XXXX XX: any 2-letter region, 1–4 digits)
CREATE TABLE vehicles (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  plate         VARCHAR(12)  NOT NULL,
  owner_name    VARCHAR(120) NOT NULL,
  type          VARCHAR(40)  NOT NULL DEFAULT 'Car',
  brand         VARCHAR(80)  NULL,
  model         VARCHAR(80)  NULL,
  color         VARCHAR(40)  NULL,
  phone         VARCHAR(32)  NULL,
  email         VARCHAR(190) NULL,
  status        ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  registered_at DATE         NOT NULL DEFAULT (CURRENT_DATE),
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_vehicles_plate (plate),
  KEY idx_vehicles_status (status),
  CONSTRAINT chk_vehicle_plate_format CHECK (plate REGEXP '^[A-Z]{2} [0-9]{1,4} [A-Z]{2}$')
) ENGINE=InnoDB;

-- 3. Parking bays (24 in the prototype: A01–A08, B01–B08, C01–C08)
CREATE TABLE parking_slots (
  id             VARCHAR(5)  NOT NULL PRIMARY KEY,
  zone           CHAR(1)     NOT NULL,
  floor          VARCHAR(30) NOT NULL DEFAULT 'Lantai 1',
  sensor_id      VARCHAR(24) NOT NULL,
  status         ENUM('available', 'occupied', 'reserved', 'maintenance') NOT NULL DEFAULT 'available',
  reserved_for   VARCHAR(12) NULL,
  reservation_id VARCHAR(32) NULL,
  note           VARCHAR(255) NULL,
  updated_at     DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at     DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_slots_sensor (sensor_id),
  KEY idx_slots_status (status),
  KEY idx_slots_zone (zone)
) ENGINE=InnoDB;

-- 4. Camera devices connected to the laptop (USB or IP)
CREATE TABLE camera_devices (
  id             VARCHAR(32)  NOT NULL PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  location       VARCHAR(160) NULL,
  connection_type VARCHAR(40) NOT NULL DEFAULT 'USB Camera',
  status         ENUM('online', 'offline', 'maintenance') NOT NULL DEFAULT 'offline',
  resolution     VARCHAR(20)  NULL,
  fps            INT          NOT NULL DEFAULT 0,
  ip_address     VARCHAR(64)  NULL,
  last_frame_at  DATETIME     NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. Infrared slot sensors
CREATE TABLE iot_sensors (
  id                VARCHAR(24) NOT NULL PRIMARY KEY,
  slot_id           VARCHAR(5)  NOT NULL,
  status            ENUM('online', 'offline', 'maintenance') NOT NULL DEFAULT 'offline',
  last_occupancy    TINYINT(1)  NULL,
  last_heartbeat_at DATETIME    NULL,
  created_at        DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sensors_slot (slot_id),
  CONSTRAINT fk_sensors_slot FOREIGN KEY (slot_id) REFERENCES parking_slots (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Parking entry/exit ledger
CREATE TABLE parking_transactions (
  id              VARCHAR(32)  NOT NULL PRIMARY KEY,
  plate           VARCHAR(12)  NOT NULL,
  vehicle_id      VARCHAR(32)  NULL,
  vehicle_type    VARCHAR(40)  NOT NULL DEFAULT 'Car',
  slot_id         VARCHAR(5)   NOT NULL,
  entry_time      DATETIME     NOT NULL,
  exit_time       DATETIME     NULL,
  duration_minutes INT         NULL,
  fee             DECIMAL(12,2) NULL,
  status          ENUM('Active', 'Completed', 'Cancelled', 'Unverified') NOT NULL DEFAULT 'Active',
  payment_method  ENUM('QRIS', 'Cash', 'E-Wallet') NULL,
  payment_status  ENUM('Pending', 'Paid', 'Voided') NOT NULL DEFAULT 'Pending',
  method          ENUM('ALPR', 'Manual') NOT NULL DEFAULT 'Manual',
  gate            VARCHAR(80)  NULL,
  operator_id     VARCHAR(32)  NULL,
  operator_name   VARCHAR(120) NULL,
  notes           VARCHAR(500) NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_trx_plate (plate),
  KEY idx_trx_status (status),
  KEY idx_trx_entry (entry_time),
  KEY idx_trx_exit (exit_time),
  KEY idx_trx_slot (slot_id),
  CONSTRAINT fk_trx_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_trx_slot FOREIGN KEY (slot_id) REFERENCES parking_slots (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_trx_operator FOREIGN KEY (operator_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. Advance reservations (also for the future Android client)
CREATE TABLE parking_reservations (
  id               VARCHAR(32)  NOT NULL PRIMARY KEY,
  plate            VARCHAR(12)  NOT NULL,
  owner_name       VARCHAR(120) NOT NULL,
  vehicle_id       VARCHAR(32)  NULL,
  slot_id          VARCHAR(5)   NOT NULL,
  reservation_date DATE         NOT NULL,
  reservation_time TIME         NOT NULL,
  status           ENUM('Pending', 'Confirmed', 'Completed', 'Cancelled', 'Expired') NOT NULL DEFAULT 'Pending',
  source           ENUM('Web Dashboard', 'Android App', 'Walk-in') NOT NULL DEFAULT 'Web Dashboard',
  note             VARCHAR(500) NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_rsv_plate (plate),
  KEY idx_rsv_status (status),
  KEY idx_rsv_date (reservation_date),
  KEY idx_rsv_slot (slot_id),
  CONSTRAINT fk_rsv_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles (id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_rsv_slot FOREIGN KEY (slot_id) REFERENCES parking_slots (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 8. ALPR recognition audit log (never creates a transaction automatically)
CREATE TABLE alpr_recognition_logs (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  plate         VARCHAR(16)  NOT NULL,
  raw_text      VARCHAR(120) NULL,
  confidence    DECIMAL(5,2) NOT NULL DEFAULT 0,
  result        ENUM('valid', 'invalid_format', 'low_confidence', 'rejected') NOT NULL,
  status        ENUM('Recognized', 'Verified', 'Low Confidence', 'Invalid Format', 'Rejected') NOT NULL,
  camera_id     VARCHAR(32)  NULL,
  direction     ENUM('entry', 'exit') NOT NULL DEFAULT 'entry',
  processing_ms INT          NOT NULL DEFAULT 0,
  yolo_ms       INT          NOT NULL DEFAULT 0,
  ocr_ms        INT          NOT NULL DEFAULT 0,
  mode          ENUM('simulation', 'hardware') NOT NULL DEFAULT 'simulation',
  note          VARCHAR(500) NULL,
  verified_by   VARCHAR(120) NULL,
  verified_at   DATETIME     NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_alpr_plate (plate),
  KEY idx_alpr_status (status),
  KEY idx_alpr_created (created_at),
  KEY idx_alpr_camera (camera_id),
  CONSTRAINT fk_alpr_camera FOREIGN KEY (camera_id) REFERENCES camera_devices (id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_alpr_confidence CHECK (confidence BETWEEN 0 AND 100)
) ENGINE=InnoDB;

-- 9. System audit log
CREATE TABLE system_logs (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  level      ENUM('info', 'warning', 'error') NOT NULL DEFAULT 'info',
  source     VARCHAR(60) NOT NULL,
  message    VARCHAR(1000) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_logs_level (level),
  KEY idx_logs_created (created_at)
) ENGINE=InnoDB;

-- ============================================================
-- Views for common read-only reporting
-- ============================================================
CREATE OR REPLACE VIEW active_parking_sessions AS
SELECT t.id, t.plate, t.slot_id, t.entry_time, v.owner_name, v.type AS vehicle_type
  FROM parking_transactions t
  LEFT JOIN vehicles v ON v.id = t.vehicle_id
 WHERE t.status = 'Active';

CREATE OR REPLACE VIEW today_parking_summary AS
SELECT
  SUM(DATE(entry_time) = CURDATE()) AS entries_today,
  SUM(status = 'Completed' AND DATE(exit_time) = CURDATE()) AS exits_today,
  SUM(status = 'Active') AS active_sessions,
  COALESCE(SUM(CASE WHEN status = 'Completed' AND DATE(exit_time) = CURDATE() THEN fee ELSE 0 END), 0) AS revenue_today
FROM parking_transactions;
