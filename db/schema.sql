-- =====================================================================
--  OT Tracking System  ·  MySQL schema
--  Compatible with MySQL 5.7+ / 8.0+ and MariaDB 10.4+
--  Charset: utf8mb4 (Traditional Chinese + English)
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS login_attempts;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS config;
DROP TABLE IF EXISTS users;

-- ---------------------------------------------------------------------
-- Staff accounts and role tiers
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username          VARCHAR(50)  NOT NULL,
  full_name         VARCHAR(100) NOT NULL,
  password_hash     VARCHAR(255) NOT NULL,
  password_salt     VARCHAR(64)  DEFAULT NULL,
  password_algo     VARCHAR(20)  NOT NULL DEFAULT 'bcrypt',
  role              VARCHAR(30)  NOT NULL DEFAULT 'Officer',
  post              VARCHAR(50)  NOT NULL DEFAULT '',
  section           VARCHAR(100) NOT NULL DEFAULT '',
  office_phone      VARCHAR(30)  NOT NULL DEFAULT '',
  is_active         TINYINT(1)   NOT NULL DEFAULT 1,
  must_change_pwd   TINYINT(1)   NOT NULL DEFAULT 0,
  remarks           VARCHAR(255) DEFAULT NULL,
  last_login        DATETIME     DEFAULT NULL,
  created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  KEY idx_users_role (role),
  KEY idx_users_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- OT transactions: EARN (+), USE (-), OPENING_BAL (carried forward)
-- OPENING_BAL rows are dated 1900-01-01 so every period includes them.
-- ---------------------------------------------------------------------
CREATE TABLE transactions (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED NOT NULL,
  trans_date    DATE         NOT NULL,
  trans_type    VARCHAR(20)  NOT NULL,
  hours         DECIMAL(8,2) NOT NULL,
  remarks       VARCHAR(500) NOT NULL DEFAULT '',
  source_doc    VARCHAR(50)  NOT NULL DEFAULT '',
  created_by    VARCHAR(50)  NOT NULL DEFAULT '',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tx_user_date (user_id, trans_date),
  KEY idx_tx_date (trans_date),
  KEY idx_tx_type (trans_type),
  CONSTRAINT fk_tx_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT chk_tx_type CHECK (trans_type IN ('EARN','USE','OPENING_BAL')),
  CONSTRAINT chk_tx_hours CHECK (hours <> 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Key/value settings (organisation name, report title, admin password…)
-- ---------------------------------------------------------------------
CREATE TABLE config (
  config_key    VARCHAR(64)  NOT NULL,
  config_value  TEXT         NOT NULL,
  description   VARCHAR(255) NOT NULL DEFAULT '',
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (config_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Read-only audit trail
-- ---------------------------------------------------------------------
CREATE TABLE audit_log (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  log_date    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  username    VARCHAR(50)  NOT NULL DEFAULT '',
  action      VARCHAR(40)  NOT NULL,
  detail      VARCHAR(500) NOT NULL DEFAULT '',
  ip          VARCHAR(45)  DEFAULT NULL,
  user_agent  VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_audit_date (log_date),
  KEY idx_audit_user (username),
  KEY idx_audit_action (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Login throttling (5 failures / 15 minutes per username+IP)
-- ---------------------------------------------------------------------
CREATE TABLE login_attempts (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username     VARCHAR(50)  NOT NULL,
  ip           VARCHAR(45)  NOT NULL DEFAULT '',
  success      TINYINT(1)   NOT NULL DEFAULT 0,
  attempted_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_attempts_user_time (username, attempted_at),
  KEY idx_attempts_ip_time (ip, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
